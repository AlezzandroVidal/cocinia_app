# Fase 0 — Fundaciones

**Objetivo:** repositorio listo, entorno reproducible y esqueleto que compila y pasa CI.

## Tareas

- [x] Monorepo con `backend/`, `frontend/`, `supabase/`, `docs/`
- [x] `CLAUDE.md`, skills de proyecto y documentación base
- [x] Devcontainer para Codespaces (Node 22, Python 3.13, uv)
- [x] Backend: app factory, config, `/health`, registro de tools con roles, bucle del agente, pruebas
- [x] Frontend: Vite, React, Tailwind 4 con tokens del diseño, layout con barra lateral, pantalla de pedido de ejemplo
- [x] CI de GitHub Actions
- [ ] Subir a GitHub y abrir el Codespace
- [ ] Crear proyecto en Supabase y completar los `.env`
- [ ] Ejecutar `scripts/install-skills.sh` (skill de Emil Kowalski)
- [ ] Ejecutar `npx shadcn@latest add dialog tabs select dropdown-menu sheet skeleton` según se necesiten
- [ ] Proteger la rama `main` y activar CI obligatorio

## Criterios de aceptación

- `make setup`, `make lint`, `make test` y `make web` / `make api` funcionan en un Codespace nuevo.
- `GET /health` responde `{"status": "ok"}`.
- La pantalla de ejemplo del frontend replica el estilo de la referencia.

## Archivos clave

`Makefile`, `.devcontainer/`, `scripts/`, `backend/app/main.py`, `frontend/src/styles/index.css`
