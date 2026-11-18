# Sistema de diseño

Referencia visual: `docs/design/referencia-pos.png` (POS verde de tarjetas blancas). Los textos de la interfaz van en español.

## Principios

1. **Limpio y aireado:** mucho espacio, tarjetas blancas sobre fondo menta.
2. **Una acción principal por pantalla**, en verde y en píldora.
3. **Rápido de usar con una mano** en móvil (cliente y mozo).
4. **Movimiento sutil:** feedback, no decoración.

## Tokens

Definidos en `frontend/src/styles/index.css` (Tailwind 4 `@theme`).

| Token | Valor | Uso |
|---|---|---|
| `canvas` | `#EEF5F1` | Fondo de la app |
| `surface` | `#FFFFFF` | Tarjetas y paneles |
| `ink` | `#0A3D2B` | Títulos y texto fuerte |
| `muted-foreground` | `#6B7F76` | Texto secundario |
| `line` | `#E3ECE7` | Bordes |
| `primary-500` | `#10A05A` | Acción principal |
| `primary-600` | `#0B8A4D` | Hover |
| `primary-50` | `#E8F6EE` | Ítem activo, chips, fondos suaves |
| `danger` | `#E5484D` | Descuentos, errores |
| Radio tarjeta | `1.25rem` | Tarjetas y paneles |
| Radio botón | `9999px` | Botones y chips |
| Fuente | Plus Jakarta Sans Variable | Todo el texto |

## Layouts

- **Panel de personal (escritorio):** barra lateral de 220 px (ítem activo con fondo `primary-50`), cabecera con búsqueda, notificaciones y usuario, contenido en rejilla y panel derecho de "Pedido en curso" de 320 px.
- **Cliente (móvil):** una columna; carta con chips de categorías, tarjetas de plato y botón flotante del agente; pedido en un drawer inferior (Vaul).
- **Cocina (KDS):** columnas por estado (Pendiente, Preparando, Listo) con tarjetas grandes y temporizador.

## Componentes y librerías

| Necesidad | Librería |
|---|---|
| Base (botón, input, diálogo, tabs, select) | shadcn/ui sobre Radix (`radix-ui`) |
| Iconos | lucide-react |
| Toasts | Sonner |
| Drawer móvil | Vaul |
| Animación | Motion |
| Gráficos | Recharts |
| Formularios | React Hook Form + Zod |
| QR | qrcode.react |
| Canvas de mesas (Fase 10) | react-konva |

Añade componentes con `npx shadcn@latest add <nombre>`; nunca construyas versiones propias de lo que ya existe.

## Patrones de la referencia

- **Barra lateral:** icono + etiqueta; activo en `primary-50` con texto `primary-600`.
- **Chips de categoría:** cuadrados redondeados con icono y etiqueta; seleccionado con borde verde.
- **Tarjeta de plato:** imagen redonda arriba, nombre, precio en negrita, botón píldora "+ Añadir".
- **Panel de pedido:** líneas numeradas con precio y papelera, nota, resumen (subtotal, descuento en rojo, total grande) y dos botones: "Guardar" (suave) y "Enviar a cocina" (sólido).
- **Insignias de beneficios** al pie de landing: tarjeta blanca con icono verde.

## Movimiento

Detalle en la skill `ui-polish`. Resumen: 150–250 ms, ease-out, escala de entrada desde 0.95, `active:scale-[0.97]` en botones, sin animar acciones repetitivas.

## Accesibilidad

Contraste AA, foco visible, áreas táctiles de 44 px, etiquetas en iconos sin texto, `prefers-reduced-motion` respetado.

## Estados obligatorios

Cada vista de datos define: cargando (skeleton), vacío (ilustración + acción), error (mensaje + reintentar) y éxito (toast).
