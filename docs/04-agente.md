# Agente de IA

Código en `backend/app/agent/`. Es el atractivo principal de Cocinia y el núcleo del trabajo del curso.

## Piezas

| Archivo | Responsabilidad |
|---|---|
| `llm.py` | Cliente OpenAI-compatible con failover entre proveedores; embeddings |
| `runner.py` | Bucle de tool-calling (máximo 6 pasos) |
| `prompts.py` | System prompt por rol |
| `rag.py` | Recuperación semántica sobre `knowledge_chunks` |
| `tools/` | Tools por rol (`customer.py`, `worker.py`, `admin.py`) y registro con control de permisos |
| `router.py` | Endpoint `POST /api/v1/agent/chat` |

## Proveedores de LLM

Configurados por variables de entorno; el orden de `LLM_ORDER` define el failover.

| Proveedor | Uso recomendado | Notas |
|---|---|---|
| Gemini (AI Studio) | Visión (carta y local) y embeddings | Capa gratuita con cuota variable; revisa tu panel |
| Groq | Agente con tools (rápido) | Modelo `openai/gpt-oss-120b` |
| OpenRouter | Respaldo | `openrouter/free` enruta a un modelo gratuito disponible |

Las cuotas gratuitas cambian seguido: verifica los límites vigentes antes de la demo y no uses datos reales de clientes en capas gratuitas.

## Tools por rol

| Tool | Roles | Qué hace |
|---|---|---|
| `search_knowledge` | customer, waiter, admin | RAG: carta, ingredientes, políticas |
| `add_order_item` / `remove_order_item` | customer, waiter | Edita el borrador del pedido de la mesa |
| `get_order` | customer, waiter, kitchen | Resume el pedido actual |
| `confirm_order` | customer, waiter | Envía el pedido a cocina (pide confirmación) |
| `call_waiter` | customer | Llamado de mozo o solicitud de cuenta |
| `check_weather` | customer, admin | Clima por API (Open-Meteo): terraza o salón |
| `create_reservation` | customer, waiter, admin | Reserva y correo de confirmación |
| `set_item_availability` | waiter, kitchen, admin | Marca un plato agotado o disponible |
| `update_order_status` | waiter, kitchen, admin | Cambia estado del pedido |
| `list_open_calls` | waiter, admin | Llamados pendientes |
| `create_tables` | admin | Crea N mesas con su token QR |
| `import_menu_from_image` | admin | Visión: foto de la carta a menú estructurado |
| `sales_report` | admin | Consultas predefinidas (nunca SQL libre del modelo) |
| `manage_staff` | admin | Invita o desactiva personal |

Implementadas: `call_waiter` (customer), `set_item_availability` (worker) y `create_tables` (admin). Desde la Fase 2 delegan en los servicios de `app/modules/` (mismas reglas que la API) y un `DomainError` vuelve al modelo como `{"error": "codigo"}`. El resto se construye en las Fases 5–7.

## RAG

1. **Fuentes:** `menu_items` (nombre, descripción, ingredientes, alérgenos, precio) y documentos del restaurante (horarios, políticas de reserva, FAQs).
2. **Chunking:** un chunk por plato; los documentos en fragmentos de 300–500 tokens con solapamiento de 50.
3. **Embeddings:** modelo del proveedor principal, dimensión 768 (debe coincidir con `vector(768)`).
4. **Recuperación:** `match_knowledge(restaurant_id, embedding, k=5)` por similitud coseno, siempre filtrada por restaurante.
5. **Uso:** el agente decide invocar `search_knowledge`; el resultado vuelve como contexto de la tool.
6. **Reindexado:** al crear o editar un plato se regenera su chunk.

## Alérgenos (vocabulario cerrado)

`gluten`, `crustaceos`, `huevo`, `pescado`, `mani`, `soya`, `lacteos`, `frutos_secos`, `apio`, `mostaza`, `sesamo`, `sulfitos`, `moluscos`, `altramuces`.

## Reglas del agente

- Solo habla de lo que el restaurante ofrece; fuera de alcance, lo dice con amabilidad.
- **Alergias:** responde solo con datos respaldados por el RAG. Sin dato → "No tengo esa información, te paso con el personal" y llama al mozo.
- Antes de `confirm_order` resume el pedido y pide confirmación explícita.
- Los IDs de mesa y restaurante vienen del contexto; el modelo no puede cambiarlos.
- Máximo 2 000 caracteres por mensaje; el historial solo admite roles `user` y `assistant`.

## Planeado (Fase 5)

- Historial cargado del servidor por `conversation_id` (el cliente no envía `history`).
- Respuestas por streaming (SSE) con eventos de tool.
- `search_menu` determinista para alergias, precio y categoría; `search_knowledge` para políticas y FAQs con búsqueda híbrida y umbral.
- Confirmación de `confirm_order` impuesta por el servidor (`needs_confirmation`).

## Evaluación

Casos de prueba en `08-pruebas.md`. Se miden: tool correcta, argumentos válidos, ausencia de alucinación en alergias y latencia.
