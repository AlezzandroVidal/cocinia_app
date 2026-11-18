# ADR 0003 — LLM agnóstico con failover

**Estado:** aceptado

## Contexto

Se usarán capas gratuitas cuyos límites y catálogos cambian con frecuencia. Depender de un solo proveedor pone en riesgo la demo.

## Decisión

- Un único cliente OpenAI-compatible; cada proveedor es `base_url + api_key + model`.
- `LLM_ORDER` define el failover. Un error de un proveedor pasa al siguiente.
- Visión y embeddings se resuelven con Gemini por defecto; el resto del agente funciona con cualquier proveedor con tool calling.
- Respaldo local opcional con Ollama (mismo formato).

## Consecuencias

- Cambiar de modelo es configuración, no código.
- Las tools se diseñan con esquemas JSON estándar para ser portables.
- Hay que probar cada proveedor con los casos de `08-pruebas.md` antes de la demo.
