# Fase 3 — Frontend base y personal

**Objetivo:** sistema de diseño operativo y pantallas de admin, mozo y cocina conectadas a la API, usables en escritorio y en móvil.

## Tareas

### Base

- [x] Componentes shadcn: `dialog`, `tabs`, `select`, `dropdown-menu`, `sheet`, `skeleton`, `table`, `form` (añadidos en la Fase 0)
- [ ] Login con Supabase Auth, guardas por rol y redirección según rol
- [ ] `lib/api.ts` con token, errores tipados y TanStack Query
- [ ] Navegación móvil del personal con `Sheet` (la barra lateral se oculta bajo `lg`)
- [ ] Estados vacío, cargando y error en cada vista
- [ ] Toasts con Sonner y confirmaciones con diálogo

### Admin

- [ ] CRUD de mesas con vista de QR descargable
- [ ] CRUD de categorías y platos con imagen (bucket `menu-images`) y alérgenos del vocabulario cerrado
- [ ] Ajustes del restaurante: horarios, IGV, servicio, ubicación

### Mozo

- [ ] Mapa o lista de mesas con estado: libre, ocupada, pide mozo, pide cuenta
- [ ] Abrir y cerrar mesa; ver la cuenta de la sesión
- [ ] Pantalla de pedido (POS) por mesa conectada a la API
- [ ] Lista de llamados con aviso sonoro y resolución

### Cocina (KDS)

- [ ] Columnas Pendiente / Preparando / Listo con Supabase Realtime
- [ ] Temporizador por pedido con colores según el tiempo de espera y aviso sonoro al llegar uno nuevo

### Pulido y pruebas

- [ ] Chips de categoría con icono y botones de 44 px en vistas de mozo (pendiente de la Fase 0)
- [ ] Revisión con skill `ui-polish` y `emil-design-eng`
- [ ] Pruebas de componentes clave con Vitest
- [ ] Prueba E2E con Playwright: mozo crea pedido → cocina lo ve → cambia estado

## Criterios de aceptación

- El flujo mozo crea pedido → cocina lo ve en vivo sin recargar → cambia estado → mozo lo ve.
- Cerrar una mesa deja su estado en "libre" y su cuenta queda registrada.
- Un `waiter` no ve las pantallas de admin.
- Diseño fiel a `docs/design/referencia-pos.png` y usable en móvil de 360 px.

## Archivos clave

`frontend/src/features/{auth,admin,waiter,kitchen}/`, `frontend/src/components/`. Skills: `react-features`, `ui-polish`.
