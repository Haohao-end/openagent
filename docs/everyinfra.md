# EveryInfra Built-In Provider & MCP Setup (Optional)

EveryInfra is an **optional** built-in tool provider for OpenAgent giving agents unified access to **176 platforms / 1,826 structured public data capabilities** (`Data APIs 156 / 1,757` + `SEO / GEO 20 / 69`, as of 2026-12-28; query `everyinfra_catalog` for live counts) and **17 AI search tools** (`web`, `news`, `deep`, `read`, `map`, `crawl`, `scholar`, `shopping`, `forum`, `places`, and more).

- **Zero new dependencies**: uses OpenAgent's existing `safe_http_client` (SSRF-protected) and LangChain `StructuredTool` architecture.
- **Entirely optional**: leaving `EVERYINFRA_API_KEY` unset has zero impact on startup or any existing provider.
- **Pay-as-you-go USD**: data APIs from `$0.56 / 1,000` calls, AI search from `$0.69 / 1,000` calls; **failed synchronous calls are not charged**.
- **Documentation & MCP reference**: [EveryInfra Docs](https://everyinfra.com/en/docs?ref=d1-openagent-b1) · [EveryInfra Remote MCP Server](https://everyinfra.com/en/mcp-server?ref=d1-openagent-b1)

## 1. Configure `EVERYINFRA_API_KEY`

Add your key to `api/.env` (never commit real keys to git):

```env
EVERYINFRA_API_KEY=your-everyinfra-api-key
# Optional override (defaults to https://api.everyinfra.com)
# EVERYINFRA_API_BASE=https://api.everyinfra.com
```

Restart the OpenAgent API server after updating `api/.env`.

## 2. Included Built-In Tools

All three tools live under `api/internal/core/tools/builtin_tools/providers/everyinfra/`:

| Tool | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `everyinfra_search` | `POST /api/v1/search` | `EVERYINFRA_API_KEY` | Run any of the 17 AI search & web reading tools (`web`, `news`, `deep`, `read`, `map`, `crawl`, `scholar`, `shopping`, `forum`, `places`, etc.). |
| `everyinfra_social_data` | `POST /api/v1/social` | `EVERYINFRA_API_KEY` | Query structured public data across 176 platforms / 1,826 capabilities as of 2026-12-28 (social, e-commerce, per-platform vertical video transcripts, and SEO / GEO). Sends an `Idempotency-Key` header per call. |
| `everyinfra_catalog` | `GET /api/v1/social/catalog?compact=1` | Optional | Read-only discovery of live platform slugs and actions by `keyword` or `category` before invoking `everyinfra_social_data`. |

## 3. Usage Examples

### Example A: Web search and page reading

1. Enable `everyinfra_search` on an OpenAgent app or workflow node.
2. Prompt your agent:
   - *"Use `everyinfra_search` with `tool="web"` to find recent Python async HTTP benchmarks."*
   - *"Use `everyinfra_search` with `tool="read"` and `query="https://everyinfra.com/en/docs"` to summarize the page."*

### Example B: Discover a platform action, then fetch structured public data

1. Enable `everyinfra_catalog` and `everyinfra_social_data`.
2. Call `everyinfra_catalog` with `keyword="youtube"` to confirm live actions (for example, `youtube` + `transcript`).
3. Call `everyinfra_social_data` with:
   - `platform`: `youtube`
   - `action`: `transcript`
   - `params_json`: `{"video_id": "dQw4w9WgXcQ"}`

## 4. Alternative: Optional Remote MCP Setup

If you prefer connecting via OpenAgent's existing MCP provider support instead of built-in tools, configure Streamable HTTP against `https://api.everyinfra.com/mcp`:

```json
{
  "name": "everyinfra",
  "label": "EveryInfra MCP",
  "description": "Unified MCP server for 176 public data platforms (1,826 capabilities as of 2026-12-28) and 17 AI search tools.",
  "category": "search",
  "transport": "streamable_http",
  "url": "https://api.everyinfra.com/mcp",
  "headers": [
    { "key": "Authorization", "value": "Bearer YOUR_EVERYINFRA_API_KEY" }
  ],
  "timeout_seconds": 30
}
```

See the [Chinese guide](everyinfra.zh-CN.md) for the same setup in Chinese.
