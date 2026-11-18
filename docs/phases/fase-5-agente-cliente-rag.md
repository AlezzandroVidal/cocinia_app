# Fase 5 — Agente cliente + RAG

**Objetivo:** el comensal hace su pedido conversando. Es el entregable central de la rúbrica del curso.

## Tareas

- [ ] Verificar proveedores y modelos vigentes (`llm.py`); probar tool calling en cada uno
- [ ] Embeddings: validar modelo y dimensión 768; función `embed()`
- [ ] Indexador: carta y documentos del restaurante a `knowledge_chunks` (`scripts/index_knowledge.py`)
- [ ] `rag.py` con `match_knowledge`; tool `search_knowledge`
- [ ] Tools del cliente: `add_order_item`, `remove_order_item`, `get_order`, `confirm_order`, `call_waiter`
- [ ] Prompt del rol cliente con reglas de alergias y confirmación
- [ ] Persistencia de conversaciones y mensajes
- [ ] Endpoint `/agent/chat` con límites y errores (`llm_unavailable`)
- [ ] Chat en el frontend del cliente: burbujas, estados de escritura, acciones visibles ("Añadí 2 lomos")
- [ ] Dataset del RAG documentado (carta + políticas + FAQs del restaurante ficticio)
- [ ] Casos 1 y 2 de `08-pruebas.md` pasan con dos proveedores

## Criterios de aceptación

- Pedido completo por conversación en menos de 1 minuto y visible en cocina.
- Cero alucinaciones en preguntas de alergia con datos faltantes.
- El agente nunca opera sobre otra mesa ni expone tools de admin.

## Archivos clave

`backend/app/agent/`, `backend/scripts/`, `frontend/src/features/agent/`. Skill: `agent-tools`. Doc: `04-agente.md`.
