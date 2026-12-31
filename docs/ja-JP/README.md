<a id="readme-top"></a>

<div align="center">
  <img src="https://github.com/user-attachments/assets/15024f52-cb4d-4222-bd8e-b7aa385a6f3e" alt="OpenAgent ロゴ" width="360" />

  <p align="center">
    AI アプリケーションの構築、オーケストレーション、公開、運用のためのエンドツーエンドの AI エージェントプラットフォーム。
    <br />
    Flask + LangChain/LangGraph によるバックエンド、Vue 3 ワークスペース、ビジュアルワークフロー、データセット、ツール、OpenAPI 配信。
  </p>

  <p align="center">
    <strong>スポンサー： <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent">Atlas Cloud</a>、<a href="https://everyinfra.com/?ref=openagent">EveryInfra</a>、<a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">Boxd</a>とBloome</strong>
  </p>

  <p align="center">
    <a href="https://openllm.cloud">ウェブサイトを訪問</a>
    ·
    <a href="https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417">API ドキュメント</a>
  </p>

  <p align="center">
    <a href="../../README.md">English</a> · <a href="../zh-CN/README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <a href="../pt-BR/README.md">Português (Brasil)</a> · <strong>日本語</strong> · <a href="../de-DE/README.md">Deutsch</a> · <a href="../ko-KR/README.md">한국어</a>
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

## 目次

- [プロジェクト概要](#プロジェクト概要)
- [アーキテクチャ](#アーキテクチャ)
- [使用技術](#使用技術)
- [スポンサー](#スポンサー)
- [始め方](#始め方)
- [使い方](#使い方)
- [テスト](#テスト)
- [お問い合わせ](#お問い合わせ)
- [謝辞](#謝辞)

## プロジェクト概要

<img alt="OpenAgent 製品概要" src="https://github.com/user-attachments/assets/0f8f7517-1622-46ea-9554-fb13af4841a1" />

OpenAgent は、単なるチャットデモではなく、AI アプリケーションを構築するチーム向けのフルスタックプラットフォームです。このリポジトリには、Flask バックエンド、Celery ワーカー、Vue 3 フロントエンド、ビジュアルワークフローの作成、データセットとドキュメントの管理、アプリとワークフローの公開、OpenAPI 経由の配信が組み合わされています。

現在のコードベースで既にサポートされている機能：

- ホームアシスタントを使用して、ユーザーのリクエストを A2A 経由で公開されたパブリックエージェントへルーティングするか、自然言語による要件を新しい AI アプリの作成フローに変換します。
- ドラフト、公開、分析、バージョン比較、プロンプト比較のフローを持つ専用ワークスペースから AI アプリを作成・管理します。
- Deep Research（ディープリサーチ）を有効にし、複雑なタスクを分解して多段階の実行を通じてプラグイン、MCP、スキル、子エージェント、ワークフロー、データセット間の連携を調整できるようにします。深い推論と具体的な成果が求められるシナリオに適しています。
- LLM、ツール呼び出し、データセット検索、コード実行、HTTP リクエスト、分岐、テキスト処理、テンプレート変換、構造化パラメータ抽出のノードを使用して、ワークフローをビジュアルに作成します。
- データセットの管理、ドキュメントのアップロード、セグメントの検査、検索をエージェントとワークフローに接続します。
- ストア風のビューを介して公開されたアプリ、ツール、ワークフローを閲覧します。
- `POST /api/openapi/chat` を通じて、公開済みアプリを REST および SSE で利用できるようにします。

設定 → 言語から、簡体字中国語、英語、繁体字中国語、ブラジルポルトガル語、日本語、ドイツ語、韓国語を選択できます。選択した言語はブラウザーに保存され、既定の言語は引き続き簡体字中国語です。

## アーキテクチャ

<a href="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e">
  <img src="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e" alt="チャットボットの基本アーキテクチャ" width="100%" />
</a>

図をクリックすると、アーキテクチャのフル解像度の画像が表示されます。

[ドキュメントインデックス](/docs/README.md)と[中国語版ドキュメントインデックス](/docs/README.zh-CN.md)を参照してください。

詳細なソースコードレベルのガイド：[アーキテクチャドキュメント](/docs/architecture.md)。

### 使用技術

- AI フレームワークとオーケストレーション：LangChain、LangGraph、ワークフローオーケストレーション、ツール呼び出し、A2A 委譲、スキル、メモリ
- 知識と検索：RAG、セマンティック検索、フルテキスト検索、ハイブリッド検索、Weaviate、FAISS
- バックエンド：Python、Flask、SQLAlchemy、Celery、Flask-SocketIO、Redis、PostgreSQL
- フロントエンド：Vue 3、JavaScript / TypeScript、Vite、TailwindCSS、Pinia、Vue Flow、Arco Design
- インフラストラクチャと配信：Docker Compose、Nginx、OpenAPI、SSE
- モデル統合：OpenAI、Atlas Cloud、DeepSeek、Grok、Google、Moonshot、Tongyi、Wenxin、Ollama、Zhipu

### スポンサー

#### Atlas Cloud

<p align="center">
  <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent"><img src="../../ui/public/atlas-cloudXopenagent.jpg" alt="Atlas Cloud" width="560" /></a>
</p>

- Atlas Cloud は OpenRouter 上のモデルプロバイダーです。`ATLASCLOUD_API_KEY` と `ATLASCLOUD_API_BASE` を通じてこのプロジェクトに統合します。
- 公式ウェブサイト：[Atlas Cloud](https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent)
- 統合ドキュメント：[https://www.atlascloud.ai/docs](https://www.atlascloud.ai/docs)

#### EveryInfra

<p align="center">
  <a href="https://everyinfra.com/?ref=openagent"><img src="../../ui/public/everyinfra-x-openagent.png" alt="EveryInfra" width="850" /></a>
</p>

- [EveryInfra](https://everyinfra.com/?ref=openagent)、OpenAgent のエージェントとワークフロー向けにリアルタイム Web 検索および構造化公開データ API を提供します。オプションの組み込みツールは AI 検索、プラットフォーム データ アクセス、および API Key が不要なカタログ取得に対応します。
- 認証付きツールを使用するには `EVERYINFRA_API_KEY` を設定し、詳細は [EveryInfra 統合ガイド](/docs/everyinfra.md) を参照してください。

#### Boxd

<p align="center">
  <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">
    <img src="../../ui/public/boxd-x-openagent.png" alt="Boxd × OpenAgent" width="850" />
  </a>
</p>

- [Boxd](https://docs.boxd.sh/use-cases/oss-integrations/openagent) は OpenAgent 向けのクラウド VM サンドボックスを提供します。利用するには `SANDBOX_PROVIDER=boxd` を設定してください。[連携ガイド](https://docs.boxd.sh/use-cases/oss-integrations/openagent)と[サンドボックスのドキュメント](/docs/sandbox.md)を参照してください。

#### Bloome

<p align="center">
  <img src="../../ui/public/bloome-outreach-tmp.png" alt="Bloome" width="850" />
</p>

- Bloome は、AI エージェントと対話し、協働型コミュニティを構築できる AI エージェント向け IM プラットフォームです。

<p align="right">(<a href="#readme-top">トップに戻る</a>)</p>

## 始め方

### 前提条件

- Docker 20.10+
- Docker Compose 2.x
- フルスタック動作には 8 GB 以上の RAM を推奨
- サポートされているモデルプロバイダーの API キーを少なくとも 1 つ取得可能

### インストール

1. リポジトリをクローンします。

   ```bash
   git clone https://github.com/Haohao-end/openagent.git
   cd openagent
   ```

2. 実行環境の環境変数ファイルを作成します。

   ```bash
   test -f api/.env || cp api/.env.example api/.env
   ```

3. `api/.env` の最低限必要な設定を確認します。

   - `JWT_SECRET_KEY`
   - `POSTGRES_PASSWORD`
   - `REDIS_PASSWORD`
   - `WEAVIATE_API_KEY`
   - `VITE_API_PREFIX`
   - `OPENAI_API_KEY`、`ATLASCLOUD_API_KEY`、`DEEPSEEK_API_KEY`、`DASHSCOPE_API_KEY` などの少なくとも 1 つのプロバイダーキー

   Docker Compose 使用時は、`docker/.env` にも同じ `WEAVIATE_API_KEY` を設定してください。Compose はこのファイルを読み込んで Weaviate の許可キー一覧を設定するためです。`api/.env` は OpenAgent の各サービスにキーを供給します。

   **既存環境のアップグレード：** PostgreSQL と Weaviate のデータをバックアップし、既存の環境変数ファイルを保持してください。新しいバージョンを起動する前に、Weaviate はマイナーバージョンを一つずつ上げる必要があります。[Docker セットアップ](../../docker/README.md) を参照してください。

4. Docker スタックを起動します。

   ```bash
   cd docker
   docker compose up -d --build
   ```

5. ローカルサービスを開きます。

   | サービス | URL | 備考 |
   | --- | --- | --- |
   | フロントエンド | http://localhost:3000 | Vue 3 Web UI |
   | API | http://localhost:5001 | Flask REST API |
   | Nginx | http://localhost | 逆プロキシ |

### ローカル開発

ローカル開発ではサポート用の Docker サービスのみを起動します。API と UI はあなたのマシン上で直接実行されるため、API、UI、Celery、Nginx のコンテナを構築・起動する必要がなくなります。

```bash
cd docker
docker compose up -d --no-build llmops-db llmops-redis llmops-weaviate
docker compose ps llmops-db llmops-redis llmops-weaviate
```

PostgreSQL、Redis、Weaviate については、ローカルの `api/.env` 設定にある localhost と公開ポートを使用します。詳細は [Docker セットアップ](../../docker/README.md) を参照してください。コンテナ化されたデプロイメントにはフルスタックの `docker compose up -d --build` を、ローカルでの開発用にはこのワークフローを使用してください。

`api/.env` の `SQLALCHEMY_DATABASE_URI` をローカルの PostgreSQL のユーザー名、パスワード、データベース名、公開ポートに合わせて設定してください。以下の API、Celery、フロントエンドのコマンドは、リポジトリのルートから別々のターミナルで実行してください。マイグレーションは対象のローカルデータベースにのみ適用し、既存データは事前にバックアップしてください。

バックエンド：

```bash
cd api
pip install -r requirements.txt
flask --app app.http.app:app db upgrade --directory internal/migration
flask --app app.http.app:app run --port 5001
```

Celery ワーカー（バックグラウンドタスク）：

```bash
cd api
celery -A app.http.app:celery worker --loglevel=info
```

フロントエンド：

```bash
cd ui
npm install
npm run serve
```

Vite はデフォルトでポート `5173` 上でフロントエンドを提供します。フロントエンドの設定では `VITE_API_PREFIX` から API ベースが解決され、ローカル開発では通常 `/api` が Flask バックエンドのプロキシとして使用されます。

よく使うコマンド：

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

<p align="right">(<a href="#readme-top">トップに戻る</a>)</p>

## 使い方

### 1. ホームアシスタント体験

<img width="2560" height="1418" alt="OpenAgent ホームアシスタント" src="https://github.com/user-attachments/assets/7ebb7827-838b-4bd2-b522-9f544f32416a" />

ホームページをデフォルトのアシスタント入り口として使用し、ユーザーの質問を A2A 経由で最も関連性の高い公開エージェントへルーティングするか、自然言語で新しいアイデアを記述して AI アプリの作成をトリガーします。同じ画面では、マルチターンチャット、プロンプト提案、画像アップロード、音声入力にも対応しています。

### 2. アプリワークスペースとディープリサーチ

<img width="1920" height="1080" alt="OpenAgent アプリワークスペース ディープリサーチ" src="https://github.com/user-attachments/assets/2dd4dc3e-f216-4c8d-96e4-7a2f81e138ae" />

アプリワークスペースは、AI アプリの主要な作業領域であり、独立した設定ページではありません。左側ではモデルやプロンプトの設定、機能の連携を行い、右側ではリアルタイムのデバッグ、実行トレースの確認、結果の検証を行います。現在のコードベースでは、README における `Deep Research` の用語は `enable_deep_thinking` の背後にあるディープシンキングモードに対応します。

主要な機能：

- 設定とバージョン管理：モデルの変更、プロンプトロジック、ドラフト、公開、バージョン比較、プロンプト比較、アプリの複製を一つの場所で管理します。
- 機能の連携：一つのワークスペースから、プラグイン、MCP、スキル、子エージェントアプリ、ワークフロー、データセットを連携できます。
- 複雑なタスクの実行：`Deep Research` を有効にすると、アプリは作業をステップごとに分解し、より長い実行チェーンを通じてプラグイン、MCP、スキル、子エージェント、ワークフロー、データセット間の連携を調整できます。
- サンドボックスと成果物の出力：スクリプト実行、コードの取り扱い、ファイル生成、添付ファイルのエクスポートをサポートし、具体的な成果物が必要なタスクに対応します。
- デバッグと結果の確認：右側のパネルを使用して実際の会話を実行し、ディープな実行タイムライン、タスクの状態、生成された成果物、最終結果を検証します。

呼び出し可能な実行トレースはライブ実行時に提供され、メッセージ履歴からは復元されません。イベントのライフサイクルと永続化動作については [Trace ガイド](/docs/trace.md) を参照してください。


### 3. ビジュアルワークフローエディタ

<img width="2560" height="1599" alt="OpenAgent ワークフローエディタ" src="https://github.com/user-attachments/assets/23b510e2-1232-4f52-9262-812a7523ae21" />

LLM、ツール、データセット検索、コード、HTTP リクエスト、テンプレート変換、テキストプロセッサー、変数代入、パラメータ抽出、if/else、開始、終了などのノードを使用してワークフローを作成します。

### 4. データセットと検索

<img width="2560" height="1418" alt="OpenAgent データセット管理" src="https://github.com/user-attachments/assets/6f000681-db56-461a-bac9-a2dd5d6cd009" />

データセットを作成し、ドキュメントをアップロードし、セグメントを検証し、検索ノードをワークフローや AI アプリに接続して、知識を活用した動作を実現します。

### 5. OpenAPI 配信

<img width="2560" height="1418" alt="OpenAgent OpenAPI" src="https://github.com/user-attachments/assets/40769d35-89e1-4b76-9686-a431a77a42c7" />

アプリを公開し、`POST /api/openapi/chat` 経由で標準レスポンスまたはストリーミングレスポンスで呼び出します。マルチターン会話の識別子にも対応しています。

資格情報とサポートされている API Key スコープの管理は [API Key ガイド](/docs/api-keys.md) を参照してください。

<p align="right">(<a href="#readme-top">トップに戻る</a>)</p>

## テスト

このリポジトリには、バックエンドとフロントエンドの自動テストがすでに含まれています。

- バックエンド：`cd api && pytest`
- フロントエンド単体テスト：`cd ui && npm run test:unit -- --run`
- フロントエンドの型チェック：`cd ui && npm run type-check`
- フロントエンドのビルド検証：`cd ui && npm run build`

## お問い合わせ

- プロジェクトリンク：https://github.com/Haohao-end/openagent
- ウェブサイト：https://openllm.cloud
- API ドキュメント：https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417
- DeepWiki：https://deepwiki.com/Haohao-end/openagent

## 謝辞

- Atlas Cloud、EveryInfra、Bloome には OpenAgent のサポートに対し感謝申し上げます。
- Rui Yang 氏および Haoyu Wang 氏（Johns Hopkins University）には、組み込みツールアイコンの URL 生成における Host Header ポイズニングの問題を責任ある形で報告し、本プロジェクトのセキュリティ向上にご協力いただいたため、格別の感謝を申し上げます。
- Ryan B 氏には、カスタム API ツールサーバーの URL における SSRF 脆弱性を責任ある形で報告し、本プロジェクトの外部送信リクエストのセキュリティ向上にご協力いただいたため、格別の感謝を申し上げます。
- 汪钶楠（Wang Kenan）氏には、macOS 用スクリーンショットヘルパーにおける AppleScript 引数処理に関する懸念を報告され、安全な修正の検証にご協力いただいたため感謝申し上げます。
- Ugur Celik 氏（[@ucsurf](https://github.com/ucsurf)）には、ワークフローテンプレートレンダリングに関するセキュリティ上の懸念を責任ある形で報告され、プロジェクトのセキュリティ向上にご協力いただいたため感謝申し上げます。

<p align="right">(<a href="#readme-top">トップに戻る</a>)</p>


