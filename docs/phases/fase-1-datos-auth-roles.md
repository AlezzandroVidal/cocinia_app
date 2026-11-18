# Fase 1 — Datos, Auth y roles

**Objetivo:** esquema completo en Supabase con RLS, datos de demo y el primer administrador. El modelo debe soportar desde ya sesiones de mesa, cuenta y métricas del agente para no rehacerlo después.

## Tareas

### Esquema base

- [x] Revisar `supabase/migrations/20261118000000_init.sql` y aplicarla (`make db-push`)
- [x] Cargar `supabase/seed.sql` con `make db-seed` (restaurante de demo, categorías, platos, mesas)
- [x] Conceder privilegios de la Data API (`20261118210000_data_api_grants.sql`)

### Migración de operación (nueva)

- [x] Configuración del restaurante en `restaurants`: `opening_hours jsonb` (por día), `currency` (`PEN`), `tax_rate` (IGV 0.18), `service_rate` (0 por defecto), `latitude`, `longitude` (Open-Meteo usa coordenadas)
- [x] `table_sessions` (`restaurant_id`, `table_id`, `opened_at`, `closed_at`, `opened_by`) con un índice único parcial: una sola sesión abierta por mesa
- [x] `session_id` en `orders`, `waiter_calls` y `conversations` para que los comensales nuevos no vean el pedido ni el chat de los anteriores
- [x] Métricas en `messages`: `provider`, `model`, `latency_ms`, `tokens_in`, `tokens_out`, `tool_name`, `prompt_version`
- [x] RLS en `table_sessions` con el mismo patrón (lectura para el personal; abrir y cerrar mozo y admin)
- [x] Actualizar `seed.sql` con horarios, coordenadas de Lima y textos de políticas y FAQs del restaurante ficticio

### Auth, storage y tipos

- [x] Crear usuario admin en Supabase Auth y su fila en `profiles` con `make create-staff`

- [x] Crear usuarios de prueba `waiter` y `kitchen` para validar permisos
- [x] Crear bucket `menu-images` en Storage (lectura pública, escritura admin), con su migración
- [x] Generar tipos de TypeScript con `make db-types` (`frontend/src/lib/database.types.ts`)
- [x] Documentar el vocabulario de alérgenos en la carta de demo (todos los platos con `allergens` completo)

### Pruebas de RLS

- [x] Pruebas pgTAP en `supabase/tests/` con `make db-test`: dos restaurantes, `waiter` sin escritura en `menu_items`, `admin` con escritura, `anon` sin acceso
- [x] Realtime: `orders`, `order_items`, `waiter_calls` y `table_sessions` publicadas; la visibilidad por restaurante la da RLS (probado en pgTAP). La suscripción en vivo se prueba en la Fase 3

## Notas

- Supabase ya no concede acceso a la Data API sobre `public` por defecto. `20261118210000_data_api_grants.sql` concede privilegios a `service_role` y `authenticated`; `anon` queda sin acceso. Las tablas nuevas los heredan por `alter default privileges`.
- `make db-push` usa `SUPABASE_DB_URL` de `supabase/.env` (pooler en modo sesión, contraseña codificada en URL).
- Cambios de esquema siempre en migraciones nuevas: `init.sql` ya está aplicada.
- Usuarios de demo del restaurante `demo`: `admin@cocinia.test`, `mozo@cocinia.test`, `cocina@cocinia.test`. Las contraseñas no están en el repo; se crean o cambian con `make create-staff`.
- `make db-test` y `make db-seed` contra la BD remota piden confirmación; las pruebas pgTAP corren en una transacción que se revierte.
- La API de Storage necesita una política `SELECT` para borrar o reemplazar objetos, aunque el bucket sea público.

## Criterios de aceptación

- Un usuario `waiter` no puede editar `menu_items`; un `admin` sí.
- Un usuario de otro restaurante no ve pedidos ajenos (prueba pgTAP en verde).
- Una mesa no puede tener dos sesiones abiertas a la vez.
- `match_knowledge` devuelve resultados ordenados por similitud (se prueba en Fase 5).

## Archivos clave

`supabase/migrations/`, `supabase/seed.sql`, `supabase/tests/`, `docs/03-modelo-datos.md`, `docs/07-seguridad-roles.md`. Skill: `supabase-rls`.
