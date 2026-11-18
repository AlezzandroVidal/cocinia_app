# Visión de Cocinia

## Qué es

Un sistema de gestión para restaurantes donde un **agente de IA opera el sistema**. El comensal escanea el QR de su mesa y conversa para ver la carta, resolver dudas de ingredientes y alergias, y hacer su pedido. El personal y el administrador conversan con el mismo agente para operar el negocio.

## Problema

Los sistemas de restaurante actuales obligan a navegar menús y pantallas. Los comensales preguntan lo mismo al mozo (ingredientes, alergias, tiempos) y el personal pierde tiempo en tareas repetitivas (cargar la carta, crear mesas, consultar ventas).

## Propuesta de valor

| Usuario | Beneficio |
|---|---|
| Comensal | Pide y pregunta sin esperar al mozo; respuestas fiables sobre alérgenos |
| Mozo | Menos interrupciones; el agente atiende dudas y toma pedidos simples |
| Cocina | Pedidos llegan en vivo, ordenados y sin errores de transcripción |
| Administrador | Configura y consulta el negocio hablando ("crea 12 mesas", "¿qué vendí hoy?") |

## Roles y modos del agente

| Modo | Autenticación | Capacidad principal |
|---|---|---|
| Cliente | Token del QR de la mesa (sin cuenta) | Carta, alergias, pedido, llamar al mozo, cuenta |
| Trabajador (mozo, cocina) | Supabase Auth | Gestionar pedidos y llamados, marcar platos agotados |
| Administrador | Supabase Auth | Todo lo anterior + mesas y QR, carta, personal, reservas, reportes |

## Alcance

**Dentro:** multi-restaurante, QR por mesa, pedidos en tiempo real, agente con RAG y tools, panel admin y de personal, reservas, reportes, onboarding de carta por foto.

**Fuera:** pagos en línea (el agente solo emite la cuenta), facturación electrónica, inventario de insumos, delivery.

## Diferenciadores

1. El agente **ejecuta acciones reales** (crea pedidos, mesas, cambia disponibilidad), no solo responde.
2. **Onboarding en minutos**: foto de la carta a menú estructurado.
3. **Seguridad en alergias**: no inventa; si no hay dato, deriva al personal.
4. **Multi-restaurante** desde el diseño: nuevo restaurante = nuevos datos, sin tocar código.
5. **Agnóstico de proveedor de LLM**: Gemini, Groq u OpenRouter con failover, útil con cuotas gratuitas.

## Métricas de éxito (para la exposición)

- Pedido completo por conversación en menos de 1 minuto.
- 5 casos de prueba reales superados (ver `08-pruebas.md`).
- Cambio de LLM sin tocar código del agente.
- Un restaurante nuevo operativo en menos de 10 minutos.
