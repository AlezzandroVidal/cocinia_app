# Informe y exposición

Guía para armar el informe y la presentación. No es texto para copiar: redacta cada sección con palabras propias (Turnitin < 10 %) y usa esta tabla para saber de dónde sacar la evidencia.

## Estructura del informe (rúbrica a–f)

| Sección | Qué debe responder | Evidencia en el repositorio |
|---|---|---|
| a. Arquitectura del agente | Piezas (frontend, API, agente, LLM, Supabase), flujo de un mensaje con streaming, failover entre proveedores | `02-arquitectura.md`, `04-agente.md`, `adr/`, `backend/app/agent/core/runner.py` |
| b. Negocio | Problema del restaurante, roles (comensal, mozo, cocina, admin), flujo QR → pedido → cocina → cuenta | `00-vision.md`, `03-modelo-datos.md`, `07-seguridad-roles.md` |
| c. Tools, APIs y código | Tabla de tools por rol, validación con Pydantic, confirmación humana, APIs externas (clima, correo) | `04-agente.md`, `backend/app/agent/tools/`, `backend/app/integrations/` |
| d. RAG | Datos propios, chunking, embeddings (Gemini, 768 dim.), búsqueda híbrida en pgvector, umbral de similitud | `evaluacion/dataset-rag.md`, `evaluacion/dataset-rag.json`, `backend/app/agent/rag/`, migración `hybrid_search` |
| e. Implementación en Python | Módulos FastAPI, servicios compartidos entre API y agente, pruebas | `backend/`, `10-convenciones-codigo.md` |
| f. Datos y pruebas | Los 5 casos reales + negativos + inyección, métricas por proveedor, carga, E2E, cobertura | `08-pruebas.md`, `evaluacion/*.md`, `evaluacion/revision-seguridad.md` |
| Mejoramiento | Modo operador, onboarding por foto, observabilidad y evaluación continua, chat estilo ChatGPT con historial y adjuntos | Fases 6–8 y 10 en `phases/` |
| Entrenamiento | Dataset propio generado con las tools reales, QLoRA en Kaggle, curva de pérdida, base vs. ajustado y su integración como respaldo | `training/README.md`, `evaluacion/2026-11-19-entrenamiento.md` |

Incluye capturas de: chat del comensal con tarjeta de confirmación, historial de chats, pantalla de cocina en vivo, panel «Rendimiento del bot», la tabla de `evaluacion/2026-11-19-resumen.md` y la curva de pérdida del entrenamiento.

## Presentación (5 min por integrante)

Reparto sugerido; cada integrante escribe su propio guion:

| Bloque | Contenido | Demo en vivo |
|---|---|---|
| 1 | Problema y negocio (b) | Escanear el QR de la mesa de demo |
| 2 | Arquitectura y RAG (a, d) | Pregunta de alergia al maní |
| 3 | Tools y seguridad (c) | Pedido por chat → confirmar → aparece en cocina |
| 4 | Pruebas y resultados (f) | Reserva con clima; tabla de evaluación |
| 5 | Mejoramiento y entrenamiento | Mozo: «se acabó la trucha»; panel de rendimiento; base vs. ajustado |

**Plan B:** si falla el proveedor principal, cambia `LLM_ORDER` en `backend/.env` y reinicia `make api`; si falla la red del Codespace, usa el despliegue de Render y Vercel (`09-despliegue.md`).

## Entrega en el aula virtual

- Informe (PDF) y presentación.
- Dataset del RAG: `docs/evaluacion/dataset-rag.json` (`make export-dataset`) y `dataset-rag.md`.
- Código: enlace al repositorio o ZIP de `main`.
