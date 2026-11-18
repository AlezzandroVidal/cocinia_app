# Fase 5 — Agente cliente + RAG

**Objetivo:** el comensal hace su pedido conversando, con respuestas seguras, rápidas y verificables. Es el entregable central de la rúbrica del curso.

## Tareas

### Motor del agente

- [ ] Verificar proveedores y modelos vigentes (`llm.py`); probar tool calling en cada uno
- [ ] `llm.py` robusto: timeout por llamada, clientes reutilizados, failover solo ante errores de proveedor (429, 5xx, timeout) y no ante errores de la petición (400)
- [ ] Historial en el servidor: `/agent/chat` recibe `conversation_id` y carga los mensajes de la BD; el cliente ya no envía `history` (evita turnos `assistant` inventados)
- [ ] Persistencia de conversaciones y mensajes ligada a la sesión de mesa, con métricas (`provider`, `latency_ms`, tokens, `tool_name`, `prompt_version`)
- [ ] Respuesta por streaming (SSE) con eventos de tool: "Buscando en la carta…", "Añadí 2 lomos saltados"
- [ ] Endpoint con límites y errores (`llm_unavailable`, límite de peticiones)

### Datos y RAG

- [ ] Embeddings: validar modelo y dimensión 768; función `embed()`
- [ ] Indexador: carta, políticas y FAQs del restaurante a `knowledge_chunks` (`backend/scripts/index_knowledge.py`)
- [ ] Búsqueda híbrida: vector + texto completo en español, con umbral mínimo de similitud; bajo el umbral, el agente dice que no tiene el dato
- [ ] `rag.py` con `match_knowledge`; tool `search_knowledge` para políticas, FAQs y descripciones
- [ ] Dataset del RAG documentado (carta + políticas + FAQs del restaurante ficticio)

### Tools y seguridad

- [ ] Tool determinista `search_menu(query, category, max_price, exclude_allergens)` sobre `menu_items`: las alergias se responden con datos estructurados, nunca por similitud
- [ ] Tools del cliente: `add_order_item`, `remove_order_item`, `get_order`, `confirm_order`, `call_waiter`, `get_bill`
- [ ] Confirmación impuesta por el servidor: `confirm_order` devuelve `needs_confirmation` con el resumen; solo se ejecuta tras la confirmación explícita del comensal
- [ ] Prompt del rol cliente con reglas de alergias, confirmación, idioma del comensal (español o inglés) y una sola sugerencia amable de bebida o postre
- [ ] `PROMPT_VERSION` en `prompts.py`, guardada con cada mensaje

### Interfaz del chat

- [ ] Chat del cliente: burbujas, indicador de escritura, eventos de tool visibles
- [ ] Tarjetas de plato dentro del chat con botón "Añadir" y respuestas rápidas ("Ver carta", "Sin gluten", "Pedir la cuenta")
- [ ] Botones "Confirmar pedido" / "Editar" cuando el agente pide confirmación
- [ ] Avisos de estado del pedido en el chat ("Tu pedido está listo")

### Evaluación

- [ ] `backend/scripts/eval_agent.py`: corre los casos de `08-pruebas.md` por proveedor y escribe la tabla en `docs/evaluacion/`
- [ ] Casos 1 y 2 de `08-pruebas.md` pasan con dos proveedores

## Criterios de aceptación

- Pedido completo por conversación en menos de 1 minuto y visible en cocina.
- Cero alucinaciones en preguntas de alergia con datos faltantes.
- El agente nunca opera sobre otra mesa ni expone tools de admin.
- Un pedido no se envía a cocina sin la confirmación explícita del comensal, aunque el modelo lo intente.
- Primera respuesta visible (primer evento del streaming) en menos de 2 s con el proveedor principal.

## Archivos clave

`backend/app/agent/`, `backend/scripts/`, `frontend/src/features/agent/`. Skill: `agent-tools`. Doc: `04-agente.md`.
