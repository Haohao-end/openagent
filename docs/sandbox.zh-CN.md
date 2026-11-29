# 深度思考沙箱

深度思考任务和 Skill 可以在远程沙箱中运行代码。深度思考 Agent 通过 `deepagents` 沙箱后端使用它：在沙箱里执行 shell 命令、读写文件，并收集写入产物目录的文件。`SkillSandboxExecutor` 把 Skill 包上传到同类沙箱并在其中运行。

`api/.env` 中的 `SANDBOX_PROVIDER` 用于选择后端：

| `SANDBOX_PROVIDER` | 后端 | 必填配置 | 源码 |
| --- | --- | --- | --- |
| `baidu_cfc`（默认） | 百度 CFC 代码沙箱，E2B 协议 | `E2B_API_KEY`、`E2B_DOMAIN` | `api/internal/core/agent/backends/baidu_cfc_sandbox_backend.py` |
| `boxd` | boxd 云端虚拟机 | `BOXD_API_KEY` | `api/internal/core/agent/backends/boxd_sandbox_backend.py` |

所选后端缺少凭证时，深度思考不使用沙箱，Skill 在本地执行，与之前的行为一致。`SANDBOX_PROVIDER` 为不支持的值时会记录错误日志并列出可选值，沙箱保持关闭。选择逻辑位于 `api/internal/core/agent/backends/__init__.py` 中的 `create_sandbox_backend()` 和 `is_sandbox_configured()`。

`SANDBOX_TIMEOUT_SECONDS` 与 `SANDBOX_EXECUTE_TIMEOUT_SECONDS` 对两个后端都生效。`SANDBOX_PROFILE`、`SANDBOX_TEMPLATE_ALIAS` 和 `SANDBOX_FALLBACK_TEMPLATE_ALIAS` 只对百度 CFC 生效。

## boxd

[boxd](https://boxd.sh?ref=openagent) 为每个沙箱创建一台独立的 Ubuntu 24.04 虚拟机，预装 Python 3、`pip`、`uv`、Node.js 和 `git`。用 `boxd auth keys create openagent` 或在 [boxd 控制台](https://app.boxd.sh?ref=openagent) 创建 API Key，然后配置：

```bash
SANDBOX_PROVIDER=boxd
BOXD_API_KEY=your-boxd-api-key
# 可选
BOXD_ORG=
BOXD_REGION=fra
BOXD_SANDBOX_SNAPSHOT=
BOXD_SANDBOX_NAME_PREFIX=openagent-sandbox
```

| 变量 | 默认值 | 含义 |
| --- | --- | --- |
| `BOXD_API_KEY` | 无 | API Key。未设置时 boxd 后端视为未配置。 |
| `BOXD_ORG` | API Key 所在组织 | 沙箱机器所属的组织。 |
| `BOXD_REGION` | 账号默认区域 | `fra` 或 `nyc`。 |
| `BOXD_SANDBOX_SNAPSHOT` | 无 | 从该快照创建沙箱，例如预装了所需 Python 包的快照。 |
| `BOXD_SANDBOX_NAME_PREFIX` | `openagent-sandbox` | 机器名为 `<前缀>-<8 位随机十六进制>`。 |

后端的行为：

- 每次深度思考运行或 Skill 执行创建一台机器，在首次使用沙箱时创建。机器以 `isolated=True` 创建：没有内网对端，机器内没有任何凭证。自动待机关闭，长时间命令不会被中断。
- 准备 `/workspace` 目录，产物与其它后端一样写入 `/workspace/artifacts/<task_id>`。
- 每条命令以 `boxd` 用户通过 `bash -lc` 执行（可免密使用 `sudo`）。退出码为命令本身的退出码，stderr 每行带 `[stderr]` 前缀，超过 100,000 个字符的输出会被截断。超过超时时间的命令会被终止并返回退出码 124。
- 上传时自动创建缺失的父目录，下载按字节一致。文件不存在、目标是目录、权限不足分别映射为 `deepagents` 的错误码 `file_not_found`、`is_directory`、`permission_denied`。
- 机器处于停止状态时先启动，再执行一次命令。其它错误直接返回，命令不会被执行两次。
- `close()` 时删除机器。深度思考 Agent 和 Skill 执行器在结束、失败或被取消时都会调用它。`close()` 之后后端不会再创建新机器。
- `SANDBOX_TIMEOUT_SECONDS` 会设置为机器的自动销毁时间。它从机器启动开始计时，与是否繁忙无关，未被关闭的机器（例如 worker 崩溃后）会由 boxd 删除。请设置为大于最长一次运行的时间。

## 测试

```bash
cd api
pytest test/internal/core/agent/test_boxd_sandbox_backend.py -m "not integration"

# 集成测试：在 boxd 上创建真实机器并在结束后删除
BOXD_E2E=1 BOXD_API_KEY=your-boxd-api-key BOXD_REGION=fra \
  pytest test/internal/core/agent/test_boxd_sandbox_backend.py -m integration -v
```

英文版本见 [Sandbox guide](sandbox.md)。
