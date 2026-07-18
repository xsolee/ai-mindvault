# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

MindVault is a RAG (retrieval-augmented generation) system: ingest text/PDF documents, embed and store them in a local Chroma vector store, and answer questions against that store through a swappable chat LLM. It is a monolith FastAPI backend (`app/`, built on LangChain) with a separate Expo/React Native frontend (`mobile/`) — deliberately two independent deployables, not a merged full-stack app, so the frontend can eventually target web, iOS, and Android from one codebase without touching the backend.

## Setup & commands

```bash
# install (editable, with dev deps)
pip install -e ".[dev]"

# copy env config and adjust as needed
cp .env.example .env

# run the API (reload for dev)
uvicorn app.main:app --reload

# run tests
pytest

# run a single test
pytest tests/test_health.py::test_health
```

Local LLM/embedding provider (default) requires [Ollama](https://ollama.com) with the configured models pulled, e.g.:

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
```

### Docker (recommended — no local Ollama/Python/Node install needed)

```bash
docker compose up --build       # starts ollama, pulls models (one-shot job), the app, and the web frontend
docker compose exec app pytest  # run backend tests inside the app container
docker compose down             # stop; add -v to also drop the ollama/chroma volumes
```

Services: `ollama` (model server), `ollama-pull` (one-shot job, exits after pulling models), `app` (FastAPI backend, port 8000), `web` (Expo web dev server, port 8081). The app container talks to Ollama via the `ollama` service hostname (`OLLAMA_BASE_URL=http://ollama:11434` in `docker-compose.yml`), not `localhost`. The `ollama-pull` service pulls `llama3.2` (3B) + `nomic-embed-text` (~2GB combined) into the shared `ollama_data` volume before `app` starts. Chroma data persists in the `chroma_data` volume across restarts.

**Model choice matters more than it looks.** `llama3.2:1b` was tried first for fast iteration but failed basic RAG reading comprehension — given the correct retrieved chunk verbatim in context, it still denied the answer was present. `llama3.2` (3B) handles the same context correctly and is the current default, though even at 3B expect some answer wording variance between identical queries (local-model sampling, not a bug). If quality issues resurface, suspect the model before the retrieval/prompt code — verify by inspecting `retriever.invoke(question)` directly (see `app/rag/vectorstore.py`) to confirm the right chunks are actually being retrieved before assuming the pipeline is broken.

### Frontend (`mobile/`)

Expo (React Native) app — currently built and verified for the **web** target only; iOS/Android are unbuilt (deliberately: iOS requires Xcode/macOS and can't run in Docker at all; Android emulation in Docker is unreliable on Windows, so both are left for when there's a real device/Mac to test against).

```bash
cd mobile
npm install
npm run web          # local dev server, no Docker

# or, via Docker (matches docker-compose.yml's `web` service):
docker compose up --build web
```

`EXPO_PUBLIC_API_URL` (set in `docker-compose.yml`'s `web` service, or `mobile/.env` for local dev) is inlined into the JS bundle **at build/start time**, not read at runtime — changing it requires restarting the Expo dev server (or rebuilding the Docker image). It must resolve on the **host/browser**, not the Docker network: the fetch calls run client-side in the browser, so `http://localhost:8000` is correct, `http://app:8000` (the container-internal hostname) is not.

The backend's `CORS_ORIGINS` setting (`app/config.py`) must include whatever origin the frontend is actually served from (defaults cover `localhost:8081` and `:19006`, Expo's two common web ports) or the browser will block the request with no server-side error to debug from.

## Architecture

**Provider indirection is the core design decision.** `LLM_PROVIDER` and `EMBEDDING_PROVIDER` (env vars, see `.env.example`) independently select between `ollama` / `anthropic` / `openai` for chat and `ollama` / `openai` for embeddings — Anthropic has no embeddings endpoint, so the embedding provider is never tied to the chat provider. `app/rag/llm.py::get_llm()` and `app/rag/embeddings.py::get_embeddings()` are the only places that branch on provider; every branch returns a standard LangChain `BaseChatModel` / `Embeddings`, so nothing downstream (the chain, the vector store) needs to know which provider is active. To add a provider, extend these two factories only.

**Data flow:**
1. `app/rag/ingest.py` — splits input text/PDF into chunks (`RecursiveCharacterTextSplitter`, sized via `CHUNK_SIZE`/`CHUNK_OVERLAP`) and writes them to the vector store.
2. `app/rag/vectorstore.py` — a single `lru_cache`d Chroma instance, persisted to `CHROMA_PERSIST_DIR`. All ingestion and retrieval go through this one accessor.
3. `app/rag/chain.py` — builds the retrieval chain per-request (`retriever | prompt | llm | parser`) rather than caching it, since `get_llm()` is cheap and this keeps provider swaps live without a restart.
4. `app/main.py` — two endpoints: `POST /ingest` (text in, chunk count out) and `POST /query` (question in, answer out). No auth, no streaming yet — both are natural next additions if the API grows.

**Config** (`app/config.py`) is a single `pydantic-settings` `Settings` object loaded once from `.env`; all providers and tuning knobs (chunk size/overlap, retrieval `k`) live there rather than being hardcoded in the modules that use them.

When switching `LLM_PROVIDER` to `anthropic`, the default model is `claude-opus-4-8` (see `ANTHROPIC_MODEL` in `.env.example`) — change only if the user asks for a different Claude model.

**Frontend** (`mobile/App.tsx` + `mobile/src/api.ts`) is intentionally thin: one screen with an ingest form and a query/chat panel, a single `api.ts` module wrapping the two backend endpoints. No navigation library, no state management beyond `useState` — there's nothing yet that needs more than that. Add routing/state infra when a second screen actually requires it, not preemptively.
