# Fase 2 — Backend núcleo

**Objetivo:** API completa y probada para mesas, sesiones, carta, pedidos, llamados y cuenta, con autenticación por rol. Es la base que reutilizan las tools del agente.

## Tareas

### Núcleo

- [x] Revisar y completar `core/deps.py` (ya existe): `get_actor` (JWT del personal y token de sesión de mesa) y `require_roles`
- [x] Revisar `db/client.py` y `run_db` (ya existen)
- [x] Errores uniformes (`core/errors.py`) y paginación simple
- [x] Logs estructurados con `request_id` por petición (middleware)
- [x] Limitar peticiones por token de mesa e IP en endpoints públicos y en `/agent/chat` (verifica la librería y su versión al implementarlo)

### Módulos

- [x] `tables`: CRUD, regenerar QR, siguiente número
- [x] `sessions`: abrir mesa, cerrar mesa, sesión activa por mesa
- [x] **Canje de QR:** `POST /public/session` recibe el `qr_token` y devuelve un token de sesión firmado de corta duración (`X-Table-Session`); el QR deja de viajar en cada petición
- [x] `menu`: categorías, platos, disponibilidad, vista pública para el cliente
- [x] `orders`: crear borrador y líneas, confirmar, cambiar estado, listar por estado
  - [x] Máquina de estados validada: `draft → pending → preparing → ready → served`; cancelar solo antes de `preparing`
  - [x] Rechazar platos agotados o de otro restaurante
  - [x] Confirmar es idempotente (dos toques no crean dos pedidos)
- [x] `calls`: crear llamado o cuenta, resolver, listar pendientes
- [x] `bill`: cuenta de la sesión con subtotal, IGV, servicio y total desde `restaurants.tax_rate` y `service_rate`; cerrar la sesión al cobrar (sin pagos en línea)

### Pruebas y docs

- [x] Pruebas de servicios con cliente Supabase falso
- [x] Pruebas de permisos por rol en cada endpoint
- [x] Pruebas de la máquina de estados y del cálculo de la cuenta (redondeo a 2 decimales)
- [x] Actualizar `docs/06-api.md` con lo implementado

## Notas

- Servicios síncronos en `service.py`; routers y tools los ejecutan con `run_db`. Las reglas puras viven aparte (`orders/status.py`, `sessions/bill.py`).
- Errores de dominio con `DomainError` (`core/errors.py`); el registro de tools los devuelve al modelo como `{"error": codigo}`.
- Pruebas sin red con `tests/fakes/supabase.py` (cliente Supabase en memoria) y una matriz de permisos rol × endpoint.
- Smoke test contra Supabase real: QR de la mesa 4 → 2 lomos → confirmar (idempotente) → cocina `preparing → ready` → mozo `served` → cuenta S/ 84.00 (op. gravada 71.19, IGV 12.81) → cerrar mesa → el token del cliente da 401.
- Límite de peticiones en memoria (`slowapi`): suficiente con una instancia; con varias réplicas habría que usar Redis.

## Criterios de aceptación

- Todos los endpoints de la Fase 2 en `06-api.md` funcionan y filtran por `restaurant_id`.
- Un `customer` solo opera sobre su mesa y su sesión activa; tras cerrar la mesa su token deja de servir.
- La cuenta de una sesión coincide con la suma de sus pedidos servidos más impuestos.
- `make lint` y `make test` en verde con cobertura de servicios y permisos.

## Archivos clave

`backend/app/core/`, `backend/app/modules/*`, `backend/tests/`. Skill: `fastapi-modules`.
