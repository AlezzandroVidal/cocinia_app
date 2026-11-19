# Fase 7 — Reservas, clima, correo y reportes

**Objetivo:** completar las tools sugeridas por el enunciado y dar analítica de negocio al administrador.

## Tareas

### Reservas

- [x] Módulo `reservations`: crear, confirmar, cancelar, disponibilidad por franja
- [x] Disponibilidad según `opening_hours`, capacidad de mesas y duración estándar (p. ej. 2 h)
- [x] Sin dobles reservas de una mesa: restricción de exclusión sobre `tstzrange` (migración nueva)
- [x] Vista de reservas del día en el panel del mozo y del admin

### Clima y correo

- [x] Tool `check_weather` con Open-Meteo (sin API key) usando `latitude` y `longitude` del restaurante
- [x] Sugerencia automática terraza o salón según clima en `create_reservation`
- [x] Correo de confirmación con plantilla en español y enlace firmado para cancelar (Resend por HTTP; sin clave se registra en el log)

### Reportes

- [x] Módulo `reports`: ventas por día, platos más pedidos, horas pico (consultas predefinidas)
- [x] Tool `sales_report` y gráficos en el panel admin con Recharts

### Pruebas

- [ ] Caso 3 de `08-pruebas.md` pasa — definido en `casos.json`; pendiente correrlo con las claves de IA

## Notas

- La BD impide reservas solapadas en la misma mesa (restricción de exclusión con `btree_gist`); el servicio asigna la mesa más chica que alcance en la zona pedida.
- Mesas con zona (`indoor`/`terrace`); en la demo, las redondas son la terraza.
- Open-Meteo sin clave; si no responde o la fecha está fuera de rango, la reserva sigue sin sugerencia de zona.
- Correo: `EMAIL_PROVIDER=resend` + `RESEND_API_KEY` para enviar de verdad; por defecto queda en el log.
- `make db-demo-history` carga 30 días de pedidos de ejemplo (marcados `historial-demo`) para que los reportes tengan datos en la exposición.
- Probado en vivo: clima real de Lima, reserva desde el panel con huecos y clima, tercera reserva solapada rechazada, cancelación desde el enlace (un solo uso) y reportes de 30 días con tooltips y vista de tabla.

## Criterios de aceptación

- Una reserva por chat envía correo y aparece en el panel.
- Si hay lluvia prevista, el agente lo menciona y ofrece salón.
- Dos reservas que se cruzan en la misma mesa no se pueden crear.
- Los reportes coinciden con los pedidos de la base de datos.

## Archivos clave

`backend/app/modules/{reservations,reports}`, `backend/app/agent/tools/`, `frontend/src/features/admin/`.
