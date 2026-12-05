# Sistema de diseño

Referencias: maquetación de `docs/design/referencia-pos.png` (POS de tarjetas blancas) y color del logo (`frontend/src/assets/brand/`, mockup en `docs/design/logo-mockup.jpg`). Los textos de la interfaz van en español.

## Principios

1. **Limpio y aireado:** mucho espacio, tarjetas gris claro sobre fondo blanco; modo claro y oscuro.
2. **Una acción principal por pantalla**, en rojo llama y en píldora.
3. **Rápido de usar con una mano** en móvil (cliente y mozo).
4. **Movimiento sutil:** feedback, no decoración.

## Tokens

Definidos en `frontend/src/styles/index.css` (Tailwind 4 `@theme`). El modo oscuro redefine las variables bajo la clase `.dark` en `<html>`; el botón de luna o sol de la cabecera lo cambia (`src/lib/theme.ts`) y la elección se guarda. Sin elección guardada se usa la del sistema, aplicada antes del primer pintado por un script en `index.html`.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `canvas` | `#FFFFFF` | `#0F0F11` | Fondo de la app |
| `surface` (`card`) | `#F5F5F6` | `#1A1A1D` | Tarjetas, barra lateral y paneles (contraste suave con el fondo) |
| `popover` | `#FFFFFF` | `#202024` | Menús, diálogos y toasts |
| `ink` | `#1C1714` | `#F4F2EF` | Títulos y texto fuerte |
| `muted` | `#EBEBED` | `#26262B` | Pistas de píldoras, barras y fondos neutros |
| `muted-foreground` | `#64646C` | `#A3A3AD` | Texto secundario |
| `line` | `#E3E3E6` | `#2D2D33` | Bordes |
| `flame` | `#FA2E14` | `#FA2E14` | Color de marca: logo, iconos y acentos grandes (no para texto pequeño) |
| `primary-500` | `#D9260E` | `#EC3A20` | Acción principal con texto blanco |
| `primary-600` | `#B81F0A` | `#FF8F7A` | Hover y texto de acento |
| `primary-50` | `#FFF0EC` | `#3A1611` | Ítem activo del menú, iconos de métricas |
| `cream` | `#F2E8D3` | `#2E2722` | Detalles de marca |
| `danger` | `#B4183C` | `#E5486B` | Errores, eliminar y descuentos (carmesí, distinto del rojo de marca) |
| `success` | `#15803D` | `#22C55E` | Estado "Listo" y confirmaciones |
| Radio tarjeta | `1.25rem` | Tarjetas y paneles |
| Radio botón | `9999px` | Botones y chips |
| Fuente | Plus Jakarta Sans Variable | Todo el texto |

## Rutas por rol

| Rol | Inicio | Pantallas |
|---|---|---|
| Admin | `/staff` (resumen) | Todas, más Reportes, Rendimiento del bot (métricas, conversaciones y preguntas sin respuesta), Mesas y QR, Carta y Ajustes |
| Mozo | `/staff/floor` (salón) | Salón, Pedidos y POS por mesa |
| Cocina | `/staff/kitchen` | Cocina (KDS) |

Las pantallas en vivo (salón, pedidos, cocina) se actualizan con Supabase Realtime y emiten un aviso sonoro corto (Web Audio) ante un llamado o un pedido nuevo; la campana de la cabecera lo silencia.

## Layouts

- **Panel de personal (escritorio):** barra lateral de 240 px dividida en secciones (General, Servicio, Análisis, Gestión) con su propia barra de desplazamiento fina; ítem activo en píldora `primary-50`. Cabecera con asistente, modo claro u oscuro, notificaciones y usuario.
- **Resumen del admin (`/staff`):** 8 indicadores (ventas y ticket de hoy, ventas de 7 días, plato estrella, mesas ocupadas, pedidos en curso, llamados y reservas de hoy), ventas de la semana, servicio en vivo (pedidos por etapa, llamados, reservas), platos más pedidos, horas pico, asistente IA (conversión, latencia, tools y cadena de proveedores) y la ficha del modelo propio (datos, curva de pérdida, antes y después por escenario y evaluación del agente completo, de `GET /insights/model`).
- **Cliente:** en el celular, una columna con la carta y un botón flotante que abre el chat a pantalla completa; desde 1024 px, la carta en dos columnas y el chat fijo a la derecha, siempre visible. Pedido en un drawer inferior (Vaul).
- **Cocina (KDS):** columnas por estado (Pendiente, Preparando, Listo) con tarjetas grandes y temporizador.

## Plano del salón

- Lienzo de 1000 × 700 unidades por piso (`react-konva`) que se escala al ancho disponible; las mesas guardan `pos_x`, `pos_y`, `width`, `height`, `shape` (`square` o `round`), `rotation` y su piso.
- **Pisos:** selector en píldoras (un piso o «Todos» para la vista completa) y botón 2D / 3D. La vista 3D (`src/components/floor3d/`, three.js con React Three Fiber y drei) dibuja mesas, sillas y elementos con su alto real, apila los pisos en la vista completa, se carga de forma diferida y solo renderiza cuando algo cambia.
- Las sillas se dibujan según los asientos: una por lado en mesas cuadradas (enfrentadas si son 2) y en círculo en mesas redondas (`src/lib/floor/geometry.ts`).
- **Admin** (`/staff/admin/floor-plan`): agregar mesas (cuadradas, redondas, rectangulares) y elementos (barra, pared, puerta, ventana, cocina, caja, baños, escalera, planta, zona), y pisos (agregar, renombrar, quitar si no tienen mesas). En 2D se arrastra con ajuste a una cuadrícula de 10, se redimensiona desde las esquinas y se gira con el tirador; en 3D se arrastra sobre el piso. El inspector cambia número, sillas, forma, zona, piso, tamaño y giro, y permite duplicar o quitar (también con Suprimir). Todo se guarda de una vez con `PUT /tables/floor`; la foto del salón propone posiciones y crea las mesas que falten.
- **Mozo** (Salón → Plano): mismo selector de pisos y 2D / 3D; cada mesa con el color de su estado (libre, ocupada, llama al mozo, pide la cuenta) en vivo; al tocarla se abre su panel lateral. La pestaña Lista es la alternativa accesible.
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

- **Logo:** `BrandLogo` muestra `cocinia-logo-dark.png` en modo claro y `cocinia-logo-light.png` en oscuro; `cocinia-flame.png` como icono (favicon, avatar del asistente).
- **Barra lateral:** logo arriba; icono + etiqueta; activo en `primary-50` con texto `primary-600`.
- **Fechas:** `DateRangeFilter` (`src/components/filters/`) combina atajos en píldoras (Hoy, 7 días, 30 días, Este mes; en reservas, Próximos 7 días) con el calendario de rango de shadcn/ui (react-day-picker) en un popover, en español. Lo usan Reportes, el historial de Pedidos y Reservas.
- **Filtros en píldoras:** las categorías y las pestañas (periodo, gráfico o tabla, plano o lista, estados) van agrupadas en una pista `muted` redondeada; la opción elegida es una píldora (roja en categorías, blanca con texto de acento en pestañas). El filtro de alergias es una píldora al lado. Las filas de píldoras se deslizan sin mostrar barra (`scrollbar-none`).
- **Tarjeta de plato:** imagen redonda arriba, nombre, precio en negrita, botón píldora "+ Añadir".
- **Panel de pedido:** líneas numeradas con precio y papelera, nota, resumen (subtotal, descuento en rojo, total grande) y dos botones: "Guardar" (suave) y "Enviar a cocina" (sólido).
- **Insignias de beneficios** al pie de landing: tarjeta blanca con icono `flame`.

## Fueguito, la mascota

Llamita chef en estilo plano de sticker: `docs/design/Hoja de stickers_ chefs llama en acción.png` (fondo transparente). Las 16 poses están en `frontend/src/assets/mascot/` y se usan con `<Fueguito pose="…" />` (`components/brand/fueguito.tsx`).

| Pose | Dónde |
|---|---|
| `wave` | Login, bienvenida del chat, cabecera del chat, barra del comensal, botón flotante del personal |
| `thinking` | Mientras el bot responde; login al entrar; QR no válido |
| `cheer` | Respuesta normal del bot |
| `serving` · `checklist` · `laptop` | El bot sugiere platos · cambia el pedido · prepara una acción |
| `running` · `checklist` | Celebración del pedido: corre a la cocina y muestra la lista |
| `stressed` · `sleeping` · `love` | Errores y clave incorrecta · local cerrado · despedida y reserva cancelada |
| `tasting` · `angry` · `surprised` · `presenting` · `cool` · `trophy` | Disponibles para nuevas pantallas |

Fuego en el mismo estilo plano: `MinimalFlame` (cuatro capas que cambian de forma a distinto ritmo, con chispas) para la carga (`FlameLoader`) y el estallido del botón + (`FlameBurst`). Celebración del pedido (`FireCurtain`): filas de esas llamas en cuatro colores suben hasta cubrir la pantalla, se asientan y dejan una tarjeta clara con texto oscuro (contraste AA sobre el fuego); al cerrar se hunden y vuelve la carta. Todo respeta `prefers-reduced-motion`.

Carta del comensal: categorías en mosaicos con ícono (todas a la vista), botón + que añade uno al instante y «Tus pedidos» en una barra que abre el detalle en un panel, sin empujar la carta.

## Movimiento

Detalle en la skill `ui-polish`. Resumen: 150–250 ms, ease-out, escala de entrada desde 0.95, `active:scale-[0.97]` en botones, sin animar acciones repetitivas.

## Accesibilidad

Contraste AA, foco visible, áreas táctiles de 44 px, etiquetas en iconos sin texto, `prefers-reduced-motion` respetado.

## Estados obligatorios

Cada vista de datos define: cargando (skeleton), vacío (ilustración + acción), error (mensaje + reintentar) y éxito (toast).
