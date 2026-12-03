# Trazabilidad con el enunciado del curso

Fuente: *Redes Neuronales Artificiales 2026-2 — Proyecto del Curso*, opción **h. Agente de restaurantes**.

## Requisitos del enunciado

| Requisito | Dónde se cumple |
|---|---|
| Agente basado en un LLM conocido como motor base | `backend/app/agent/llm/client.py` (Gemini, Groq u OpenRouter) |
| RAG con información personalizada de un contexto local | `backend/app/agent/rag/` + tabla `knowledge_chunks` (pgvector) |
| Al menos dos tools | `backend/app/agent/tools/` (ver `04-agente.md`; hay más de 10) |
| Tools sugeridas: consultar menú, clima por API, reservar mesa, correo | Fases 5 y 7 |
| Implementación en Python | Backend FastAPI + agente |
| Interfaz de despliegue web | `frontend/` (React) |
| O chatbot en WhatsApp/Telegram | Plus opcional, Fase 10 |
| Mejoramiento al proyecto base | Multi-restaurante, modo operador, onboarding por foto, observabilidad y mejora continua del agente, modelo propio ajustado (`training/`) |

## Rúbrica

**Proceso de investigación y prueba (16 pts)**

| Ítem del enunciado | Evidencia | Fase |
|---|---|---|
| a. Arquitectura del agente | `02-arquitectura.md`, `04-agente.md` | 9 |
| b. Funcionamiento y estructura del negocio | `00-vision.md`, `03-modelo-datos.md` | 9 |
| c. Tools, APIs y código | `04-agente.md`, `agent/tools/` | 5–7 |
| d. RAG: datos, librería, código | `04-agente.md`, `agent/rag/`, dataset | 5 |
| e. Implementación en Python | `backend/` | 2–7 |
| f. Datos y mínimo 5 pruebas con casos reales | `08-pruebas.md`, `docs/evaluacion/` | 5, 8, 9 |

**Entrenamiento y despliegue (4 pts):** interfaz web (Fases 3–4), mejoramiento (Fases 6, 7, 8 y 10) y ajuste fino de Llama 3.2 3B con evaluación base vs. ajustado (`training/README.md`, resultados en `docs/evaluacion/2026-11-19-entrenamiento.md`).

## Entregables finales

- [ ] Informe que describe todos los puntos (guía en `docs/informe/`)
- [ ] Presentación de la exposición
- [x] Dataset del RAG (`docs/evaluacion/dataset-rag.json`, con `make export-dataset`)
- [ ] Código fuente de la implementación y del RAG
- [ ] Exposición en la semana 15 con demo en vivo (5 min por integrante)

## Reglas a recordar

- Informe y presentación pasan por **Turnitin: menos de 10 %**. Redacta con palabras propias y usa datos propios del restaurante ficticio.
- Cada alumno sube sus entregables al aula virtual.
- La demo debe correr en vivo; prepara datos de respaldo y un LLM alterno por si falla la cuota.
