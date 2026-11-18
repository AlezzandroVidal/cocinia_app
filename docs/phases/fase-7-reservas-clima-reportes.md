# Fase 7 — Reservas, clima, correo y reportes

**Objetivo:** completar las tools sugeridas por el enunciado y dar analítica al administrador.

## Tareas

- [ ] Módulo `reservations`: crear, confirmar, cancelar, disponibilidad por franja
- [ ] Tool `check_weather` con Open-Meteo (sin API key) usando la ciudad del restaurante
- [ ] Sugerencia automática terraza o salón según clima en `create_reservation`
- [ ] Envío de correo de confirmación (SMTP o proveedor transaccional), plantilla en español
- [ ] Módulo `reports`: ventas por día, platos más pedidos, horas pico (consultas predefinidas)
- [ ] Tool `sales_report` y gráficos en el panel admin con Recharts
- [ ] Caso 3 de `08-pruebas.md` pasa

## Criterios de aceptación

- Una reserva por chat envía correo y aparece en el panel.
- Si hay lluvia prevista, el agente lo menciona y ofrece salón.
- Los reportes coinciden con los pedidos de la base de datos.

## Archivos clave

`backend/app/modules/{reservations,reports}`, `backend/app/agent/tools/`, `frontend/src/features/admin/`.
