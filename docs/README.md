# Documentation

This directory contains source-grounded documentation for OpenAgent.

## Guides

- [API Keys](api-keys.md) — supported scope, expiration, last-use metadata, and one-time secret handling.
- [Live execution traces](trace.md) — event lifecycle, timeline behavior, and why traces are not restored from chat history.
- [Architecture guide](architecture.md) — component map, repository source locations, representative request paths, and local development boundaries.
- [Editable architecture diagrams](architecture.drawio) — system overview, API, frontend, Agent execution, workflow execution, and Compose infrastructure views.
- [中文架构说明](architecture.zh-CN.md) — Chinese version of the same guide.
- [中文文档索引](README.zh-CN.md) — documentation index in Chinese.
- [Deep thinking sandbox](sandbox.md) — choosing the sandbox backend with `SANDBOX_PROVIDER` (Baidu CFC or boxd) and its settings.
- [Find services with Agent Nexus (optional)](agent-nexus.md): a three-step discovery setup using the existing MCP provider support, with free access and no new dependencies.
- [EveryInfra built-in provider & MCP setup (optional)](everyinfra.md) — optional provider using `EVERYINFRA_API_KEY` for 176 public data platforms (1,826 capabilities as of 2026-12-28) and 17 AI search tools, with zero new dependencies.
- [FetchGrid built-in Instagram & social ads provider (optional)](fetchgrid.md) — optional provider using `FETCHGRID_API_KEY` for public Instagram Reels save counts, verified account country, creator emails, LinkedIn, and Meta Ad Library, with zero new dependencies.

## Documentation maintenance

- Keep English and Chinese guides aligned when source structure or development commands change.
- Link to repository paths that exist on the current default branch.
- Distinguish current code behavior from proposed or future capabilities.
- Prefer focused regression tests and the infrastructure-only Docker workflow for local development; do not imply that the full application containers must be built for every change.

See the [repository README](../README.md), [Chinese README](./zh-CN/README.md), and [Docker setup](../docker/README.md) for project overview and environment setup.
