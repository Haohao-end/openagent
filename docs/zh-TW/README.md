<a id="readme-top"></a>

<div align="center">
  <img src="https://github.com/user-attachments/assets/15024f52-cb4d-4222-bd8e-b7aa385a6f3e" alt="OpenAgent Logo" width="360" />

  <p align="center">
    一套端到端的 AI Agent 平台，用於建立、編排、發布與營運 AI 應用程式。
    <br />
    後端採用 Flask + LangChain/LangGraph，前端為 Vue 3 工作台，支援視覺化工作流、資料集、工具與 OpenAPI 交付。
  </p>

  <p align="center">
    <strong>本專案由 <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent">Atlas Cloud</a>、<a href="https://everyinfra.com/?ref=openagent">EveryInfra</a>、<a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">Boxd</a> 與 Bloome 贊助</strong>
  </p>

  <p align="center">
    <a href="https://openllm.cloud">訪問官網</a>
    ·
    <a href="https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417">API 文件</a>
  </p>

  <p align="center">
    <a href="../../README.md">English</a> · <a href="../zh-CN/README.md">简体中文</a> · <strong>繁體中文</strong> · <a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../ja-JP/README.md">日本語</a> · <a href="../de-DE/README.md">Deutsch</a> · <a href="../ko-KR/README.md">한국어</a>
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

## 目錄

- [專案簡介](#專案簡介)
- [架構圖](#架構圖)
- [技術棧](#技術棧)
- [贊助商](#贊助商)
- [快速開始](#快速開始)
- [功能展示](#功能展示)
- [測試](#測試)
- [聯繫方式](#聯繫方式)
- [鳴謝](#鳴謝)

## 專案簡介

<img alt="OpenAgent Product Overview" src="https://github.com/user-attachments/assets/0f8f7517-1622-46ea-9554-fb13af4841a1" />

OpenAgent 不是單一的聊天 Demo，而是一套面向團隊與產品化場景的全棧 AI Agent 平台。目前程式碼庫同時包含 Flask 後端、Celery 後台任務、Vue 3 前端工作台、視覺化工作流編排、資料集與檔案管理、公共應用程式發布，以及基於 OpenAPI 的對外呼叫能力。

目前程式碼庫已涵蓋以下核心能力：

- 首頁助手可以透過 A2A 將使用者問題導向應用程式市集中已發布的公共 Agent，也能把自然語言需求轉換成新的 AI 應用程式建立流程。
- 在獨立工作台中建立與管理 AI 應用程式，支援草稿、發布、分析、版本對比與提示詞對比。
- 開啟深度思考（Deep Research）後，應用程式可拆解複雜任務並調度已繫結的能力完成多步驟處理，適合需要深入推理與實際產出的場景。
- 透過視覺化節點編排工作流，節點涵蓋 LLM、工具呼叫、知識庫檢索、程式碼執行、HTTP 請求、條件分支、文字處理、範本轉換與參數擷取。
- 管理資料集、上傳檔案、查看切片，並將檢索能力接入工作流或應用程式。
- 透過類似應用程式商店的頁面瀏覽公共應用程式、工具與工作流。
- 透過 `POST /api/openapi/chat` 以 REST 或流式方式呼叫已發布應用程式。

在設定 → 語言中可切換簡體中文、英語、繁體中文、巴西葡萄牙語、日語、德語與韓語。語言選擇會儲存在瀏覽器中，預設仍為簡體中文。

## 架構圖

<a href="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e">
  <img src="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e" alt="Basic chatbot architecture" width="100%" />
</a>

點擊圖片可查看原始大圖。

更多原始碼級文件請查看[文件索引](/docs/README.zh-CN.md)，也可閱讀 [English documentation index](/docs/README.md)。

詳細原始碼架構說明：[架構文件](/docs/architecture.zh-CN.md)。

### 技術棧

- AI 框架與編排：LangChain、LangGraph、工作流編排、工具呼叫、A2A 委派、Skills、記憶
- 知識與檢索：RAG、語意檢索、全文檢索、混合檢索、Weaviate、FAISS
- 後端：Python、Flask、SQLAlchemy、Celery、Flask-SocketIO、Redis、PostgreSQL
- 前端：Vue 3、JavaScript / TypeScript、Vite、TailwindCSS、Pinia、Vue Flow、Arco Design
- 基礎設施與交付：Docker Compose、Nginx、OpenAPI、SSE
- 模型整合：OpenAI、Atlas Cloud、DeepSeek、Grok、Google、Moonshot、DashScope（阿里雲通義）、文心一言、Ollama、智譜

### 贊助商

#### Atlas Cloud

<p align="center">
  <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent"><img src="../../ui/public/atlas-cloudXopenagent.jpg" alt="Atlas Cloud" width="560" /></a>
</p>

- Atlas Cloud 是 OpenRouter 上的模型供應商。您可以在本專案中透過 `ATLASCLOUD_API_KEY` 與 `ATLASCLOUD_API_BASE` 進行整合。
- 官方網站：[Atlas Cloud](https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent)
- 整合文件：[https://www.atlascloud.ai/docs](https://www.atlascloud.ai/docs)

#### EveryInfra

<p align="center">
  <a href="https://everyinfra.com/?ref=openagent"><img src="../../ui/public/everyinfra-x-openagent.png" alt="EveryInfra" width="850" /></a>
</p>

- [EveryInfra](https://everyinfra.com/?ref=openagent) OpenAgent 的智慧體和 Workflow 提供即時網頁搜尋及結構化公開資料 API。可選內建工具支援 AI 搜尋、平台資料存取和無需 API Key 的能力目錄查詢。
- 設定 `EVERYINFRA_API_KEY` 即可使用需鑑權的工具，詳情見 [EveryInfra 整合指南](/docs/everyinfra.zh-CN.md)。

#### Boxd

<p align="center">
  <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">
    <img src="../../ui/public/boxd-x-openagent.png" alt="Boxd × OpenAgent" width="850" />
  </a>
</p>

- [Boxd](https://docs.boxd.sh/use-cases/oss-integrations/openagent) 為 OpenAgent 提供雲端虛擬機器沙箱。設定 `SANDBOX_PROVIDER=boxd` 即可使用，詳見[整合指南](https://docs.boxd.sh/use-cases/oss-integrations/openagent)與[沙箱文件](/docs/sandbox.md)。

#### Bloome

<p align="center">
  <img src="../../ui/public/bloome-outreach-tmp.png" alt="Bloome" width="850" />
</p>

- Bloome 是一套 AI Agent 即時通訊平台，您可以在平台上與 AI Agent 互動並建立協作社群。

<p align="right">(<a href="#readme-top">回到頂部</a>)</p>

## 快速開始

### 環境要求

- Docker 20.10+
- Docker Compose 2.x
- 建議 8 GB+ 記憶體以運行完整堆疊
- 至少擁有一組支援的模型供應商 API 金鑰

### 安裝與啟動

1. 複製程式碼倉庫。

   ```bash
   git clone https://github.com/Haohao-end/openagent.git
   cd openagent
   ```

2. 建立執行環境設定檔。

   ```bash
   test -f api/.env || cp api/.env.example api/.env
   ```

3. 檢查 `api/.env` 中至少符合以下最低設定：

   - `JWT_SECRET_KEY`
   - `POSTGRES_PASSWORD`
   - `REDIS_PASSWORD`
   - `WEAVIATE_API_KEY`
   - `VITE_API_PREFIX`
   - 至少一組供應商金鑰，例如 `OPENAI_API_KEY`、`ATLASCLOUD_API_KEY`、`DEEPSEEK_API_KEY` 或 `DASHSCOPE_API_KEY`

   使用 Docker Compose 時，請一併在 `docker/.env` 設定相同的 `WEAVIATE_API_KEY`。Compose 會讀取該檔案來設定 Weaviate 的允許金鑰清單；`api/.env` 則提供給 OpenAgent 服務使用。

   **升級既有部署：** 請先備份 PostgreSQL 與 Weaviate 資料，並保留既有環境設定檔。啟動新版本前，Weaviate 必須逐一升級次版本。請參閱 [Docker 設定](../../docker/README.md)。

4. 啟動 Docker 堆疊。

   ```bash
   cd docker
   docker compose up -d --build
   ```

5. 開啟本地服務：

   | 服務 | URL | 說明 |
   | --- | --- | --- |
   | 前端 | http://localhost:3000 | Vue 3 Web UI |
   | API | http://localhost:5001 | Flask REST API |
   | Nginx | http://localhost | 反向代理 |

### 本地開發

本地開發時只需啟動支援服務的 Docker 容器，API 與 UI 直接在本地執行。這樣可以避免建構或啟動 API、UI、Celery 與 Nginx 容器：

```bash
cd docker
docker compose up -d --no-build llmops-db llmops-redis llmops-weaviate
docker compose ps llmops-db llmops-redis llmops-weaviate
```

在本地 `api/.env` 設定中使用 localhost 與已公布的 port 連接 PostgreSQL、Redis 與 Weaviate。詳細資訊請參閱 [Docker 設定](../../docker/README.md)。完整堆疊的 `docker compose up -d --build` 仍適用於容器化部署。

請在 `api/.env` 設定 `SQLALCHEMY_DATABASE_URI`，使其符合本機 PostgreSQL 的使用者名稱、密碼、資料庫名稱與映射連接埠。以下 API、Celery 與前端指令分別在獨立終端機中從儲存庫根目錄執行。僅對指定的本機資料庫執行遷移；若已有資料，請先備份。

後端：

```bash
cd api
pip install -r requirements.txt
flask --app app.http.app:app db upgrade --directory internal/migration
flask --app app.http.app:app run --port 5001
```

Celery Worker（背景工作）：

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

Vite 預設在 port `5173` 提供前端服務。前端設定會從 `VITE_API_PREFIX` 解析 API 基底路徑，本地開發通常會將 `/api` 代理到 Flask 後端。

實用的指令：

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

<p align="right">(<a href="#readme-top">回到頂部</a>)</p>

## 功能展示

### 1. 首頁助手體驗

<img width="2560" height="1418" alt="OpenAgent Home Assistant" src="https://github.com/user-attachments/assets/7ebb7827-838b-4bd2-b522-9f544f32416a" />

將首頁作為預設助手入口，透過 A2A 將使用者問題導向最相關的已發布公共 Agent，或以自然語言描述新想法，觸發 AI 應用程式建立。同一頁面也支援多輪對話、建議提示詞、圖片上傳與語音輸入。

### 2. 應用程式工作台與 Deep Research

<img width="1920" height="1080" alt="OpenAgent App Workspace Deep Research" src="https://github.com/user-attachments/assets/2dd4dc3e-f216-4c8d-96e4-7a2f81e138ae" />

應用程式工作台是 AI 應用程式的主要工作區域，並非獨立的設定頁面。左側負責模型、提示詞與能力繫結，右側則用於即時除錯、執行追蹤與結果檢視。在目前的程式碼中，README 提到的 `Deep Research` 對應到 `enable_deep_thinking` 後方的深度思考模式。

核心能力：

- 設定與版本管理：在同一位置管理模型變更、提示詞邏輯、草稿、發布、版本對比、提示詞對比與應用程式複製。
- 能力整合：透過單一工作台繫結外掛、MCP、Skills、子 Agent 應用程式、工作流與知識庫。
- 複雜任務執行：啟用 `Deep Research` 後，應用程式可將工作拆成分步驟，並在較長的執行鏈中協調已繫結的能力。
- 沙箱與產出：支援腳本執行、程式碼處理、檔案生成與附件匯出，滿足需要具體產出的任務。
- 除錯與結果驗證：利用右側面板執行真實對話，檢視深度執行時間軸、任務狀態、產生之產出與最終結果。

Callable 執行追蹤會隨實際執行即時出現，不會從對話歷史還原。詳細的事件生命週期與持久化行為請參閱 [Trace 指南](/docs/trace.md)。


### 3. 視覺化工作流編輯器

<img width="2560" height="1599" alt="OpenAgent Workflow Editor" src="https://github.com/user-attachments/assets/23b510e2-1232-4f52-9262-812a7523ae21" />

使用 LLM、工具、知識庫檢索、程式碼、HTTP 請求、範本轉換、文字處理器、變數指定、參數擷取、if/else、起始與結束等節點編排工作流。

### 4. 資料集與檢索

<img width="2560" height="1418" alt="OpenAgent Dataset Management" src="https://github.com/user-attachments/assets/6f000681-db56-461a-bac9-a2dd5d6cd009" />

建立資料集、上傳檔案、檢視片段，並將檢索節點接入工作流或 AI 應用程式，實現知識增強行為。

### 5. OpenAPI 交付

<img width="2560" height="1418" alt="OpenAgent OpenAPI" src="https://github.com/user-attachments/assets/40769d35-89e1-4b76-9686-a431a77a42c7" />

發布應用程式後，可透過 `POST /api/openapi/chat` 呼叫，支援標準或流式回應，並支援多輪對話識別。

在 [API Key 指南](/docs/api-keys.md) 中管理憑證與支援的 API Key 權杖範圍。

<p align="right">(<a href="#readme-top">回到頂部</a>)</p>

## 測試

程式碼倉庫已內建後端與前端的自動化測試。

- 後端：`cd api && pytest`
- 前端單元測試：`cd ui && npm run test:unit -- --run`
- 前端型別檢查：`cd ui && npm run type-check`
- 前端建構驗證：`cd ui && npm run build`

## 聯繫方式

- 專案連結：https://github.com/Haohao-end/openagent
- 官網：https://openllm.cloud
- API 文件：https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417
- DeepWiki：https://deepwiki.com/Haohao-end/openagent

## 鳴謝

- 感謝 Atlas Cloud、EveryInfra 與 Bloome 對 OpenAgent 的支援。
- 特別感謝 Rui Yang 與 Haoyu Wang（Johns Hopkins University）負責任地回報內建工具圖示 URL 建構中的 Host Header 注入問題，並協助改善本專案的安全性。
- 特別感謝 Ryan B 負責任地回報自訂 API 工具伺服器 URL 的 SSRF 漏洞，並協助改善專案的外出請求安全性。
- 感謝 汪钶楠（Wang Kenan）回報 macOS 截圖輔助工具中的 AppleScript 參數處理疑慮，並協助確認安全的修復方案。
- 感謝 Ugur Celik（[@ucsurf](https://github.com/ucsurf)）負責任地回報工作流模板渲染中的安全疑慮。

<p align="right">(<a href="#readme-top">回到頂部</a>)</p>


