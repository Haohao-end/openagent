"""BoxdSandboxBackend 与 SANDBOX_PROVIDER 选择逻辑的测试。

测试分层：
    Unit Tests  — 使用假的 boxd 客户端，不需要网络
    Integration — 需要真实的 boxd 账号（标记 @pytest.mark.integration）

运行方式：
    # 只跑单元测试
    pytest test/internal/core/agent/test_boxd_sandbox_backend.py -v -m "not integration"

    # 跑集成测试（会在 boxd 上创建并删除真实机器）
    BOXD_E2E=1 BOXD_API_KEY=... pytest test/internal/core/agent/test_boxd_sandbox_backend.py -v -m integration
"""

from __future__ import annotations

import hashlib
import os
import socket
import threading
import time
from types import SimpleNamespace
from unittest.mock import MagicMock, patch
from uuid import uuid4

import pytest
from boxd.errors import BoxdError, ConflictError, NotFoundError

from internal.core.agent.backends import (
    BaiduCfcSandboxBackend,
    BoxdSandboxBackend,
    create_sandbox_backend,
    get_sandbox_provider,
    is_sandbox_configured,
)

# test/conftest.py 会把 DNS 解析固定到测试地址；集成测试需要真实解析。
_REAL_GETADDRINFO = socket.getaddrinfo

_BOXD_ENV = (
    "SANDBOX_PROVIDER",
    "BOXD_API_KEY",
    "BOXD_ORG",
    "BOXD_REGION",
    "BOXD_SANDBOX_SNAPSHOT",
    "BOXD_ALLOW_SNAPSHOT",
    "BOXD_SANDBOX_NAME_PREFIX",
    "E2B_API_KEY",
    "E2B_DOMAIN",
)


@pytest.fixture
def clean_env(monkeypatch):
    for name in _BOXD_ENV:
        monkeypatch.delenv(name, raising=False)
    return monkeypatch


class _FakeFiles:
    def __init__(self):
        self.store: dict[str, bytes] = {}
        self.errors: dict[str, Exception] = {}

    def upload(self, machine_id, path, data, *, region=None):
        if path in self.errors:
            raise self.errors[path]
        self.store[path] = data
        return len(data)

    def download(self, machine_id, path, *, region=None):
        if path in self.errors:
            raise self.errors[path]
        if path not in self.store:
            raise NotFoundError(f"no such file on m: {path}")
        return self.store[path]


class _FakeMachines:
    def __init__(self):
        self.created: list[tuple[str, dict]] = []
        self.deleted: list[str] = []
        self.started: list[str] = []
        self.ready: list[str] = []
        self.execs: list[tuple[str, object, dict]] = []
        self.exec_results: list[object] = []
        self.files = _FakeFiles()
        self.ready_error: Exception | None = None
        self.delete_error: Exception | None = None
        self.delete_errors: list[Exception] = []
        self.delete_calls = 0
        self.prepare_result: object | None = None
        self.status = "running"

    def create(self, name, **kwargs):
        self.created.append((name, kwargs))
        return SimpleNamespace(id=f"machine-{len(self.created)}", name=name)

    def wait_until_ready(self, machine_id, *, timeout=90.0, region=None):
        self.ready.append(machine_id)
        if self.ready_error is not None:
            raise self.ready_error
        return SimpleNamespace(id=machine_id, status="running")

    def exec(self, machine_id, command, **kwargs):
        self.execs.append((machine_id, command, kwargs))
        # 首次调用是准备 /workspace 的 exec（机器创建阶段），可注入结果。
        if self.prepare_result is not None and len(self.execs) == 1:
            return self.prepare_result
        if self.exec_results:
            result = self.exec_results.pop(0)
            if isinstance(result, Exception):
                raise result
            return result
        return SimpleNamespace(stdout="", stderr="", exit_code=0)

    def get(self, machine_id, *, region=None):
        return SimpleNamespace(id=machine_id, status=self.status)

    def start(self, machine_id, *, region=None):
        self.started.append(machine_id)
        self.status = "running"

    def delete(self, machine_id, *, region=None):
        self.delete_calls += 1
        if self.delete_errors:
            raise self.delete_errors.pop(0)
        if self.delete_error is not None:
            raise self.delete_error
        self.deleted.append(machine_id)


class _FakeClient:
    def __init__(self):
        self.machines = _FakeMachines()
        self.closed = False

    def close(self):
        self.closed = True


def _client():
    return _FakeClient()


def _ready_backend(**kwargs):
    """返回已创建机器的后端，并清空创建阶段的 exec 记录。"""
    client = _client()
    backend = BoxdSandboxBackend(api_key="bxd-test", client=client, **kwargs)
    backend.ensure_ready()
    client.machines.execs.clear()
    return backend, client.machines


def _result(stdout="", stderr="", exit_code=0):
    return SimpleNamespace(stdout=stdout, stderr=stderr, exit_code=exit_code)


# ============================================================
#  Unit Tests: BoxdSandboxBackend
# ============================================================


class TestBoxdSandboxBackend:

    def test_raises_without_api_key(self, clean_env):
        with pytest.raises(ValueError, match="BOXD_API_KEY"):
            BoxdSandboxBackend()

    def test_reads_settings_from_env(self, clean_env):
        clean_env.setenv("BOXD_API_KEY", "bxd-env")
        clean_env.setenv("BOXD_ORG", "acme")
        clean_env.setenv("BOXD_REGION", "fra")
        clean_env.setenv("BOXD_SANDBOX_SNAPSHOT", "openagent-base")
        clean_env.setenv("BOXD_ALLOW_SNAPSHOT", "1")
        clean_env.setenv("BOXD_SANDBOX_NAME_PREFIX", "oa-test")
        backend = BoxdSandboxBackend()
        assert backend._api_key == "bxd-env"
        assert backend._org == "acme"
        assert backend._region == "fra"
        assert backend._snapshot == "openagent-base"
        assert backend._name_prefix == "oa-test"

    def test_snapshot_requires_explicit_opt_in(self, clean_env):
        """快照可能带入凭证/敏感环境变量，未显式 BOXD_ALLOW_SNAPSHOT 时必须拒绝。"""
        clean_env.setenv("BOXD_API_KEY", "k")
        clean_env.setenv("BOXD_SANDBOX_SNAPSHOT", "untrusted")
        with pytest.raises(ValueError, match="BOXD_ALLOW_SNAPSHOT"):
            BoxdSandboxBackend()
        with pytest.raises(ValueError, match="BOXD_ALLOW_SNAPSHOT"):
            BoxdSandboxBackend(api_key="k", snapshot="untrusted", client=_client())

    def test_snapshot_allowed_with_opt_in(self, clean_env):
        clean_env.setenv("BOXD_API_KEY", "k")
        clean_env.setenv("BOXD_ALLOW_SNAPSHOT", "1")
        backend = BoxdSandboxBackend(snapshot="trusted", client=_client())
        assert backend._snapshot == "trusted"

    def test_does_not_create_a_machine_until_used(self, clean_env):
        client = _client()
        backend = BoxdSandboxBackend(api_key="k", client=client)
        assert client.machines.created == []
        assert backend.id.startswith("boxd-")

    def test_creates_an_isolated_machine_with_lifetime(self, clean_env):
        client = _client()
        backend = BoxdSandboxBackend(
            api_key="k",
            org="acme",
            region="nyc",
            snapshot="openagent-base",
            sandbox_timeout=1800,
            allow_snapshot=True,
            client=client,
        )
        backend.ensure_ready()

        name, kwargs = client.machines.created[0]
        assert name.startswith("openagent-sandbox-")
        assert kwargs["isolated"] is True
        assert kwargs["auto_suspend_timeout"] == 0
        assert kwargs["auto_destroy_timeout"] == 1800
        assert kwargs["org"] == "acme"
        assert kwargs["region"] == "nyc"
        assert kwargs["from_snapshot"] == "openagent-base"
        assert kwargs["labels"] == {"app": "openagent", "role": "sandbox"}
        assert client.machines.ready == ["machine-1"]
        assert backend.id == "machine-1"

    def test_isolated_is_always_set(self, clean_env):
        """沙箱运行模型生成的代码，机器必须始终隔离：构造参数与环境变量都无法关闭。"""
        clean_env.setenv("BOXD_ISOLATED", "false")
        client = _client()
        backend = BoxdSandboxBackend(api_key="k", client=client)
        backend.ensure_ready()
        assert client.machines.created[0][1]["isolated"] is True
        assert "isolated" not in BoxdSandboxBackend.__init__.__code__.co_varnames

    def test_positive_sandbox_timeout_is_always_a_lifetime(self, clean_env):
        client = _client()
        BoxdSandboxBackend(api_key="k", sandbox_timeout=600, client=client).ensure_ready()
        assert client.machines.created[0][1]["auto_destroy_timeout"] == 600

    @pytest.mark.parametrize("bad_timeout", [0, -1])
    def test_non_positive_sandbox_timeout_is_rejected(self, clean_env, bad_timeout):
        with pytest.raises(ValueError, match="sandbox_timeout"):
            BoxdSandboxBackend(api_key="k", sandbox_timeout=bad_timeout, client=_client())

    @pytest.mark.parametrize("bad_timeout", [0, -5])
    def test_non_positive_execute_timeout_is_rejected(self, clean_env, bad_timeout):
        with pytest.raises(ValueError, match="timeout"):
            BoxdSandboxBackend(api_key="k", timeout=bad_timeout, client=_client())

    def test_optional_settings_are_left_out_when_unset(self, clean_env):
        client = _client()
        BoxdSandboxBackend(api_key="k", client=client).ensure_ready()
        kwargs = client.machines.created[0][1]
        assert "org" not in kwargs
        assert "region" not in kwargs
        assert "from_snapshot" not in kwargs

    def test_prepares_workspace_dir_after_ready(self, clean_env):
        client = _client()
        BoxdSandboxBackend(api_key="k", client=client).ensure_ready()
        machine_id, command, _ = client.machines.execs[0]
        assert machine_id == "machine-1"
        assert "mkdir -p /workspace" in command[-1]
        assert "chown" in command[-1]

    def test_machine_is_created_once(self, clean_env):
        backend, machines = _ready_backend()
        backend.execute("echo 1")
        backend.execute("echo 2")
        assert len(machines.created) == 1

    def test_concurrent_first_calls_create_one_machine(self, clean_env):
        client = _client()
        original_create = client.machines.create

        def slow_create(name, **kwargs):
            time.sleep(0.05)
            return original_create(name, **kwargs)

        client.machines.create = slow_create
        backend = BoxdSandboxBackend(api_key="k", client=client)
        threads = [threading.Thread(target=backend.execute, args=("echo hi",)) for _ in range(5)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        assert len(client.machines.created) == 1

    def test_deletes_machine_when_it_never_becomes_ready(self, clean_env):
        client = _client()
        client.machines.ready_error = TimeoutError("not ready")
        backend = BoxdSandboxBackend(api_key="k", client=client)
        with pytest.raises(TimeoutError):
            backend.ensure_ready()
        assert client.machines.deleted == ["machine-1"]

    def test_execute_runs_command_in_bash_by_machine_id(self, clean_env):
        backend, machines = _ready_backend(timeout=30)
        machines.exec_results.append(_result(stdout="hello\n"))
        result = backend.execute("echo hello")

        machine_id, command, kwargs = machines.execs[0]
        assert machine_id == "machine-1"
        assert command == ["bash", "-lc", "echo hello"]
        assert kwargs["timeout"] == 30
        assert result.exit_code == 0
        assert result.output == "hello\n"
        assert result.truncated is False

    def test_execute_passes_explicit_timeout(self, clean_env):
        backend, machines = _ready_backend(timeout=30)
        backend.execute("sleep 1", timeout=5)
        assert machines.execs[0][2]["timeout"] == 5

    def test_execute_returns_real_exit_code_and_marks_stderr(self, clean_env):
        backend, machines = _ready_backend()
        machines.exec_results.append(_result(stdout="out\n", stderr="e1\ne2\n", exit_code=3))
        result = backend.execute("false")
        assert result.exit_code == 3
        assert result.output == "out\n\n[stderr] e1\n[stderr] e2"

    def test_execute_reports_no_output(self, clean_env):
        backend, _ = _ready_backend()
        assert backend.execute("true").output == "<no output>"

    def test_execute_unknown_exit_status_is_not_success(self, clean_env):
        """未知退出状态（None）不能被当作成功。"""
        backend, machines = _ready_backend()
        machines.exec_results.append(_result(stdout="ok", exit_code=None))
        result = backend.execute("true")
        assert result.exit_code != 0
        assert result.exit_code is not None

    def test_execute_truncates_large_output(self, clean_env):
        backend, machines = _ready_backend()
        machines.exec_results.append(_result(stdout="x" * 200_000))
        result = backend.execute("big")
        assert result.truncated is True
        assert len(result.output) < 110_000

    def test_execute_create_failure_is_not_reported_as_timeout(self, clean_env):
        client = _client()
        client.machines.create = MagicMock(side_effect=BoxdError("connect timed out"))
        result = BoxdSandboxBackend(api_key="k", client=client).execute("echo hi")
        assert result.exit_code == 1
        assert "沙箱创建失败" in result.output

    def test_execute_timeout_returns_124(self, clean_env):
        backend, machines = _ready_backend()
        machines.exec_results.append(BoxdError("exec timed out after 3s"))
        result = backend.execute("sleep 10", timeout=3)
        assert result.exit_code == 124
        assert "3" in result.output

    def test_execute_starts_a_stopped_machine_and_retries_once(self, clean_env):
        backend, machines = _ready_backend()
        machines.status = "stopped"
        machines.exec_results.extend([ConflictError("machine is stopped"), _result(stdout="ok")])
        result = backend.execute("echo ok")
        assert machines.started == ["machine-1"]
        assert result.exit_code == 0
        assert result.output == "ok"
        assert len(machines.execs) == 2

    def test_execute_does_not_rerun_on_conflict_when_machine_is_running(self, clean_env):
        """冲突错误但机器仍在运行时，命令可能已经执行过，不能再执行一次。"""
        backend, machines = _ready_backend()
        machines.exec_results.append(ConflictError("aborted"))
        result = backend.execute("echo once >> /tmp/log")
        assert result.exit_code == 1
        assert "aborted" in result.output
        assert len(machines.execs) == 1
        assert machines.started == []

    def test_execute_does_not_retry_other_errors(self, clean_env):
        backend, machines = _ready_backend()
        machines.exec_results.append(BoxdError("boom"))
        result = backend.execute("echo hi")
        assert result.exit_code == 1
        assert "boom" in result.output
        assert len(machines.execs) == 1
        assert machines.started == []

    def test_execute_reports_create_failure(self, clean_env):
        client = _client()
        client.machines.create = MagicMock(side_effect=BoxdError("quota reached"))
        backend = BoxdSandboxBackend(api_key="k", client=client)
        result = backend.execute("echo hi")
        assert result.exit_code == 1
        assert "quota reached" in result.output

    def test_create_failure_is_not_retried_within_one_sandbox(self, clean_env):
        client = _client()
        client.machines.create = MagicMock(side_effect=BoxdError("quota reached"))
        backend = BoxdSandboxBackend(api_key="k", client=client)
        backend.execute("mkdir -p /tmp/x")
        backend.upload_files([("/tmp/x/a", b"1")])
        backend.execute("ls /tmp/x")
        assert client.machines.create.call_count == 1

    def test_no_machine_is_created_after_close(self, clean_env):
        backend, machines = _ready_backend()
        backend.close()
        result = backend.execute("echo hi")
        uploads = backend.upload_files([("/tmp/a", b"1")])
        assert result.exit_code == 1
        assert uploads[0].error
        assert len(machines.created) == 1
        assert machines.deleted == ["machine-1"]

    def test_close_closes_the_client_it_created(self, clean_env):
        fake = _client()
        backend = BoxdSandboxBackend(api_key="k")
        backend._client = fake  # 模拟后端自己创建的客户端
        backend.ensure_ready()
        backend.close()
        assert fake.machines.deleted == ["machine-1"]
        assert fake.closed is True

    def test_close_keeps_an_injected_client_open(self, clean_env):
        client = _client()
        backend = BoxdSandboxBackend(api_key="k", client=client)
        backend.ensure_ready()
        backend.close()
        assert client.closed is False

    def test_deletes_machine_when_ready_wait_is_interrupted(self, clean_env):
        client = _client()
        client.machines.ready_error = KeyboardInterrupt()
        backend = BoxdSandboxBackend(api_key="k", client=client)
        with pytest.raises(KeyboardInterrupt):
            backend.ensure_ready()
        assert client.machines.deleted == ["machine-1"]

    def test_api_permission_error_is_not_a_file_permission_error(self, clean_env):
        from boxd.errors import PermissionDeniedError

        backend, machines = _ready_backend()
        machines.files.errors["/tmp/a"] = PermissionDeniedError("permission denied: key lacks machines.write")
        assert backend.upload_files([("/tmp/a", b"1")])[0].error != "permission_denied"

    def test_upload_and_download_round_trip(self, clean_env):
        backend, machines = _ready_backend()
        payload = os.urandom(1024)
        uploads = backend.upload_files([("/workspace/a/b.bin", payload)])
        downloads = backend.download_files(["/workspace/a/b.bin"])
        assert uploads[0].error is None
        assert downloads[0].error is None
        assert downloads[0].content == payload

    def test_download_missing_file_maps_to_file_not_found(self, clean_env):
        backend, _ = _ready_backend()
        result = backend.download_files(["/tmp/missing.txt"])
        assert result[0].content is None
        assert result[0].error == "file_not_found"

    def test_download_directory_maps_to_is_directory(self, clean_env):
        backend, machines = _ready_backend()
        machines.files.errors["/tmp"] = ConflictError("/tmp on m is a folder, not a file")
        assert backend.download_files(["/tmp"])[0].error == "is_directory"

    def test_upload_permission_error_maps_to_permission_denied(self, clean_env):
        backend, machines = _ready_backend()
        machines.files.errors["/root/x"] = BoxdError("upload failed: Permission denied")
        result = backend.upload_files([("/root/x", b"1"), ("/tmp/ok", b"2")])
        assert result[0].error == "permission_denied"
        assert result[1].error is None

    def test_file_calls_report_create_failure_per_path(self, clean_env):
        client = _client()
        client.machines.create = MagicMock(side_effect=BoxdError("quota reached"))
        backend = BoxdSandboxBackend(api_key="k", client=client)
        assert [r.error for r in backend.upload_files([("/a", b""), ("/b", b"")])] == ["quota reached"] * 2
        assert [r.error for r in backend.download_files(["/a"])] == ["quota reached"]

    def test_close_deletes_the_machine_once_by_id(self, clean_env):
        backend, machines = _ready_backend()
        backend.close()
        backend.close()
        assert machines.deleted == ["machine-1"]

    def test_close_without_machine_does_nothing(self, clean_env):
        client = _client()
        BoxdSandboxBackend(api_key="k", client=client).close()
        assert client.machines.deleted == []

    def test_close_ignores_already_deleted_machine(self, clean_env):
        backend, machines = _ready_backend()
        machines.delete_error = NotFoundError("gone")
        backend.close()
        # NOT_FOUND 视为删除成功，不保留需要重试的 machine_id。
        assert backend._machine_id is None

    def test_close_retries_bounded_then_succeeds(self, clean_env):
        backend, machines = _ready_backend()
        machines.delete_errors = [BoxdError("transient"), BoxdError("transient")]
        backend.close()
        assert machines.delete_calls == 3
        assert machines.deleted == ["machine-1"]
        assert backend._machine_id is None

    def test_close_keeps_machine_id_when_delete_keeps_failing(self, clean_env):
        """删除一直失败时不能丢弃 machine_id，否则无法再清理；保留供下次 close 重试。"""
        backend, machines = _ready_backend()
        machines.delete_errors = [BoxdError("boom")] * 10
        backend.close()
        assert machines.delete_calls == 3  # 有界重试
        assert backend._machine_id == "machine-1"  # 未丢弃
        # 下一次 close() 应再次尝试删除
        machines.delete_errors.clear()
        backend.close()
        assert machines.deleted == ["machine-1"]
        assert backend._machine_id is None

    def test_close_is_idempotent_and_concurrency_safe(self, clean_env):
        backend, machines = _ready_backend()
        threads = [threading.Thread(target=backend.close) for _ in range(5)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        # 并发 close 只删除一次，且不再创建新机器。
        assert machines.deleted == ["machine-1"]
        assert len(machines.created) == 1

    def test_close_does_not_create_client_when_client_missing(self, clean_env, monkeypatch):
        """close() 期间不应为了删除而新建 client，否则会遗留 VM。"""
        backend, machines = _ready_backend()
        backend._client = None
        created = []

        def fake_get_client():
            created.append(1)
            raise AssertionError("close 不应创建新的 boxd client")

        monkeypatch.setattr(backend, "_get_client", fake_get_client)
        backend.close()
        assert created == []
        assert backend._machine_id == "machine-1"  # 无法删除时保留以便重试

    def test_workspace_prepare_failure_deletes_machine_and_raises(self, clean_env):
        """workspace 初始化失败必须立即清理并报告失败，而不是继续使用。"""
        client = _client()
        client.machines.prepare_result = SimpleNamespace(stdout="", stderr="sudo denied", exit_code=1)
        backend = BoxdSandboxBackend(api_key="k", client=client)
        with pytest.raises(RuntimeError, match="workspace"):
            backend.ensure_ready()
        assert client.machines.deleted == ["machine-1"]
        # 删除成功后清除 machine_id，避免后续 close() 重复删除。
        assert backend._machine_id is None
        # 失败后记录为创建错误，不再重试创建新机器。
        assert backend._create_error is not None

    def test_workspace_prepare_failure_keeps_machine_id_when_delete_fails(self, clean_env):
        """初始化失败且删除失败时保留 machine_id，供后续 close() 重试。"""
        client = _client()
        client.machines.prepare_result = SimpleNamespace(stdout="", stderr="sudo denied", exit_code=1)
        client.machines.delete_errors = [BoxdError("transient")] * 10
        backend = BoxdSandboxBackend(api_key="k", client=client)
        with pytest.raises(RuntimeError, match="workspace"):
            backend.ensure_ready()
        # 删除失败：保留 machine_id 与客户端，且不抛删除异常掩盖原始初始化错误。
        assert backend._machine_id == "machine-1"
        assert backend._client is client
        # 后续 close() 能重试并真正删除。
        client.machines.delete_errors.clear()
        backend.close()
        assert client.machines.deleted == ["machine-1"]
        assert backend._machine_id is None

    def test_create_failure_keeps_original_exception(self, clean_env):
        """初始化异常必须按原样传播，不被清理逻辑替换。"""
        client = _client()
        client.machines.ready_error = BoxdError("machine never became ready")
        backend = BoxdSandboxBackend(api_key="k", client=client)
        with pytest.raises(BoxdError, match="never became ready"):
            backend.ensure_ready()
        # 删除成功（无 delete_errors）后清除 machine_id。
        assert client.machines.deleted == ["machine-1"]
        assert backend._machine_id is None

    def test_context_manager_deletes_on_exit(self, clean_env):
        client = _client()
        with BoxdSandboxBackend(api_key="k", client=client) as backend:
            backend.execute("echo hi")
        assert client.machines.deleted == ["machine-1"]


# ============================================================
#  Unit Tests: SANDBOX_PROVIDER 选择
# ============================================================


class TestSandboxProviderSelection:

    def test_defaults_to_baidu_cfc(self, clean_env):
        assert get_sandbox_provider() == "baidu_cfc"

    def test_selects_boxd(self, clean_env):
        clean_env.setenv("SANDBOX_PROVIDER", " BOXD ")
        assert get_sandbox_provider() == "boxd"

    def test_unknown_provider_raises(self, clean_env):
        clean_env.setenv("SANDBOX_PROVIDER", "nope")
        with pytest.raises(ValueError, match="SANDBOX_PROVIDER"):
            get_sandbox_provider()
        with pytest.raises(ValueError, match="SANDBOX_PROVIDER"):
            create_sandbox_backend(timeout=1, sandbox_timeout=1)

    def test_unknown_provider_counts_as_not_configured(self, clean_env, caplog):
        clean_env.setenv("SANDBOX_PROVIDER", "nope")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        assert is_sandbox_configured() is False
        assert "SANDBOX_PROVIDER" in caplog.text

    def test_baidu_configured_needs_e2b_key_and_domain(self, clean_env):
        assert is_sandbox_configured() is False
        clean_env.setenv("E2B_API_KEY", "k")
        assert is_sandbox_configured() is False
        clean_env.setenv("E2B_DOMAIN", "d")
        assert is_sandbox_configured() is True

    def test_boxd_configured_needs_boxd_api_key(self, clean_env):
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("E2B_API_KEY", "k")
        clean_env.setenv("E2B_DOMAIN", "d")
        assert is_sandbox_configured() is False
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        assert is_sandbox_configured() is True

    def test_factory_builds_boxd_backend(self, clean_env):
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        backend = create_sandbox_backend(timeout=30, sandbox_timeout=900, template_alias="ignored")
        assert isinstance(backend, BoxdSandboxBackend)
        assert backend._timeout == 30
        assert backend._sandbox_timeout == 900

    def test_factory_builds_baidu_backend_by_default(self, clean_env):
        clean_env.setenv("E2B_API_KEY", "k")
        clean_env.setenv("E2B_DOMAIN", "d")
        backend = create_sandbox_backend(
            timeout=30,
            sandbox_timeout=900,
            template_alias="lite",
            fallback_template_alias="fallback",
        )
        assert isinstance(backend, BaiduCfcSandboxBackend)
        assert backend._template_alias == "lite"
        assert backend._fallback_template_alias == "fallback"


# ============================================================
#  Unit Tests: 深度思考与技能执行器接入
# ============================================================


class TestBoxdWiring:

    @staticmethod
    def _build_agent():
        from internal.core.agent.agents.deep_thinking_agent import DeepThinkingAgent
        from internal.core.agent.entities.agent_entity import AgentConfig
        from internal.core.language_model.entities.model_entity import BaseLanguageModel
        from internal.entity.conversation_entity import InvokeFrom

        llm = MagicMock(spec=BaseLanguageModel)
        llm.features = []
        config = AgentConfig(
            user_id=uuid4(),
            invoke_from=InvokeFrom.DEBUGGER.value,
            preset_prompt="你是测试助手",
            enable_deep_thinking=True,
        )
        return DeepThinkingAgent(llm=llm, agent_config=config)

    @staticmethod
    def _route():
        from internal.core.agent.agents.deep_thinking_agent import DeepRouteDecision

        return DeepRouteDecision(
            need_sandbox=True,
            need_file_io=False,
            need_execute=True,
            need_subagent=False,
            need_artifact_output=False,
            reason="测试路由",
            summary="需要沙箱执行",
        )

    def test_deep_agent_uses_boxd_backend(self, clean_env):
        from internal.core.agent.middleware import DeepTimelineMiddleware

        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        agent = self._build_agent()
        timeline = DeepTimelineMiddleware(task_id=uuid4(), publisher=lambda *_: None)
        task_id = uuid4()
        captured = {}

        def capture(*_args, **kwargs):
            captured["backend"] = kwargs.get("backend")
            return MagicMock()

        with patch("deepagents.create_deep_agent", side_effect=capture), patch.object(
            BoxdSandboxBackend, "ensure_ready", return_value=None
        ) as ensure_ready, patch.object(
            BoxdSandboxBackend,
            "execute",
            return_value=SimpleNamespace(exit_code=0, output=f"/workspace/artifacts/{task_id}"),
        ):
            _, backend, artifact_root, used_sandbox = agent._build_deep_agent(
                task_id=task_id,
                route_decision=self._route(),
                timeline=timeline,
            )

        assert isinstance(backend, BoxdSandboxBackend)
        assert captured["backend"] is backend
        assert used_sandbox is True
        assert artifact_root == f"/workspace/artifacts/{task_id}"
        ensure_ready.assert_called_once()

    def test_deep_agent_closes_sandbox_when_setup_fails(self, clean_env):
        """沙箱已创建但后续初始化失败时，回退前要释放机器。"""
        from internal.core.agent.middleware import DeepTimelineMiddleware

        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        agent = self._build_agent()
        timeline = DeepTimelineMiddleware(task_id=uuid4(), publisher=lambda *_: None)

        with patch("deepagents.create_deep_agent", return_value=MagicMock()), patch.object(
            BoxdSandboxBackend, "ensure_ready", return_value=None
        ), patch.object(
            agent, "_resolve_sandbox_artifact_root", side_effect=RuntimeError("probe failed")
        ), patch.object(
            BoxdSandboxBackend, "close"
        ) as close:
            _, backend, _, used_sandbox = agent._build_deep_agent(
                task_id=uuid4(),
                route_decision=self._route(),
                timeline=timeline,
            )

        close.assert_called_once()
        assert used_sandbox is False
        assert type(backend).__name__ == "StateBackend"

    def test_deep_agent_closes_sandbox_when_create_deep_agent_fails(self, clean_env):
        """create_deep_agent 失败时调用方拿不到 backend，必须在内部释放沙箱。"""
        from internal.core.agent.middleware import DeepTimelineMiddleware

        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        agent = self._build_agent()
        timeline = DeepTimelineMiddleware(task_id=uuid4(), publisher=lambda *_: None)
        task_id = uuid4()

        with patch("deepagents.create_deep_agent", side_effect=RuntimeError("bad tools")), patch.object(
            BoxdSandboxBackend, "ensure_ready", return_value=None
        ), patch.object(
            BoxdSandboxBackend,
            "execute",
            return_value=SimpleNamespace(exit_code=0, output=f"/workspace/artifacts/{task_id}"),
        ), patch.object(
            BoxdSandboxBackend, "close"
        ) as close:
            with pytest.raises(RuntimeError, match="bad tools"):
                agent._build_deep_agent(task_id=task_id, route_decision=self._route(), timeline=timeline)

        close.assert_called_once()

    def test_deep_agent_closes_sandbox_when_cancelled_in_structured_document_pipeline(self, clean_env):
        """结构化文档流水线运行中被取消时，也要释放沙箱。"""
        from threading import Event

        from langchain_core.messages import HumanMessage

        from internal.core.agent.agents.base_agent import AgentStreamCancelled

        agent = self._build_agent()
        agent.agent_queue_manager.publish = MagicMock()
        backend = MagicMock()
        cancel_event = Event()

        def cancel_and_fail(**_kwargs):
            cancel_event.set()
            raise RuntimeError("interrupted")

        state = {
            "messages": [HumanMessage(content="请生成一份 Markdown 报告 report.md")],
            "task_id": uuid4(),
            "iteration_count": 0,
            "history": [],
            "long_term_memory": "",
            "cancel_event": cancel_event,
        }
        route = self._route()
        with patch.object(agent, "_decide_deep_route", return_value=route), patch.object(
            agent, "_build_deep_agent", return_value=(MagicMock(), backend, "/workspace/artifacts/x", True)
        ), patch.object(agent, "_should_use_structured_document_pipeline", return_value=True), patch.object(
            agent, "_generate_structured_document_artifact", side_effect=cancel_and_fail
        ):
            with pytest.raises(AgentStreamCancelled):
                agent._deep_agent_node(state)

        backend.close.assert_called_once()

    def test_skill_executor_uses_boxd_backend(self, clean_env, monkeypatch):
        from internal.core.skills import skill_executor

        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        created = []

        def fake_factory(**kwargs):
            created.append(kwargs)
            backend = MagicMock()
            backend.__enter__.return_value = backend
            backend.upload_files.return_value = []
            backend.execute.return_value = SimpleNamespace(
                output='__SKILL_RESULT__{"ok": true, "result": 42, "stdout": "", "stderr": ""}',
                exit_code=0,
            )
            return backend

        monkeypatch.setattr(skill_executor, "create_sandbox_backend", fake_factory)
        executor = skill_executor.SkillSandboxExecutor(timeout_seconds=20, sandbox_timeout=120)
        assert executor.is_configured is True
        result = executor.execute_skill(
            {"bundle": {"skill.py": "def run(params):\n    return 42\n"}, "entrypoint": "run", "input": {}}
        )
        assert result == 42
        assert created == [{"timeout": 20, "sandbox_timeout": 120}]


# ============================================================
#  Unit Tests: 技能执行器安全边界（显式 boxd 失败不得回退宿主机）
# ============================================================

_SKILL_PAYLOAD = {
    "bundle": {"skill.py": "def run(params):\n    return {'ran': 'host'}\n"},
    "entrypoint": "run",
    "input": {},
}


class TestSkillExecutorSecurityBoundary:

    def _executor(self):
        from internal.core.skills import skill_executor

        return skill_executor, skill_executor.SkillSandboxExecutor(timeout_seconds=20, sandbox_timeout=120)

    def _forbid_local(self, skill_executor, monkeypatch):
        calls = []

        def _local(_self, payload):
            calls.append(payload)
            raise AssertionError("_execute_skill_locally 不应在显式 boxd 失败时被调用")

        monkeypatch.setattr(skill_executor.SkillSandboxExecutor, "_execute_skill_locally", _local)
        return calls

    def test_boxd_missing_credentials_fails_without_local_execution(self, clean_env, monkeypatch):
        from internal.exception import FailException

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        local_calls = self._forbid_local(skill_executor, monkeypatch)

        with pytest.raises(FailException, match="BOXD_API_KEY"):
            executor.execute_skill(_SKILL_PAYLOAD)
        assert local_calls == []

    def test_boxd_missing_sdk_fails_without_local_execution(self, clean_env, monkeypatch):
        from internal.exception import FailException

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        local_calls = self._forbid_local(skill_executor, monkeypatch)

        def _factory(**_kwargs):
            raise RuntimeError("boxd SDK 未安装，请执行 pip install boxd")

        monkeypatch.setattr(skill_executor, "create_sandbox_backend", _factory)
        with pytest.raises(FailException, match="boxd SDK 未安装"):
            executor.execute_skill(_SKILL_PAYLOAD)
        assert local_calls == []

    def test_boxd_vm_create_failure_fails_without_local_execution(self, clean_env, monkeypatch):
        from internal.exception import FailException

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        local_calls = self._forbid_local(skill_executor, monkeypatch)

        def _factory(**_kwargs):
            raise BoxdError("quota reached")

        monkeypatch.setattr(skill_executor, "create_sandbox_backend", _factory)
        with pytest.raises(FailException, match="quota reached"):
            executor.execute_skill(_SKILL_PAYLOAD)
        assert local_calls == []

    def test_boxd_upload_failure_fails_without_local_execution(self, clean_env, monkeypatch):
        from internal.exception import FailException

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        local_calls = self._forbid_local(skill_executor, monkeypatch)

        backend = MagicMock()
        backend.__enter__.return_value = backend
        backend.execute.return_value = SimpleNamespace(exit_code=0, output="")
        backend.upload_files.return_value = [SimpleNamespace(path="/tmp/x", error="permission_denied")]
        monkeypatch.setattr(skill_executor, "create_sandbox_backend", lambda **_kw: backend)
        with pytest.raises(FailException):
            executor.execute_skill(_SKILL_PAYLOAD)
        assert local_calls == []

    def test_boxd_execution_failure_fails_without_local_execution(self, clean_env, monkeypatch):
        from internal.exception import FailException

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        local_calls = self._forbid_local(skill_executor, monkeypatch)

        backend = MagicMock()
        backend.__enter__.return_value = backend
        backend.upload_files.return_value = []
        backend.execute.side_effect = BoxdError("exec timed out after 20s")
        monkeypatch.setattr(skill_executor, "create_sandbox_backend", lambda **_kw: backend)
        with pytest.raises(FailException):
            executor.execute_skill(_SKILL_PAYLOAD)
        assert local_calls == []

    def test_unknown_provider_fails_without_local_execution(self, clean_env, monkeypatch):
        from internal.exception import FailException

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "nope")
        local_calls = self._forbid_local(skill_executor, monkeypatch)
        with pytest.raises(FailException, match="SANDBOX_PROVIDER"):
            executor.execute_skill(_SKILL_PAYLOAD)
        assert local_calls == []

    def test_baidu_unconfigured_still_executes_locally_for_compat(self, clean_env, monkeypatch):
        from internal.core.skills import skill_executor

        clean_env.delenv("SANDBOX_PROVIDER", raising=False)
        clean_env.delenv("E2B_API_KEY", raising=False)
        clean_env.delenv("E2B_DOMAIN", raising=False)
        executor = skill_executor.SkillSandboxExecutor()
        result = executor.execute_skill(
            {"bundle": {"skill.py": "def run(params):\n    return 'local'\n"}, "entrypoint": "run", "input": {}}
        )
        assert result == "local"

    def test_baidu_remote_failure_falls_back_locally_for_compat(self, clean_env, monkeypatch):
        from internal.core.skills import skill_executor

        clean_env.delenv("SANDBOX_PROVIDER", raising=False)
        clean_env.setenv("E2B_API_KEY", "k")
        clean_env.setenv("E2B_DOMAIN", "d")
        local_calls = []

        def _local(_self, _payload):
            local_calls.append(1)
            return "local-fallback"

        monkeypatch.setattr(skill_executor.SkillSandboxExecutor, "_execute_skill_locally", _local)

        def _factory(**_kwargs):
            raise RuntimeError("cfc unreachable")

        monkeypatch.setattr(skill_executor, "create_sandbox_backend", _factory)
        executor = skill_executor.SkillSandboxExecutor()
        result = executor.execute_skill(_SKILL_PAYLOAD)
        assert result == "local-fallback"
        assert local_calls == [1]

    def _boxd_executor_with_execution(self, skill_executor, monkeypatch, execution):
        backend = MagicMock()
        backend.__enter__.return_value = backend
        backend.upload_files.return_value = []

        def _execute(command, **_kwargs):
            # 仅记录并返回预设执行结果；目录准备命令返回成功。
            if "_skill_runner.py" in command:
                return execution
            return SimpleNamespace(exit_code=0, output="")

        backend.execute.side_effect = _execute
        monkeypatch.setattr(skill_executor, "create_sandbox_backend", lambda **_kw: backend)
        return backend

    def test_boxd_runs_python3_once_without_shell_fallback(self, clean_env, monkeypatch):
        """boxd 只能用单次 python3 执行，不能出现 `|| python` 导致失败后重复运行。"""
        from internal.core.skills import skill_executor

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        backend = self._boxd_executor_with_execution(
            skill_executor,
            monkeypatch,
            SimpleNamespace(exit_code=0, output='__SKILL_RESULT__{"ok": true, "result": 7}'),
        )

        result = executor.execute_skill(_SKILL_PAYLOAD)

        assert result == 7
        runner_commands = [call.args[0] for call in backend.execute.call_args_list if "_skill_runner.py" in call.args[0]]
        assert len(runner_commands) == 1
        assert runner_commands[0].endswith("python3 _skill_runner.py")
        assert "||" not in runner_commands[0]

    def test_boxd_nonzero_exit_code_is_not_success(self, clean_env, monkeypatch):
        """即使输出里有成功标记，非零退出码也必须判定失败。"""
        from internal.exception import FailException

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        self._boxd_executor_with_execution(
            skill_executor,
            monkeypatch,
            SimpleNamespace(exit_code=1, output='__SKILL_RESULT__{"ok": true, "result": 7}'),
        )

        with pytest.raises(FailException, match="退出码"):
            executor.execute_skill(_SKILL_PAYLOAD)

    def test_boxd_unknown_exit_code_is_not_success(self, clean_env, monkeypatch):
        """退出码未知（None）同样不能当作成功。"""
        from internal.exception import FailException

        skill_executor, executor = self._executor()
        clean_env.setenv("SANDBOX_PROVIDER", "boxd")
        clean_env.setenv("BOXD_API_KEY", "bxd-k")
        self._boxd_executor_with_execution(
            skill_executor,
            monkeypatch,
            SimpleNamespace(exit_code=None, output='__SKILL_RESULT__{"ok": true, "result": 7}'),
        )

        with pytest.raises(FailException, match="退出码"):
            executor.execute_skill(_SKILL_PAYLOAD)


# ============================================================
#  Integration Tests: 真实 boxd 机器
# ============================================================


@pytest.fixture
def real_dns(monkeypatch):
    monkeypatch.setattr(socket, "getaddrinfo", _REAL_GETADDRINFO)


def _live_backend(**kwargs) -> BoxdSandboxBackend:
    if os.environ.get("BOXD_E2E") != "1" or not os.environ.get("BOXD_API_KEY"):
        pytest.skip("设置 BOXD_E2E=1 与 BOXD_API_KEY 后才运行 boxd 集成测试")
    kwargs.setdefault("name_prefix", os.environ.get("BOXD_SANDBOX_NAME_PREFIX") or "openagent-e2e")
    kwargs.setdefault("timeout", 60)
    kwargs.setdefault("sandbox_timeout", 1800)
    return BoxdSandboxBackend(**kwargs)


@pytest.mark.integration
class TestBoxdSandboxIntegration:
    """集成测试：在 boxd 上创建一台机器，跑完后由 close() 删除。

    运行前设置：
        BOXD_E2E=1
        BOXD_API_KEY=...
        BOXD_REGION=nyc        （可选）
    """

    @pytest.fixture(scope="class")
    def sandbox(self):
        patched_getaddrinfo, socket.getaddrinfo = socket.getaddrinfo, _REAL_GETADDRINFO
        try:
            backend = _live_backend()
            started = time.monotonic()
            backend.ensure_ready()
            print(f"\nboxd machine {backend.id} ready in {time.monotonic() - started:.2f}s")
            yield backend
            backend.close()
        finally:
            socket.getaddrinfo = patched_getaddrinfo

    def test_machine_is_isolated_with_lifetime(self, sandbox):
        machine = sandbox._get_client().machines.get(sandbox.id, region=sandbox._region)
        assert machine.networking.isolated is True
        assert machine.idle.destroy_after == 1800
        assert machine.idle.suspend_after == 0

    def test_execute_python_and_exit_code(self, sandbox):
        result = sandbox.execute("python3 -c 'print(1 + 2 + 3)'")
        assert result.exit_code == 0
        assert result.output.strip() == "6"
        assert sandbox.execute("exit 7").exit_code == 7

    def test_execute_runs_bash(self, sandbox):
        result = sandbox.execute("[[ 1 == 1 ]] && echo bash-ok")
        assert result.exit_code == 0
        assert "bash-ok" in result.output

    def test_execute_separates_stderr(self, sandbox):
        result = sandbox.execute("echo out; echo err >&2")
        assert result.output == "out\n\n[stderr] err"

    def test_execute_timeout(self, sandbox):
        started = time.monotonic()
        result = sandbox.execute("sleep 30", timeout=3)
        assert result.exit_code == 124
        assert time.monotonic() - started < 20
        assert "sleep 30" not in sandbox.execute("ps -eo args").output

    def test_workspace_artifact_dir_is_writable(self, sandbox):
        result = sandbox.execute("mkdir -p /workspace/artifacts/t && touch /workspace/artifacts/t/a && echo ok")
        assert result.exit_code == 0
        assert "ok" in result.output

    def test_upload_download_5mib_round_trip(self, sandbox):
        payload = os.urandom(5 * 1024 * 1024)
        upload = sandbox.upload_files([("/workspace/e2e/blob.bin", payload)])
        assert upload[0].error is None
        download = sandbox.download_files(["/workspace/e2e/blob.bin"])
        assert download[0].error is None
        assert hashlib.sha256(download[0].content).hexdigest() == hashlib.sha256(payload).hexdigest()
        remote = sandbox.execute("sha256sum /workspace/e2e/blob.bin")
        assert hashlib.sha256(payload).hexdigest() in remote.output

    def test_download_missing_file(self, sandbox):
        assert sandbox.download_files(["/workspace/missing.txt"])[0].error == "file_not_found"

    def test_deepagents_file_tools(self, sandbox):
        pytest.importorskip("deepagents")
        write = sandbox.write("/workspace/e2e/notes.md", "hello\nworld\n")
        assert write.error is None
        edit = sandbox.edit("/workspace/e2e/notes.md", "world", "boxd")
        assert edit.error is None
        assert "boxd" in sandbox.execute("cat /workspace/e2e/notes.md").output
        assert any(entry["path"].endswith("notes.md") for entry in sandbox.ls("/workspace/e2e").entries)

    def test_state_survives_between_calls(self, sandbox):
        sandbox.execute("nohup sleep 300 >/dev/null 2>&1 &")
        assert "sleep 300" in sandbox.execute("ps -eo args").output

    def test_restarts_stopped_machine(self, sandbox):
        client = sandbox._get_client()
        client.machines.stop(sandbox.id, region=sandbox._region)
        for _ in range(60):
            if str(client.machines.get(sandbox.id, region=sandbox._region).status) == "stopped":
                break
            time.sleep(1)
        result = sandbox.execute("echo back")
        assert result.exit_code == 0
        assert "back" in result.output


@pytest.mark.integration
def test_boxd_close_deletes_machine(real_dns):
    from boxd import Boxd

    backend = _live_backend()
    try:
        backend.ensure_ready()
        machine_id = backend.id
        checker = Boxd(api_key=os.environ["BOXD_API_KEY"], region=backend._region)
        assert checker.machines.get(machine_id, region=backend._region).id == machine_id
    finally:
        backend.close()
    with pytest.raises(NotFoundError):
        checker.machines.get(machine_id, region=backend._region)
    print(f"\nboxd machine {machine_id} deleted by close()")


@pytest.mark.integration
def test_boxd_sandbox_timeout_is_a_lifetime(real_dns):
    """SANDBOX_TIMEOUT_SECONDS 是机器的总存活时间：即使一直有命令在执行，到时也会被删除。"""
    from boxd import Boxd

    backend = _live_backend(sandbox_timeout=60)
    try:
        backend.ensure_ready()
        machine_id = backend.id
        checker = Boxd(api_key=os.environ["BOXD_API_KEY"], region=backend._region)
        started = time.monotonic()
        while time.monotonic() - started < 150:
            try:
                checker.machines.get(machine_id, region=backend._region)
            except NotFoundError:
                break
            backend.execute("true", timeout=10)
            time.sleep(10)
        with pytest.raises(NotFoundError):
            checker.machines.get(machine_id, region=backend._region)
        print(f"\nboxd machine {machine_id} removed after {time.monotonic() - started:.0f}s while busy")
    finally:
        backend.close()


@pytest.mark.integration
def test_boxd_wrong_api_key_reports_error(real_dns):
    if os.environ.get("BOXD_E2E") != "1":
        pytest.skip("设置 BOXD_E2E=1 后才运行 boxd 集成测试")
    backend = BoxdSandboxBackend(api_key="invalid-key-for-openagent-test", region=os.environ.get("BOXD_REGION"))
    result = backend.execute("echo hi")
    assert result.exit_code == 1
    assert "AuthenticationError" in result.output
