# Fase 8 — Observabilidad y mejora continua del agente

**Objetivo:** medir cómo rinde el bot y mejorarlo con datos reales. Es el "mejoramiento al proyecto base" más fuerte para la rúbrica y da evidencia para el informe.

## Tareas

### Panel "Asistente" (admin)

- [ ] Lista de conversaciones con filtros (fecha, mesa, rol) y detalle con las tools llamadas y sus resultados
- [ ] Métricas: conversaciones, pedidos hechos por el bot (conversión), ticket promedio bot vs. manual
- [ ] Rendimiento: latencia p50 y p95, proveedor usado, failovers, errores y tokens por día

### Mejora continua

- [ ] Registro de preguntas sin respuesta (el agente no encontró el dato o el RAG quedó bajo el umbral), con migración nueva
- [ ] El admin responde una pregunta sin respuesta creando una FAQ, que se reindexa automáticamente
- [ ] Valoración 👍/👎 del comensal en cada respuesta del bot
- [ ] Comparar versiones del prompt (`prompt_version`) con las métricas y la evaluación

### Evaluación continua

- [ ] Workflow programado de GitHub Actions que ejecuta `eval_agent.py` con secretos del repositorio y publica la tabla de resultados
- [ ] Aviso visible en el panel si todos los proveedores fallan

## Criterios de aceptación

- El panel muestra la conversión y la latencia de la demo con datos reales de la BD.
- Una pregunta sin respuesta, convertida en FAQ, se responde bien en la siguiente conversación.
- La evaluación programada deja un registro por corrida en `docs/evaluacion/` o como artefacto del workflow.

## Archivos clave

`backend/app/modules/assistant_insights/`, `backend/scripts/eval_agent.py`, `frontend/src/features/admin/`, `.github/workflows/`.
