# Fase 9 — Calidad y entrega

**Objetivo:** pruebas, evaluación, despliegue e informe listos para la semana 15.

## Tareas

- [x] Cobertura de pruebas en servicios, permisos y registro de tools
- [x] E2E con Playwright de la demo completa: QR → chat → pedido → cocina → cuenta
- [x] Batería de prompt injection (instrucciones en platos, FAQs y mensajes) incluida en la evaluación
- [x] Prueba de carga ligera de `/agent/chat` y de la carta pública (varias mesas a la vez)
- [x] Evaluación final del agente: 5 casos + negativos, por proveedor, con `eval_agent.py` (Fase 5), registrada en `docs/evaluacion/`
- [x] Revisión de seguridad con `07-seguridad-roles.md` (RLS, secretos, límites)
- [ ] Cambiar las contraseñas de los usuarios de demo y rotar las claves de Supabase y LLM antes de cualquier despliegue público
- [ ] Despliegue de respaldo estable a partir del preview de la Fase 4 (frontend en Vercel o Netlify, backend en Render o Railway)
- [x] Datos de demo y QR de la mesa de demo
- [ ] Informe: arquitectura, negocio, tools, RAG, código, pruebas (desde `docs/`, con redacción propia)
- [ ] Revisión en Turnitin con menos de 10 %
- [ ] Presentación y guion de 5 minutos por integrante
- [ ] Ensayo completo de la demo en vivo con plan B (proveedor alterno u Ollama)
- [ ] Subir entregables al aula virtual: informe, presentación, dataset del RAG, código

## Estado

- Cobertura del backend: 95 % con piso de 90 % en `make test` y CI.
- E2E de la demo completa: `frontend/e2e/demo-agent.spec.ts` (con `E2E_AGENT=1`).
- Inyección: casos `iny-*` en `casos.json` con datos trampa (`scripts/eval_traps.py`).
- Carga: `make load-test`, resultados en `docs/evaluacion/2026-11-19-carga.md`.
- Seguridad: `docs/evaluacion/revision-seguridad.md`.
- Despliegue preparado (`render.yaml`, `backend/Dockerfile`, `frontend/vercel.json`); falta conectar las cuentas del equipo.
- Evaluación final: Gemini 15/17 y Groq 15/17, 0 tools prohibidas, 0 alucinaciones en alergias (`docs/evaluacion/2026-11-19-resumen.md`). OpenRouter sin cuota diaria gratuita.
- E2E con el agente real en verde (42 s); los tres E2E pasan con usuarios dedicados de prueba.
- Pendiente del equipo: rotación de claves, despliegue, informe (guía en `docs/informe/`), Turnitin, presentación, ensayo y entrega.

## Criterios de aceptación

- Demo completa sin intervención manual en una sola pasada.
- Informe cubre los ítems a–f de la rúbrica con evidencia.
- `main` desplegable y CI en verde.

## Archivos clave

`docs/01-enunciado-trazabilidad.md`, `docs/08-pruebas.md`, `docs/evaluacion/`.
