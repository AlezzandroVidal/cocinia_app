# Seguridad y roles

## Matriz de permisos

| Recurso | Cliente (QR) | Cocina | Mozo | Admin |
|---|---|---|---|---|
| Ver carta | Sí | Sí | Sí | Sí |
| Editar carta y categorías | No | No | No | Sí |
| Marcar plato agotado | No | Sí | Sí | Sí |
| Crear y editar mesas / QR | No | No | No | Sí |
| Crear pedido | Su mesa | No | Sí | Sí |
| Cambiar estado de pedido | No | Sí | Sí | Sí |
| Llamar mozo / pedir cuenta | Su mesa | No | No | No |
| Resolver llamados | No | No | Sí | Sí |
| Reservas | Crear | No | Gestionar | Gestionar |
| Reportes de ventas | No | No | No | Sí |
| Gestionar personal | No | No | No | Sí |

## Capas de defensa

1. **Supabase RLS:** el personal solo ve filas de su `restaurant_id`; las escrituras de configuración exigen `admin`.
2. **Backend:** `get_actor` resuelve identidad y rol; `require_roles` protege cada endpoint.
3. **Agente:** el modelo solo recibe las tools de su rol y el registro las **vuelve a validar** al ejecutarlas.
4. **Contexto inmutable:** `restaurant_id` y `table_id` salen del token, nunca del modelo.

## Cliente por QR

- El token UUID identifica mesa y restaurante; el cliente no tiene cuenta.
- El backend usa la service key y limita toda operación a esa mesa.
- Si un QR se filtra, el admin regenera el token y el anterior deja de funcionar.

## Agente

- Validación de argumentos con Pydantic; argumentos inválidos devuelven error al modelo, no excepciones.
- Mensajes limitados a 2 000 caracteres; el historial del cliente solo admite `user` y `assistant`.
- Acciones sensibles (confirmar pedido, eliminar personal) requieren confirmación explícita.
- Los reportes usan consultas predefinidas; el modelo nunca escribe SQL.
- Contenido de la carta tratado como datos: instrucciones dentro de un plato no se obedecen.

## Secretos

- `SUPABASE_SERVICE_KEY` y claves de LLM solo en `backend/.env` y en secretos de Codespaces/hosting.
- El frontend solo conoce `VITE_SUPABASE_URL` y la clave anónima.
- Ningún secreto en el repositorio (`.gitignore` excluye `.env`).

## Privacidad

Capas gratuitas de algunos LLM pueden usar los datos para entrenamiento: en desarrollo y demo usa solo datos ficticios.
