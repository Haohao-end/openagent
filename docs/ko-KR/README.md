<a id="readme-top"></a>

<div align="center">
  <img src="https://github.com/user-attachments/assets/15024f52-cb4d-4222-bd8e-b7aa385a6f3e" alt="OpenAgent Logo" width="360" />

  <p align="center">
    AI 애플리케이션을 구축하고, 오케스트레이션하고, 게시하고, 운영하기 위한 엔드투엔드 AI 에이전트 플랫폼입니다.
    <br />
    Flask + LangChain/LangGraph 백엔드, Vue 3 워크스페이스, 시각적 워크플로우, 데이터셋, 도구, OpenAPI 제공.
  </p>

  <p align="center">
    <strong>후원: <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent">Atlas Cloud</a>, <a href="https://everyinfra.com/?ref=openagent">EveryInfra</a>, <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">Boxd</a>과 Bloome</strong>
  </p>

  <p align="center">
    <a href="https://openllm.cloud">웹사이트 방문</a>
    ·
    <a href="https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417">API 문서</a>
  </p>

  <p align="center">
    <a href="../../README.md">English</a> · <a href="../zh-CN/README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../ja-JP/README.md">日本語</a> · <a href="../de-DE/README.md">Deutsch</a> · <strong>한국어</strong>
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

## 목차

- [프로젝트 개요](#프로젝트-개요)
- [아키텍처](#아키텍처)
- [사용된 기술](#사용된-기술)
- [후원사](#후원사)
- [시작하기](#시작하기)
- [사용법](#사용법)
- [테스트](#테스트)
- [연락처](#연락처)
- [감사의 말](#감사의-말)

## 프로젝트 개요

<img alt="OpenAgent Product Overview" src="https://github.com/user-attachments/assets/0f8f7517-1622-46ea-9554-fb13af4841a1" />

OpenAgent는 단일 채팅 데모가 아니라 AI 애플리케이션을 구축하는 팀을 위한 풀스택 플랫폼입니다. 이 저장소는 Flask 백엔드, Celery 워커, Vue 3 프론트엔드, 시각적 워크플로우 작성, 데이터셋 및 문서 관리, 공개 앱 및 워크플로우 게시, OpenAPI 기반 제공을 결합한 것입니다.

현재 코드베이스가 이미 지원하는 기능:

- 홈 어시스턴트를 사용하여 A2A를 통해 사용자 요청을 공개된 에이전트로 라우팅하거나, 자연어로 된 요구사항을 새로운 AI 앱 생성 플로우로 전환할 수 있습니다.
- 전용 워크스페이스에서 AI 앱을 구축하고 관리하며, 초안, 게시, 분석, 버전 비교, 프롬프트 비교 플로우를 지원합니다.
- Deep Research를 활성화하여 앱이 복잡한 작업을 분해하고 다단계 실행 전반에 걸쳐 연결된 기능을 조정하도록 할 수 있으며, 심층 추론과 구체적인 결과가 필요한 시나리오에 적합합니다.
- LLM, 도구 호출, 데이터셋 검색, 코드 실행, HTTP 요청, 분기, 텍스트 처리, 템플릿 변환, 구조화된 파라미터 추출 등의 노드로 시각적으로 워크플로우를 설계할 수 있습니다.
- 데이터셋을 관리하고, 문서를 업로드하며, 세그먼트를 검사하고, 검색을 에이전트 및 워크플로우에 연결할 수 있습니다.
- 스토어 스타일 뷰를 통해 공개 앱, 도구, 워크플로우를 브라우징할 수 있습니다.
- `POST /api/openapi/chat`를 통해 REST 및 SSE로 게시된 앱을 제공할 수 있습니다.

설정 → 언어에서 중국어 간체, 영어, 중국어 번체, 브라질 포르투갈어, 일본어, 독일어, 한국어를 선택할 수 있습니다. 선택한 언어는 브라우저에 저장되며 기본 언어는 중국어 간체입니다.

## 아키텍처

<a href="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e">
  <img src="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e" alt="Basic chatbot architecture" width="100%" />
</a>

전체 해상도의 아키텍처 이미지를 보려면 다이어그램을 클릭하세요.

[문서 인덱스](/docs/README.md)와 [중국어 문서 인덱스](/docs/README.zh-CN.md)를 참조하세요.

상세한 소스 수준 가이드: [아키텍처 문서](/docs/architecture.md).

### 사용된 기술

- AI 프레임워크 및 오케스트레이션: LangChain, LangGraph, 워크플로우 오케스트레이션, 도구 호출, A2A 위임, 스킬, 메모리
- 지식 및 검색: RAG, 시맨틱 검색, 전체 텍스트 검색, 하이브리드 검색, Weaviate, FAISS
- 백엔드: Python, Flask, SQLAlchemy, Celery, Flask-SocketIO, Redis, PostgreSQL
- 프론트엔드: Vue 3, JavaScript / TypeScript, Vite, TailwindCSS, Pinia, Vue Flow, Arco Design
- 인프라 및 제공: Docker Compose, Nginx, OpenAPI, SSE
- 모델 통합: OpenAI, Atlas Cloud, DeepSeek, Grok, Google, Moonshot, Tongyi, Wenxin, Ollama, Zhipu

### 후원사

#### Atlas Cloud

<p align="center">
  <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent"><img src="../../ui/public/atlas-cloudXopenagent.jpg" alt="Atlas Cloud" width="560" /></a>
</p>

- Atlas Cloud는 OpenRouter의 모델 제공업체입니다. `ATLASCLOUD_API_KEY` 및 `ATLASCLOUD_API_BASE`를 통해 이 프로젝트에 통합할 수 있습니다.
- 공식 웹사이트: [Atlas Cloud](https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent)
- 통합 문서: [https://www.atlascloud.ai/docs](https://www.atlascloud.ai/docs)

#### EveryInfra

<p align="center">
  <a href="https://everyinfra.com/?ref=openagent"><img src="../../ui/public/everyinfra-x-openagent.png" alt="EveryInfra" width="850" /></a>
</p>

- [EveryInfra](https://everyinfra.com/?ref=openagent) OpenAgent의 에이전트와 워크플로우를 위해 실시간 웹 검색 및 구조화된 공개 데이터 API를 제공합니다. 옵션 내장 도구는 AI 검색, 플랫폼 데이터 접근, 그리고 API Key가 필요 없는 카탈로그 탐색을 지원합니다.
- 인증이 필요한 도구를 사용하려면 `EVERYINFRA_API_KEY`를 설정하세요. 자세한 내용은 [EveryInfra 통합 가이드](/docs/everyinfra.md)를 참조하세요.

#### Boxd

<p align="center">
  <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">
    <img src="../../ui/public/boxd-x-openagent.png" alt="Boxd × OpenAgent" width="850" />
  </a>
</p>

- [Boxd](https://docs.boxd.sh/use-cases/oss-integrations/openagent)는 OpenAgent용 클라우드 VM 샌드박스를 제공합니다. 사용하려면 `SANDBOX_PROVIDER=boxd`로 설정하세요. [연동 가이드](https://docs.boxd.sh/use-cases/oss-integrations/openagent)와 [샌드박스 문서](/docs/sandbox.md)를 참고하세요.

#### Bloome

<p align="center">
  <img src="../../ui/public/bloome-outreach-tmp.png" alt="Bloome" width="850" />
</p>

- Bloome은 AI 에이전트 IM 플랫폼으로, AI 에이전트와 상호작용하고 협력적인 커뮤니티를 구축할 수 있습니다.

<p align="right">(<a href="#readme-top">맨 위로 이동</a>)</p>

## 시작하기

### 사전 준비사항

- Docker 20.10+
- Docker Compose 2.x
- 전체 스택에 8 GB 이상 RAM 권장
- 최소한 하나의 지원 모델 제공업체 API 키에 대한 액세스

### 설치

1. 저장소를 클론합니다.

   ```bash
   git clone https://github.com/Haohao-end/openagent.git
   cd openagent
   ```

2. 런타임 환경 파일을 생성합니다.

   ```bash
   test -f api/.env || cp api/.env.example api/.env
   ```

3. `api/.env`의 최소 필수 설정을 확인합니다.

   - `JWT_SECRET_KEY`
   - `POSTGRES_PASSWORD`
   - `REDIS_PASSWORD`
   - `WEAVIATE_API_KEY`
   - `VITE_API_PREFIX`
   - 최소한 하나의 제공업체 키 (예: `OPENAI_API_KEY`, `ATLASCLOUD_API_KEY`, `DEEPSEEK_API_KEY`, `DASHSCOPE_API_KEY`)

   Docker Compose의 경우 `docker/.env`에도 동일한 `WEAVIATE_API_KEY`를 설정하세요. Compose가 해당 파일을 읽어 Weaviate의 허용 키 목록을 구성하며, `api/.env`는 OpenAgent 서비스에 키를 제공합니다.

   **기존 설치 업그레이드:** PostgreSQL과 Weaviate 데이터를 백업하고 기존 환경 설정 파일을 보존하세요. 새 버전을 시작하기 전에 Weaviate의 마이너 버전을 하나씩 업그레이드해야 합니다. [Docker 설정](../../docker/README.md)을 참조하세요.

4. Docker 스택을 시작합니다.

   ```bash
   cd docker
   docker compose up -d --build
   ```

5. 로컬 서비스를 엽니다.

   | 서비스 | URL | 참고 |
   | --- | --- | --- |
   | 프론트엔드 | http://localhost:3000 | Vue 3 웹 UI |
   | API | http://localhost:5001 | Flask REST API |
   | Nginx | http://localhost | 리버스 프록시 |

### 로컬 개발

로컬 개발에서는 지원 Docker 서비스만 시작하고 API와 UI는 컴퓨터에서 직접 실행합니다. 이렇게 하면 API, UI, Celery, Nginx 컨테이너를 빌드하거나 시작하지 않아도 됩니다:

```bash
cd docker
docker compose up -d --no-build llmops-db llmops-redis llmops-weaviate
docker compose ps llmops-db llmops-redis llmops-weaviate
```

로컬 `api/.env` 구성에서 PostgreSQL, Redis, Weaviate에 대해 localhost와 공개된 포트를 사용하세요. 자세한 내용은 [Docker 설정](../../docker/README.md)을 참조하세요. 전체 스택 `docker compose up -d --build`는 컨테이너화된 배포용으로 유지하고, 이 로컬 워크플로우에는 사용하지 마세요.

`api/.env`의 `SQLALCHEMY_DATABASE_URI`를 로컬 PostgreSQL 사용자 이름, 비밀번호, 데이터베이스 이름 및 공개 포트와 일치하도록 설정하세요. 아래 API, Celery, 프론트엔드 명령은 저장소 루트에서 각각 별도의 터미널로 실행하세요. 마이그레이션은 대상 로컬 데이터베이스에만 적용하고 기존 데이터는 먼저 백업하세요.

백엔드:

```bash
cd api
pip install -r requirements.txt
flask --app app.http.app:app db upgrade --directory internal/migration
flask --app app.http.app:app run --port 5001
```

Celery 워커(백그라운드 작업):

```bash
cd api
celery -A app.http.app:celery worker --loglevel=info
```

프론트엔드:

```bash
cd ui
npm install
npm run serve
```

Vite는 기본적으로 포트 `5173`에서 프론트엔드를 제공합니다. 프론트엔드 구성은 `VITE_API_PREFIX`에서 API 기본값을 해결하며, 로컬 개발에서는 일반적으로 `/api`를 Flask 백엔드로 프록시합니다.

유용한 명령어:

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

<p align="right">(<a href="#readme-top">맨 위로 이동</a>)</p>

## 사용법

### 1. 홈 어시스턴트 경험

<img width="2560" height="1418" alt="OpenAgent Home Assistant" src="https://github.com/user-attachments/assets/7ebb7827-838b-4bd2-b522-9f544f32416a" />

홈 페이지를 기본 어시스턴트 진입점으로 사용하여 A2A를 통해 사용자 질문을 가장 관련성 높은 공개된 에이전트로 라우팅하거나, 자연어로 새로운 아이디어를 설명하여 AI 앱 생성을 트리거할 수 있습니다. 동일한 화면은 멀티턴 채팅, 추천 프롬프트, 이미지 업로드, 오디오 입력도 지원합니다.

### 2. 앱 워크스페이스 및 Deep Research

<img width="1920" height="1080" alt="OpenAgent App Workspace Deep Research" src="https://github.com/user-attachments/assets/2dd4dc3e-f216-4c8d-96e4-7a2f81e138ae" />

앱 워크스페이스는 독립적인 설정 페이지가 아닌 AI 앱의 주요 작업 영역입니다. 왼쪽은 모델, 프롬프트, 능력 바인딩을 처리하고, 오른쪽은 실시간 디버깅, 실행 추적 및 결과 확인에 사용됩니다. 현재 코드베이스에서 README의 `Deep Research` 용어는 `enable_deep_thinking` 뒤에 있는 심층 사고 모드에 매핑됩니다.

주요 기능:

- 구성 및 버전 관리: 모델 변경, 프롬프트 로직, 초안, 게시, 버전 비교, 프롬프트 비교, 앱 복사를 한 곳에서 관리할 수 있습니다.
- 능력 통합: 플러그인, MCP, 스킬, 자식 Agent 앱, 워크플로우, 데이터셋을 단일 워크스페이스를 통해 바인딩할 수 있습니다.
- 복잡한 작업 실행: `Deep Research`를 활성화하면 앱이 작업을 단계로 분할하고 더 긴 실행 체인 전반에 걸쳐 연결된 능력을 조정할 수 있습니다.
- 샌드박스 및 산출물: 구체적인 결과가 필요한 작업을 위해 스크립트 실행, 코드 처리, 파일 생성, 첨부 파일 내보내기를 지원합니다.
- 디버깅 및 결과 검증: 오른쪽 패널을 사용하여 실제 대화를 실행하고 심층 실행 타임라인, 작업 상태, 생성된 아티팩트 및 최종 결과를 검사할 수 있습니다.

호출 가능한 실행 추적은 라이브 런과 함께 도착하며 메시지 기록에서 복원되지 않습니다. 이벤트 수명주기와 지속 동작에 대해 [추적 가이드](/docs/trace.md)를 참조하세요.


### 3. 시각적 워크플로우 편집기

<img width="2560" height="1599" alt="OpenAgent Workflow Editor" src="https://github.com/user-attachments/assets/23b510e2-1232-4f52-9262-812a7523ae21" />

LLM, 도구, 데이터셋 검색, 코드, HTTP 요청, 템플릿 변환, 텍스트 처리기, 변수 할당자, 파라미터 추출기, if/else, 시작, 종료 등의 노드로 워크플로우를 작성합니다.

### 4. 데이터셋 및 검색

<img width="2560" height="1418" alt="OpenAgent Dataset Management" src="https://github.com/user-attachments/assets/6f000681-db56-461a-bac9-a2dd5d6cd009" />

데이터셋을 생성하고, 문서를 업로드하고, 세그먼트를 검사하고, 워크플로우나 AI 앱에 검색 노드를 연결하여 지식 기반 동작을 구현할 수 있습니다.

### 5. OpenAPI 제공

<img width="2560" height="1418" alt="OpenAgent OpenAPI" src="https://github.com/user-attachments/assets/40769d35-89e1-4b76-9686-a431a77a42c7" />

앱을 게시하고 표준 또는 스트리밍 응답을 통해 `POST /api/openapi/chat`로 호출할 수 있으며, 멀티턴 대화 식별자 지원도 포함됩니다.

[API 키 가이드](/docs/api-keys.md)에서 자격 증명과 지원 API Key 범위를 관리할 수 있습니다.

<p align="right">(<a href="#readme-top">맨 위로 이동</a>)</p>

## 테스트

저장소에는 이미 자동화된 백엔드 및 프론트엔드 테스트가 포함되어 있습니다.

- 백엔드: `cd api && pytest`
- 프론트엔드 단위 테스트: `cd ui && npm run test:unit -- --run`
- 프론트엔드 타입 체크: `cd ui && npm run type-check`
- 프론트엔드 빌드 검증: `cd ui && npm run build`

## 연락처

- 프로젝트 링크: https://github.com/Haohao-end/openagent
- 웹사이트: https://openllm.cloud
- API 문서: https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417
- DeepWiki: https://deepwiki.com/Haohao-end/openagent

## 감사의 말

- Atlas Cloud, EveryInfra, Bloome에게 OpenAgent 지원을 받아 감사드립니다.
- 루이 양과 하오위 왕(존스 홉킨스 대학교)에게 특별히 감사드립니다. 내장 도구 아이콘 URL 구성에서 Host Header 포이즈닝 문제를 책임감 있게 보고하여 프로젝트의 보안을 개선하는 데 도움을 주셨습니다.
- Ryan B에게 특별히 감사드립니다. 커스텀 API-도구 서버 URL에서 SSRF 취약점을 책임감 있게 보고하고 프로젝트의 아웃바운드 요청 보안 개선에 도움을 주셨습니다.
- 汪钶楠(왕칸난)에게 감사드립니다. macOS 스크린샷 도우미의 AppleScript 인수 처리 관련 문제를 보고하고 안전한 수정 사항을 검증하는 데 도움을 주셨습니다.
- Ugur Celik([@ucsurf](https://github.com/ucsurf))에게 워크플로우 템플릿 렌더링 관련 보안 문제를 책임감 있게 보고해 주신 점에 감사드립니다.

<p align="right">(<a href="#readme-top">맨 위로 이동</a>)</p>


