# Cocinia

Sistema de gestión para restaurantes cuyo diferencial es un **agente de IA** que opera el sistema: toma pedidos desde el QR de la mesa y ayuda al personal y al administrador a gestionar el negocio.

Proyecto del curso Redes Neuronales Artificiales (URP, 2026-2). Trazabilidad con el enunciado en [`docs/01-enunciado-trazabilidad.md`](docs/01-enunciado-trazabilidad.md).

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | React 19, Vite 8, TypeScript 6, Tailwind CSS 4, shadcn/ui (Radix), lucide-react, Sonner, Vaul, Motion, TanStack Query, React Router 8 |
| Backend | FastAPI, Pydantic 2, supabase-py, cliente OpenAI-compatible (Gemini, Groq, OpenRouter) |
| Datos | Supabase: Postgres, Auth, RLS, Realtime, Storage, pgvector |
| Tooling | uv, ruff, pytest, ESLint, Prettier, Vitest, GitHub Actions |

## Estructura

```
cocinia/
├── .claude/skills/   Skills del agente de código (buenas prácticas del proyecto)
├── .devcontainer/    Configuración de GitHub Codespaces
├── backend/          API FastAPI + agente de IA
├── frontend/         App React (cliente, mozo, cocina, admin)
├── supabase/         Migraciones SQL, RLS y seed
├── docs/             Arquitectura, diseño, fases y ADRs
└── CLAUDE.md         Reglas del proyecto para Claude Code
```

## Cómo está organizado el código

La parte de IA vive en `backend/app/agent/`, con una carpeta por pieza:

```
backend/app/agent/
├── api/        Endpoints del chat (SSE) y de los hilos
├── core/       runner.py (bucle LLM ↔ tools) · prompts.py · stream.py · events.py
├── llm/        client.py: proveedores con failover y embeddings · model_card.json
├── rag/        step1_chunk_documents · step1_chunk_menu · step2_embed_chunks ·
│               step3_search_chunks (el __init__.py tiene el mapa del proceso)
├── tools/      registry.py (valida rol y argumentos) · context.py · shared.py
│               + una tool por dominio: menu_search, knowledge_rag, ordering, call_waiter,
│                 menu_availability, table_setup, floor_orders, floor_service,
│                 staff, reservations, reports
├── chat/       conversations.py · threads.py · attachments.py
└── vision/     Leer la carta o el plano del salón desde una foto

backend/scripts/training/   Dataset del modelo propio (scenarios/, data/, kaggle_shared/)
training/                   Entrenamiento en Kaggle y Modelfile de Ollama
supabase/migrations/        SQL; la búsqueda híbrida está en *_hybrid_search.sql
```

Flujo de una pregunta:

```
Pregunta
   │
   ▼
api/chat_router.py ──► core/runner.py ──► llm/client.py (LLM)
                            ▲                   │
                            │          ¿pide una tool?
                            │          no │      │ sí
                            │             ▼      ▼
                            │       Respuesta  tools/registry.py ── ¿el rol puede? ¿args válidos?
                            │       (SSE)              │
                            │                          ▼
                            │                   tools/<dominio>.py
                            │                          │
                            │          si es search_knowledge (RAG):
                            │            rag/step3_search_chunks.py
                            │              → embedding de la pregunta (Gemini, 768 dim.)
                            │              → match_knowledge_hybrid: pgvector + texto
                            │              → fusión RRF
                            │              → umbral de similitud
                            │                          │
                            └──────── resultado ───────┘   (máximo 6 vueltas)
                     el LLM lee los fragmentos y redacta la respuesta
```

## Arranque en Codespaces

1. Sube este repo a GitHub y abre un Codespace. `scripts/setup.sh` instala todo solo.
2. Crea un proyecto en [supabase.com](https://supabase.com) y copia las claves.
3. Completa `backend/.env`, `frontend/.env` y `supabase/.env` (los crea `setup.sh` desde sus `.env.example`).
4. Aplica el esquema y los datos de demo: `make db-push && make db-seed`.
5. Corre `make api` y `make web` en dos terminales.

| Comando | Qué hace |
|---|---|
| `make setup` | Instala dependencias de backend y frontend |
| `make api` | API en `http://localhost:8000` (docs en `/docs`) |
| `make web` | Frontend en `http://localhost:5173` |
| `make test` | Pruebas de backend y frontend |
| `make lint` | ruff + ESLint + tipos |
| `make db-push` | Aplica migraciones a Supabase |
| `make db-seed` | Carga `supabase/seed.sql` (datos de demo) |
| `make db-test` | Pruebas de RLS con pgTAP (necesita Docker) |
| `make db-types` | Genera los tipos TypeScript de la BD |
| `make create-staff ARGS='…'` | Crea o actualiza un usuario del personal |
| `make db-demo-history` | 30 días de pedidos de ejemplo para los reportes (`ARGS=--clear` los borra) |
| `make load-test` | Prueba de carga ligera con varias mesas a la vez (con `make api` corriendo) |
| `make demo-qr` | QR de la mesa de demo en `mesa-demo.png` (fuera de git) |
| `make export-dataset` | Exporta el dataset del RAG a `docs/evaluacion/dataset-rag.json` |
| `make train-data` / `train-push` / `train-status` / `train-pull` | Dataset, entrenamiento en Kaggle y descarga del modelo propio (`training/README.md`) |
| `make model-create` | Registra el modelo descargado en Ollama |
| `make model-card` | Actualiza la ficha del modelo propio que muestra el resumen del admin |
| `make api-types` | Regenera los tipos TypeScript de la API (con `make api` corriendo) |
| `cd frontend && npm run e2e` | Prueba E2E con Playwright; requiere `make api`, `make web` y las variables `E2E_WAITER_EMAIL`, `E2E_WAITER_PASSWORD`, `E2E_KITCHEN_EMAIL`, `E2E_KITCHEN_PASSWORD` y `E2E_CUSTOMER_QR` (QR de una mesa libre, desde Mesas y QR). Con `E2E_AGENT=1` también corre la demo completa con el agente (usa el LLM real) |

## Configurar la IA del agente

Pega al menos una clave en `backend/.env` y reinicia `make api`:

| Variable | Dónde obtenerla |
|---|---|
| `GEMINI_API_KEY` | aistudio.google.com/apikey (también embeddings del RAG) |
| `GROQ_API_KEY` | console.groq.com/keys |
| `OPENROUTER_API_KEY` | openrouter.ai/keys |

`LLM_ORDER` define el orden de respaldo (por defecto `gemini,groq,openrouter`). Sin claves, `/agent/chat` responde `llm_unavailable` y el resto del sistema funciona igual.

## Cómo trabajar

Sigue las fases en orden: [`docs/phases/README.md`](docs/phases/README.md). Cada fase tiene objetivo, tareas, criterios de aceptación y archivos que toca.

Con Claude Code: abre el repo, deja que lea `CLAUDE.md` y pídele "ejecuta la Fase N". Las skills de `.claude/skills/` se cargan solas.
