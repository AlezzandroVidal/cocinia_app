# Mapa de la exposición: dónde está cada cosa en el código

Guía para la presentación `docs/material/Cocinia — Agente de IA para restaurantes.pdf`. Cada diapositiva con código apunta a su archivo y línea en la estructura nueva (rama `refactor/estructura-modular`). Las rutas son desde la raíz del repo.

Diapositivas para insertar en la presentación: `docs/material/mapa-codigo-expo.pptx` (mapa general, RAG, agente y tools, rutas actualizadas).

## Atajo: las 4 carpetas que se muestran

```
backend/app/agent/
├── rag/      → Sección 02 (RAG)
├── core/     → Sección 04 (bucle del agente)
├── tools/    → Sección 04 (tools)
└── llm/      → Sección 01 (proveedores con respaldo)
training/  +  backend/scripts/training/   → Sección 03 (entrenamiento)
```

## Sección 01 · El proyecto

| Diapositiva | Qué mostrar | Dónde está |
|---|---|---|
| 4 · Arquitectura | Piezas del sistema | `README.md` (sección «Cómo está organizado el código») y `docs/02-arquitectura.md` |
| 4 · LLMs con respaldo | Orden de proveedores y failover | `backend/app/agent/llm/client.py:69` (`build_providers`) |
| 5 · Prototipos | Chat con el agente (endpoint) | `backend/app/agent/api/chat_router.py:131` (`chat`) |

## Sección 02 · RAG

| Diapositiva | Qué mostrar | Dónde está |
|---|---|---|
| 7 · Flujo del RAG | Los pasos en orden | Carpeta `backend/app/agent/rag/`: `step1_chunk_documents.py` · `step1_chunk_menu.py` → `step2_embed_chunks.py` → `step3_search_chunks.py` (el `__init__.py` tiene el mapa completo) |
| 8 · Base vectorial | Tabla `knowledge_chunks` e índice HNSW | `supabase/migrations/20261118000000_init.sql:122` |
| 8 · Base vectorial | Columna `search` (texto en español) | `supabase/migrations/20261119100000_hybrid_search.sql:6` |
| 9 · Paso 1: fragmentar | Un plato → un fragmento | `backend/app/agent/rag/step1_chunk_menu.py:15` (`menu_chunk`) |
| 9 · Paso 1: fragmentar | Ventana de 300 palabras | `backend/app/agent/rag/step1_chunk_documents.py:29` (`chunk_text`) |
| 10 · Paso 2: embeddings | Vectores de 768 por lotes | `backend/app/agent/rag/step2_embed_chunks.py:13` (`embed_missing`) |
| 10 · Paso 2: embeddings | Llamada a Gemini | `backend/app/agent/llm/client.py:142` (`embed`) |
| 11 · Paso 3: recuperar | CTE `vec`, `txt` y fusión RRF (comentadas) | `supabase/migrations/20261119100000_hybrid_search.sql:18` |
| 12 · Paso 4: filtrar | `retrieve` y umbral | `backend/app/agent/rag/step3_search_chunks.py:38` (`retrieve`) y `:32` (`relevant`) |
| 12 · Paso 4: filtrar | Valor del umbral (0,55) | `backend/app/core/config.py:46` (`rag_min_similarity`) |
| 13 · Tool search_knowledge | El RAG como tool | `backend/app/agent/tools/knowledge_rag.py:23` |
| 13 · Dónde se lee la base | ★ Único lugar que lee `knowledge_chunks` | `backend/app/agent/rag/step3_search_chunks.py:47` |
| 13 · Gemini recibe los datos | Resultado de la tool → mensaje `tool` | `backend/app/agent/core/runner.py:90` |
| 7 · Mapa completo | Escribir, leer y qué no pasa por el RAG | `backend/app/agent/rag/__init__.py:1` |
| 9-10 · Platos nuevos al RAG | Crear/editar plato → pasos 1 + 2 | `backend/app/modules/menu/router.py:72` → `backend/app/agent/rag/reindex.py:14` |
| 9-10 · Documentos al RAG | Subir archivo → pasos 1 + 2 | `backend/app/modules/knowledge/router.py:56` |

## Sección 03 · Entrenamiento

| Diapositiva | Qué mostrar | Dónde está |
|---|---|---|
| 15 · QLoRA | Modelo en 4 bits + LoRA | `training/kaggle/train.py:151` (`get_peft_model`) |
| 15 · Dataset | Generación de ejemplos | `backend/scripts/training/build.py` y `backend/scripts/training/scenarios/` |
| 16 · Resultados | Métricas offline | `backend/scripts/training/kaggle_shared/offline_eval.py` |
| 16 · Resultados | Ficha que ve el admin | `backend/app/agent/llm/model_card.json` |

## Sección 04 · Agente y tools

| Diapositiva | Qué mostrar | Dónde está |
|---|---|---|
| 18 · Tool calling | El bucle (3 secciones marcadas); llamada al LLM en `:41` | `backend/app/agent/core/runner.py:40` |
| 19 · Tools por rol | Las 27 tools con roles y fuente (RAG, BD o API) | `backend/app/agent/tools/__init__.py:1` (catálogo) |
| 19 · Confirmación humana | `confirm_action` | `backend/app/agent/tools/shared.py:31` |
| 20 · Cómo se define una | Clase `Tool` | `backend/app/agent/tools/registry.py:18` |
| 20 · Validación | Rol + Pydantic al ejecutar | `backend/app/agent/tools/registry.py:55` (`run`) |
| 21 · search_menu | Alergias deterministas | `backend/app/agent/tools/menu_search.py:31` |
| 22 · confirm_order | El modelo propone, la persona confirma | `backend/app/agent/tools/ordering.py:72` |
| 23 · create_reservation | Reserva según el clima | `backend/app/agent/tools/reservations.py:61` (argumentos en `:52`) |

## Rutas que cambiaron en las diapositivas

Los subtítulos de algunas diapositivas usan rutas antiguas. Si se edita la presentación:

| Diapositiva | Dice | Ahora es |
|---|---|---|
| 9 | `modules/knowledge/indexing.py · chunking.py` | `agent/rag/step1_chunk_menu.py · step1_chunk_documents.py` |
| 10 | `modules/knowledge/indexing.py` | `agent/rag/step2_embed_chunks.py` |
| 11 | `match_knowledge_hybrid.sql` | `supabase/migrations/…_hybrid_search.sql` |
| 12 | `agent/rag.py` | `agent/rag/step3_search_chunks.py` |
| 18 | `agent/runner.py` | `agent/core/runner.py` |
| 20 | `agent/tools/base.py` | `agent/tools/registry.py` |
| 21 | `tools/menu.py` | `tools/menu_search.py` |
| 22 | `ordering.py · common.py` | `ordering.py · shared.py` |
