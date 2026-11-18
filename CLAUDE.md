# Cocinia — reglas del proyecto

Sistema de restaurantes con agente de IA. Monorepo: `backend/` (FastAPI), `frontend/` (React), `supabase/` (SQL). Contexto completo en `docs/`.

## Antes de empezar cualquier tarea

1. Lee la fase activa en `docs/phases/` y respeta sus criterios de aceptación.
2. Lee el doc que aplique: `docs/02-arquitectura.md`, `03-modelo-datos.md`, `04-agente.md`, `05-diseno-ui.md`, `07-seguridad-roles.md`.
3. Trabaja una fase a la vez. No adelantes funcionalidad de fases posteriores.

## Reglas de código

- Modular, simple y escalable. Una responsabilidad por archivo; archivos de menos de 200 líneas.
- Comentarios muy pocos y muy cortos. Solo explican el *porqué*, nunca el *qué*. Nombres claros en lugar de comentarios.
- Código y nombres técnicos en inglés. Textos de interfaz y documentación en español.
- Siempre las últimas versiones estables. Antes de añadir una dependencia, verifica su versión actual (`npm view <pkg> version`, `pip index versions <pkg>`).
- Sin código muerto, sin duplicación, sin abstracciones prematuras.
- Todo cambio con pruebas cuando hay lógica. Corre `make lint` y `make test` antes de dar algo por terminado.

## Backend (FastAPI)

- Estructura por módulos en `app/modules/<feature>/` con `router.py`, `schemas.py`, `service.py`. El router solo valida y delega; la lógica vive en `service.py`.
- Configuración solo vía `app/core/config.py`. Nunca leas variables de entorno en otro lugar.
- Los clientes finales (QR) no tienen cuenta: el backend usa la service key y valida siempre `restaurant_id` y `table_id` del token de mesa.
- Las tools del agente se registran con roles permitidos y se validan con Pydantic. Ver skill `agent-tools`.

## Frontend (React)

- Estructura por features en `src/features/<feature>/` (`components/`, `hooks/`, `pages/`, `api.ts`). Lo compartido va en `src/components/` y `src/lib/`.
- Tailwind CSS 4 con los tokens de `src/styles/index.css`. Nunca valores de color o radio sueltos.
- Componentes siempre de librerías: shadcn/ui (Radix) para base, lucide-react para iconos, Sonner para toasts, Vaul para drawers, Motion para animación. No construyas componentes nativos propios si existe uno en estas librerías.
- Datos del servidor con TanStack Query. Estado local mínimo.
- Diseño y movimiento: skill `ui-polish` y `docs/05-diseno-ui.md`. Referencia visual: maquetación de `docs/design/referencia-pos.png` y colores del logo (`frontend/src/assets/brand/`).

## Base de datos

- Cambios solo mediante migraciones nuevas en `supabase/migrations/` (nunca editar una ya aplicada).
- Toda tabla con `restaurant_id` lleva RLS. Ver skill `supabase-rls`.

## Skills del proyecto

`ui-polish`, `clean-code`, `fastapi-modules`, `react-features`, `supabase-rls`, `agent-tools`. Además, `scripts/install-skills.sh` instala la skill de diseño de Emil Kowalski (`emilkowalski/skills`, skill `emil-design-eng`).

## Entrega

Cada fase termina con: lint y pruebas en verde, doc de la fase actualizado (casillas marcadas) y commit con mensaje convencional (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
