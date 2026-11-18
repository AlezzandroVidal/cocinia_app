# Fase 2 — Backend núcleo

**Objetivo:** API completa y probada para mesas, carta, pedidos y llamados, con autenticación por rol.

## Tareas

- [ ] `core/deps.py`: `get_actor` (JWT del personal y token de mesa) y `require_roles`
- [ ] `db/client.py`: cliente Supabase con service key y `run_db`
- [ ] Módulo `tables`: CRUD, regenerar QR, siguiente número
- [ ] Módulo `menu`: categorías, platos, disponibilidad, vista pública para el cliente
- [ ] Módulo `orders`: crear (borrador + líneas), confirmar, cambiar estado, listar por estado
- [ ] Módulo `calls`: crear llamado o cuenta, resolver, listar pendientes
- [ ] Errores uniformes (`core/errors.py`) y paginación simple
- [ ] Pruebas de servicios con cliente Supabase falso
- [ ] Pruebas de permisos por rol en cada endpoint
- [ ] Actualizar `docs/06-api.md` con lo implementado

## Criterios de aceptación

- Todos los endpoints de la Fase 2 en `06-api.md` funcionan y filtran por `restaurant_id`.
- Un `customer` solo opera sobre su mesa.
- `make lint` y `make test` en verde con cobertura de servicios y permisos.

## Archivos clave

`backend/app/core/`, `backend/app/modules/*`, `backend/tests/`. Skill: `fastapi-modules`.
