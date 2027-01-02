# 文档索引

本目录存放基于 OpenAgent 当前源码的项目文档。

## 文档指南

- [API Key](api-keys.zh-CN.md)：当前支持的权限范围、失效时间、最后使用时间和密钥明文展示规则。
- [实时执行 Trace](trace.zh-CN.md)：事件生命周期、时间线行为，以及 Trace 不会从聊天历史恢复的原因。
- [架构说明](architecture.zh-CN.md)：组件关系、源码目录、典型请求链路和本地开发边界。
- [可编辑架构图](architecture.drawio)：包含系统概览、API、前端、Agent 执行、工作流执行和 Compose 基础设施视图。
- [English architecture guide](architecture.md)：对应的英文版本。
- [English documentation index](README.md)：英文文档索引。
- [深度思考沙箱](sandbox.zh-CN.md)：通过 `SANDBOX_PROVIDER` 选择沙箱后端（百度 CFC 或 boxd）及相关配置。
- [使用 Agent Nexus 发现服务（可选）](agent-nexus.zh-CN.md)：利用现有 MCP provider 支持，三步完成可选的服务发现设置，免费可用且无需新增依赖。
- [EveryInfra 内置工具与可选 MCP 配置指南](everyinfra.zh-CN.md)：使用 `EVERYINFRA_API_KEY` 接入 176 平台 / 1,826 公开数据能力（截至 2026-12-28）与 17 项 AI 搜索工具，零新增依赖。
- [FetchGrid 内置 Instagram 与广告情报工具配置（可选）](fetchgrid.zh-CN.md) — 通过 `FETCHGRID_API_KEY` 按需接入公开 Instagram 达人邮箱、Reels 收藏数、账号国家核验、LinkedIn 与 Meta 广告库，零新增依赖。

## 文档维护约定

- 当源码结构或开发命令发生变化时，同步维护中英文文档。
- 链接必须指向当前默认分支中实际存在的仓库路径。
- 明确区分当前代码已有行为与规划中的未来能力。
- 本地开发优先运行针对性回归测试，并仅启动必要的 Docker 基础设施；不要暗示每次修改都必须构建完整应用容器。

项目概览和环境配置参见[英文 README](../README.md)、[中文 README](../README_ZH.md)及 [Docker 配置说明](../docker/README.md)。
