<a id="readme-top"></a>

<div align="center">
  <img src="https://github.com/user-attachments/assets/15024f52-cb4d-4222-bd8e-b7aa385a6f3e" alt="OpenAgent Logo" width="360" />

  <p align="center">
    Eine End-to-End-Plattform für KI-Agenten zum Erstellen, Orchestrieren, Veröffentlichen und Betreiben von KI-Anwendungen.
    <br />
    Flask + LangChain/LangGraph-Backend, Vue-3-Arbeitsbereich, visuelle Workflows, Datensätze, Tools und OpenAPI-Anbindung.
  </p>

  <p align="center">
    <strong>Gesponsert von <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent">Atlas Cloud</a>, <a href="https://everyinfra.com/?ref=openagent">EveryInfra</a>, <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">Boxd</a> und Bloome</strong>
  </p>

  <p align="center">
    <a href="https://openllm.cloud">Webseite besuchen</a>
    ·
    <a href="https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417">API-Dokumentation</a>
  </p>

  <p align="center">
    <a href="../../README.md">English</a> · <a href="../zh-CN/README.md">简体中文</a> · <a href="../zh-TW/README.md">繁體中文</a> · <a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../ja-JP/README.md">日本語</a> · <strong>Deutsch</strong> · <a href="../ko-KR/README.md">한국어</a>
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

## Inhaltsverzeichnis

- [Über das Projekt](#über-das-projekt)
- [Architektur](#architektur)
- [Verwendete Technologien](#verwendete-technologien)
- [Gesponsert von](#gesponsert-von)
- [Erste Schritte](#erste-schritte)
- [Nutzung](#nutzung)
- [Tests](#tests)
- [Kontakt](#kontakt)
- [Danksagungen](#danksagungen)

## Über das Projekt

<img alt="OpenAgent-Produktübersicht" src="https://github.com/user-attachments/assets/0f8f7517-1622-46ea-9554-fb13af4841a1" />

OpenAgent ist eine Full-Stack-Plattform für Teams, die KI-Anwendungen entwickeln, und kein reines Chat-Demo-Projekt. Das Repository kombiniert ein Flask-Backend, Celery-Worker, ein Vue-3-Frontend, visuelle Workflow-Erstellung, Datensatz- und Dokumentenverwaltung, die Veröffentlichung öffentlicher Apps und Workflows sowie die Bereitstellung über OpenAPI.

Was der aktuelle Codestand bereits unterstützt:

- Nutzen Sie den Home-Assistant, um Benutzeranfragen über A2A an veröffentlichte öffentliche Agenten weiterzuleiten, oder verwandeln Sie Anforderungen in natürlicher Sprache in neue KI-App-Erstellungsflüsse.
- Erstellen und verwalten Sie KI-Apps aus einem dedizierten Arbeitsbereich mit Entwurfs-, Veröffentlichungs-, Analyse-, Versionsvergleichs- und Prompt-Vergleichsprozessen.
- Aktivieren Sie Deep Research, damit die App komplexe Aufgaben zerlegt und gebundene Fähigkeiten über eine mehrstufige Ausführung koordiniert, geeignet für Szenarien, die tiefgreifendes Schlussfolgern und konkrete Ausgaben erfordern.
- Entwerfen Sie Workflows visuell mit Knoten für LLMs, Tool-Aufrufe, Datensatzabfrage, Codeausführung, HTTP-Anfragen, Verzweigungen, Textverarbeitung, Vorlagen-Transformationen und strukturierte Parameterextraktion.
- Verwalten Sie Datensätze, laden Sie Dokumente hoch, inspizieren Sie Segmente und verbinden Sie die Abfrage mit Agenten und Workflows.
- Durchsuchen Sie öffentliche Apps, Tools und Workflows über store-artige Ansichten.
- Stellen Sie veröffentlichte Apps über REST und SSE über `POST /api/openapi/chat` bereit.

Unter Einstellungen → Sprache stehen vereinfachtes Chinesisch, Englisch, traditionelles Chinesisch, brasilianisches Portugiesisch, Japanisch, Deutsch und Koreanisch zur Auswahl. Die Auswahl wird im Browser gespeichert; vereinfachtes Chinesisch bleibt die Standardsprache.

## Architektur

<a href="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e">
  <img src="https://github.com/user-attachments/assets/f6bdccf2-a6ff-4924-b68b-ec4d3581796e" alt="Basis-Chatbot-Architektur" width="100%" />
</a>

Klicken Sie auf das Diagramm, um die Architekturabbildung in voller Auflösung anzusehen.

Sehen Sie sich den [Dokumentationsindex](/docs/README.md) und den [chinesischen Dokumentationsindex](/docs/README.zh-CN.md) an.

Detaillierte Informationen zur Quellcode-Ebene: [Architekturdokumentation](/docs/architecture.md).

### Verwendete Technologien

- KI-Framework und Orchestrierung: LangChain, LangGraph, Workflow-Orchestrierung, Tool-Calling, A2A-Delegation, Skills, Memory
- Wissen und Abfrage: RAG, semantische Abfrage, Volltextabfrage, Hybridabfrage, Weaviate, FAISS
- Backend: Python, Flask, SQLAlchemy, Celery, Flask-SocketIO, Redis, PostgreSQL
- Frontend: Vue 3, JavaScript / TypeScript, Vite, TailwindCSS, Pinia, Vue Flow, Arco Design
- Infrastruktur und Bereitstellung: Docker Compose, Nginx, OpenAPI, SSE
- Modell-Integrationen: OpenAI, Atlas Cloud, DeepSeek, Grok, Google, Moonshot, Tongyi, Wenxin, Ollama, Zhipu

### Gesponsert von

#### Atlas Cloud

<p align="center">
  <a href="https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent"><img src="../../ui/public/atlas-cloudXopenagent.jpg" alt="Atlas Cloud" width="560" /></a>
</p>

- Atlas Cloud ist ein Modellanbieter auf OpenRouter. Integrieren Sie es in diesem Projekt über `ATLASCLOUD_API_KEY` und `ATLASCLOUD_API_BASE`.
- Offizielle Webseite: [Atlas Cloud](https://www.atlascloud.ai/?utm_source=github&utm_medium=link&utm_campaign=openagent)
- Integrationsdokumentation: [https://www.atlascloud.ai/docs](https://www.atlascloud.ai/docs)

#### EveryInfra

<p align="center">
  <a href="https://everyinfra.com/?ref=openagent"><img src="../../ui/public/everyinfra-x-openagent.png" alt="EveryInfra" width="850" /></a>
</p>

- [EveryInfra](https://everyinfra.com/?ref=openagent) Echtzeit-Web-Suche und strukturierte öffentliche Daten-APIs für OpenAgent-Agenten und Workflows. Die optionale integrierte Lösung unterstützt KI-Suche, Plattformdaten-Zugriff und einen API-Key-freien Katalog-Durchsuchung.
- Um authentifizierte Tools zu nutzen, legen Sie `EVERYINFRA_API_KEY` fest. Details finden Sie im [EveryInfra-Integrationsleitfaden](/docs/everyinfra.md).

#### Boxd

<p align="center">
  <a href="https://docs.boxd.sh/use-cases/oss-integrations/openagent">
    <img src="../../ui/public/boxd-x-openagent.png" alt="Boxd × OpenAgent" width="850" />
  </a>
</p>

- [Boxd](https://docs.boxd.sh/use-cases/oss-integrations/openagent) stellt Cloud-VM-Sandboxes für OpenAgent bereit. Mit `SANDBOX_PROVIDER=boxd` können Sie diese verwenden. Siehe [Integrationsanleitung](https://docs.boxd.sh/use-cases/oss-integrations/openagent) und [Sandbox-Dokumentation](/docs/sandbox.md).

#### Bloome

<p align="center">
  <img src="../../ui/public/bloome-outreach-tmp.png" alt="Bloome" width="850" />
</p>

- Bloome ist eine KI-Agenten-IM-Plattform, auf der Sie mit KI-Agenten interagieren und kollaborative Gemeinschaften aufbauen können.

<p align="right">(<a href="#readme-top">zurück nach oben</a>)</p>

## Erste Schritte

### Voraussetzungen

- Docker 20.10+
- Docker Compose 2.x
- 8 GB+ RAM empfohlen für den gesamten Stack
- Zugriff auf mindestens einen unterstützten Modellanbieter-API-Schlüssel

### Installation

1. Repository klonen.

   ```bash
   git clone https://github.com/Haohao-end/openagent.git
   cd openagent
   ```

2. Laufzeitumgebungsdatei erstellen.

   ```bash
   test -f api/.env || cp api/.env.example api/.env
   ```

3. Überprüfen Sie die minimal erforderlichen Einstellungen in `api/.env`.

   - `JWT_SECRET_KEY`
   - `POSTGRES_PASSWORD`
   - `REDIS_PASSWORD`
   - `WEAVIATE_API_KEY`
   - `VITE_API_PREFIX`
   - Mindestens ein Anbieter-Schlüssel wie `OPENAI_API_KEY`, `ATLASCLOUD_API_KEY`, `DEEPSEEK_API_KEY` oder `DASHSCOPE_API_KEY`

   Für Docker Compose setzen Sie auch den gleichen `WEAVIATE_API_KEY` in `docker/.env`. Compose liest diese Datei, um die zulässige Schlüsselliste von Weaviate zu konfigurieren; `api/.env` liefert den Schlüssel an die OpenAgent-Dienste.

   **Upgrade einer bestehenden Installation:** Sichern Sie die PostgreSQL- und Weaviate-Daten und behalten Sie Ihre vorhandenen Umgebungsdateien. Weaviate muss vor dem Start der neuen Version schrittweise Minor-Version für Minor-Version aktualisiert werden. Siehe [Docker-Einrichtung](../../docker/README.md).

4. Den Docker-Stack starten.

   ```bash
   cd docker
   docker compose up -d --build
   ```

5. Öffnen Sie die lokalen Dienste.

   | Dienst | URL | Hinweise |
   | --- | --- | --- |
   | Frontend | http://localhost:3000 | Vue-3-Web-UI |
   | API | http://localhost:5001 | Flask-REST-API |
   | Nginx | http://localhost | Reverse-Proxy |

### Lokale Entwicklung

Starten Sie für die lokale Entwicklung nur die unterstützenden Docker-Dienste; die API und das UI laufen direkt auf Ihrem Rechner. So vermeiden Sie, die API, das UI, Celery oder Nginx-Container zu bauen oder zu starten:

```bash
cd docker
docker compose up -d --no-build llmops-db llmops-redis llmops-weaviate
docker compose ps llmops-db llmops-redis llmops-weaviate
```

Verwenden Sie localhost und die veröffentlichten Ports für PostgreSQL, Redis und Weaviate in Ihrer lokalen `api/.env`-Konfiguration. Einzelheiten finden Sie in der [Docker-Einrichtung](../../docker/README.md). Verwenden Sie `docker compose up -d --build` für die Container-basierte Bereitstellung, nicht diesen lokalen Arbeitsablauf.

Setzen Sie `SQLALCHEMY_DATABASE_URI` in `api/.env` passend zu Benutzername, Passwort, Datenbankname und veröffentlichtem Port der lokalen PostgreSQL-Instanz. Führen Sie die Befehle für API, Celery und Frontend jeweils in einem eigenen Terminal aus dem Stammverzeichnis des Repositorys aus. Wenden Sie Migrationen nur auf die vorgesehene lokale Datenbank an; sichern Sie vorhandene Daten vorher.

Backend:

```bash
cd api
pip install -r requirements.txt
flask --app app.http.app:app db upgrade --directory internal/migration
flask --app app.http.app:app run --port 5001
```

Celery-Worker (Hintergrundaufgaben):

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

Vite bedient das Frontend standardmäßig über Port `5173`. Die Frontend-Konfiguration löst die API-Basis aus `VITE_API_PREFIX` auf, und bei der lokalen Entwicklung wird `/api` häufig auf das Flask-Backend weitergeleitet.

Nützliche Befehle:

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

<p align="right">(<a href="#readme-top">zurück nach oben</a>)</p>

## Nutzung

### 1. Home-Assistant-Erlebnis

<img width="2560" height="1418" alt="OpenAgent Home Assistant" src="https://github.com/user-attachments/assets/7ebb7827-838b-4bd2-b522-9f544f32416a" />

Nutzen Sie die Startseite als standardmäßigen Assistant-Einstiegspunkt, um Benutzerfragen über A2A an die am besten passenden veröffentlichten öffentlichen Agenten weiterzuleiten, oder beschreiben Sie eine neue Idee in natürlicher Sprache und lösen Sie die KI-App-Erstellung aus. Die gleiche Oberfläche unterstützt auch Multi-Turn-Chat, vorgeschlagene Prompts, Bild-Upload und Audioeingang.

### 2. App-Arbeitsbereich und Deep Research

<img width="1920" height="1080" alt="OpenAgent App Workspace Deep Research" src="https://github.com/user-attachments/assets/2dd4dc3e-f216-4c8d-96e4-7a2f81e138ae" />

Der App-Arbeitsbereich ist der Hauptarbeitsbereich für eine KI-App, keine eigenständige Einstellungsseite. Auf der linken Seite konfigurieren Sie Modelle und Prompts und binden Funktionen ein. Die rechte Seite dient dem Live-Debugging, der Anzeige von Ausführungsprotokollen und der Ergebnisüberprüfung. Im aktuellen Codestand entspricht der Begriff `Deep Research` im README dem Deep-Thinking-Modus hinter `enable_deep_thinking`.

Wichtige Fähigkeiten:

- Konfiguration und Versionsverwaltung: Verwalten Sie Modelländerungen, Prompt-Logik, Entwürfe, Veröffentlichungen, Versionsvergleich, Prompt-Vergleich und App-Klone an einem Ort.
- Integration von Funktionen: Binden Sie Plugins, MCP, Skills, Child-Agent-Apps, Workflows und Datensätze in einem zentralen Arbeitsbereich ein.
- Komplexe Aufgaben-Ausführung: Mit aktiviertem `Deep Research` kann die App Arbeit in Schritte aufteilen und gebundene Fähigkeiten über eine längere Ausführungskette koordinieren.
- Sandbox und Artefakt-Ausgabe: Unterstützen Sie Script-Ausführung, Code-Handhabung, Dateigenerierung und Anhangsexport für Aufgaben, die konkrete Ausgaben benötigen.
- Debugging und Ergebnisüberprüfung: Nutzen Sie den rechten Bereich, um echte Gespräche auszuführen und tiefe Ausführungszeitlinien, Aufgabenstatus, erzeugte Artefakte und Endergebnisse zu inspizieren.

Aufrufbare Ausführungsprotokolle werden bei Live-Sitzungen bereitgestellt und werden nicht aus dem Nachrichtenverlauf wiederhergestellt. Sehen Sie sich den [Trace-Leitfaden](/docs/trace.md) für den Ereignis-Lebenszyklus und das Persistenzverhalten an.


### 3. Visueller Workflow-Editor

<img width="2560" height="1599" alt="OpenAgent Workflow Editor" src="https://github.com/user-attachments/assets/23b510e2-1232-4f52-9262-812a7523ae21" />

Erstellen Sie Workflows mit Knoten wie LLM, Tool, Datensatzabfrage, Code, HTTP-Anfrage, Vorlagen-Transformation, Textprozessor, Variablen-Zuordner, Parameter-Extraktor, if/else, Start und Ende.

### 4. Datensatz und Abfrage

<img width="2560" height="1418" alt="OpenAgent Dataset Management" src="https://github.com/user-attachments/assets/6f000681-db56-461a-bac9-a2dd5d6cd009" />

Erstellen Sie Datensätze, laden Sie Dokumente hoch, inspizieren Sie Segmente und verbinden Sie Abfrage-Knoten in Workflows oder KI-Apps für wissensaktiviertes Verhalten.

### 5. OpenAPI-Anbindung

<img width="2560" height="1418" alt="OpenAgent OpenAPI" src="https://github.com/user-attachments/assets/40769d35-89e1-4b76-9686-a431a77a42c7" />

Veröffentlichen Sie eine App und rufen Sie sie über `POST /api/openapi/chat` mit standard- oder Streaming-Antworten auf, einschließlich Unterstützung für Mehrturn-Konversations-Identifikatoren.

Verwalten Sie Anmeldeinformationen und unterstützte API-Key-Bereiche im [API-Key-Leitfaden](/docs/api-keys.md).

<p align="right">(<a href="#readme-top">zurück nach oben</a>)</p>

## Tests

Das Repository enthält bereits automatisierte Backend- und Frontend-Tests.

- Backend: `cd api && pytest`
- Frontend-Unit-Tests: `cd ui && npm run test:unit -- --run`
- Frontend-Typüberprüfung: `cd ui && npm run type-check`
- Frontend-Build-Validierung: `cd ui && npm run build`

## Kontakt

- Projekt-Link: https://github.com/Haohao-end/openagent
- Webseite: https://openllm.cloud
- API-Dokumentation: https://s.apifox.cn/c76bd530-fd50-429c-94cc-f0e41c2675d1/api-305434417
- DeepWiki: https://deepwiki.com/Haohao-end/openagent

## Danksagungen

- Danke an Atlas Cloud, EveryInfra und Bloome für die Unterstützung von OpenAgent.
- Besonderer Dank an Rui Yang und Haoyu Wang (Johns Hopkins University) für das verantwortungsvolle Melden eines Host-Header-Poisoning-Problems im integrierten Tool-Icon-URL-Konstruktion und zur Verbesserung der Sicherheit dieses Projekts.
- Besonderer Dank an Ryan B für das verantwortungsvolle Melden einer SSRF-Sicherheitslücke in der benutzerdefinierten API-Tool-Server-URL und zur Verbesserung der ausgehenden Anfragensicherheit des Projekts.
- Danke an 汪钶楠 (Wang Kenan) für das Melden eines AppleScript-Argumentbehandlungs-Problems im macOS-Screenshot-Helfer und zur Hilfe bei der Überprüfung einer sicheren Lösung.
- Danke an Ugur Celik ([@ucsurf](https://github.com/ucsurf)) für das verantwortungsvolle Melden eines Sicherheitsbedenken im Workflow-Templating-Rendering.

<p align="right">(<a href="#readme-top">zurück nach oben</a>)</p>


