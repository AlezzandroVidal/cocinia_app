# ADR 0002 — Los clientes por QR pasan por el backend

**Estado:** aceptado

## Contexto

El comensal no tiene cuenta. Darle acceso directo a Supabase exigiría políticas RLS para usuarios anónimos con el token de mesa, más difíciles de auditar.

## Decisión

- El cliente (QR) habla solo con FastAPI usando `X-Table-Token`.
- El backend usa la service key y restringe cada operación al restaurante y la mesa del token.
- El personal usa Supabase Auth; el frontend se suscribe a Realtime con su JWT y RLS protege los datos.

## Consecuencias

- Una sola superficie de ataque para el cliente, fácil de probar.
- La service key vive únicamente en el backend.
- El token de mesa se puede regenerar si se filtra.

## Actualización (Fase 2)

El cliente ya no envía el `qr_token` en cada petición: lo canjea por un token de sesión de mesa firmado (`X-Table-Session`), ligado a `table_sessions`. Cerrar la mesa invalida el token.
