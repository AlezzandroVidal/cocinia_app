# Fase 3 — Frontend base y personal

**Objetivo:** sistema de diseño operativo y pantallas de admin, mozo y cocina conectadas a la API.

## Tareas

- [ ] Componentes shadcn necesarios: `dialog`, `tabs`, `select`, `dropdown-menu`, `sheet`, `skeleton`, `table`, `form`
- [ ] Login con Supabase Auth, guardas por rol y redirección según rol
- [ ] `lib/api.ts` con token, errores tipados y TanStack Query
- [ ] **Admin:** CRUD de mesas (con vista de QR descargable), categorías y platos con imagen
- [ ] **Mozo:** pantalla de pedido (POS) por mesa, lista de llamados, cambio de estado
- [ ] **Cocina (KDS):** columnas Pendiente / Preparando / Listo con Supabase Realtime y temporizador
- [ ] Estados vacío, cargando y error en cada vista
- [ ] Toasts con Sonner y confirmaciones con diálogo
- [ ] Revisión con skill `ui-polish` y `emil-design-eng`
- [ ] Pruebas de componentes clave con Vitest

## Criterios de aceptación

- El flujo mozo crea pedido → cocina lo ve en vivo sin recargar → cambia estado → mozo lo ve.
- Un `waiter` no ve las pantallas de admin.
- Diseño fiel a `docs/design/referencia-pos.png` y usable en móvil de 360 px.

## Archivos clave

`frontend/src/features/{auth,admin,waiter,kitchen}/`, `frontend/src/components/`. Skills: `react-features`, `ui-polish`.
