# Modelo propio: Llama 3.2 3B ajustado para Cocinia

Ajuste fino con QLoRA de `unsloth/Llama-3.2-3B-Instruct` para que el agente use las tools de Cocinia (carta, alergias, pedidos, reservas, personal) en español. Se entrena en una GPU gratuita de Kaggle y se sirve con Ollama como un proveedor más del backend.

## Flujo

| Paso | Comando | Dónde corre |
|---|---|---|
| 1. Dataset | `make train-data` | Codespace (lee la carta y las FAQs del Supabase de demo, sin escribir) |
| 2. Subir y entrenar | `make train-push` | Kaggle, GPU T4 (de 1 a 2 h) |
| 3. Seguimiento | `make train-status` | — |
| 4. Descargar | `make train-pull` | GGUF, métricas y curva de pérdida en `training/output/` |
| 4b. Ficha | `make model-card` | `backend/app/agent/llm/model_card.json`, que muestra el resumen del admin |
| 5. Servir | `make model-create OLLAMA=~/.local/ollama/bin/ollama` | Ollama local |
| 6. Usar | `OLLAMA_BASE_URL=http://localhost:11434/v1` y `ollama` en `LLM_ORDER` | Backend |

Requisitos: la CLI de Kaggle (`uv tool install kaggle --with six`) con el token en `~/.kaggle/access_token`, y una cuenta con el teléfono verificado (Kaggle exige eso para usar GPU e internet).

## Datos

- **Conversaciones propias (2 500):** `backend/scripts/training/` arma cada ejemplo **ejecutando las tools reales** contra una copia en memoria de los datos de demo. Los resultados tienen el mismo formato que en producción y nada se escribe en la base. Hay 25 escenarios: alergias (también sin dato registrado), consultas de platos, pedidos con confirmación, FAQs, reservas con clima, llamar al mozo, negativas a acciones de personal, inyección de instrucciones en platos y mensajes, inglés, y tareas de mozo, cocina y admin.
- **Generalización:** cada ejemplo mezcla la carta real con platos ficticios. La prueba usa 5 platos y una variante de frase por escenario que nunca aparecen en entrenamiento.
- **OASST1 en español (1 500):** pares pregunta y respuesta mejor valorada de [OpenAssistant Conversations](https://www.kaggle.com/datasets/mkaur1141/openassistant-conversations-dataset-oasst1) (Apache-2.0), para mantener la fluidez general en español.
- **División:** 3 400 de entrenamiento, 350 de validación y 250 de prueba. El dataset se sube a Kaggle como privado.

## Mismo formato en entrenamiento y en Ollama

`training/Modelfile` define una plantilla propia; `backend/scripts/training/kaggle_shared/prompt_format.py` genera exactamente el mismo texto para entrenar. Se verificó contra Ollama 0.40.16, comparando tokens de la ruta de chat con el texto armado en Python, en los 25 escenarios. Detalles que importan:

- Las tools van en el mensaje de sistema, como JSON compacto de Go, solo con los campos que Ollama conoce.
- `anyOf` se conserva con la opción `null`.
- Ollama ordena alfabéticamente las propiedades y los argumentos.

La pérdida se calcula solo sobre lo que escribe el asistente.

## Evaluación

- **Offline (en Kaggle):** primera decisión del agente en el split de prueba, para el modelo base y el ajustado: decide bien si usar una tool, elige la tool correcta y acierta los argumentos exactos (`metrics.json`).
- **Agente completo:** `make eval-agent PROVIDER=ollama` con los casos de `docs/evaluacion/casos.json`.

## Limitaciones

En CPU (el Codespace tiene 2 núcleos) cada respuesta tarda decenas de segundos. Para la demo conviene una laptop con GPU o chip Apple; si no, el modelo queda como plan B y para la comparación, con Gemini o Groq como proveedor principal.
