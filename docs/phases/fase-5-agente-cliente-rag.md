# Fase 5 — Agente cliente + RAG

**Objetivo:** el comensal hace su pedido conversando, con respuestas seguras, rápidas y verificables. Es el entregable central de la rúbrica del curso.

## Tareas

### Motor del agente

- [ ] Verificar proveedores y modelos vigentes (`llm.py`); probar tool calling en cada uno — pendiente de las claves de IA
- [x] `llm.py` robusto: timeout por llamada, clientes reutilizados, failover solo ante errores de proveedor (429, 5xx, timeout) y no ante errores de la petición (400)
- [x] Historial en el servidor: `/agent/chat` recibe `conversation_id` y carga los mensajes de la BD; el cliente ya no envía `history` (evita turnos `assistant` inventados)
- [x] Persistencia de conversaciones y mensajes ligada a la sesión de mesa, con métricas (`provider`, `latency_ms`, tokens, `tool_name`, `prompt_version`)
- [x] Respuesta por streaming (SSE) con eventos de tool: "Buscando en la carta…", "Añadí 2 lomos saltados"
- [x] Endpoint con límites y errores (`llm_unavailable`, límite de peticiones)

### Datos y RAG

- [x] Embeddings: validar modelo y dimensión 768; función `embed()`
- [x] Indexador: carta, políticas y FAQs del restaurante a `knowledge_chunks` (`backend/scripts/index_knowledge.py`)
- [x] Búsqueda híbrida: vector + texto completo en español, con umbral mínimo de similitud; bajo el umbral, el agente dice que no tiene el dato
- [x] `rag.py` con `match_knowledge`; tool `search_knowledge` para políticas, FAQs y descripciones
- [x] Dataset del RAG documentado (carta + políticas + FAQs del restaurante ficticio)

### Tools y seguridad

- [x] Tool determinista `search_menu(query, category, max_price, exclude_allergens)` sobre `menu_items`: las alergias se responden con datos estructurados, nunca por similitud
- [x] Tools del cliente: `add_order_item`, `remove_order_item`, `get_order`, `confirm_order`, `call_waiter`, `get_bill`
- [x] Confirmación impuesta por el servidor: `confirm_order` devuelve `needs_confirmation` con el resumen; solo se ejecuta tras la confirmación explícita del comensal
- [x] Prompt del rol cliente con reglas de alergias, confirmación, idioma del comensal (español o inglés) y una sola sugerencia amable de bebida o postre
- [x] `PROMPT_VERSION` en `prompts.py`, guardada con cada mensaje

### Interfaz del chat

- [x] Chat del cliente: burbujas, indicador de escritura, eventos de tool visibles
- [x] Tarjetas de plato dentro del chat con botón "Añadir" y respuestas rápidas ("Ver carta", "Sin gluten", "Pedir la cuenta")
- [x] Botones "Confirmar pedido" / "Editar" cuando el agente pide confirmación
- [x] Avisos de estado del pedido en el chat ("Tu pedido está listo")

### Evaluación

- [x] `backend/scripts/eval_agent.py`: corre los casos de `08-pruebas.md` por proveedor y escribe la tabla en `docs/evaluacion/`
- [ ] Casos 1 y 2 de `08-pruebas.md` pasan con dos proveedores — pendiente de las claves de IA

## Notas

- Todo el agente se probó sin red con un LLM falso que emite fragmentos de texto y de *tool calls* (runner, failover, tools, conversación, endpoint SSE, scripts). Sin claves, el chat responde con un aviso amable (`llm_unavailable`).
- Con las claves: `make index-knowledge`, `make eval-agent PROVIDER=gemini` y `PROVIDER=groq`, y probar un pedido completo por chat (< 1 min, visible en cocina). Con eso se cierran las dos casillas pendientes.
- `confirm_order` nunca envía: el envío solo ocurre con el botón del comensal (`POST /orders/{id}/confirm`).
- La búsqueda de conocimiento funciona solo por texto si no hay clave de Gemini.
- Fotos reales de la carta (Wikimedia Commons, créditos en `supabase/seed-images/CREDITOS.md`) para las tarjetas del chat y la carta.

## Criterios de aceptación

- Pedido completo por conversación en menos de 1 minuto y visible en cocina.
- Cero alucinaciones en preguntas de alergia con datos faltantes.
- El agente nunca opera sobre otra mesa ni expone tools de admin.
- Un pedido no se envía a cocina sin la confirmación explícita del comensal, aunque el modelo lo intente.
- Primera respuesta visible (primer evento del streaming) en menos de 2 s con el proveedor principal.

## Archivos clave

`backend/app/agent/`, `backend/scripts/`, `frontend/src/features/agent/`. Skill: `agent-tools`. Doc: `04-agente.md`.
