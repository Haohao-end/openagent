# EveryInfra 内置工具与可选 MCP 配置指南

EveryInfra 是 OpenAgent 的**可选**内置工具提供商，提供统一的 **176 个公开数据平台 / 1,826 项结构化能力**（截至 2026-12-28：`Data APIs 156/1,757` + `SEO / GEO 20/69`，实时数量以 `everyinfra_catalog` 为准）以及 **17 项 AI 搜索工具**（`web`、`news`、`deep`、`read`、`map`、`crawl`、`scholar`、`shopping`、`forum`、`places` 等）。

- **零新增依赖**：复用 OpenAgent 现有的 `safe_http_client`（SSRF 防护）与 LangChain `StructuredTool` 架构。
- **完全可选**：不配置 `EVERYINFRA_API_KEY` 不会影响服务启动或任何已有工具。
- **按量 USD 计费**：数据 API 低至 `$0.56 / 1,000` 次、AI 搜索低至 `$0.69 / 1,000` 次，**同步调用失败不收费**。
- **官方文档与 MCP 说明**：[EveryInfra API 文档](https://everyinfra.com/en/docs?ref=d1-openagent-b1) · [EveryInfra Remote MCP 说明](https://everyinfra.com/en/mcp-server?ref=d1-openagent-b1)

## 1. 配置 `EVERYINFRA_API_KEY`

在 `api/.env` 中添加密钥（切勿将真实密钥提交至仓库）：

```env
EVERYINFRA_API_KEY=your-everyinfra-api-key
# 可选覆盖（默认 https://api.everyinfra.com）
# EVERYINFRA_API_BASE=https://api.everyinfra.com
```

修改 `api/.env` 后重启 OpenAgent API 服务即可生效。

## 2. 内置工具清单

源码位于 `api/internal/core/tools/builtin_tools/providers/everyinfra/`：

| 工具名 | 接口路径 | 鉴权 | 用途 |
| --- | --- | --- | --- |
| `everyinfra_search` | `POST /api/v1/search` | `EVERYINFRA_API_KEY` | 调用 17 项 AI 搜索与网页提取工具（`web`/`news`/`deep`/`read`/`map`/`crawl`/`scholar`/`shopping` 等）。 |
| `everyinfra_social_data` | `POST /api/v1/social` | `EVERYINFRA_API_KEY` | 调用 176 平台 / 1,826 项公开数据能力（截至 2026-12-28；社媒、电商、按平台垂直视频字幕、SEO / GEO），自动附带 `Idempotency-Key`。 |
| `everyinfra_catalog` | `GET /api/v1/social/catalog?compact=1` | 可选 | 只读查询实时能力目录，按关键词或分类查找准确的 `platform` 与 `action`。 |

## 3. 使用示例

### 示例一：网页搜索与正文读取

1. 在应用或工作流节点中勾选 `everyinfra_search`。
2. 提问示例：
   - *“使用 `everyinfra_search`（`tool="web"`）检索最新的 Python 异步 HTTP 基准测试。”*
   - *“使用 `everyinfra_search`（`tool="read"`，`query="https://everyinfra.com/en/docs"`）总结文档要点。”*

### 示例二：先查目录再调公开平台数据

1. 勾选 `everyinfra_catalog` 与 `everyinfra_social_data`。
2. 调用 `everyinfra_catalog`（`keyword="youtube"`）确认可用动作（例如 `youtube` + `transcript`）。
3. 调用 `everyinfra_social_data`：
   - `platform`: `youtube`
   - `action`: `transcript`
   - `params_json`: `{"video_id": "dQw4w9WgXcQ"}`

## 4. 备选方案：通过现有 MCP Provider 接入

如需直接复用 OpenAgent 的 MCP 能力，可按以下字段配置 Streamable HTTP 端点 `https://api.everyinfra.com/mcp`：

```json
{
  "name": "everyinfra",
  "label": "EveryInfra MCP",
  "description": "统一 MCP 服务，覆盖 176 个公开数据平台（截至 2026-12-28 共 1,826 项能力）与 17 项 AI 搜索工具。",
  "category": "search",
  "transport": "streamable_http",
  "url": "https://api.everyinfra.com/mcp",
  "headers": [
    { "key": "Authorization", "value": "Bearer YOUR_EVERYINFRA_API_KEY" }
  ],
  "timeout_seconds": 30
}
```

英文版见 [EveryInfra Built-In Provider & MCP Setup](everyinfra.md)。
