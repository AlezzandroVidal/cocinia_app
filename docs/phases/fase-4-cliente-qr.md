# Fase 4 — Cliente por QR

**Objetivo:** el comensal abre la carta desde el QR y arma un pedido sin agente (base sobre la que el agente actúa).

## Tareas

- [x] Ruta `/r/:slug/mesa/:token` que canjea el QR por un token de sesión (`POST /public/session`) y lo guarda; luego limpia el token de la URL
- [x] Vista móvil: chips de categorías, tarjetas de plato, filtro por alérgenos
- [x] Carrito en drawer inferior (Vaul) con notas por línea
- [x] Enviar pedido y ver su estado (pendiente, preparando, listo) con sondeo de TanStack Query; en la Fase 5 pasa a eventos del servidor
- [x] Botones "Llamar al mozo" y "Pedir la cuenta", con vista del detalle de la cuenta
- [x] PWA básica: manifiesto e icono para instalar en el móvil
- [x] Páginas de error: QR inválido, mesa cerrada, restaurante cerrado (según `opening_hours`)
- [x] Pruebas de flujo con Vitest
- [ ] Despliegue de preview (frontend y backend) para probar el QR en móviles reales: requiere cuentas de Vercel/Render del equipo; mientras tanto, se prueba con el puerto 5173 público del Codespace

## Notas

- `/r/:slug/mesa/:token` canjea el QR, guarda la sesión de mesa en el navegador y redirige a `/r/:slug` (el token del QR no queda en el historial).
- La carta, el borrador y el carrito usan la misma API que el mozo y que usará el agente: el pedido de la mesa es compartido.
- Estado del pedido por sondeo cada 10 s (`GET /orders/mine`); en la Fase 5 pasa a eventos del servidor.
- Fuera del horario (`opening_hours` y zona horaria del restaurante) el QR no abre mesas nuevas; quien ya está sentado puede seguir pidiendo y pedir la cuenta.
- Rendimiento medido con el build de producción, 4G simulado (4 Mbps, 100 ms): carta visible en ~1,9 s y 310 KB transferidos. Rutas con carga diferida y `supabase-js` fuera del bundle del comensal.
- E2E (`customer-flow.spec.ts`): el comensal pide un ceviche con nota, cocina lo prepara, el cliente lo ve "Listo", pide la cuenta, el mozo cobra y el cliente ve el cierre.
- Pedidos del usuario incluidos en esta fase: paneles laterales en lugar de modales centrados, alertas con estilo propio y centro de notificaciones del personal.

## Criterios de aceptación

- Escanear el QR de la mesa 4 muestra la carta del restaurante correcto y los pedidos llegan marcados como mesa 4.
- Un token inválido, regenerado o de una sesión cerrada muestra el error y no expone datos.
- Rendimiento: carta visible en menos de 2 s en 4G.

## Archivos clave

`frontend/src/features/customer/`, `backend/app/modules/{menu,orders,sessions}`.
