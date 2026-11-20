# API

Base: `/api/v1` (excepto `/health`, en la raíz). Documentación interactiva en `/docs` (OpenAPI).

## Autenticación

| Tipo | Cabecera | Roles resultantes |
|---|---|---|
| Personal | `Authorization: Bearer <jwt de Supabase>` | `admin`, `waiter`, `kitchen` |
| Cliente (QR) | `X-Table-Session: <token de sesión>` | `customer` |

El cliente canjea el `qr_token` de la mesa en `POST /public/session` y recibe un token firmado (4 h) ligado a la **sesión de mesa**. Si el mozo cierra la mesa, el token deja de servir aunque no haya vencido. El QR no viaja en las demás peticiones.

`staff` = `admin`, `waiter`, `kitchen`. `front` = `admin`, `waiter`.

## Endpoints

| Método | Ruta | Roles | Notas |
|---|---|---|---|
| GET | `/health` | público | Raíz, sin `/api/v1` |
| POST | `/public/session` | público (con límite) | `{qr_token}` → `{token, expires_at, table_number, restaurant_name}`; abre la sesión si la mesa está libre; `409 restaurant_closed` fuera de horario |
| GET | `/public/menu` | customer | Carta agrupada por categoría |
| GET | `/public/bill` | customer | Cuenta de su sesión |
| GET | `/public/restaurant` | customer | Nombre, moneda, horario e `is_open` según su zona horaria |
| GET | `/orders/mine` | customer | Pedidos enviados de su sesión (sin el borrador) |
| GET / POST | `/tables` | staff / admin | POST `{count, seats}` numera tras la última mesa |
| PATCH / DELETE | `/tables/{id}` | admin | DELETE desactiva (conserva historial); `409 table_in_use` si está ocupada |
| POST | `/tables/{id}/regenerate-qr` | admin | Invalida el QR anterior |
| GET | `/tables/floor` | staff | `{floors, tables, elements}`: pisos, mesas activas con su piso y elementos fijos (barra, paredes…) |
| PUT | `/tables/floor` | admin | Guarda el salón completo: `{floors: [{key, name, level}], tables: [{id?, floor, number, seats, shape, area, pos_x, pos_y, width, height, rotation}], elements: [{floor, kind, label?, …}]}`. Sin `id` crea la mesa; las que faltan se desactivan (`409 table_in_use` si tienen comensales); `floor` es el id del piso o una clave temporal de un piso nuevo; `422 duplicate_number` |
| POST | `/tables/layout-from-photo` | admin | Multipart `file` (foto o plano del salón) → `{tables: [{pos_x, pos_y, width, height, shape}]}` en orden de lectura, sin guardar |
| POST | `/tables/{id}/sessions` | front | Abre la mesa; `409 session_already_open` |
| GET | `/sessions` | staff | Sesiones abiertas |
| POST | `/sessions/{id}/close` | front | `409 session_has_active_orders`; cancela el borrador y resuelve llamados |
| GET | `/sessions/{id}/bill` | staff | Cuenta con IGV desglosado |
| GET / POST | `/menu/categories` | staff / admin | |
| PATCH / DELETE | `/menu/categories/{id}` | admin | |
| GET / POST | `/menu/items` | staff / admin | `allergens` solo del vocabulario cerrado |
| PATCH / DELETE | `/menu/items/{id}` | admin | DELETE con pedidos → `409 in_use` |
| PATCH | `/menu/items/{id}/availability` | staff | `{available}` |
| GET | `/orders/draft` | customer, front | Personal: `?table_id=` |
| POST | `/orders/draft/items` | customer, front | `{menu_item_id, quantity, notes, table_id?}`; mismo plato y nota suma cantidad; `409 item_unavailable` |
| DELETE | `/orders/draft/items/{line_id}` | customer, front | Personal: `?table_id=` |
| POST | `/orders/{id}/confirm` | customer, front | `draft → pending`, idempotente; `409 empty_order`. Cuerpo opcional `{source: menu|agent}` (el personal siempre queda como `staff`) |
| GET | `/orders` | staff | `?status=pending&status=preparing`, `limit`, `offset` |
| GET | `/orders/history` | staff | Historial del más reciente al más antiguo: `start`, `end` (días locales; sin fechas, hoy), `status` repetible, `limit`, `offset`; incluye `source` |
| PATCH | `/orders/{id}/status` | staff | Según rol (ver abajo); `409 invalid_transition` |
| POST | `/calls` | customer | `{kind: waiter | bill}`; no duplica uno pendiente |
| GET | `/calls` | staff | Pendientes, con número de mesa |
| PATCH | `/calls/{id}/resolve` | front | |
| POST | `/agent/chat` | todos | Ver contrato abajo (Fase 5) |
| GET | `/reservations` | staff | `?day=` o `?start=&end=` (días locales, hasta un año); reservas con número de mesa |
| POST | `/reservations` | customer, front | `{guest_name, email?, party_size, starts_at, area: any|indoor|terrace, notes?}`; hora sin zona = hora del restaurante; `409 outside_hours`, `no_availability`, `400 past_time` |
| GET | `/reservations/availability?day=&party_size=` | customer, front | Huecos de 30 min con disponibilidad por zona |
| PATCH | `/reservations/{id}/status` | front | `confirmed`, `seated`, `cancelled` |
| POST | `/public/reservations/cancel` | público | `{token}` del enlace del correo (un solo uso) |
| GET | `/weather?at=` | customer, front | Pronóstico Open-Meteo y zona sugerida |
| GET | `/reports/sales` | admin | `?days=` o `?start=&end=`: total, pedidos, ticket promedio, por día, por mesa, platos y horas |
| GET / POST | `/staff` | admin | POST `{email, full_name, role}` devuelve `temporary_password` una sola vez; no reutiliza cuentas (`409 email_in_use`) |
| PATCH | `/staff/{id}` | admin | `{role?, is_active?}`; nunca sobre uno mismo (`409 cannot_change_self`) |
| GET / POST | `/knowledge` | admin | Fragmentos con estado de embedding; POST `{source, title, text}` |
| POST | `/knowledge/upload` | admin | Multipart `file` (.txt, .md, .pdf ≤ 5 MB) y `source` |
| DELETE | `/knowledge/{id}` | admin | |
| POST | `/knowledge/reindex` | admin | Regenera la carta y calcula embeddings si hay clave |
| POST | `/menu/import-image` | admin | Multipart `file` (JPEG, PNG, WebP ≤ 5 MB) → vista previa sin guardar |
| POST | `/menu/import` | admin | `{items}` crea categorías y platos; omite repetidos |
| GET | `/insights/summary?days=` | admin | Conversaciones, conversión, ticket bot vs. manual, latencia p50/p95, errores, respaldo, tokens por día, proveedores, versiones del prompt, tools y estado |
| GET | `/insights/model` | admin | Cadena de proveedores configurada y ficha del modelo propio (datos, curva de pérdida, métricas base vs. ajustado por escenario, evaluación del agente); la ficha sale de `make model-card` |
| GET | `/insights/conversations?days=&role=&table=` | admin | Últimas 50 conversaciones con resumen |
| GET | `/insights/conversations/{id}` | admin | Mensajes y tools con argumentos, resultado y métricas |
| GET | `/insights/unanswered?status=` | admin | Preguntas sin respuesta |
| POST | `/insights/unanswered/{id}/answer` | admin | `{answer}` crea una FAQ y calcula su embedding si hay clave |
| POST | `/insights/unanswered/{id}/dismiss` | admin | |
| PUT | `/agent/messages/{id}/rating` | dueño de la conversación | `{rating: 1 | -1 | null}` |
| GET | `/agent/conversations` | todos | Chats propios (comensal: de su sesión) con título y fecha |
| GET | `/agent/conversations/{id}/messages` | dueño | Mensajes vigentes del chat (sin los reemplazados) |
| PATCH | `/agent/conversations/{id}` | dueño | `{title}` renombra |
| DELETE | `/agent/conversations/{id}` | dueño | Oculta el chat; la auditoría se conserva |
| POST | `/agent/attachments` | todos | Multipart `file` (imagen, PDF, TXT, MD ≤ 5 MB) → `{name, kind, text}` |

### Estados del pedido

| De → a | Roles |
|---|---|
| `pending → preparing`, `preparing → ready` | kitchen, admin |
| `ready → served` | waiter, admin |
| `draft/pending → cancelled` | waiter, admin |

### Dinero

Los importes se devuelven como número con 2 decimales. Los precios de carta **incluyen IGV**: la cuenta devuelve `subtotal`, `service`, `total`, `taxable` (op. gravada) y `tax` (IGV), con redondeo a céntimos.

## Contrato de `/agent/chat`

Solicitud (con `Authorization` del personal o `X-Table-Session` del comensal):

```json
{
  "message": "Soy alérgico al maní, ¿qué me recomiendas?",
  "conversation_id": "opcional",
  "edit_message_id": "opcional: id de un mensaje propio que se reescribe",
  "attachments": [{ "name": "carta.png", "kind": "image", "text": "…" }]
}
```

Respuesta `text/event-stream`. Cada evento es `event: <tipo>` + `data: <json>`:

| Evento | Datos | Uso en la interfaz |
|---|---|---|
| `meta` | `{conversation_id, user_message_id}` | Guardar el chat y el id del mensaje (para editarlo) |
| `tool` | `{name, label, ok}` | Chip "Buscando en la carta…" |
| `items` | `{items: [{id, name, price, image_url, allergens}]}` | Tarjetas de plato con «Añadir» |
| `cart` | `{}` | Refrescar el carrito |
| `confirm` | `{order_id, lines, total}` | Tarjeta «Confirmar pedido» (llama a `POST /orders/{id}/confirm`) |
| `confirm_action` | `{title, description, method, path, body}` | Tarjeta «Confirmar» del personal: llama a ese endpoint con su token |
| `delta` | `{text}` | Texto de la respuesta mientras llega |
| `error` | `{code: "llm_unavailable", detail}` | Mensaje amable; el resto del sistema sigue |
| `done` | `{message_id}` | Fin del turno; el id permite valorar la respuesta |

El historial vive en el servidor; un `conversation_id` de otra mesa o usuario se ignora y se abre una conversación nueva.

## Errores

Formato único: `{ "detail": "mensaje", "code": "snake_case" }`. Cada respuesta incluye `X-Request-ID` (se respeta el que envíe el cliente).

| Código | HTTP | Cuándo |
|---|---|---|
| `unauthorized` | 401 | Sin credenciales, token vencido o mesa cerrada |
| `forbidden` | 403 | Rol sin permiso |
| `not_found` | 404 | No existe o es de otro restaurante |
| `invalid_arguments` | 422 | Cuerpo o parámetros inválidos |
| `rate_limited` | 429 | Demasiadas solicitudes (`/public/*` 60/min, `/agent/chat` 20/min) |
| `llm_unavailable` | 503 | Ningún proveedor de LLM respondió |
| Conflictos 409 | 409 | `restaurant_closed`, `session_already_open`, `no_open_session`, `session_has_active_orders`, `table_in_use`, `item_unavailable`, `empty_order`, `invalid_transition`, `stale_status`, `duplicate_name`, `in_use` |
