# Fase 3 — Frontend base y personal

**Objetivo:** sistema de diseño operativo y pantallas de admin, mozo y cocina conectadas a la API, usables en escritorio y en móvil.

## Tareas

### Base

- [x] Componentes shadcn: `dialog`, `tabs`, `select`, `dropdown-menu`, `sheet`, `skeleton`, `table`, `form` (añadidos en la Fase 0)
- [x] Login con Supabase Auth, guardas por rol y redirección según rol
- [x] `lib/api.ts` con token, errores tipados y TanStack Query
- [x] Navegación móvil del personal con `Sheet` (la barra lateral se oculta bajo `lg`)
- [x] Estados vacío, cargando y error en cada vista
- [x] Toasts con Sonner y confirmaciones con diálogo

### Admin

- [x] CRUD de mesas con vista de QR descargable
- [x] CRUD de categorías y platos con imagen (bucket `menu-images`) y alérgenos del vocabulario cerrado
- [x] Ajustes del restaurante: horarios, IGV, servicio, ubicación

### Mozo

- [x] Mapa o lista de mesas con estado: libre, ocupada, pide mozo, pide cuenta
- [x] Abrir y cerrar mesa; ver la cuenta de la sesión
- [x] Pantalla de pedido (POS) por mesa conectada a la API
- [x] Lista de llamados con aviso sonoro y resolución

### Cocina (KDS)

- [x] Columnas Pendiente / Preparando / Listo con Supabase Realtime
- [x] Temporizador por pedido con colores según el tiempo de espera y aviso sonoro al llegar uno nuevo

### Pulido y pruebas

- [x] Chips de categoría con icono y botones de 44 px en vistas de mozo (pendiente de la Fase 0)
- [x] Revisión con skill `ui-polish` y `emil-design-eng`
- [x] Pruebas de componentes clave con Vitest
- [x] Prueba E2E con Playwright: mozo crea pedido → cocina lo ve → cambia estado

## Notas

- Rutas por rol: admin `/staff` (panel, `admin/tables`, `admin/menu`, `admin/settings`), mozo `/staff/floor`, `/staff/orders` y `/staff/pos/:tableId`, cocina `/staff/kitchen`. Al iniciar sesión cada rol va a su pantalla.
- Perfil y rol se leen de Supabase (`profiles` + `restaurants`, protegido por RLS). Los ajustes del restaurante y las imágenes de la carta también van directo a Supabase; el resto, por la API.
- Tiempo real con `useRealtimeInvalidate` (`src/lib/realtime.ts`): invalida queries de TanStack Query. Suena un aviso cuando llega un llamado (salón) o un pedido nuevo (cocina); se silencia desde la campana.
- Lo compartido entre features vive en `src/lib/` (`auth/`, `resources/`, `allergens.ts`) para que un feature no importe de otro.
- `vite.config.ts` reenvía `/api` al backend: en Codespaces el navegador no ve `localhost:8000`.
- Tipos de la API generados desde OpenAPI (`make api-types`, con `npx` porque `openapi-typescript` aún pide TypeScript 5).
- E2E (`npm run e2e`) verificado contra Supabase real: mozo abre la mesa 5, pide, cocina lo ve sin recargar, lo pasa a listo, el mozo sirve, cobra y cierra.

## Criterios de aceptación

- El flujo mozo crea pedido → cocina lo ve en vivo sin recargar → cambia estado → mozo lo ve.
- Cerrar una mesa deja su estado en "libre" y su cuenta queda registrada.
- Un `waiter` no ve las pantallas de admin.
- Diseño fiel a `docs/design/referencia-pos.png` y usable en móvil de 360 px.

## Archivos clave

`frontend/src/features/{auth,admin,waiter,kitchen}/`, `frontend/src/components/`. Skills: `react-features`, `ui-polish`.
