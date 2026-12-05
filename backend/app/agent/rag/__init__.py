"""RAG de Cocinia · Cómo el agente responde con datos del restaurante sin inventar.

La base vectorial es UNA tabla: knowledge_chunks (Supabase + pgvector).
Cada fila = un fragmento de texto + su vector de 768 números.

① ESCRIBIR EN LA BASE (pasos 1 y 2: fragmentar y vectorizar con Gemini)
  Qué cambia                         Endpoint que lo dispara
  Documento subido (PDF, TXT, MD)    modules/knowledge/router.py   upload_document
  Texto o adjunto guardado en chat   modules/knowledge/router.py   add_document
  Respuesta a pregunta sin respuesta modules/insights/router.py    answer_question
  Plato creado, editado o borrado    modules/menu/router.py        → reindex_menu_item
  Categoría renombrada o borrada     modules/menu/router.py        → reindex_menu
  Carta importada desde una foto     modules/menu/import_router.py → reindex_menu
  Botón «Reindexar» del admin        modules/knowledge/router.py   reindex

  step1_chunk_documents.py  documento → fragmentos de ~300 palabras
  step1_chunk_menu.py       plato     → un fragmento con precio y alérgenos
  step2_embed_chunks.py     fragmento → vector (Gemini) guardado en la columna embedding
  reindex.py                pasos 1 + 2 juntos para la carta

② LEER LA BASE (paso 3, cuando alguien pregunta)
  tools/knowledge_rag.py    el LLM llama a la tool search_knowledge
  step3_search_chunks.py    retrieve(): ★ ÚNICO lugar que lee knowledge_chunks ★
                            pregunta → vector → SQL match_knowledge_hybrid → umbral

③ GEMINI LEE LOS FRAGMENTOS Y RESPONDE
  core/runner.py            el resultado de la tool vuelve al LLM como mensaje "tool"
                            y en la siguiente vuelta redacta la respuesta con esos datos

QUÉ NO PASA POR EL RAG (datos en vivo, cambian a cada momento)
  Pedidos, mesas, llamados, reservas, personal, ventas y la búsqueda de la carta
  (search_menu): las tools los leen con SQL directo y el resultado también llega
  a Gemini por core/runner.py, pero sin vectores. Ver el catálogo en tools/__init__.py.
"""
