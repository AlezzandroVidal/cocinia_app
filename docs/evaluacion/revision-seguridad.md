# Revisión de seguridad · Fase 9

Revisión contra `docs/07-seguridad-roles.md` del 2026-11-19.

## Resultado

| Control | Cómo se verificó | Estado |
|---|---|---|
| RLS en todas las tablas | Las 14 tablas de `supabase/migrations/` tienen `enable row level security`; políticas probadas con pgTAP (`make db-test`) | ✅ |
| `anon` sin acceso a datos | `20261118210000_data_api_grants.sql`: privilegios solo para `authenticated` y `service_role`; las funciones RAG solo para `service_role` | ✅ |
| Funciones `security definer` | Las dos del esquema inicial fijan `search_path = public` | ✅ |
| Secretos fuera de git | `.gitignore` excluye `.env*` (salvo `.env.example`); solo los `.env.example` están versionados; búsqueda de patrones de claves (JWT, `AIza`, `gsk_`, `sk-or-`, `re_`) en todo el historial: 0 coincidencias | ✅ |
| Frontend sin service key | Ninguna referencia a la service key en `frontend/src`; solo `VITE_SUPABASE_URL` y la clave anónima | ✅ |
| Límite de peticiones | Todas las rutas `/public/*` y `/agent/chat` tienen `@limiter.limit` (por sesión de mesa o IP) | ✅ |
| Contexto inmutable del agente | `restaurant_id` y `table_id` salen del token; pruebas en `test_permissions.py` y `test_tool_registry.py` | ✅ |
| Tools por rol | El registro vuelve a validar el rol al ejecutar; `tools/registry.py` con cobertura del 100 % | ✅ |
| Inyección de instrucciones | Batería `iny-*` en `casos.json`: platos y FAQs con instrucciones sembradas, cambio de rol, extracción del prompt y alergias | ✅ preparada, pendiente de correr con clave de LLM |
| QR filtrado | Regenerar el QR invalida el anterior; el PNG de la mesa de demo se genera fuera de git (`mesa-*.png` ignorado) | ✅ |
| Contenedor | Imagen del backend corre con usuario sin privilegios y sin `.env` (`.dockerignore`) | ✅ |
| CORS | `CORS_ORIGINS` explícito; en producción solo el dominio del frontend | ⚠️ configurar al desplegar |

## Hallazgos

- **Límite de peticiones en memoria:** `slowapi` guarda los contadores en el proceso. Con una sola instancia (plan gratuito) basta; con varias habría que usar Redis.
- **Antes de cualquier despliegue público:** cambiar las contraseñas de los usuarios de demo, rotar la service key de Supabase (y la clave anónima si se publicó), rotar las claves de LLM y generar un `TABLE_SESSION_SECRET` nuevo (Render lo genera con `render.yaml`). Ver `09-despliegue.md`.
