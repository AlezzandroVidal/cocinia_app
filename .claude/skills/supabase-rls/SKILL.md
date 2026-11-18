---
name: supabase-rls
description: Migraciones, RLS y pgvector en Supabase para Cocinia. Úsala al tocar el esquema, políticas de acceso o búsqueda vectorial.
---

# Supabase en Cocinia

## Migraciones

- Archivos nuevos `supabase/migrations/<timestamp>_<nombre>.sql`. Nunca edites una migración ya aplicada.
- Una migración = un cambio coherente. Incluye RLS en la misma migración que crea la tabla.

## RLS

- Toda tabla con `restaurant_id` tiene RLS activado.
- Las políticas usan `public.current_restaurant_id()` y `public.current_role_name()` (funciones `security definer`), no subconsultas repetidas.
- Escritura de configuración (carta, mesas, personal) solo `admin`. Operación diaria (pedidos, llamados) también `waiter` y `kitchen`.
- Los clientes por QR no usan Supabase directo: pasan por el backend con la service key y el token de mesa.
- La service key nunca llega al frontend.

## Vectores

- `knowledge_chunks.embedding` es `vector(768)`. La dimensión debe coincidir con el modelo de embeddings configurado.
- Búsqueda con la función `match_knowledge(restaurant, embedding, k)`; filtra siempre por restaurante.
- Reindexa chunks cuando cambia la carta (ver `docs/04-agente.md`).
