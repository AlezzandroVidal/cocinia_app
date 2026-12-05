# Fase 10 — Plus opcional

**Objetivo:** extras de alto impacto si el camino crítico ya está completo.

## Opción A — Canvas de mesas desde foto

- [x] Vista de plano con react-konva usando `pos_x`, `pos_y`, `width`, `height` y `shape` de `dining_tables` (adelantado a pedido del equipo; sillas según asientos)
- [x] Arrastrar y redimensionar mesas; guardar posiciones (`PUT /tables/layout`); vista en vivo para el mozo
- [x] Tool de visión: foto del local → rectángulos propuestos en JSON normalizado (`POST /tables/layout-from-photo`, `agent/floor_vision.py`)
- [x] El administrador corrige las propuestas antes de guardar (botón «Desde foto» en «Plano del salón»; se aplican al borrador)
- [ ] Opcional: detector de objetos propio (YOLO ajustado) para mesas y sillas, comparado contra el LLM

## Opción B — Canal de mensajería

- [ ] Adaptador Telegram (bot gratuito) que llama a `/agent/chat`
- [ ] Adaptador WhatsApp Cloud API con número de prueba y webhook público
- [ ] Mapeo de conversación a mesa o a reserva

## Opción D — Modelo propio

- [x] Dataset de ajuste fino desde las tools reales + OASST1 en español (`make train-data`)
- [x] QLoRA de Llama 3.2 3B en Kaggle con evaluación offline base vs. ajustado (`make train-push`): tool correcta 72 % → 98 %, argumentos exactos 31 % → 93 %
- [x] Proveedor `ollama` en el backend con `cocinia-llama` como último respaldo del failover

## Opción E — Chat estilo ChatGPT

- [x] Historial de chats con chat nuevo, renombrar y eliminar (personal y comensal; el comensal solo ve su visita)
- [x] Editar un mensaje propio y regenerar la respuesta
- [x] Adjuntar imágenes, PDF y notas como contexto; el admin puede guardarlos en la base de conocimiento con confirmación
- [x] Respuestas en Markdown y E2E de la demo completa con el agente real

## Rediseño visual

- [x] Fondo blanco con tarjetas gris claro y modo oscuro con la misma paleta
- [x] Barra lateral por secciones con desplazamiento propio
- [x] Filtros y pestañas en píldoras agrupadas
- [x] Resumen del admin con indicadores, servicio en vivo, ventas, asistente y ficha del modelo entrenado
- [x] Chat del cliente siempre visible en escritorio y a pantalla completa en el celular; carta responsive

## Historial, calendario y salón completo

- [x] Calendario de rango (shadcn/ui) en Reportes, historial de Pedidos y Reservas
- [x] Historial de pedidos paginado por fechas y estado; ventas por mesa
- [x] Reservas por rango, agrupadas por día y filtradas por estado; reservas de demo (`make db-demo-reservations`)
- [x] Editor del salón: crear mesas, sillas, tamaño, giro, zona, elementos (barra, paredes, escalera…) y guardado completo
- [x] Pisos con vista por piso y vista completa, en 2D y 3D

## Trazabilidad de mesas y pulido del servicio

- [x] Escanear el QR de una mesa ocupada avisa al comensal y al personal (notificación, estado «Revisar» en el salón y aviso en el detalle de la mesa)
- [x] El detalle de la mesa muestra desde cuándo está abierta y sus avisos pendientes para marcarlos atendidos
- [x] Las comandas de cocina muestran la foto de cada plato
- [x] Chat del cliente en el celular más ordenado: platos sugeridos en lista a todo el ancho y cabecera agrupada
- [x] Historial de pedidos en tabla paginada (total y «Página X de N»), filtros por estado y por mesa
- [x] Panel lateral con el detalle del pedido (fecha, hora, mesa, origen, platos con foto, total) y la línea de tiempo de la visita: apertura, pedidos, avisos y cierre
- [x] Estados completos en cocina y pedidos: el admin marca servido desde cocina, cocina ve «Esperando al mozo», cancelar pendientes con confirmación y «Deshacer» del último paso
- [x] Los pedidos servidos salen del tablero con animación; cocina ordena por llegada
- [x] Pantalla de turnos (`/staff/board`): «En preparación» y «Listo para servir» por mesa, a pantalla completa para una TV
- [x] Servicio de demo del día (`make db-demo-service`): pedidos en cada estado y visitas abiertas y cerradas
- [x] Vista del comensal en el celular: barra inferior con el asistente y «Ver pedido» (cantidad y total), sugerencias del chat en una fila deslizable y filtros de la carta en una línea
- [x] Aviso al añadir o quitar platos, desde la carta y desde el chat: toast con «Ver pedido», nota dentro del chat y contador del pedido en la cabecera del chat
- [x] Pedido sincronizado entre los celulares de la mesa (consulta cada 10 s) y carta cada 60 s para ver platos agotados
- [x] Fueguito, la mascota (16 poses en estilo plano): login que reacciona al formulario, avatar del bot que cambia de pose según lo que hace, botón flotante del asistente para el personal y pantallas de estado
- [x] Carga con una llama animada y celebración del pedido: llamas planas que cubren la pantalla, Fueguito corre a la cocina, tarjeta «¡Tu pedido está tomado!» y vuelta a la carta
- [x] El agente se presenta como Fueguito (prompt v6)
- [x] Llama minimalista animada para la carga y el pedido; botón + que añade al instante con estallido de fuego; categorías completas en mosaicos; «Tus pedidos» en barra con panel

## Opción C — Voz

- [ ] Entrada y salida de voz en el chat del cliente

## Criterios de aceptación

- La opción elegida se demuestra en vivo y no rompe lo anterior.
- Documentada en el informe como mejoramiento al proyecto base.
