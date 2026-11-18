# Fase 6 — Agente operador (mozo y admin)

**Objetivo:** el personal y el administrador operan el sistema conversando; onboarding de carta por foto.

## Tareas

- [ ] Panel de chat flotante en el layout del personal, con el rol del usuario
- [ ] Prompts de `waiter`, `kitchen` y `admin`
- [ ] Tools de personal: `set_item_availability`, `update_order_status`, `list_open_calls`
- [ ] Tools de admin: `create_tables`, `manage_staff`
- [ ] Confirmación explícita para acciones destructivas (eliminar mesas o personal)
- [ ] `import_menu_from_image` con modelo de visión: foto → JSON validado → vista previa editable → guardar
- [ ] Reindexado automático del RAG al cambiar la carta
- [ ] Casos 4 y 5 de `08-pruebas.md` pasan

## Criterios de aceptación

- "Crea 5 mesas de 4 asientos" crea mesas con QR visibles en el panel.
- La carta de una foto real se carga y el dueño puede corregirla antes de guardar.
- Un `waiter` no puede ejecutar tools de admin aunque se lo pida al agente.

## Archivos clave

`backend/app/agent/tools/{worker,admin}.py`, `backend/app/modules/staff`, `frontend/src/features/agent/`.
