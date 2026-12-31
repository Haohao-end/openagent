<a id="readme-top"></a>

<div align="center">
  <img src="https://github.com/user-attachments/assets/15024f52-cb4d-4222-bd8e-b7aa385a6f3e" alt="OpenAgent Logo" width="360" />

  <p align="center">
    Uma plataforma de agentes de IA de ponta a ponta para criar, orquestrar, publicar e operar aplicações de IA.
    <br />
    Backend Flask + LangChain/LangGraph, workspace Vue 3, fluxos de trabalho visuais, conjuntos de dados, ferramentas e entrega via OpenAPI.
  </p>

  <p align="center">
    <strong>Patrocinado por <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent">Atlas Cloud</a>, <a href="https://everyinfra.com/?ref=openagent">EveryInfra</a>, <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">Boxd</a> e Bloome</strong>
  </p>

  <p align="center">
    <a href="https://openllm.cloud">Visitar Site</a>
    ·
    <a href="https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417">Documentação da API</a>
  </p>

  <p align="center">
    <a href="../../README.md">English</a> · <a href="../zh-CN/README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <strong>Português (Brasil)</strong> · <a href="../ja-JP/README.md">日本語</a> · <a href="../de-DE/README.md">Deutsch</a> · <a href="../ko-KR/README.md">한국어</a>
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

## Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Patrocinadores](#patrocinadores)
- [Começando](#começando)
- [Uso](#uso)
- [Testes](#testes)
- [Contato](#contato)
- [Agradecimentos](#agradecimentos)

## Sobre o Projeto

<img alt="Visão Geral do OpenAgent" src="https://github.com/user-attachments/assets/0f8f7517-1622-46ea-9554-fb13af4841a1" />

OpenAgent é uma plataforma full-stack para equipes que constroem aplicações de IA, e não apenas um demo de chat. O repositório combina um backend Flask, workers Celery, frontend Vue 3, criação visual de fluxos de trabalho, gerenciamento de conjuntos de dados e documentos, publicação de apps e fluxos de trabalho públicos, e entrega via OpenAPI.

O que a base de código atual já oferece:

- Use o assistente inicial para rotear solicitações de usuários para agentes públicos publicados através de A2A, ou transforme requisitos em linguagem natural em novos fluxos de criação de aplicativos de IA.
- Crie e gerencie aplicativos de IA a partir de um workspace dedicado com rascunho, publicação, análise, comparação de versões e comparação de prompts.
- Ative a Pesquisa Profunda (Deep Research) para que o app decomponha tarefas complexas e coordene capacidades vinculadas através de execução em múltiplas etapas, adequado para cenários que exigem raciocínio profundo e resultados concretos.
- Crie fluxos de trabalho visualmente com nós para LLMs, chamadas de ferramentas, recuperação de conjuntos de dados, execução de código, requisições HTTP, ramificação, processamento de texto, transformações de template e extração estruturada de parâmetros.
- Gerencie conjuntos de dados, envie documentos, inspecione segmentos e conecte recuperação a agentes e fluxos de trabalho.
- Navegue por apps, ferramentas e fluxos de trabalho públicos através de visualizações estilo loja.
- Exponha apps publicados em REST e SSE através de `POST /api/openapi/chat`.

Em Configurações → Idioma, escolha entre chinês simplificado, inglês, chinês tradicional, português do Brasil, japonês, alemão e coreano. A preferência é salva no navegador; o idioma padrão continua sendo o chinês simplificado.

## Arquitetura

<a href="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e">
  <img src="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e" alt="Arquitetura básica do chatbot" width="100%" />
</a>

Clique no diagrama para visualizar a imagem de arquitetura em resolução completa.

Veja o [Índice de documentação](/docs/README.md) e o [Índice de documentação em chinês](/docs/README.zh-CN.md).

Guia detalhado em nível de código-fonte: [Documentação de Arquitetura](/docs/architecture.md).

### Tecnologias

- Framework e orquestração de IA: LangChain, LangGraph, orquestração de fluxos de trabalho, chamada de ferramentas, delegação A2A, skills, memória
- Conhecimento e recuperação: RAG, recuperação semântica, recuperação full-text, recuperação híbrida, Weaviate, FAISS
- Backend: Python, Flask, SQLAlchemy, Celery, Flask-SocketIO, Redis, PostgreSQL
- Frontend: Vue 3, JavaScript / TypeScript, Vite, TailwindCSS, Pinia, Vue Flow, Arco Design
- Infraestrutura e entrega: Docker Compose, Nginx, OpenAPI, SSE
- Integração de modelos: OpenAI, Atlas Cloud, DeepSeek, Grok, Google, Moonshot, Tongyi, Wenxin, Ollama, Zhipu

### Patrocinadores

#### Atlas Cloud

<p align="center">
  <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent"><img src="../../ui/public/atlas-cloudXopenagent.jpg" alt="Atlas Cloud" width="560" /></a>
</p>

- Atlas Cloud é um provedor de modelos no OpenRouter. Integre-o neste projeto através de `ATLASCLOUD_API_KEY` e `ATLASCLOUD_API_BASE`.
- Site oficial: [Atlas Cloud](https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent)
- Documentação de integração: [https://www.atlascloud.ai/docs](https://www.atlascloud.ai/docs)

#### EveryInfra

<p align="center">
  <a href="https://everyinfra.com/?ref=openagent"><img src="../../ui/public/everyinfra-x-openagent.png" alt="EveryInfra" width="850" /></a>
</p>

- [EveryInfra](https://everyinfra.com/?ref=openagent) APIs de pesquisa web em tempo real e dados públicos estruturados para agentes e workflows do OpenAgent. O provedor embutido opcional suporta pesquisa com IA, acesso a dados de plataformas e descoberta de catálogo sem API Key.
- Defina `EVERYINFRA_API_KEY` para usar as ferramentas autenticadas. Consulte o [guia de integração do EveryInfra](/docs/everyinfra.md) para mais detalhes.

#### Boxd

<p align="center">
  <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">
    <img src="../../ui/public/boxd-x-openagent.png" alt="Boxd × OpenAgent" width="850" />
  </a>
</p>

- [Boxd](https://docs.boxd.sh/use-cases/oss-integrations/openagent) oferece sandboxes em máquinas virtuais na nuvem para o OpenAgent. Defina `SANDBOX_PROVIDER=boxd` para usá-las. Consulte o [guia de integração](https://docs.boxd.sh/use-cases/oss-integrations/openagent) e a [documentação da sandbox](/docs/sandbox.md).

#### Bloome

<p align="center">
  <img src="../../ui/public/bloome-outreach-tmp.png" alt="Bloome" width="850" />
</p>

- Bloome é uma plataforma de IM com agentes de IA onde você pode interagir com agentes e construir comunidades colaborativas.

<p align="right">(<a href="#readme-top">Voltar ao topo</a>)</p>

## Começando

### Pré-requisitos

- Docker 20.10+
- Docker Compose 2.x
- 8 GB+ de RAM recomendados para a stack completa
- Acesso a pelo menos uma chave de API de provedor de modelos suportado

### Instalação

1. Clone o repositório.

   ```bash
   git clone https://github.com/Haohao-end/openagent.git
   cd openagent
   ```

2. Crie o arquivo de ambiente de execução.

   ```bash
   test -f api/.env || cp api/.env.example api/.env
   ```

3. Revise as configurações mínimas necessárias em `api/.env`.

   - `JWT_SECRET_KEY`
   - `POSTGRES_PASSWORD`
   - `REDIS_PASSWORD`
   - `WEAVIATE_API_KEY`
   - `VITE_API_PREFIX`
   - Pelo menos uma chave de provedor como `OPENAI_API_KEY`, `ATLASCLOUD_API_KEY`, `DEEPSEEK_API_KEY` ou `DASHSCOPE_API_KEY`

   Para o Docker Compose, defina também o mesmo `WEAVIATE_API_KEY` em `docker/.env`. O Compose lê esse arquivo para configurar a lista de chaves permitidas do Weaviate; `api/.env` fornece a chave para os serviços OpenAgent.

   **Atualização de uma instalação existente:** Faça backup dos dados do PostgreSQL e do Weaviate e preserve os arquivos de configuração existentes. Antes de iniciar a nova versão, atualize o Weaviate uma versão secundária por vez. Consulte o [guia de configuração do Docker](../../docker/README.md).

4. Inicie a stack Docker.

   ```bash
   cd docker
   docker compose up -d --build
   ```

5. Abra os serviços locais.

   | Serviço | URL | Notas |
   | --- | --- | --- |
   | Frontend | http://localhost:3000 | UI web Vue 3 |
   | API | http://localhost:5001 | API REST Flask |
   | Nginx | http://localhost | Proxy reverso |

### Desenvolvimento Local

Para desenvolvimento local, inicie apenas os serviços Docker de suporte; a API e a UI são executadas diretamente na sua máquina. Isso evita construir ou iniciar os contêineres de API, UI, Celery ou Nginx:

```bash
cd docker
docker compose up -d --no-build llmops-db llmops-redis llmops-weaviate
docker compose ps llmops-db llmops-redis llmops-weaviate
```

Use `localhost` e as portas publicadas para PostgreSQL, Redis e Weaviate na sua configuração local `api/.env`. Veja [Configuração Docker](../../docker/README.md) para detalhes. Mantenha o `docker compose up -d --build` em stack completa para implantação em contêineres, não para este fluxo local.

Defina `SQLALCHEMY_DATABASE_URI` em `api/.env` de acordo com o usuário, a senha, o banco de dados e a porta publicada do PostgreSQL local. Execute os comandos de API, Celery e frontend em terminais separados, a partir da raiz do repositório. Aplique as migrações apenas ao banco local desejado; faça backup dos dados existentes antes.

Backend:

```bash
cd api
pip install -r requirements.txt
flask --app app.http.app:app db upgrade --directory internal/migration
flask --app app.http.app:app run --port 5001
```

Worker do Celery (tarefas em segundo plano):

```bash
cd api
celery -A app.http.app:celery worker --loglevel=info
```

Frontend:

```bash
cd ui
npm install
npm run serve
```

O Vite serve o frontend na porta `5173` por padrão. A configuração do frontend resolve a base da API a partir de `VITE_API_PREFIX`, e o desenvolvimento local comumente faz proxy de `/api` para o backend Flask.

Comandos úteis:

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

<p align="right">(<a href="#readme-top">Voltar ao topo</a>)</p>

## Uso

### 1. Experiência do Assistente Inicial

<img width="2560" height="1418" alt="OpenAgent Assistente Inicial" src="https://github.com/user-attachments/assets/7ebb7827-838b-4bd2-b522-9f544f32416a" />

Use a página inicial como o ponto de entrada padrão do assistente para rotear perguntas dos usuários para os agentes públicos publicados mais relevantes através de A2A, ou descreva uma nova ideia em linguagem natural e acione a criação de aplicativos de IA. A mesma interface também suporta conversas com várias interações, prompts sugeridos, upload de imagens e entrada de áudio.

### 2. Workspace de App e Pesquisa Profunda

<img width="1920" height="1080" alt="OpenAgent Workspace de App Pesquisa Profunda" src="https://github.com/user-attachments/assets/2dd4dc3e-f216-4c8d-96e4-7a2f81e138ae" />

O workspace de app é a área de trabalho principal para um app de IA, não uma página de configurações independente. O lado esquerdo lida com modelos, prompts e vinculação de capacidades. O lado direito é usado para depuração em tempo real, rastros de execução e verificação de resultados. No codebase atual, o termo `Pesquisa Profunda` (Deep Research) no README mapeia para o modo de pensamento profundo atrás de `enable_deep_thinking`.

Capacidades principais:

- Configuração e gerenciamento de versões: gerencie alterações de modelo, lógica de prompt, rascunhos, publicações, comparação de versões, comparação de prompts e duplicação de apps em um só lugar.
- Integração de capacidades: vincule plugins, MCP, Skills, apps de Agent filho, fluxos de trabalho e conjuntos de dados através de um único workspace.
- Execução de tarefas complexas: com a `Pesquisa Profunda` ativada, o app pode dividir o trabalho em etapas e coordenar capacidades vinculadas através de uma cadeia de execução mais longa.
- Sandbox e saída de artefatos: suporta execução de scripts, manuseio de código, geração de arquivos e exportação de anexos para tarefas que precisam de resultados concretos.
- Depuração e verificação de resultados: use o painel do lado direito para executar conversas reais e inspecionar linhas do tempo de execução profunda, estado da tarefa, artefatos produzidos e resultados finais.

Os rastros de execução callable chegam com execuções em tempo real e não são restaurados a partir do histórico de mensagens. Veja o [Guia de Trace](/docs/trace.md) para o ciclo de vida dos eventos e comportamento de persistência.


### 3. Editor Visual de Fluxos de Trabalho

<img width="2560" height="1599" alt="OpenAgent Editor de Fluxos de Trabalho" src="https://github.com/user-attachments/assets/23b510e2-1232-4f52-9262-812a7523ae21" />

Crie fluxos de trabalho com nós como LLM, ferramenta, recuperação de conjuntos de dados, código, requisição HTTP, transformação de template, processador de texto, atribuidor de variáveis, extrator de parâmetros, if/else, início e fim.

### 4. Conjunto de Dados e Recuperação

<img width="2560" height="1418" alt="OpenAgent Gerenciamento de Conjuntos de Dados" src="https://github.com/user-attachments/assets/6f000681-db56-461a-bac9-a2dd5d6cd009" />

Crie conjuntos de dados, envie documentos, inspecione segmentos e conecte nós de recuperação em fluxos de trabalho ou aplicativos de IA para comportamento orientado a conhecimento.

### 5. Entrega OpenAPI

<img width="2560" height="1418" alt="OpenAgent OpenAPI" src="https://github.com/user-attachments/assets/40769d35-89e1-4b76-9686-a431a77a42c7" />

Publique um app e chame-o através de `POST /api/openapi/chat` com respostas padrão ou em streaming, incluindo suporte para identificadores de conversas com várias interações.

Gerencie credenciais e escopos de API Key suportados no [Guia de API Key](/docs/api-keys.md).

<p align="right">(<a href="#readme-top">Voltar ao topo</a>)</p>

## Testes

O repositório já inclui testes automatizados de backend e frontend.

- Backend: `cd api && pytest`
- Testes unitários do frontend: `cd ui && npm run test:unit -- --run`
- Verificação de tipos do frontend: `cd ui && npm run type-check`
- Validação de build do frontend: `cd ui && npm run build`

## Contato

- Link do Projeto: https://github.com/Haohao-end/openagent
- Site: https://openllm.cloud
- Documentação da API: https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417
- DeepWiki: https://deepwiki.com/Haohao-end/openagent

## Agradecimentos

- Obrigado à Atlas Cloud, EveryInfra e Bloome por apoiarem o OpenAgent.
- Agradecimentos especiais ao Rui Yang e Haoyu Wang (Johns Hopkins University) por reportarem de forma responsável um problema de envenenamento de Host Header na construção de URL do ícone de ferramenta integrado e ajudarem a melhorar a segurança deste projeto.
- Agradecimentos especiais ao Ryan B por reportar de forma responsável uma vulnerabilidade SSRF na URL do servidor de ferramentas de API personalizada e ajudar a melhorar a segurança de requisições de saída do projeto.
- Obrigado a 汪钶楠 (Wang Kenan) por reportar uma preocupação de manipulação de argumentos AppleScript no helper de captura de tela do macOS e ajudar a verificar uma correção segura.
- Obrigado a Ugur Celik ([@ucsurf](https://github.com/ucsurf)) por reportar de forma responsável uma preocupação de segurança na renderização de templates de workflow.

<p align="right">(<a href="#readme-top">Voltar ao topo</a>)</p>


