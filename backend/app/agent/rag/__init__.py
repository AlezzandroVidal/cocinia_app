"""RAG de Cocinia · Cómo el agente responde con datos del restaurante sin inventar.

INDEXAR (cuando el admin sube un documento o cambia la carta)
  step1_chunk_documents.py  PDF / TXT / MD  →  fragmentos de ~300 palabras
  step1_chunk_menu.py       cada plato      →  un fragmento con precio y alérgenos
  step2_embed_chunks.py     fragmento       →  vector de 768 números (Gemini)
                            todo se guarda en la tabla knowledge_chunks (pgvector)

CONSULTAR (cuando alguien pregunta)
  step3_search_chunks.py    pregunta → vector → búsqueda híbrida en SQL → umbral
  tools/knowledge_rag.py    la tool search_knowledge que llama el LLM
  core/runner.py            el LLM lee los fragmentos y redacta la respuesta
"""
