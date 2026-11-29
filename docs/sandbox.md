# Deep thinking sandbox

Deep thinking tasks and Skills can run code in a remote sandbox. The deep thinking agent uses it through a `deepagents` sandbox backend: it runs shell commands there, reads and writes files, and collects the files it writes to the artifact directory. `SkillSandboxExecutor` uploads a Skill bundle to the same kind of sandbox and runs it there.

`SANDBOX_PROVIDER` in `api/.env` chooses the backend:

| `SANDBOX_PROVIDER` | Backend | Required settings | Source |
| --- | --- | --- | --- |
| `baidu_cfc` (default) | Baidu CFC code sandbox, E2B protocol | `E2B_API_KEY`, `E2B_DOMAIN` | `api/internal/core/agent/backends/baidu_cfc_sandbox_backend.py` |
| `boxd` | boxd cloud VM | `BOXD_API_KEY` | `api/internal/core/agent/backends/boxd_sandbox_backend.py` |

When the selected backend has no credentials, deep thinking runs without a sandbox and Skills run locally, the same as before. An unknown `SANDBOX_PROVIDER` value is logged as an error that lists the supported values, and the sandbox stays off. `create_sandbox_backend()` and `is_sandbox_configured()` in `api/internal/core/agent/backends/__init__.py` hold the selection logic.

`SANDBOX_TIMEOUT_SECONDS` and `SANDBOX_EXECUTE_TIMEOUT_SECONDS` apply to both backends. `SANDBOX_PROFILE`, `SANDBOX_TEMPLATE_ALIAS` and `SANDBOX_FALLBACK_TEMPLATE_ALIAS` apply to Baidu CFC only.

## boxd

[boxd](https://boxd.sh?ref=openagent) runs each sandbox as its own Ubuntu 24.04 VM with Python 3, `pip`, `uv`, Node.js and `git` installed. Create an API key with `boxd auth keys create openagent` or in the [boxd console](https://app.boxd.sh?ref=openagent), then set:

```bash
SANDBOX_PROVIDER=boxd
BOXD_API_KEY=your-boxd-api-key
# Optional
BOXD_ORG=
BOXD_REGION=fra
BOXD_SANDBOX_SNAPSHOT=
BOXD_SANDBOX_NAME_PREFIX=openagent-sandbox
```

| Variable | Default | Meaning |
| --- | --- | --- |
| `BOXD_API_KEY` | none | API key. Without it the boxd backend counts as not configured. |
| `BOXD_ORG` | the key's org | Organization the sandbox machines belong to. |
| `BOXD_REGION` | the account default | `fra` or `nyc`. |
| `BOXD_SANDBOX_SNAPSHOT` | none | Create each sandbox from this snapshot, for example one with your Python packages installed. |
| `BOXD_SANDBOX_NAME_PREFIX` | `openagent-sandbox` | Machine names are `<prefix>-<8 random hex>`. |

What the backend does:

- Creates one machine per deep thinking run or Skill execution, when the sandbox is first used. The machine is created with `isolated=True`: it has no private network peers and no credentials inside it. Auto-suspend is off so long commands keep running.
- Prepares `/workspace`, so artifacts land in `/workspace/artifacts/<task_id>` as with the other backends.
- Runs each command with `bash -lc` as the `boxd` user (passwordless `sudo` is available). The exit code is the command's own. stderr lines are prefixed with `[stderr]`. Output over 100,000 characters is truncated. A command that runs past its timeout is stopped and returns exit code 124.
- Uploads create missing parent directories. Downloads are byte exact. Missing files, directories and permission errors map to the `deepagents` error codes `file_not_found`, `is_directory` and `permission_denied`.
- If the machine was stopped, starts it and runs the command once more. Other errors are returned as they are, so a command never runs twice.
- Deletes the machine on `close()`. The deep thinking agent and the Skill executor call it when they finish, fail or are cancelled. After `close()` the backend does not create a new machine.
- Sets `SANDBOX_TIMEOUT_SECONDS` as the machine's auto-destroy timeout. It counts from the start, busy or not, so boxd removes a machine that was never closed, for example after a worker crash. Keep it above your longest run.

## Tests

```bash
cd api
pytest test/internal/core/agent/test_boxd_sandbox_backend.py -m "not integration"

# Live tests: create real boxd machines and delete them again
BOXD_E2E=1 BOXD_API_KEY=your-boxd-api-key BOXD_REGION=fra \
  pytest test/internal/core/agent/test_boxd_sandbox_backend.py -m integration -v
```

See the [Chinese sandbox guide](sandbox.zh-CN.md).
