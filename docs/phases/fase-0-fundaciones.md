# Fase 0 — Fundaciones

**Objetivo:** repositorio listo, entorno reproducible y esqueleto que compila y pasa CI.

## Tareas

- [x] Monorepo con `backend/`, `frontend/`, `supabase/`, `docs/`
- [x] `CLAUDE.md`, skills de proyecto y documentación base
- [x] Devcontainer para Codespaces (Node 22, Python 3.13, uv)
- [x] Backend: app factory, config, `/health`, registro de tools con roles, bucle del agente, pruebas
- [x] Frontend: Vite, React, Tailwind 4 con tokens del diseño, layout con barra lateral, pantalla de pedido de ejemplo
- [x] CI de GitHub Actions
- [x] Subir a GitHub y abrir el Codespace
- [x] Crear proyecto en Supabase y completar los `.env` (`backend/`, `frontend/` y `supabase/`)
- [x] Ejecutar `scripts/install-skills.sh` (skill `emil-design-eng` de `emilkowalski/skills`)
- [x] Ejecutar `npx shadcn@latest add dialog tabs select dropdown-menu sheet skeleton table form` (ajustados a los tokens)
- [ ] Proteger la rama `main` y activar CI obligatorio (manual: el token del Codespace no tiene permisos de administración y los repos privados gratuitos no admiten protección; ver notas)

## Notas

- El POS es responsive. La navegación móvil del personal (Sheet) queda para la Fase 3.
- Protección de `main`: en *Settings → Branches* (o *Rules*) exigir PR y los checks `backend` y `frontend`. Requiere repo público o GitHub Pro.
- Dependencias al día salvo TypeScript 7 (ADR 0001) y `websockets` 16+ (bloqueado por `realtime` de Supabase).

## Criterios de aceptación

- `make setup`, `make lint`, `make test` y `make web` / `make api` funcionan en un Codespace nuevo.
- `GET /health` responde `{"status": "ok"}`.
- La pantalla de ejemplo del frontend replica el estilo de la referencia.

## Archivos clave

`Makefile`, `.devcontainer/`, `scripts/`, `backend/app/main.py`, `frontend/src/styles/index.css`
