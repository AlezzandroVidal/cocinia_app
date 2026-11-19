# Fase 6 — Agente operador (mozo y admin)

**Objetivo:** el personal y el administrador operan el sistema conversando; onboarding de carta por foto y gestión de la base de conocimiento.

## Tareas

### Agente del personal

- [x] Panel de chat flotante en el layout del personal, con el rol del usuario
- [x] Prompts de `waiter`, `kitchen` y `admin`
- [x] Tools de personal: `set_item_availability`, `update_order_status`, `list_open_calls`, `open_table`, `close_table`
- [x] Tools de admin: `create_tables`, `manage_staff`
- [x] Resúmenes proactivos para el mozo: "La mesa 4 espera su pedido hace 15 min", "2 mesas piden la cuenta"
- [x] Confirmación impuesta por el servidor para acciones destructivas (reutiliza el mecanismo de la Fase 5)
- [x] Auditoría: cada acción del agente queda registrada con usuario, tool y argumentos

### Carta y conocimiento

- [x] `import_menu_from_image` con modelo de visión: foto → JSON validado → vista previa editable → guardar
- [x] Pantalla "Base de conocimiento" para el admin: subir FAQs y políticas (texto o PDF), ver chunks, reindexar
- [x] Reindexado automático del RAG al cambiar la carta

### Pruebas

- [ ] Casos 4 y 5 de `08-pruebas.md` pasan — definidos en `casos.json`; pendiente correrlos con las claves de IA

## Notas

- Herramientas del personal por número de mesa; las acciones sensibles solo se proponen (`confirm_action`) y se ejecutan con el botón de la persona.
- Carta desde foto con vista previa editable; sin clave de Gemini responde `llm_unavailable` con un aviso claro.
- Personal: invitación con contraseña temporal de un solo uso; no se reutilizan cuentas existentes.
- Base de conocimiento con subida de PDF y reindexado automático de la carta.
- `eval_agent.py` ahora evalúa por rol y deshace sus cambios en la BD (mesas creadas y platos agotados).
- Probado en navegador: invitar y desactivar personal, añadir y borrar conocimiento, importar sin clave y chat del personal sin clave.

## Criterios de aceptación

- "Crea 5 mesas de 4 asientos" crea mesas con QR visibles en el panel.
- La carta de una foto real se carga y el dueño puede corregirla antes de guardar.
- Una FAQ nueva se puede consultar al bot del cliente sin reiniciar nada.
- Un `waiter` no puede ejecutar tools de admin aunque se lo pida al agente.

## Archivos clave

`backend/app/agent/tools/{worker,admin}.py`, `backend/app/modules/{staff,knowledge}`, `frontend/src/features/{agent,admin}/`.
