---
name: ui-polish
description: Pulido de interfaz y movimiento para Cocinia (Tailwind, shadcn, Motion). Úsala al crear o revisar cualquier componente visual, animación o pantalla.
---

# UI polish en Cocinia

Complementa a la skill oficial `emil-design-eng` (instalada con `scripts/install-skills.sh`, de Emil Kowalski). Si está disponible, aplícala junto con esta.

## Estilo visual

- Referencia: maquetación de `docs/design/referencia-pos.png`, color del logo (`frontend/src/assets/brand/`) y `docs/05-diseno-ui.md`.
- Fondo crema, tarjetas blancas de radio grande, rojo llama como acción principal, títulos en tinta cálida.
- El rojo de marca no comunica errores: para eso está `danger` (carmesí). Estados correctos en `success`.
- Botones principales en píldora. Una sola acción primaria por pantalla.
- Solo tokens de `src/styles/index.css`. Prohibido `#hex`, `rounded-[17px]` o sombras sueltas.

## Movimiento

- Anima solo lo que da feedback o contexto. Lo que el usuario repite decenas de veces al día (añadir al pedido, cambiar de pestaña) casi no se anima.
- Duración 150–250 ms en interacciones; nunca más de 300 ms.
- Entradas con ease-out (`--ease-out-strong`). Nunca ease-in en UI.
- Escala de entrada desde 0.95 con opacidad, nunca desde 0.
- Botones con `active:scale-[0.97]`. Popovers escalan desde su ancla (`transform-origin`).
- Anima `transform` y `opacity`. Evita animar `width`, `height`, `top` o `left`.
- Respeta `prefers-reduced-motion`.

## Componentes

- Usa shadcn/ui (`npx shadcn@latest add <componente>`), Sonner (toasts), Vaul (drawers móviles), lucide-react (iconos).
- Estados obligatorios: cargando (skeleton), vacío, error y deshabilitado.
- Áreas táctiles de 44 px mínimo en vistas de cliente y mozo (se usan con una mano).
- Contraste AA. Foco visible con `ring`.

## Revisión rápida

1. ¿Usa solo tokens? 2. ¿Tiene los 4 estados? 3. ¿La animación tiene un motivo? 4. ¿Funciona en móvil de 360 px? 5. ¿Es accesible con teclado?
