<a id="readme-top"></a>

<div align="center">
  <img src="https://github.com/user-attachments/assets/15024f52-cb4d-4222-bd8e-b7aa385a6f3e" alt="OpenAgent Logo" width="360" />

  <p align="center">
    一个面向 AI 应用构建、编排、发布与运营的端到端 Agent 平台。
    <br />
    基于 Flask + LangChain/LangGraph 的后端，配合 Vue 3 工作台、可视化工作流、数据集、工具与 OpenAPI 交付能力。
  </p>

  <p align="center">
    <strong>本项目由 <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent">Atlas Cloud</a>、<a href="https://everyinfra.com/?ref=openagent">EveryInfra</a>、<a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">Boxd</a> 与 Bloome 赞助</strong>
  </p>

  <p align="center">
    <a href="https://openllm.cloud">访问官网</a>
    ·
    <a href="https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417">API 文档</a>
  </p>

  <p align="center">
    <a href="../../README.md">English</a> · <strong>简体中文</strong> · <a href="../zh-TW/README.md">繁體中文</a> · <a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../ja-JP/README.md">日本語</a> · <a href="../de-DE/README.md">Deutsch</a> · <a href="../ko-KR/README.md">한국어</a>
  </p>

  <p align="center">
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/python-3.11+-3776AB?logo=python&logoColor=white" alt="Python 3.11+" />
    <img src="https://img.shields.io/badge/flask-3.x-000000?logo=flask&logoColor=white" alt="Flask" />
    <img src="https://img.shields.io/badge/vue-3-4FC08D?logo=vue.js&logoColor=white" alt="Vue 3" />
    <img src="https://img.shields.io/badge/docker-compose-2496ED?logo=docker&logoColor=white" alt="Docker Compose" />
    <img src="https://img.shields.io/badge/weaviate-vector%20db-00C6A7" alt="Weaviate" />
  </p>
</div>

## 目录

- [项目简介](#项目简介)
- [架构图](#架构图)
- [技术栈](#技术栈)
- [赞助商](#赞助商)
- [快速开始](#快速开始)
- [功能展示](#功能展示)
- [测试](#测试)
- [联系方式](#联系方式)
- [鸣谢](#鸣谢)

## 项目简介

<img  alt="OpenAgent Product Overview" src="https://github.com/user-attachments/assets/0f8f7517-1622-46ea-9554-fb13af4841a1" />

OpenAgent 不是单一的聊天 Demo，而是一个面向团队和产品化场景的全栈 AI Agent 平台。当前仓库同时包含 Flask 后端、Celery 后台任务、Vue 3 前端工作台、可视化工作流编排、数据集与文档管理、公共应用发布，以及基于 OpenAPI 的对外调用能力。

当前代码库已经覆盖这些核心能力：

- 首页助手可以通过 A2A 将用户问题路由到应用广场中已发布的公共 Agent，也可以把自然语言需求转成新的 AI Agent / 应用创建流程。
- 在独立工作台中创建和管理 AI 应用，支持草稿、发布、分析、版本对比和提示词对比。
- 开启深度思考（Deep Research）后，应用可以拆解复杂任务并调度已绑定的能力完成多步骤处理，适合需要深入推理和实际产出的场景。
- 通过可视化节点编排工作流，节点涵盖 LLM、工具调用、知识库检索、代码执行、HTTP 请求、条件分支、文本处理、模板转换和参数提取。
- 管理数据集、上传文档、查看切片，并把检索能力接入工作流或应用。
- 通过类似应用商店的页面浏览公共应用、工具和工作流。
- 通过 `POST /api/openapi/chat` 以 REST 或流式方式调用已发布应用。

在设置 → 语言中可切换简体中文、英语、繁体中文、巴西葡萄牙语、日语、德语和韩语。语言选择保存在浏览器中，默认仍为简体中文。

## 架构图

<a href="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e">
  <img src="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e" alt="Basic chatbot architecture" width="100%" />
</a>

点击图片可查看原始大图。

更多源码级文档请查看[文档索引](../README.zh-CN.md)、[可编辑架构图](../architecture.drawio)，也可阅读[English documentation index](../README.md)。

详细源码架构说明：[架构文档](../architecture.zh-CN.md)。

### 技术栈

- AI 开发框架与编排：LangChain、LangGraph、Workflow 编排、工具调用、A2A 委派、Skill、Memory
- 知识与检索：RAG、向量检索、全文检索、混合检索、Weaviate、FAISS
- 后端：Python、Flask、SQLAlchemy、Celery、Flask-SocketIO、Redis、PostgreSQL
- 前端：Vue 3、JavaScript / TypeScript、Vite、TailwindCSS、Pinia、Vue Flow、Arco Design
- 基础设施与交付：Docker Compose、Nginx、OpenAPI、SSE
- 模型接入：OpenAI、Atlas Cloud、DeepSeek、Grok、Google、Moonshot、Tongyi、Wenxin、Ollama、Zhipu

### 赞助商

#### Atlas Cloud

<p align="center">
  <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent"><img src="../../ui/public/atlas-cloudXopenagent.jpg" alt="Atlas Cloud" width="560" /></a>
</p>

- Atlas Cloud 是 OpenRouter 的模型提供商。本项目可通过 `ATLASCLOUD_API_KEY` 和 `ATLASCLOUD_API_BASE` 接入。
- 官方网站：[Atlas Cloud](https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent)
- 接入文档：[https://www.atlascloud.ai/docs](https://www.atlascloud.ai/docs)

#### EveryInfra

<p align="center">
  <a href="https://everyinfra.com/?ref=openagent"><img src="../../ui/public/everyinfra-x-openagent.png" alt="EveryInfra" width="850" /></a>
</p>

- [EveryInfra](https://everyinfra.com/?ref=openagent) OpenAgent 的智能体和工作流提供实时网页搜索及结构化公开数据 API。可选内置工具支持 AI 搜索、平台数据访问和无需 API Key 的能力目录查询。
- 配置 `EVERYINFRA_API_KEY` 即可使用需鉴权的工具，详见 [EveryInfra 集成指南](/docs/everyinfra.zh-CN.md)。

#### Boxd

<p align="center">
  <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">
    <img src="../../ui/public/boxd-x-openagent.png" alt="Boxd × OpenAgent" width="850" />
  </a>
</p>

- [Boxd](https://docs.boxd.sh/use-cases/oss-integrations/openagent) 为 OpenAgent 提供云端虚拟机沙箱。设置 `SANDBOX_PROVIDER=boxd` 即可使用，详见[集成指南](https://docs.boxd.sh/use-cases/oss-integrations/openagent)和[沙箱文档](/docs/sandbox.zh-CN.md)。


#### Bloome

<p align="center">
  <img src="../../ui/public/bloome-outreach-tmp.png" alt="Bloome" width="850" />
</p>

- Bloome 是一个 AI Agent 即时通讯平台，你可以与 AI Agent 互动并构建协作社区。

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

## 快速开始

### 环境要求

- Docker 20.10+
- Docker Compose 2.x
- 推荐 8 GB+ 内存运行完整栈
- 至少准备一个可用的模型提供商 API Key

### 安装与启动

1. 克隆仓库。

   ```bash
   git clone https://github.com/Haohao-end/openagent.git
   cd openagent
   ```

2. 创建运行时环境文件。

   ```bash
   test -f api/.env || cp api/.env.example api/.env
   ```

3. 检查 `api/.env` 中的最小必填项。

   - `JWT_SECRET_KEY`
   - `POSTGRES_PASSWORD`
   - `REDIS_PASSWORD`
   - `WEAVIATE_API_KEY`
   - `VITE_API_PREFIX`
   - 至少一个模型提供商 Key，例如 `OPENAI_API_KEY`、`ATLASCLOUD_API_KEY`、`DEEPSEEK_API_KEY` 或 `DASHSCOPE_API_KEY`

   使用 Docker Compose 时，还要在 `docker/.env` 中设置相同的 `WEAVIATE_API_KEY`。Compose 从该文件读取 Weaviate 的允许密钥列表；`api/.env` 则向 OpenAgent 服务提供密钥。

   **升级现有部署：** 请先备份 PostgreSQL 和 Weaviate 数据，并保留现有环境配置文件。启动新版本前，Weaviate 必须逐个小版本升级。详见 [Docker 配置说明](../../docker/README.md)。

4. 启动 Docker 编排。

   ```bash
   cd docker
   docker compose up -d --build
   ```

5. 打开本地服务。

   | 服务 | 地址 | 说明 |
   | --- | --- | --- |
   | 前端 | http://localhost:3000 | Vue 3 Web 界面 |
   | API | http://localhost:5001 | Flask REST API |
   | Nginx | http://localhost | 反向代理 |

### 本地开发

本地开发时仅通过 Docker 启动基础设施，API 和 UI 在宿主机直接运行，避免构建或启动 API、UI、Celery、Nginx 容器：

```bash
cd docker
docker compose up -d --no-build llmops-db llmops-redis llmops-weaviate
docker compose ps llmops-db llmops-redis llmops-weaviate
```

本地 `api/.env` 中的 PostgreSQL、Redis、Weaviate 连接地址应使用 `localhost` 和映射端口，详细配置见 [Docker 配置说明](../../docker/README.md)。完整的 `docker compose up -d --build` 属于容器化部署流程，不适用于此本地开发方式。

在 `api/.env` 中设置 `SQLALCHEMY_DATABASE_URI`，确保与本地 PostgreSQL 用户名、密码、库名和映射端口一致。以下 API、Celery 和前端命令分别在独立终端中从仓库根目录执行。仅对指定的本地数据库执行迁移，已有数据时先备份。

后端：

```bash
cd api
pip install -r requirements.txt
flask --app app.http.app:app db upgrade --directory internal/migration
flask --app app.http.app:app run --port 5001
```

Celery Worker（后台任务）：

```bash
cd api
celery -A app.http.app:celery worker --loglevel=info
```

前端：

```bash
cd ui
npm install
npm run serve
```

Vite 默认在 `5173` 端口提供服务。前端会基于 `VITE_API_PREFIX` 解析 API 地址，在本地开发时通常通过 `/api` 代理到 Flask 后端。

常用命令：

```bash
cd api
pytest
```

```bash
cd ui
npm run type-check
npm run lint
npm run build
npm run test:unit -- --run
```

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

## 功能展示

### 1. 首页助手体验

<img width="2560" height="1418" alt="OpenAgent Home Assistant" src="https://github.com/user-attachments/assets/7ebb7827-838b-4bd2-b522-9f544f32416a" />

首页可以作为默认的 AI 助手入口，通过 A2A 将用户问题路由到应用广场里最相关的已发布公共 Agent，也可以把自然语言需求转成新的 AI Agent / 应用创建流程。同一个入口还支持多轮对话、推荐问题、图片上传和语音输入。

### 2. 应用工作台与 Deep Research

<img width="1920" height="1080" alt="OpenAgent App Workspace Deep Research" src="https://github.com/user-attachments/assets/2dd4dc3e-f216-4c8d-96e4-7a2f81e138ae" />

应用工作台是 AI 应用的主工作区，不是单独的配置页。左侧负责模型、提示词和能力绑定，右侧负责调试对话、执行轨迹和结果检查。截图中的 `Deep Research`，对应代码中的深度思考模式 `enable_deep_thinking`。

主要功能：

- 配置与版本管理：集中处理模型切换、人设与回复逻辑、草稿、发布、版本对比、提示词对比和应用复制。
- 能力接入：统一绑定插件、MCP、Skills、Agent 子应用、工作流和知识库，扩展应用的可调用能力。
- 复杂任务执行：开启 `Deep Research` 后，应用可以拆解任务并调度已绑定能力完成多步骤处理。
- 沙箱与产物输出：支持脚本执行、代码处理、文件生成和附件导出，适合需要实际产出的任务。
- 调试与结果验证：右侧调试区用于发起真实对话，查看深入思考轨迹、任务状态、生成产物和最终结果。

Callable 执行轨迹随实时运行事件到达，不会从历史消息中恢复。事件生命周期和持久化行为请参阅[Trace 文档](/docs/trace.zh-CN.md)。

沙箱默认使用百度 CFC。设置 `SANDBOX_PROVIDER=boxd` 可改用 [boxd](https://boxd.sh) 虚拟机，详见[沙箱文档](/docs/sandbox.zh-CN.md)。

### 3. 可视化工作流编辑器

<img width="2560" height="1599" alt="OpenAgent Workflow Editor" src="https://github.com/user-attachments/assets/23b510e2-1232-4f52-9262-812a7523ae21" />

工作流支持通过节点方式编排，包括 LLM、工具调用、数据集检索、代码执行、HTTP 请求、模板转换、文本处理、变量赋值、参数提取、条件分支、开始节点和结束节点。

### 4. 数据集与检索

<img width="2560" height="1418" alt="OpenAgent Dataset Management" src="https://github.com/user-attachments/assets/6f000681-db56-461a-bac9-a2dd5d6cd009" />

你可以创建数据集、上传文档、查看文档切片，并将检索能力接入工作流或 AI 应用，实现知识增强行为。

### 5. OpenAPI 交付

<img width="2560" height="1418" alt="OpenAgent OpenAPI" src="https://github.com/user-attachments/assets/40769d35-89e1-4b76-9686-a431a77a42c7" />

应用发布后，可以通过 `POST /api/openapi/chat` 进行标准调用或流式调用，并支持多轮对话所需的会话标识。

API Key 的凭据管理和权限范围说明见 [API Key 文档](/docs/api-keys.zh-CN.md)。

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

## 测试

仓库已经包含自动化的后端与前端测试能力。

- 后端：`cd api && pytest`
- 前端单元测试：`cd ui && npm run test:unit -- --run`
- 前端类型检查：`cd ui && npm run type-check`
- 前端构建校验：`cd ui && npm run build`

## 联系方式

- 项目地址：https://github.com/Haohao-end/openagent
- 官网：https://openllm.cloud
- API 文档：https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417
- DeepWiki: https://deepwiki.com/Haohao-end/openagent

## 鸣谢

- 感谢 Atlas Cloud、EveryInfra 和 Bloome 为 OpenAgent 提供支持。
- 感谢 Rui Yang 和 Haoyu Wang（Johns Hopkins University）以负责任披露的方式报告了内置工具图标 URL 构造中的 Host Header poisoning 问题，帮助项目进一步改进安全性。
- 感谢 Ryan B 以负责任披露的方式报告了自定义 API 工具服务端 URL 中的 SSRF 漏洞，帮助项目改进出站请求的安全性。
- 感谢汪钶楠（Wang Kenan）报告 macOS 截图工具中 AppleScript 参数处理方面的潜在风险，并协助项目核验安全修复。
- 感谢 Ugur Celik（[@ucsurf](https://github.com/ucsurf)）负责任地报告工作流模板渲染中的安全问题。

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>


