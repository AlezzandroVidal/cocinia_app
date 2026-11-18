# Plan de fases

Orden recomendado. Cada fase deja el proyecto funcionando y demostrable.

| Fase | Nombre | Resultado | Prioridad |
|---|---|---|---|
| 0 | Fundaciones | Repo, Codespace, CI, esqueleto que compila | Obligatoria |
| 1 | Datos, Auth y roles | Esquema en Supabase con RLS, seed y primer admin | Obligatoria |
| 2 | Backend núcleo | API de mesas, carta, pedidos y llamados | Obligatoria |
| 3 | Frontend base y personal | Sistema de diseño, login, admin, mozo y cocina en vivo | Obligatoria |
| 4 | Cliente por QR | Carta y pedido manual desde el móvil | Obligatoria |
| 5 | Agente cliente + RAG | El núcleo del curso: pedido por conversación | **Obligatoria (rúbrica)** |
| 6 | Agente operador | Agente para mozo y admin, onboarding de carta por foto | Plus |
| 7 | Reservas, clima, correo y reportes | Tools de la rúbrica y analítica | Obligatoria (clima y reserva) |
| 8 | Calidad y entrega | Pruebas, evaluación, informe, despliegue, exposición | **Obligatoria (rúbrica)** |
| 9 | Plus opcional | Canvas de mesas desde foto, Telegram o WhatsApp | Opcional |

## Camino crítico

0 → 1 → 2 → 5 → 7 (clima y reserva) → 8. Si falta tiempo, recorta 6 y 9, y simplifica la UI de 3 y 4 sin tocar el agente.

## Cómo usar cada fase

1. Crea la rama `fase-N/<tema>`.
2. Pide a Claude Code: "ejecuta la Fase N de `docs/phases/`".
3. Marca las casillas de tareas y verifica los criterios de aceptación.
4. Abre PR con CI en verde y fusiona.

## Convención de estado

`[ ]` pendiente · `[x]` hecho. Actualiza las casillas en el propio archivo de cada fase.
