# Find services with Agent Nexus (optional)

Need an email API, a search service, or another tool for your agent? Agent Nexus helps you find candidates and inspect their endpoints, access requirements, and latest recorded health checks before you choose what to use.

This guide uses OpenAgent's existing MCP provider support. It adds no dependency, enables nothing by default, and does not change how your agent calls other services.

## 1. Add a discovery provider

In OpenAgent's MCP provider form, enter the values below. This JSON is a reference for the existing provider fields, not a new import command or a built-in preset.

```json
{
  "name": "agent-nexus",
  "label": "Agent Nexus",
  "description": "Find APIs, MCP servers and CLIs for a task, then inspect their access requirements and recorded health. Discovery only; does not execute the selected service.",
  "category": "other",
  "transport": "streamable_http",
  "url": "https://agentnexus.app/mcp",
  "headers": [],
  "tool_names": ["discover_capabilities", "get_entry", "list_entries", "list_categories"],
  "timeout_seconds": 30
}
```

For the tool-name field, enter the names separated by commas. For headers, use the JSON array shown above. Save the provider, then select it through OpenAgent's existing MCP tool selection for the app you want to use it in. This does not attach it to every app.

**Recommended endpoint:** `https://agentnexus.app/mcp`.

`https://agentnexus.app/api/public/mcp` is the public mirror. Both support anonymous discovery over Streamable HTTP. Use `/mcp` for this guide; you do not need to add both.

## 2. Start free, with or without a key

- **Without a key:** leave `headers` as `[]`. The allowance is 100 calls per day, shared by callers on the same public IP address.
- **With a free key:** get one at [agentnexus.app/free-key](https://agentnexus.app/free-key), then replace `headers` with the array below. The allowance is 1,000 calls per day per key, shared across clients using that key. No account or card is required; email is optional.

```json
[
  { "key": "x-api-key", "value": "YOUR_AGENT_NEXUS_KEY" }
]
```

Replace `YOUR_AGENT_NEXUS_KEY` with your own key in your private provider settings. Never put a real key in an issue, screenshot, or committed configuration. Allowances refresh daily (see the quota page on the Agent Nexus dashboard for current usage).

Use **`x-api-key`**, not `Authorization: Bearer`, for an Agent Nexus API key on `/mcp`. An Authorization header selects the separate OAuth path. This key grants access to Agent Nexus discovery, not to the services it finds.

## 3. Try one useful task

Ask your agent:

> Find an API for sending transactional emails. Compare up to three candidates and inspect one promising service. Do not send an email or call any candidate service.

The discovery tool call is:

```json
{
  "name": "discover_capabilities",
  "arguments": {
    "need": "send transactional emails",
    "category": "api",
    "limit": 3
  }
}
```

Read `matches` from the result and choose a returned slug. For example, **if `resend-api` is returned**, inspect it with:

```json
{
  "name": "get_entry",
  "arguments": { "slug": "resend-api" }
}
```

These blocks describe MCP tool calls, not a new OpenAgent command. Candidates can change; do not assume this example slug will always be returned. If coverage is `none` or no match fits, explain that rather than inventing a service.

**A successful first try:** your agent lists suitable candidates and can explain one service's endpoint, authentication requirements, and latest recorded health check. No email has been sent and no downstream account has been accessed.

## Keep discovery, authorization, and execution separate

1. **Discovery:** Agent Nexus returns candidates and recorded observations. Check the observation timestamp; a health signal is not a guarantee of availability or successful execution now.
2. **Authorization:** obtain the selected provider's credentials and permissions separately. An Agent Nexus key does not authorize Resend or any other provider.
3. **Execution:** OpenAgent and the user decide whether to call that provider, using its own contract, credentials, and any required confirmation. Advisory alternatives are not called automatically.

This setup selects discovery tools only. It does not grant submission, sending, payment, or other write permissions.

## Validation and source references

On 24 December 2026, anonymous `initialize`, `tools/list`, and the email discovery example were checked on both endpoints. `get_entry` for a returned `resend-api` candidate was also checked on `/mcp`. These checks did not send email or call a downstream provider. The full OpenAgent UI-to-agent flow and a real keyed session have not been exercised for this documentation draft.

The configuration fields are grounded in OpenAgent's [MCP provider entity](../api/internal/core/tools/mcp_tools/entities/mcp_provider_entity.py), [request validation](../api/internal/schema/mcp_schema.py), and [provider form](../ui/src/views/space/mcp/components/CreateOrUpdateMcpModal.vue).

For Agent Nexus setup help, see [Connect](https://agentnexus.app/connect).
