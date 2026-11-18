# Fase 2 — Backend núcleo

**Objetivo:** API completa y probada para mesas, sesiones, carta, pedidos, llamados y cuenta, con autenticación por rol. Es la base que reutilizan las tools del agente.

## Tareas

### Núcleo

- [ ] Revisar y completar `core/deps.py` (ya existe): `get_actor` (JWT del personal y token de sesión de mesa) y `require_roles`
- [ ] Revisar `db/client.py` y `run_db` (ya existen)
- [ ] Errores uniformes (`core/errors.py`) y paginación simple
- [ ] Logs estructurados con `request_id` por petición (middleware)
- [ ] Limitar peticiones por token de mesa e IP en endpoints públicos y en `/agent/chat` (verifica la librería y su versión al implementarlo)

### Módulos

- [ ] `tables`: CRUD, regenerar QR, siguiente número
- [ ] `sessions`: abrir mesa, cerrar mesa, sesión activa por mesa
- [ ] **Canje de QR:** `POST /public/session` recibe el `qr_token` y devuelve un token de sesión firmado de corta duración (`X-Table-Session`); el QR deja de viajar en cada petición
- [ ] `menu`: categorías, platos, disponibilidad, vista pública para el cliente
- [ ] `orders`: crear borrador y líneas, confirmar, cambiar estado, listar por estado
  - [ ] Máquina de estados validada: `draft → pending → preparing → ready → served`; cancelar solo antes de `preparing`
  - [ ] Rechazar platos agotados o de otro restaurante
  - [ ] Confirmar es idempotente (dos toques no crean dos pedidos)
- [ ] `calls`: crear llamado o cuenta, resolver, listar pendientes
- [ ] `bill`: cuenta de la sesión con subtotal, IGV, servicio y total desde `restaurants.tax_rate` y `service_rate`; cerrar la sesión al cobrar (sin pagos en línea)

### Pruebas y docs

- [ ] Pruebas de servicios con cliente Supabase falso
- [ ] Pruebas de permisos por rol en cada endpoint
- [ ] Pruebas de la máquina de estados y del cálculo de la cuenta (redondeo a 2 decimales)
- [ ] Actualizar `docs/06-api.md` con lo implementado

## Criterios de aceptación

- Todos los endpoints de la Fase 2 en `06-api.md` funcionan y filtran por `restaurant_id`.
- Un `customer` solo opera sobre su mesa y su sesión activa; tras cerrar la mesa su token deja de servir.
- La cuenta de una sesión coincide con la suma de sus pedidos servidos más impuestos.
- `make lint` y `make test` en verde con cobertura de servicios y permisos.

## Archivos clave

`backend/app/core/`, `backend/app/modules/*`, `backend/tests/`. Skill: `fastapi-modules`.
