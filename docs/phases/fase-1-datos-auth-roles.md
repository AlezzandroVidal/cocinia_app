# Fase 1 — Datos, Auth y roles

**Objetivo:** esquema completo en Supabase con RLS, datos de demo y el primer administrador.

## Tareas

- [ ] Revisar `supabase/migrations/20261118000000_init.sql` y aplicarla (`make db-push`)
- [ ] Cargar `supabase/seed.sql` (restaurante de demo, categorías, platos, mesas)
- [ ] Crear usuario admin en Supabase Auth e insertar su fila en `profiles`:

```sql
insert into profiles (id, restaurant_id, role, full_name)
values ('<uuid del usuario>', (select id from restaurants where slug = 'demo'), 'admin', 'Admin Demo');
```

- [ ] Probar RLS con dos restaurantes: un usuario no debe ver datos del otro
- [ ] Habilitar Realtime en `orders`, `order_items` y `waiter_calls` (la migración ya publica las tablas)
- [ ] Crear bucket `menu-images` en Storage (lectura pública, escritura admin)
- [ ] Generar tipos de TypeScript: `npx supabase gen types typescript --linked > frontend/src/lib/database.types.ts`
- [ ] Documentar el vocabulario de alérgenos en la carta de demo

## Criterios de aceptación

- Un usuario `waiter` no puede editar `menu_items`; un `admin` sí.
- Un usuario de otro restaurante no ve pedidos ajenos.
- `match_knowledge` devuelve resultados ordenados por similitud (se prueba en Fase 5).

## Archivos clave

`supabase/migrations/`, `supabase/seed.sql`, `docs/03-modelo-datos.md`, `docs/07-seguridad-roles.md`
