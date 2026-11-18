# Fase 4 — Cliente por QR

**Objetivo:** el comensal abre la carta desde el QR y arma un pedido sin agente (base sobre la que el agente actúa).

## Tareas

- [ ] Ruta `/r/:slug/mesa/:token` que valida el token y guarda la sesión de mesa
- [ ] Vista móvil: chips de categorías, tarjetas de plato, filtro por alérgenos
- [ ] Carrito en drawer inferior (Vaul) con notas por línea
- [ ] Enviar pedido y ver su estado en vivo (pendiente, preparando, listo)
- [ ] Botones "Llamar al mozo" y "Pedir la cuenta"
- [ ] PWA básica: manifiesto e icono para instalar en el móvil
- [ ] Páginas de error: QR inválido, restaurante cerrado
- [ ] Pruebas de flujo con Vitest

## Criterios de aceptación

- Escanear el QR de la mesa 4 muestra la carta del restaurante correcto y los pedidos llegan marcados como mesa 4.
- Un token inválido o regenerado muestra el error y no expone datos.
- Rendimiento: carta visible en menos de 2 s en 4G.

## Archivos clave

`frontend/src/features/customer/`, `backend/app/modules/menu` (vista pública), `backend/app/modules/orders`.
