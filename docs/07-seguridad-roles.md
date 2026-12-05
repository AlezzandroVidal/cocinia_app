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

- El QR lleva un UUID (`qr_token`) que solo se usa una vez por visita: `POST /public/session` lo canjea por un token firmado (HS256, 4 h, `TABLE_SESSION_SECRET`) con restaurante, mesa y sesión.
- Las demás peticiones usan `X-Table-Session`. El backend verifica firma, vencimiento y que la sesión siga abierta: al cerrar la mesa el token deja de servir y los comensales siguientes no ven pedidos ni chat anteriores.
- El backend usa la service key y limita toda operación a esa sesión.
- Si un QR se filtra, el admin regenera el token y el anterior deja de funcionar.
- `/public/*` y `/agent/chat` tienen límite de peticiones por sesión (o IP).

## Visitante de la landing

- La landing pública (`/`) pide `POST /public/visit` con el slug del restaurante y recibe un token firmado (7 días) con el restaurante y un id de visitante al azar. No hay cuenta ni datos personales.
- Con `X-Visitor` solo puede: ver la carta y el horario, consultar disponibilidad, reservar y hablar con el bot. No adjunta archivos (gastan visión del LLM) ni toca pedidos, mesas o datos del personal.
- El bot del visitante solo tiene `search_menu`, `search_knowledge`, `check_weather`, `check_availability` y `create_reservation`; su chat se retoma solo con el mismo token (`conversations.visitor_id`).

## Agente

- Validación de argumentos con Pydantic; argumentos inválidos devuelven error al modelo, no excepciones.
- Mensajes limitados a 2 000 caracteres; el historial del cliente solo admite `user` y `assistant`.
- Acciones sensibles (enviar pedido, cerrar mesa, cancelar pedido, invitar o desactivar personal) **nunca las ejecuta el modelo**: la tool solo propone y la persona confirma con un botón que llama a la API con su propio token, así que también pasa por `require_roles` y RLS.
- Las contraseñas temporales de invitación no pasan por el chat ni quedan en el historial.
- Cada tool ejecutada queda auditada con sus argumentos y su resultado (recortado a 2 000 caracteres) en `messages`; solo el admin lo ve en «Rendimiento del bot».
- Una respuesta solo la valora la mesa (sesión) o el usuario dueño de la conversación.
- Los reportes usan consultas predefinidas; el modelo nunca escribe SQL.
- Contenido de la carta tratado como datos: instrucciones dentro de un plato no se obedecen.
- Los archivos adjuntos se tratan igual: se marcan como datos en el mensaje y el prompt prohíbe obedecerlos. Solo imágenes, PDF, TXT y MD de hasta 5 MB, con el mismo límite de peticiones que el chat.
- El historial de chats respeta la identidad: un comensal solo ve los chats de su sesión de mesa (el siguiente cliente empieza de cero) y el personal solo los suyos.

## Secretos

- `SUPABASE_SERVICE_KEY` y claves de LLM solo en `backend/.env` y en secretos de Codespaces/hosting.
- El frontend solo conoce `VITE_SUPABASE_URL` y la clave anónima.
- Ningún secreto en el repositorio (`.gitignore` excluye `.env`). La evaluación programada lee las claves de los secretos del repositorio de GitHub.

## Privacidad

Capas gratuitas de algunos LLM pueden usar los datos para entrenamiento: en desarrollo y demo usa solo datos ficticios.
