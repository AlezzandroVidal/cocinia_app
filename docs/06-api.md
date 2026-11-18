# API

Base: `/api/v1` (excepto `/health`, en la raíz). Documentación interactiva en `/docs` (OpenAPI).

## Autenticación

| Tipo | Cabecera | Roles resultantes |
|---|---|---|
| Personal | `Authorization: Bearer <jwt de Supabase>` | `admin`, `waiter`, `kitchen` |
| Cliente (QR) | `X-Table-Token: <qr_token>` | `customer` |

## Endpoints

| Método | Ruta | Roles | Fase |
|---|---|---|---|
| GET | `/health` | público | 0 |
| POST | `/agent/chat` | todos | 0 (esqueleto), 5 |
| GET | `/public/menu` | customer | 4 |
| GET/POST | `/tables` | admin | 2 |
| PATCH/DELETE | `/tables/{id}` | admin | 2 |
| POST | `/tables/{id}/regenerate-qr` | admin | 2 |
| GET/POST | `/menu/items` | admin (GET: staff) | 2 |
| PATCH/DELETE | `/menu/items/{id}` | admin | 2 |
| PATCH | `/menu/items/{id}/availability` | staff | 2 |
| GET/POST | `/menu/categories` | admin | 2 |
| GET | `/orders` | staff | 2 |
| POST | `/orders` | customer, waiter | 2 |
| PATCH | `/orders/{id}/status` | staff | 2 |
| GET | `/calls` | staff | 2 |
| POST | `/calls` | customer | 2 |
| PATCH | `/calls/{id}/resolve` | staff | 2 |
| GET/POST | `/reservations` | staff, customer (POST) | 7 |
| GET | `/reports/sales` | admin | 7 |
| GET/POST/DELETE | `/staff` | admin | 6 |
| POST | `/menu/import-image` | admin | 6 |

## Contrato de `/agent/chat`

> Planeado para la Fase 5: `conversation_id` en lugar de `history`, respuesta por SSE y cliente autenticado con `X-Table-Session` (canje del QR en la Fase 2). El contrato de abajo es el del esqueleto actual.


Solicitud:

```json
{ "message": "Soy alérgico al maní, ¿qué me recomiendas?",
  "history": [{ "role": "user", "content": "Hola" }, { "role": "assistant", "content": "¡Hola!" }] }
```

Respuesta:

```json
{ "reply": "Te recomiendo ...", "actions": [{ "tool": "search_knowledge", "ok": true }] }
```

## Errores

Formato único: `{ "detail": "mensaje", "code": "snake_case" }`. Códigos usados: `unauthorized`, `forbidden`, `not_found`, `invalid_arguments`, `llm_unavailable`.
