# Fase 8 — Observabilidad y mejora continua del agente

**Objetivo:** medir cómo rinde el bot y mejorarlo con datos reales. Es el "mejoramiento al proyecto base" más fuerte para la rúbrica y da evidencia para el informe.

## Tareas

### Panel "Asistente" (admin)

- [x] Lista de conversaciones con filtros (fecha, mesa, rol) y detalle con las tools llamadas y sus resultados
- [x] Métricas: conversaciones, pedidos hechos por el bot (conversión), ticket promedio bot vs. manual
- [x] Rendimiento: latencia p50 y p95, proveedor usado, failovers, errores y tokens por día

### Mejora continua

- [x] Registro de preguntas sin respuesta (el agente no encontró el dato o el RAG quedó bajo el umbral), con migración nueva
- [x] El admin responde una pregunta sin respuesta creando una FAQ, que se reindexa automáticamente
- [x] Valoración 👍/👎 del comensal en cada respuesta del bot
- [x] Comparar versiones del prompt (`prompt_version`) con las métricas y la evaluación

### Evaluación continua

- [x] Workflow programado de GitHub Actions que ejecuta `eval_agent.py` con secretos del repositorio y publica la tabla de resultados
- [x] Aviso visible en el panel si todos los proveedores fallan

## Notas

- Migraciones `20261121000000_agent_insights.sql` (origen del pedido, valoración y error en mensajes, `unanswered_questions` con RLS de admin) y `20261121010000_messages_failover.sql`.
- Módulo `insights` en el backend: agregaciones puras en `metrics.py` (percentil por rango más cercano), lectura en lotes de 100 conversaciones y zona horaria del restaurante para los días.
- Pantalla «Rendimiento del bot» con pestañas Métricas, Conversaciones y Sin respuesta; los días se eligen como en Reportes.
- Probado en vivo: aviso «no hay claves», conversación del mozo con la respuesta fallida, pregunta sin respuesta convertida en FAQ y visible en Conocimiento. Los datos de prueba se borraron.
- **Pendiente con las claves de IA:** comprobar que la FAQ creada se responde bien en la siguiente conversación y cargar los secretos del repositorio para la evaluación semanal.

## Criterios de aceptación

- El panel muestra la conversión y la latencia de la demo con datos reales de la BD.
- Una pregunta sin respuesta, convertida en FAQ, se responde bien en la siguiente conversación.
- La evaluación programada deja un registro por corrida en `docs/evaluacion/` o como artefacto del workflow.

## Archivos clave

`backend/app/modules/insights/`, `frontend/src/features/insights/`, `backend/scripts/eval_agent.py`, `frontend/src/features/admin/`, `.github/workflows/`.
