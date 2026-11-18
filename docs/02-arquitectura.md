# Arquitectura

## Vista general

```
┌──────────────────────────── Frontend (React) ────────────────────────────┐
│  Cliente (QR)     Mozo / Cocina (KDS)       Admin                        │
│  /r/:slug/mesa/:t /staff/*                  /staff/admin/*               │
└───────┬───────────────────┬─────────────────────┬────────────────────────┘
        │ X-Table-Token     │ Bearer JWT          │ Bearer JWT
        ▼                   ▼                     ▼
┌────────────────────────── Backend (FastAPI) ─────────────────────────────┐
│  core/      config · security · deps (get_actor)                         │
│  modules/   tables · menu · orders · calls · reservations · reports · staff
│  agent/     runner ── llm (failover) ── rag ── tools por rol             │
└───────┬───────────────────────────────────────────────┬──────────────────┘
        │ service key                                   │ OpenAI-compatible
        ▼                                               ▼
┌──────── Supabase ────────┐                   ┌──── LLM providers ────┐
│ Postgres + RLS + pgvector│                   │ Gemini · Groq · OpenRouter
│ Auth · Realtime · Storage│                   └───────────────────────┘
└──────────────────────────┘
        ▲ Realtime (JWT del personal, protegido por RLS)
        └──── Frontend: cocina y llamados en vivo
```

## Decisiones clave

| Decisión | Motivo | ADR |
|---|---|---|
| Monorepo | Un Codespace, un historial, CI único | — |
| Cliente QR sin cuenta, vía backend | Fricción cero y RLS sencilla (el cliente nunca toca la BD) | 0002 |
| Personal con Supabase Auth + RLS | Seguridad en la base; Realtime directo para cocina | 0002 |
| LLM por interfaz OpenAI-compatible con failover | Cuotas gratuitas cambiantes; sin lock-in | 0003 |
| RAG en pgvector (mismo Supabase) | Un solo servicio de datos | 0001 |
| Tools del agente como código con roles | Acciones reales, auditables y probables | 0001 |

## Flujo: pedido por conversación

1. El comensal escanea `/r/{slug}/mesa/{token}`; el frontend guarda el token.
2. Envía un mensaje a `POST /api/v1/agent/chat` con `X-Table-Token`.
3. `get_actor` resuelve restaurante y mesa; rol = `customer`.
4. `runner` arma el prompt del rol y las tools permitidas, y llama al LLM.
5. El LLM pide `search_knowledge` (RAG), luego `add_order_item` y `confirm_order`.
6. Cada tool valida con Pydantic, comprueba rol y escribe en Supabase con el contexto de la mesa.
7. El pedido aparece en cocina por Realtime. El agente responde con el resumen.

## Capas del backend

```
router  →  service  →  db (Supabase)
   ↓
 agent  →  tools  →  service / db
```

Los routers no contienen lógica. Las tools del agente reutilizan los servicios cuando existen, para que API y agente se comporten igual.

## Estructura de carpetas

```
backend/app/
  main.py            create_app(): CORS, routers
  core/              config, deps, errors
  db/                cliente Supabase + run_db
  modules/<feature>/ router.py · schemas.py · service.py
  agent/             llm.py · runner.py · rag.py · prompts.py · router.py · tools/

frontend/src/
  app/               router, providers
  features/<name>/   api.ts · hooks/ · components/ · pages/
  components/        ui/ (shadcn) · layout/
  lib/               utils, supabase, api
  styles/            index.css (tokens Tailwind)
```

## No funcionales

- **Seguridad:** RLS en toda tabla; service key solo en backend; tools con rol; límites de longitud de mensaje.
- **Disponibilidad del LLM:** failover entre proveedores; mensaje amable si todos fallan.
- **Rendimiento:** respuestas del agente por streaming (Fase 5, mejora); índices por `restaurant_id`.
- **Observabilidad:** logs estructurados y tabla `messages` como traza de conversaciones.
- **Escalabilidad:** módulos desacoplados; multi-restaurante por `restaurant_id`.
