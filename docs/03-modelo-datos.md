# Modelo de datos

Implementado en `supabase/migrations/`. Todas las tablas de negocio llevan `restaurant_id` y RLS.

## Diagrama

```
restaurants 1─┬─* profiles (staff: admin | waiter | kitchen)
              ├─* dining_tables ──* table_sessions ──* orders ──* order_items *── menu_items
              │        │                  └─* waiter_calls                          │
              │        └─* reservations                         menu_categories 1─* menu_items
              ├─* knowledge_chunks (RAG, vector 768)
              └─* conversations 1─* messages
```

## Tablas

| Tabla | Propósito | Campos clave |
|---|---|---|
| `restaurants` | Inquilino y su configuración | `slug` único, `name`, `timezone`, `city`, `opening_hours`, `currency`, `tax_rate`, `service_rate`, `latitude`, `longitude` |
| `profiles` | Personal ligado a `auth.users` | `role`, `restaurant_id`, `full_name` |
| `floors` | Pisos del salón | `name`, `level`; todo restaurante tiene al menos uno |
| `dining_tables` | Mesas con QR | `number`, `seats`, `qr_token`, `pos_x/pos_y/width/height` (canvas), `shape`, `area`, `rotation`, `floor_id` (sin piso = el primero) |
| `floor_elements` | Elementos fijos del plano | `kind` (`wall`, `bar`, `door`, `window`, `plant`, `kitchen`, `cashier`, `restroom`, `stairs`, `zone`), `label`, posición, tamaño, `rotation`, `floor_id`; lectura del personal, escritura del admin (RLS) |
| `menu_categories` | Categorías | `name` único por restaurante, `sort_order` |
| `menu_items` | Platos | `name` único por restaurante, `price`, `allergens text[]`, `is_available`, `image_url`, `prep_minutes` (tiempo estimado de cocina, opcional) |
| `table_sessions` | Grupo de comensales en una mesa | `opened_at`, `closed_at`, `opened_by`; una sola abierta por mesa |
| `orders` | Pedido de una mesa | `status`, `table_id`, `session_id`, `notes` (petición del comensal para todo el pedido), `source` (`menu`, `agent`, `staff`: origen para medir la conversión del bot), `preparing_at`, `ready_at`, `served_at` (los pone un trigger al cambiar de estado), `demo_tag` (marca de los datos de demo) |
| `order_items` | Líneas del pedido | `quantity`, `unit_price`, `notes` |
| `waiter_calls` | Llamado de mozo o cuenta | `kind` (`waiter`/`bill`), `session_id`, `resolved_at` |
| `reservations` | Reservas | `starts_at`, `ends_at`, `party_size`, `status`, `email`, `phone`, `notes`; sin choques por mesa (restricción `exclude`) |
| `knowledge_chunks` | Base del RAG | `source`, `content`, `metadata`, `embedding` |
| `conversations` / `messages` | Trazas y métricas del agente | `actor` (incluye `visitor`, el visitante de la landing), `session_id`, `visitor_id`, `role`, `content`, `provider`, `model`, `latency_ms`, `tokens_in/out`, `tool_name`, `prompt_version`, `rating` (👍 1 / 👎 -1), `error`, `failover` |
| `unanswered_questions` | Preguntas que el RAG no pudo responder | `question`, `status` (`open`, `answered`, `dismissed`), `conversation_id`; solo admin (RLS) |

## Estados

`order_status`: `draft` (borrador de la mesa) → `pending` → `preparing` → `ready` → `served` (o `cancelled`).
`reservation_status`: `pending`, `confirmed`, `cancelled`, `seated`.

## Storage

Bucket público `menu-images`: rutas `<restaurant_id>/<archivo>`; solo el admin de ese restaurante sube, reemplaza o borra. JPEG, PNG o WebP de hasta 5 MB.

`opening_hours` usa claves `mon`…`sun` con una lista de rangos `["HH:MM", "HH:MM"]`; una lista vacía significa cerrado.

## Reglas

- `unit_price` se copia al crear la línea: cambiar el precio de la carta no altera pedidos pasados.
- Una mesa abierta tiene una sola `table_sessions` sin `closed_at`; pedidos, llamados y chats se asocian a ella para no mezclar grupos de comensales.
- `qr_token` es un UUID aleatorio e independiente del `id`; se puede regenerar si el QR se filtra.
- `allergens` usa un vocabulario cerrado (ver `04-agente.md`) para que el filtro sea exacto.
- Los `knowledge_chunks` de la carta se regeneran desde `menu_items`; los de políticas vienen de documentos subidos.
