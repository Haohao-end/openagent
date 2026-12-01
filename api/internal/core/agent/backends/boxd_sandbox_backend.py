"""boxd 云端虚拟机沙箱后端。

boxd (https://boxd.sh) 提供带持久磁盘的 Ubuntu 24.04 微型虚拟机。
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
import time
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
# close() 删除机器时的重试次数与基础退避（秒）。删除是幂等的：机器已不存在视为成功。
_DELETE_ATTEMPTS = 3
_DELETE_BACKOFF_SECONDS = 0.5
# 无法判断命令是否已执行时，退出码用这个值（不是 0，避免被当作成功）。
_UNKNOWN_EXIT_CODE = 1


def _normalize_optional_string(value: str | None) -> str | None:
    """把空字符串和空白字符串统一规整成 None。"""
    normalized = (value or "").strip()
    return normalized or None


def _env_flag(name: str) -> bool:
    return (os.environ.get(name) or "").strip().lower() in {"1", "true", "yes", "on"}


def _require_positive_seconds(value: Any, name: str) -> int:
    """把秒数规整为正整数，非正数直接报错，避免 0/负数变成“永不过期”。"""
    try:
        seconds = int(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{name} 必须是正整数秒，收到 {value!r}") from exc
    if seconds <= 0:
        raise ValueError(f"{name} 必须为正数，收到 {seconds}")
    return seconds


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
        allow_snapshot: bool = False,
        client: Any | None = None,
    ) -> None:
        """初始化 boxd 沙箱配置，机器在首次使用或 ensure_ready() 时创建。

        Args:
            api_key:         boxd API Key。None 时从 BOXD_API_KEY 环境变量读取。
            org:             boxd 组织。None 时从 BOXD_ORG 环境变量读取。
            region:          区域（fra / nyc）。None 时从 BOXD_REGION 环境变量读取。
            snapshot:        快照名。None 时从 BOXD_SANDBOX_SNAPSHOT 环境变量读取。
                             使用快照必须显式设置 `BOXD_ALLOW_SNAPSHOT=1`：快照可能包含
                             创建者烘焙进去的凭证或敏感环境变量，isolated 机器无法保证清除。
            name_prefix:     机器名前缀，实际名称为 `<前缀>-<8 位随机串>`。None 时从
                             BOXD_SANDBOX_NAME_PREFIX 环境变量读取，默认 openagent-sandbox。
            timeout:         单次命令执行超时（秒），默认 600，必须为正数。
            sandbox_timeout: 机器最长存活时间（秒），必须为正数；始终作为机器的
                             auto_destroy_timeout，保证未被 close() 的机器到时被删除。
            allow_snapshot:  是否允许从快照创建。None/False 时从 BOXD_ALLOW_SNAPSHOT 读取。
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
        self._timeout = _require_positive_seconds(timeout, "timeout")
        self._sandbox_timeout = _require_positive_seconds(sandbox_timeout, "sandbox_timeout")
        self._allow_snapshot = allow_snapshot or _env_flag("BOXD_ALLOW_SNAPSHOT")
        if self._snapshot and not self._allow_snapshot:
            raise ValueError(
                "BOXD_SANDBOX_SNAPSHOT 需要显式设置 BOXD_ALLOW_SNAPSHOT=1："
                "快照可能继承创建者烘焙的凭证/敏感环境变量，isolated 机器无法保证清除，"
                "因此默认禁止从快照创建。请确认快照可信后再开启，见 docs/sandbox.zh-CN.md"
            )
        self._client = client
        self._machine_id: str | None = None
        self._machine_lock = threading.Lock()
        self._client_lock = threading.Lock()
        self._close_lock = threading.Lock()
        self._owns_client = client is None
        self._closed = False
        self._close_done = False
        self._create_error: Exception | None = None
        self._sandbox_id_val = f"boxd-{uuid.uuid4().hex[:8]}"

        if not self._api_key and client is None:
            raise ValueError("BOXD_API_KEY 未配置，请在 .env 中设置")

    # ------------------------------------------------------------------ #
    #  内部：懒加载 boxd 客户端与机器                                     #
    # ------------------------------------------------------------------ #

    def _get_client(self):
        if self._client is None:
            with self._client_lock:
                if self._client is None:
                    if self._closed:
                        raise RuntimeError("boxd 沙箱已关闭")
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
        """创建隔离机器，等待可用，并准备 /workspace 目录。

        机器创建成功而后续步骤（等待、准备目录）失败时，删除这台刚创建的机器再抛出，
        避免遗留；删除失败会抛出，让上层知道可能有 VM 未释放。
        """
        client = self._get_client()
        name = f"{self._name_prefix}-{uuid.uuid4().hex[:8]}"
        create_kwargs: dict[str, Any] = {
            "isolated": True,  # 沙箱运行模型生成的代码：不加入组织内网，机器内没有任何凭证
            "labels": {"app": "openagent", "role": "sandbox"},
            "auto_suspend_timeout": 0,  # 长时间纯 CPU 命令期间不进入待机
            # 始终设置自动销毁，保证未被 close() 的机器（如 worker 崩溃）到期被删除
            "auto_destroy_timeout": int(self._sandbox_timeout),
        }
        if self._org:
            create_kwargs["org"] = self._org
        if self._region:
            create_kwargs["region"] = self._region
        if self._snapshot:
            create_kwargs["from_snapshot"] = self._snapshot

        machine = client.machines.create(name, **create_kwargs)
        machine_id = machine.id
        # 创建成功后立即保留 machine_id（此处由 _get_machine_id 持有 _machine_lock）。
        # 后面任何初始化步骤失败时，close() 仍能据此清理这台机器。
        self._machine_id = machine_id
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
                raise RuntimeError(
                    f"boxd 沙箱初始化 {_WORKSPACE_DIR} 失败 (exit_code={prepare.exit_code}): "
                    f"{(prepare.stderr or prepare.stdout or '').strip()}"
                )
        except BaseException:
            # 机器已创建但不可用：尽力删除刚创建的机器，避免遗留。
            # 删除成功则清除 machine_id；删除失败则保留 machine_id 与客户端，供后续
            # close() 重试。无论删除结果如何，都重新抛出原始初始化异常，不掩盖真正原因。
            if self._delete_machine(machine_id):
                if self._machine_id == machine_id:
                    self._machine_id = None
            else:
                logger.error(
                    "boxd 沙箱初始化失败且未能删除，保留 machine_id 以便 close() 重试: %s",
                    machine_id,
                )
            raise
        logger.info("boxd 沙箱创建成功: machine_id=%s name=%s", machine_id, name)
        return machine_id

    def _delete_machine(self, machine_id: str) -> bool:
        """幂等、有界的删除：NOT_FOUND 视为已删除；其它错误有限次重试。

        只使用已有客户端，不会为了删除而新建 client（并发 close 时新建 client 会遗留 VM）。

        Returns:
            删除成功（含机器已不存在）时返回 True，否则 False。
        """
        try:
            errors = _boxd_errors()
        except Exception:  # noqa: BLE001 - SDK 不可用时无法分类，按失败处理
            errors = None
        client = self._client
        if client is None:
            logger.warning("删除 boxd 沙箱失败：没有可用的 boxd 客户端: machine_id=%s", machine_id)
            return False
        for attempt in range(_DELETE_ATTEMPTS):
            try:
                client.machines.delete(machine_id, region=self._region)
                logger.info("boxd 沙箱已删除: %s", machine_id)
                return True
            except Exception as exc:  # noqa: BLE001 - 删除失败需要重试
                if errors is not None and isinstance(exc, errors.NotFoundError):
                    logger.info("boxd 沙箱已不存在，视为删除成功: %s", machine_id)
                    return True
                if attempt == _DELETE_ATTEMPTS - 1:
                    logger.warning(
                        "删除 boxd 沙箱失败（已重试 %d 次）: machine_id=%s error=%s",
                        _DELETE_ATTEMPTS,
                        machine_id,
                        exc,
                    )
                    return False
                logger.warning(
                    "删除 boxd 沙箱失败，%ss 后重试: machine_id=%s error=%s",
                    _DELETE_BACKOFF_SECONDS * (attempt + 1),
                    machine_id,
                    exc,
                )
                time.sleep(_DELETE_BACKOFF_SECONDS * (attempt + 1))
        return False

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
        # 未知退出状态（None）不能当作成功，否则失败的命令会被上层当成功处理。
        raw_exit_code = getattr(result, "exit_code", None)
        exit_code = _UNKNOWN_EXIT_CODE if raw_exit_code is None else raw_exit_code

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
        """删除本后端创建的机器并关闭客户端。可重复调用，关闭后不再创建机器。

        并发/重复调用只真正清理一次。删除失败时有界重试；仍失败时保留 machine_id 和
        客户端不丢弃，并记录错误，后续再次 close() 可以继续重试，不会遗留 VM 而无从清理。
        不抛异常，避免在 finally 中掩盖原始错误。
        """
        with self._close_lock:
            if self._close_done:
                return
            with self._machine_lock:
                self._closed = True  # 先禁止再创建新机器
                machine_id = self._machine_id
            if machine_id is not None:
                if not self._delete_machine(machine_id):
                    # 删除失败：保留 machine_id 与客户端，等待下一次 close() 重试。
                    logger.error("boxd 沙箱未能删除，保留 machine_id 以便重试: %s", machine_id)
                    return
                with self._machine_lock:
                    if self._machine_id == machine_id:
                        self._machine_id = None
            if self._owns_client:
                with self._client_lock:
                    client, self._client = self._client, None
                if client is not None:
                    try:
                        client.close()
                    except Exception:
                        logger.debug("关闭 boxd 客户端时发生异常", exc_info=True)
            self._close_done = True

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
