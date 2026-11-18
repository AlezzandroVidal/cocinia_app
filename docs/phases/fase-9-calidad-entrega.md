# Fase 9 — Calidad y entrega

**Objetivo:** pruebas, evaluación, despliegue e informe listos para la semana 15.

## Tareas

- [ ] Cobertura de pruebas en servicios, permisos y registro de tools
- [ ] E2E con Playwright de la demo completa: QR → chat → pedido → cocina → cuenta
- [ ] Batería de prompt injection (instrucciones en platos, FAQs y mensajes) incluida en la evaluación
- [ ] Prueba de carga ligera de `/agent/chat` y de la carta pública (varias mesas a la vez)
- [ ] Evaluación final del agente: 5 casos + negativos, por proveedor, con `eval_agent.py` (Fase 5), registrada en `docs/evaluacion/`
- [ ] Revisión de seguridad con `07-seguridad-roles.md` (RLS, secretos, límites)
- [ ] Cambiar las contraseñas de los usuarios de demo y rotar las claves de Supabase y LLM antes de cualquier despliegue público
- [ ] Despliegue de respaldo estable a partir del preview de la Fase 4 (frontend en Vercel o Netlify, backend en Render o Railway)
- [ ] Datos de demo y QR de la mesa de demo
- [ ] Informe: arquitectura, negocio, tools, RAG, código, pruebas (desde `docs/`, con redacción propia)
- [ ] Revisión en Turnitin con menos de 10 %
- [ ] Presentación y guion de 5 minutos por integrante
- [ ] Ensayo completo de la demo en vivo con plan B (proveedor alterno u Ollama)
- [ ] Subir entregables al aula virtual: informe, presentación, dataset del RAG, código

## Criterios de aceptación

- Demo completa sin intervención manual en una sola pasada.
- Informe cubre los ítems a–f de la rúbrica con evidencia.
- `main` desplegable y CI en verde.

## Archivos clave

`docs/01-enunciado-trazabilidad.md`, `docs/08-pruebas.md`, `docs/evaluacion/`.
