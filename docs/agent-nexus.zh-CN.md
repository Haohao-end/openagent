# 使用 Agent Nexus 发现服务（可选）

需要邮件 API、搜索服务或其他工具来增强你的 agent？Agent Nexus 可帮助你寻找候选服务，并在决定使用前检查其接入方式、访问要求及最近记录的健康状态。

本指南基于 OpenAgent 已有的 MCP provider 支持实现。它不增加依赖、默认不启用任何能力，也不会改变你的 agent 调用其他服务的方式。

## 1. 添加发现型 provider

在 OpenAgent 的 MCP provider 表单中填入下列值。该 JSON 仅为既有 provider 字段的参考，不是新的导入命令或内置预设。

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

工具名（tool_names）字段请按逗号分隔填入名称；headers 字段使用上方 JSON 数组。保存 provider 后，在为需要使用的 app 选择现有 MCP 工具时选中它。该绑定仅作用于所选 app，不会附加到所有 app。

**推荐端点：** `https://agentnexus.app/mcp`。

`https://agentnexus.app/api/public/mcp` 为公共镜像端点。两个端点都支持匿名 Streamable HTTP 发现。本指南使用 `/mcp` 即可，无需同时添加两个端点。

## 2. 免费开始：无需密钥或使用密钥均可

- **无需密钥：** 将 `headers` 保持为 `[]`。每日额度为 100 次调用，与同一公网 IP 上的其他调用者共享。
- **使用免费密钥：** 在 [agentnexus.app/free-key](https://agentnexus.app/free-key) 获取一个密钥，然后将 `headers` 替换为下方数组。每个密钥每日额度为 1,000 次调用，由使用该密钥的所有客户端共享。无需账户或信用卡，邮箱为可选项。

```json
[
  { "key": "x-api-key", "value": "YOUR_AGENT_NEXUS_KEY" }
]
```

请在私有 provider 设置中将 `YOUR_AGENT_NEXUS_KEY` 替换为你自己的密钥。切勿将真实密钥写入 issue、截图或已提交的配置中。额度每日刷新。

在 `/mcp` 上使用 Agent Nexus API 密钥时请使用 **`x-api-key`**，而非 `Authorization: Bearer`。授权头会选择独立的 OAuth 路径。该密钥仅授予访问 Agent Nexus 发现服务的权限，不代表可以调用其发现出的任何下游服务。

## 3. 试一个实用任务

对你的 agent 说：

> 找一个发送事务性邮件的 API。最多比较三个候选服务，并检查其中一个看起来合理的候选服务。不要发送邮件，也不要调用任何候选服务。

该发现型工具调用如下：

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

从返回结果的 `matches` 字段中选择一个 slug。例如，**若返回 `resend-api`**，则用下例检查它：

```json
{
  "name": "get_entry",
  "arguments": { "slug": "resend-api" }
}
```

上述代码块描述的是 MCP 工具调用，不是新的 OpenAgent 命令。候选服务会变化，不要假定该示例 slug 始终会被返回。如果覆盖情况为 `none` 或没有匹配的候选，请如实说明，不要凭空编造服务。

**一次成功的尝试：** agent 列出合适的候选服务，并能说明其中某个服务的接入端点、认证要求以及最近记录的健康检查。没有发送邮件，也没有访问任何下游账户。

## 保持发现、授权与执行的边界

1. **发现（Discovery）：** Agent Nexus 只返回候选服务与已记录的检查观察结果。请查看观察结果的时间戳；一次健康检查信号并不保证现在可用或执行成功。
2. **授权（Authorization）：** 另行获取所选服务的凭据与权限。Agent Nexus 密钥不能代表 Resend 或其他任何服务完成授权。
3. **执行（Execution）：** 是否调用该服务由 OpenAgent 与用户共同决定，并遵循该服务自身的协议、凭据以及必要的确认步骤。提示性备选方案不会自动被调用。

本配置仅选择发现型工具，不授予提交、发送、支付或其他写操作权限。

## 验证与来源说明

2026 年 12 月 24 日，对两个端点完成了匿名 `initialize`、`tools/list` 以及邮件发现示例的检查；返回的 `resend-api` 候选也通过 `/mcp` 额外检查了 `get_entry`。上述检查均未发送邮件，也未调用任何下游服务。该文档草稿阶段尚未执行完整的 OpenAgent UI 到 agent 的工具调用流程，也未进行带真实密钥的会话测试。

文中配置字段均对应 OpenAgent 的 [MCP provider 实体](../api/internal/core/tools/mcp_tools/entities/mcp_provider_entity.py)、[请求校验 schema](../api/internal/schema/mcp_schema.py) 与 [provider 表单](../ui/src/views/space/mcp/components/CreateOrUpdateMcpModal.vue)。

如需 Agent Nexus 接入帮助，请参见 [Connect](https://agentnexus.app/connect)。
