# Sistema de diseño

Referencias: maquetación de `docs/design/referencia-pos.png` (POS de tarjetas blancas) y color del logo (`frontend/src/assets/brand/`, mockup en `docs/design/logo-mockup.jpg`). Los textos de la interfaz van en español.

## Principios

1. **Limpio y aireado:** mucho espacio, tarjetas blancas sobre fondo crema.
2. **Una acción principal por pantalla**, en rojo llama y en píldora.
3. **Rápido de usar con una mano** en móvil (cliente y mozo).
4. **Movimiento sutil:** feedback, no decoración.

## Tokens

Definidos en `frontend/src/styles/index.css` (Tailwind 4 `@theme`).

| Token | Valor | Uso |
|---|---|---|
| `canvas` | `#FAF6EF` | Fondo de la app (crema del logo) |
| `surface` | `#FFFFFF` | Tarjetas y paneles |
| `ink` | `#1C1714` | Títulos y texto fuerte (16.5:1) |
| `muted-foreground` | `#6F6259` | Texto secundario (5.5:1) |
| `line` | `#EDE4D8` | Bordes |
| `flame` | `#FA2E14` | Color de marca: logo, iconos y acentos grandes (no para texto pequeño) |
| `primary-500` | `#D9260E` | Acción principal con texto blanco (4.96:1) |
| `primary-600` | `#B81F0A` | Hover y texto de acento |
| `primary-50` | `#FFF0EC` | Ítem activo, chips, fondos suaves |
| `cream` | `#F2E8D3` | Detalles de marca |
| `danger` | `#B4183C` | Errores, eliminar y descuentos (carmesí, distinto del rojo de marca) |
| `success` | `#15803D` | Estado "Listo" y confirmaciones |
| Radio tarjeta | `1.25rem` | Tarjetas y paneles |
| Radio botón | `9999px` | Botones y chips |
| Fuente | Plus Jakarta Sans Variable | Todo el texto |

## Rutas por rol

| Rol | Inicio | Pantallas |
|---|---|---|
| Admin | `/staff` (panel) | Todas, más Reportes, Rendimiento del bot (métricas, conversaciones y preguntas sin respuesta), Mesas y QR, Carta y Ajustes |
| Mozo | `/staff/floor` (salón) | Salón, Pedidos y POS por mesa |
| Cocina | `/staff/kitchen` | Cocina (KDS) |

Las pantallas en vivo (salón, pedidos, cocina) se actualizan con Supabase Realtime y emiten un aviso sonoro corto (Web Audio) ante un llamado o un pedido nuevo; la campana de la cabecera lo silencia.

## Layouts

- **Panel de personal (escritorio):** barra lateral de 220 px (ítem activo con fondo `primary-50`), cabecera con búsqueda, notificaciones y usuario, contenido en rejilla y panel derecho de "Pedido en curso" de 320 px.
- **Cliente (móvil):** una columna; carta con chips de categorías, tarjetas de plato y botón flotante del agente; pedido en un drawer inferior (Vaul).
- **Cocina (KDS):** columnas por estado (Pendiente, Preparando, Listo) con tarjetas grandes y temporizador.

## Plano del salón

- Lienzo de 1000 × 700 unidades (`react-konva`) que se escala al ancho disponible; las mesas guardan `pos_x`, `pos_y`, `width`, `height` y `shape` (`square` o `round`).
- Las sillas se dibujan según los asientos: una por lado en mesas cuadradas (enfrentadas si son 2) y en círculo en mesas redondas (`src/lib/floor/geometry.ts`).
- **Admin** (`/staff/admin/floor-plan`): arrastrar con ajuste a una cuadrícula de 10, redimensionar desde las esquinas, cambiar la forma y guardar todo con `PUT /tables/layout`.
- **Mozo** (Salón → Plano): cada mesa con el color de su estado (libre, ocupada, llama al mozo, pide la cuenta) en vivo; al tocarla se abre su panel lateral. La pestaña Lista es la alternativa accesible.
- Konva dibuja en canvas: los colores se obtienen de las clases de token (`src/lib/floor/theme.ts`), nunca de valores sueltos.

## Paneles, alertas y notificaciones

- **Paneles laterales** (`SidePanel`, sobre `Sheet`): formularios, cuenta y QR se abren desde la derecha; en móvil ocupan todo el ancho. Las confirmaciones destructivas siguen en un diálogo centrado (`ConfirmDialog`).
- **Hojas inferiores** (`BottomSheet`, sobre Vaul): en la vista del comensal (plato, carrito, alergias, cuenta).
- **Alertas** (`AppToaster`, Sonner sin estilos por defecto): tarjeta blanca con icono de color según el tipo (`success`, `danger`, `flame`).
- **Asistente del personal**: botón «Asistente» en la cabecera; chat en panel lateral con sugerencias por rol y tarjetas «Confirmar» para acciones sensibles.
- **Aviso proactivo** en el Salón: «Mesa 4 espera hace 17 min» cuando un pedido pasa 15 minutos en cocina.
- Las alertas salen abajo a la derecha en escritorio (no tapan la cabecera) y arriba al centro en móvil (abajo están el carrito y el asistente).
- **Notificaciones del personal**: la campana de la cabecera guarda los llamados y pedidos del turno con contador de no leídos; cada evento suena y muestra una alerta según el rol.

## Gráficos

Una serie por gráfico en el color `primary` (validado con el método de la skill `dataviz`), barras de 24 px como máximo con extremo redondeado de 4 px, cuadrícula fina y texto siempre en tokens de texto. Cada gráfico tiene tooltip al pasar el cursor y una pestaña «Tabla» como alternativa accesible.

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

- **Logo:** `cocinia-logo-dark.png` sobre fondos claros, `cocinia-logo-light.png` sobre oscuros, `cocinia-flame.png` como icono (favicon, avatar del asistente).
- **Barra lateral:** logo arriba; icono + etiqueta; activo en `primary-50` con texto `primary-600`.
- **Chips de categoría:** cuadrados redondeados con icono y etiqueta; seleccionado con borde `primary` y fondo `primary-50`.
- **Tarjeta de plato:** imagen redonda arriba, nombre, precio en negrita, botón píldora "+ Añadir".
- **Panel de pedido:** líneas numeradas con precio y papelera, nota, resumen (subtotal, descuento en rojo, total grande) y dos botones: "Guardar" (suave) y "Enviar a cocina" (sólido).
- **Insignias de beneficios** al pie de landing: tarjeta blanca con icono `flame`.

## Movimiento

Detalle en la skill `ui-polish`. Resumen: 150–250 ms, ease-out, escala de entrada desde 0.95, `active:scale-[0.97]` en botones, sin animar acciones repetitivas.

## Accesibilidad

Contraste AA, foco visible, áreas táctiles de 44 px, etiquetas en iconos sin texto, `prefers-reduced-motion` respetado.

## Estados obligatorios

Cada vista de datos define: cargando (skeleton), vacío (ilustración + acción), error (mensaje + reintentar) y éxito (toast).
