# Fase 6 — Agente operador (mozo y admin)

**Objetivo:** el personal y el administrador operan el sistema conversando; onboarding de carta por foto y gestión de la base de conocimiento.

## Tareas

### Agente del personal

- [ ] Panel de chat flotante en el layout del personal, con el rol del usuario
- [ ] Prompts de `waiter`, `kitchen` y `admin`
- [ ] Tools de personal: `set_item_availability`, `update_order_status`, `list_open_calls`, `open_table`, `close_table`
- [ ] Tools de admin: `create_tables`, `manage_staff`
- [ ] Resúmenes proactivos para el mozo: "La mesa 4 espera su pedido hace 15 min", "2 mesas piden la cuenta"
- [ ] Confirmación impuesta por el servidor para acciones destructivas (reutiliza el mecanismo de la Fase 5)
- [ ] Auditoría: cada acción del agente queda registrada con usuario, tool y argumentos

### Carta y conocimiento

- [ ] `import_menu_from_image` con modelo de visión: foto → JSON validado → vista previa editable → guardar
- [ ] Pantalla "Base de conocimiento" para el admin: subir FAQs y políticas (texto o PDF), ver chunks, reindexar
- [ ] Reindexado automático del RAG al cambiar la carta

### Pruebas

- [ ] Casos 4 y 5 de `08-pruebas.md` pasan

## Criterios de aceptación

- "Crea 5 mesas de 4 asientos" crea mesas con QR visibles en el panel.
- La carta de una foto real se carga y el dueño puede corregirla antes de guardar.
- Una FAQ nueva se puede consultar al bot del cliente sin reiniciar nada.
- Un `waiter` no puede ejecutar tools de admin aunque se lo pida al agente.

## Archivos clave

`backend/app/agent/tools/{worker,admin}.py`, `backend/app/modules/{staff,knowledge}`, `frontend/src/features/{agent,admin}/`.
