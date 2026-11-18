# Plan de fases

Orden recomendado. Cada fase deja el proyecto funcionando y demostrable.

| Fase | Nombre | Resultado | Prioridad |
|---|---|---|---|
| 0 | Fundaciones | Repo, Codespace, CI, esqueleto que compila | Obligatoria |
| 1 | Datos, Auth y roles | Esquema con RLS, sesiones de mesa, configuración del restaurante, seed y primer admin | Obligatoria |
| 2 | Backend núcleo | API de mesas, sesiones, carta, pedidos, llamados y cuenta | Obligatoria |
| 3 | Frontend base y personal | Sistema de diseño, login, admin, mozo y cocina en vivo | Obligatoria |
| 4 | Cliente por QR | Carta y pedido manual desde el móvil | Obligatoria |
| 5 | Agente cliente + RAG | El núcleo del curso: pedido por conversación con streaming, alergias seguras y evaluación | **Obligatoria (rúbrica)** |
| 6 | Agente operador | Agente para mozo y admin, onboarding de carta por foto | Plus |
| 7 | Reservas, clima, correo y reportes | Tools de la rúbrica y analítica | Obligatoria (clima y reserva) |
| 8 | Observabilidad del agente | Panel de conversaciones y métricas, preguntas sin respuesta, evaluación continua | Recomendada (mejoramiento) |
| 9 | Calidad y entrega | Pruebas, evaluación, informe, despliegue, exposición | **Obligatoria (rúbrica)** |
| 10 | Plus opcional | Canvas de mesas desde foto, Telegram o WhatsApp, voz | Opcional |

## Camino crítico

0 → 1 → 2 → 5 → 7 (clima y reserva) → 9. Si falta tiempo, recorta en este orden: 10, 6, 8 (deja al menos el registro de preguntas sin respuesta) y simplifica la UI de 3 y 4 sin tocar el agente.

## Principio rector

El bot es el producto. Cada fase deja algo que el agente usa (datos, servicios, pantallas donde vive el chat) o que lo mide y mejora. Las funciones del agente reutilizan los servicios del backend: API y agente se comportan igual.

## Cómo usar cada fase

1. Crea la rama `fase-N/<tema>`.
2. Pide a Claude Code: "ejecuta la Fase N de `docs/phases/`".
3. Marca las casillas de tareas y verifica los criterios de aceptación.
4. Abre PR con CI en verde y fusiona.

## Convención de estado

`[ ]` pendiente · `[x]` hecho. Actualiza las casillas en el propio archivo de cada fase.
