# Fase 7 — Reservas, clima, correo y reportes

**Objetivo:** completar las tools sugeridas por el enunciado y dar analítica de negocio al administrador.

## Tareas

### Reservas

- [ ] Módulo `reservations`: crear, confirmar, cancelar, disponibilidad por franja
- [ ] Disponibilidad según `opening_hours`, capacidad de mesas y duración estándar (p. ej. 2 h)
- [ ] Sin dobles reservas de una mesa: restricción de exclusión sobre `tstzrange` (migración nueva)
- [ ] Vista de reservas del día en el panel del mozo y del admin

### Clima y correo

- [ ] Tool `check_weather` con Open-Meteo (sin API key) usando `latitude` y `longitude` del restaurante
- [ ] Sugerencia automática terraza o salón según clima en `create_reservation`
- [ ] Correo de confirmación con plantilla en español y enlace para cancelar (elige proveedor transaccional y verifica su capa gratuita al implementar)

### Reportes

- [ ] Módulo `reports`: ventas por día, platos más pedidos, horas pico (consultas predefinidas)
- [ ] Tool `sales_report` y gráficos en el panel admin con Recharts

### Pruebas

- [ ] Caso 3 de `08-pruebas.md` pasa

## Criterios de aceptación

- Una reserva por chat envía correo y aparece en el panel.
- Si hay lluvia prevista, el agente lo menciona y ofrece salón.
- Dos reservas que se cruzan en la misma mesa no se pueden crear.
- Los reportes coinciden con los pedidos de la base de datos.

## Archivos clave

`backend/app/modules/{reservations,reports}`, `backend/app/agent/tools/`, `frontend/src/features/admin/`.
