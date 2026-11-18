# Fase 4 — Cliente por QR

**Objetivo:** el comensal abre la carta desde el QR y arma un pedido sin agente (base sobre la que el agente actúa).

## Tareas

- [ ] Ruta `/r/:slug/mesa/:token` que canjea el QR por un token de sesión (`POST /public/session`) y lo guarda; luego limpia el token de la URL
- [ ] Vista móvil: chips de categorías, tarjetas de plato, filtro por alérgenos
- [ ] Carrito en drawer inferior (Vaul) con notas por línea
- [ ] Enviar pedido y ver su estado (pendiente, preparando, listo) con sondeo de TanStack Query; en la Fase 5 pasa a eventos del servidor
- [ ] Botones "Llamar al mozo" y "Pedir la cuenta", con vista del detalle de la cuenta
- [ ] PWA básica: manifiesto e icono para instalar en el móvil
- [ ] Páginas de error: QR inválido, mesa cerrada, restaurante cerrado (según `opening_hours`)
- [ ] Pruebas de flujo con Vitest
- [ ] Despliegue de preview (frontend y backend) para probar el QR en móviles reales

## Criterios de aceptación

- Escanear el QR de la mesa 4 muestra la carta del restaurante correcto y los pedidos llegan marcados como mesa 4.
- Un token inválido, regenerado o de una sesión cerrada muestra el error y no expone datos.
- Rendimiento: carta visible en menos de 2 s en 4G.

## Archivos clave

`frontend/src/features/customer/`, `backend/app/modules/{menu,orders,sessions}`.
