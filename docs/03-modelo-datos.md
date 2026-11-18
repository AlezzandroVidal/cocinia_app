# Modelo de datos

Implementado en `supabase/migrations/`. Todas las tablas de negocio llevan `restaurant_id` y RLS.

## Diagrama

```
restaurants 1─┬─* profiles (staff: admin | waiter | kitchen)
              ├─* dining_tables ──* orders ──* order_items *── menu_items
              │        │                                         │
              │        ├─* waiter_calls              menu_categories 1─* menu_items
              │        └─* reservations
              ├─* knowledge_chunks (RAG, vector 768)
              └─* conversations 1─* messages
```

## Tablas

| Tabla | Propósito | Campos clave |
|---|---|---|
| `restaurants` | Inquilino | `slug` único, `name`, `timezone`, `city` |
| `profiles` | Personal ligado a `auth.users` | `role`, `restaurant_id`, `full_name` |
| `dining_tables` | Mesas con QR | `number`, `seats`, `qr_token`, `pos_x/pos_y/width/height` (canvas) |
| `menu_categories` | Categorías | `name`, `sort_order` |
| `menu_items` | Platos | `price`, `allergens text[]`, `is_available`, `image_url` |
| `orders` | Pedido de una mesa | `status`, `table_id`, `notes` |
| `order_items` | Líneas del pedido | `quantity`, `unit_price`, `notes` |
| `waiter_calls` | Llamado de mozo o cuenta | `kind` (`waiter`/`bill`), `resolved_at` |
| `reservations` | Reservas | `starts_at`, `party_size`, `status`, `email` |
| `knowledge_chunks` | Base del RAG | `source`, `content`, `metadata`, `embedding` |
| `conversations` / `messages` | Trazas del agente | `actor`, `role`, `content` |

## Estados

`order_status`: `draft` (borrador de la mesa) → `pending` → `preparing` → `ready` → `served` (o `cancelled`).
`reservation_status`: `pending`, `confirmed`, `cancelled`, `seated`.

## Planeado (Fase 1, migración de operación)

- `restaurants`: `opening_hours`, `currency`, `tax_rate`, `service_rate`, `latitude`, `longitude`.
- `table_sessions`: una sesión abierta por mesa; `session_id` en `orders`, `waiter_calls` y `conversations`.
- `messages`: métricas del agente (`provider`, `model`, `latency_ms`, tokens, `tool_name`, `prompt_version`).

## Reglas

- `unit_price` se copia al crear la línea: cambiar el precio de la carta no altera pedidos pasados.
- `qr_token` es un UUID aleatorio e independiente del `id`; se puede regenerar si el QR se filtra.
- `allergens` usa un vocabulario cerrado (ver `04-agente.md`) para que el filtro sea exacto.
- Los `knowledge_chunks` de la carta se regeneran desde `menu_items`; los de políticas vienen de documentos subidos.
