"""boxd 云端虚拟机沙箱后端。

boxd (https://boxd.sh?ref=openagent) 提供带持久磁盘的 Ubuntu 24.04 微型虚拟机。
本后端为每个沙箱会话创建一台隔离的 boxd 机器（isolated=True），
在机器内通过 bash 执行命令、上传和下载文件，close() 时删除这台机器。

与百度 CFC 后端的接口保持一致（构造参数、ensure_ready、close、上下文管理器），
deep_thinking_agent 与 skill_executor 通过 SANDBOX_PROVIDER=boxd 选择本后端。

环境变量（在 .env 中配置）：
    BOXD_API_KEY            : boxd API Key（必填，`boxd auth keys create <name>` 生成）
    BOXD_ORG                : 机器所属的 boxd 组织（可选，默认使用 API Key 所在组织）
    BOXD_REGION             : 机器所在区域，如 fra / nyc（可选）
    BOXD_SANDBOX_SNAPSHOT   : 从该快照创建机器，用于预装依赖（可选）
    BOXD_SANDBOX_NAME_PREFIX: 机器名前缀，默认 openagent-sandbox（可选）

使用示例：
    with BoxdSandboxBackend() as backend:
        result = backend.execute("python3 -c 'print(1+1)'")
        print(result.output)  # '2'
"""

from __future__ import annotations

import logging
import os
import threading
import uuid
from typing import Any

try:
    from deepagents.backends.sandbox import BaseSandbox
    from deepagents.backends.protocol import ExecuteResponse, FileDownloadResponse, FileUploadResponse
except ImportError:
    from .baidu_cfc_sandbox_backend import (  # noqa: F401
        BaseSandbox,
        ExecuteResponse,
        FileDownloadResponse,
        FileUploadResponse,
    )

logger = logging.getLogger(__name__)

_DEFAULT_TIMEOUT = 600  # 单次命令默认超时（秒）
_SANDBOX_LIFETIME = 1800  # 沙箱最长存活时间（秒），映射为机器的 auto_destroy_timeout
_READY_TIMEOUT = 120  # 等待机器可用的最长时间（秒）
_MAX_OUTPUT_CHARS = 100_000
_DEFAULT_NAME_PREFIX = "openagent-sandbox"
_WORKSPACE_DIR = "/workspace"


def _normalize_optional_string(value: str | None) -> str | None:
    """把空字符串和空白字符串统一规整成 None。"""
    normalized = (value or "").strip()
    return normalized or None


def _boxd_errors():
    """按需导入 boxd.errors，未选择 boxd 的部署不需要加载 boxd SDK。"""
    from boxd import errors  # noqa: PLC0415

    return errors


def _is_exec_timeout(exc: Exception) -> bool:
    """boxd SDK 在命令超时时抛出 "exec timed out after Ns"，并终止远端进程组。"""
    return "exec timed out" in str(exc).lower()


class BoxdSandboxBackend(BaseSandbox):
    """boxd 虚拟机沙箱后端。

    继承 BaseSandbox：ls / read / write / edit / grep / glob 全部通过
    execute() 调用 shell 命令实现，本类实现三个核心方法：
        - execute()        — 在机器内用 bash 执行 shell 命令
        - upload_files()   — 向机器写入文件（自动创建父目录）
        - download_files() — 从机器读取文件
    """

    def __init__(
        self,
        *,
        api_key: str | None = None,
        org: str | None = None,
        region: str | None = None,
        snapshot: str | None = None,
        name_prefix: str | None = None,
        timeout: int = _DEFAULT_TIMEOUT,
        sandbox_timeout: int = _SANDBOX_LIFETIME,
        client: Any | None = None,
    ) -> None:
        """初始化 boxd 沙箱配置，机器在首次使用或 ensure_ready() 时创建。

        Args:
            api_key:         boxd API Key。None 时从 BOXD_API_KEY 环境变量读取。
            org:             boxd 组织。None 时从 BOXD_ORG 环境变量读取。
            region:          区域（fra / nyc）。None 时从 BOXD_REGION 环境变量读取。
            snapshot:        快照名。None 时从 BOXD_SANDBOX_SNAPSHOT 环境变量读取。
            name_prefix:     机器名前缀，实际名称为 `<前缀>-<8 位随机串>`。None 时从
                             BOXD_SANDBOX_NAME_PREFIX 环境变量读取，默认 openagent-sandbox。
            timeout:         单次命令执行超时（秒），默认 600。
            sandbox_timeout: 机器最长存活时间（秒），默认 1800。未被 close() 的机器
                             到时由 boxd 自动删除；0 表示不设置。
            client:          已构造好的 boxd.Boxd 客户端（主要用于测试注入）。
        """
        self._api_key = (api_key or os.environ.get("BOXD_API_KEY", "")).strip()
        self._org = _normalize_optional_string(org or os.environ.get("BOXD_ORG"))
        self._region = _normalize_optional_string(region or os.environ.get("BOXD_REGION"))
        self._snapshot = _normalize_optional_string(snapshot or os.environ.get("BOXD_SANDBOX_SNAPSHOT"))
        self._name_prefix = (
            _normalize_optional_string(name_prefix or os.environ.get("BOXD_SANDBOX_NAME_PREFIX"))
            or _DEFAULT_NAME_PREFIX
        )
        self._timeout = timeout
        self._sandbox_timeout = sandbox_timeout
        self._client = client
        self._machine_id: str | None = None
        self._machine_lock = threading.Lock()
        self._owns_client = client is None
        self._closed = False
        self._create_error: Exception | None = None
        self._sandbox_id_val = f"boxd-{uuid.uuid4().hex[:8]}"

        if not self._api_key and client is None:
            raise ValueError("BOXD_API_KEY 未配置，请在 .env 中设置")

    # ------------------------------------------------------------------ #
    #  内部：懒加载 boxd 客户端与机器                                     #
    # ------------------------------------------------------------------ #

    def _get_client(self):
        if self._client is None:
            try:
                from boxd import Boxd  # noqa: PLC0415
            except ImportError as exc:  # pragma: no cover - 依赖缺失时的提示
                raise RuntimeError("boxd SDK 未安装，请执行 pip install boxd") from exc
            self._client = Boxd(api_key=self._api_key, region=self._region)
        return self._client

    def _get_machine_id(self) -> str:
        """懒加载并返回机器 id。首次调用时创建机器，后续复用；并发调用只创建一台。

        close() 之后不再创建新机器；创建失败后记住错误，不在同一沙箱里反复重试。
        """
        with self._machine_lock:
            if self._closed:
                raise RuntimeError("boxd 沙箱已关闭")
            if self._create_error is not None:
                raise self._create_error
            if self._machine_id is None:
                try:
                    self._machine_id = self._create_machine()
                except Exception as exc:
                    self._create_error = exc
                    raise
            return self._machine_id

    def ensure_ready(self) -> None:
        """强制创建机器，用于在深度思考启动阶段提前验证配置。"""
        self._get_machine_id()

    def _create_machine(self) -> str:
        """创建隔离机器，等待可用，并准备 /workspace 目录。"""
        client = self._get_client()
        name = f"{self._name_prefix}-{uuid.uuid4().hex[:8]}"
        create_kwargs: dict[str, Any] = {
            "isolated": True,  # 沙箱运行模型生成的代码：不加入组织内网，机器内没有任何凭证
            "labels": {"app": "openagent", "role": "sandbox"},
            "auto_suspend_timeout": 0,  # 长时间纯 CPU 命令期间不进入待机
        }
        if self._sandbox_timeout and self._sandbox_timeout > 0:
            create_kwargs["auto_destroy_timeout"] = int(self._sandbox_timeout)
        if self._org:
            create_kwargs["org"] = self._org
        if self._region:
            create_kwargs["region"] = self._region
        if self._snapshot:
            create_kwargs["from_snapshot"] = self._snapshot

        machine = client.machines.create(name, **create_kwargs)
        machine_id = machine.id
        self._sandbox_id_val = machine_id
        try:
            client.machines.wait_until_ready(machine_id, timeout=_READY_TIMEOUT, region=self._region)
            # 与其它沙箱保持一致的默认产物目录 /workspace，归属执行命令的用户
            prepare_command = f'sudo -n mkdir -p {_WORKSPACE_DIR} && sudo -n chown "$(id -u):$(id -g)" {_WORKSPACE_DIR}'
            prepare = client.machines.exec(
                machine_id,
                ["bash", "-c", prepare_command],
                timeout=60,
                region=self._region,
            )
            if prepare.exit_code != 0:
                logger.warning("boxd 沙箱准备 %s 目录失败: %s", _WORKSPACE_DIR, prepare.stderr or prepare.stdout)
        except BaseException:
            # 机器已创建但不可用：删除这台刚创建的机器，避免遗留
            self._delete_machine(machine_id)
            raise
        logger.info("boxd 沙箱创建成功: machine_id=%s name=%s", machine_id, name)
        return machine_id

    def _delete_machine(self, machine_id: str) -> None:
        try:
            self._get_client().machines.delete(machine_id, region=self._region)
            logger.info("boxd 沙箱已删除: %s", machine_id)
        except Exception as exc:
            if isinstance(exc, _boxd_errors().NotFoundError):
                return
            logger.warning("删除 boxd 沙箱时出错: machine_id=%s error=%s", machine_id, exc)

    def _run(self, machine_id: str, command: str, timeout: int):
        """用 bash 登录 shell 执行命令。

        只有机器确认处于 stopped 状态（命令没有开始执行）时才启动机器并重试一次，
        其它冲突错误直接返回，避免同一命令被执行两次。
        """
        client = self._get_client()
        argv = ["bash", "-lc", command]
        try:
            return client.machines.exec(machine_id, argv, timeout=timeout, region=self._region)
        except Exception as exc:
            if not isinstance(exc, _boxd_errors().ConflictError):
                raise
            status = str(getattr(client.machines.get(machine_id, region=self._region), "status", ""))
            if status != "stopped":
                raise
            logger.info("boxd 沙箱已停止，启动后重试: machine_id=%s", machine_id)
            client.machines.start(machine_id, region=self._region)
            client.machines.wait_until_ready(machine_id, timeout=_READY_TIMEOUT, region=self._region)
            return client.machines.exec(machine_id, argv, timeout=timeout, region=self._region)

    # ------------------------------------------------------------------ #
    #  SandboxBackendProtocol 必须实现的属性                              #
    # ------------------------------------------------------------------ #

    @property
    def id(self) -> str:
        """返回沙箱唯一标识符（创建后为 boxd 机器 id）。"""
        return self._sandbox_id_val

    # ------------------------------------------------------------------ #
    #  BaseSandbox 必须实现的三个抽象方法                                 #
    # ------------------------------------------------------------------ #

    def execute(self, command: str, *, timeout: int | None = None) -> ExecuteResponse:
        """在 boxd 机器内执行 shell 命令。

        Returns:
            ExecuteResponse：output 为 stdout 加带 `[stderr]` 前缀的 stderr 行，
            exit_code 为命令真实退出码，超时返回 124。
        """
        effective_timeout = timeout if timeout else self._timeout

        try:
            machine_id = self._get_machine_id()
        except Exception as e:
            logger.error("boxd 沙箱创建失败: %s", e)
            return ExecuteResponse(
                output=f"沙箱创建失败 ({type(e).__name__}): {e}",
                exit_code=1,
                truncated=False,
            )

        try:
            result = self._run(machine_id, command, effective_timeout)
        except Exception as e:
            if _is_exec_timeout(e):
                logger.warning("boxd execute 超时: timeout=%ss command=%r", effective_timeout, command)
                return ExecuteResponse(
                    output=f"命令执行超时（超过 {effective_timeout} 秒），已终止",
                    exit_code=124,
                    truncated=False,
                )
            logger.error("boxd execute 执行失败: command=%r, error=%s", command, e)
            return ExecuteResponse(
                output=f"沙箱执行错误 ({type(e).__name__}): {e}",
                exit_code=1,
                truncated=False,
            )

        output_parts = []
        if result.stdout:
            output_parts.append(result.stdout)
        if result.stderr:
            stderr_lines = result.stderr.strip().split("\n")
            output_parts.extend(f"[stderr] {line}" for line in stderr_lines if line)

        output = "\n".join(output_parts) if output_parts else "<no output>"
        exit_code = result.exit_code if result.exit_code is not None else 0

        truncated = False
        if len(output) > _MAX_OUTPUT_CHARS:
            output = output[:_MAX_OUTPUT_CHARS] + f"\n\n... 输出已截断（超过 {_MAX_OUTPUT_CHARS} 字符）"
            truncated = True

        logger.debug("boxd execute 完成: exit_code=%s, output_len=%d", exit_code, len(output))
        return ExecuteResponse(output=output, exit_code=exit_code, truncated=truncated)

    def upload_files(self, files: list[tuple[str, bytes]]) -> list[FileUploadResponse]:
        """向 boxd 机器上传文件，父目录不存在时自动创建。"""
        try:
            machine_id = self._get_machine_id()
            client = self._get_client()
        except Exception as e:
            return [FileUploadResponse(path=path, error=str(e)) for path, _ in files]

        responses: list[FileUploadResponse] = []
        for path, content in files:
            try:
                client.machines.files.upload(machine_id, path, content, region=self._region)
                responses.append(FileUploadResponse(path=path))
                logger.debug("boxd upload_files 成功: %s (%d bytes)", path, len(content))
            except Exception as e:
                logger.error("boxd upload_files 失败: path=%s, error=%s", path, e)
                responses.append(FileUploadResponse(path=path, error=_file_error(e)))
        return responses

    def download_files(self, paths: list[str]) -> list[FileDownloadResponse]:
        """从 boxd 机器下载文件（流式，字节级一致）。"""
        try:
            machine_id = self._get_machine_id()
            client = self._get_client()
        except Exception as e:
            return [FileDownloadResponse(path=p, content=None, error=str(e)) for p in paths]

        responses: list[FileDownloadResponse] = []
        for path in paths:
            try:
                content: bytes = client.machines.files.download(machine_id, path, region=self._region)
                responses.append(FileDownloadResponse(path=path, content=content))
                logger.debug("boxd download_files 成功: %s (%d bytes)", path, len(content))
            except Exception as e:
                logger.error("boxd download_files 失败: path=%s, error=%s", path, e)
                responses.append(FileDownloadResponse(path=path, content=None, error=_file_error(e)))
        return responses

    # ------------------------------------------------------------------ #
    #  生命周期管理                                                        #
    # ------------------------------------------------------------------ #

    def close(self) -> None:
        """删除本后端创建的机器并关闭客户端。可重复调用，关闭后不再创建机器。"""
        with self._machine_lock:
            machine_id, self._machine_id = self._machine_id, None
            self._closed = True
        if machine_id is not None:
            self._delete_machine(machine_id)
        if self._owns_client and self._client is not None:
            client, self._client = self._client, None
            try:
                client.close()
            except Exception:
                logger.debug("关闭 boxd 客户端时发生异常", exc_info=True)

    def __enter__(self) -> "BoxdSandboxBackend":
        return self

    def __exit__(self, *_) -> None:
        self.close()


def _file_error(exc: Exception) -> str:
    """把 boxd 文件错误映射为 deepagents 的标准错误码，其它错误保留原文。

    优先按异常类型判断；SDK 对部分文件错误返回通用异常，此时再按机器端的错误信息判断。
    """
    if isinstance(exc, FileNotFoundError):
        return "file_not_found"
    if isinstance(exc, IsADirectoryError):
        return "is_directory"
    if isinstance(exc, PermissionError):
        return "permission_denied"
    errors = _boxd_errors()
    message = str(exc).lower()
    if isinstance(exc, errors.NotFoundError) and "no such file" in message:
        return "file_not_found"
    if isinstance(exc, errors.ConflictError) and "is a folder" in message:
        return "is_directory"
    if not isinstance(exc, errors.PermissionDeniedError) and "permission denied" in message:
        return "permission_denied"
    return str(exc)


__all__ = ["BoxdSandboxBackend"]
