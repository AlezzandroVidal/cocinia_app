# Despliegue y entorno

## Desarrollo en Codespaces

1. Abre el repo en un Codespace: `scripts/setup.sh` instala uv, dependencias y la skill de Emil Kowalski.
2. Completa `backend/.env`, `frontend/.env` y `supabase/.env`.
3. `make api` (puerto 8000) y `make web` (puerto 5173). Haz públicos los puertos si vas a probar desde el móvil.

## Supabase

1. Crea un proyecto en supabase.com (plan gratuito).
2. Habilita la extensión `vector` (la migración inicial lo hace).
3. Copia la cadena del **pooler en modo sesión** (puerto 5432) a `supabase/.env` como `SUPABASE_DB_URL`, con la contraseña codificada en URL. El host directo `db.<ref>.supabase.co` solo tiene IPv6 y Codespaces no lo soporta.
4. Aplica el esquema y los datos de demo:

```bash
make db-push
make db-seed   # idempotente; se ejecuta directo porque la CLI no repite seeds remotos modificados
make db-images
```
5. Crea el primer administrador:

```bash
make create-staff ARGS='--email admin@tu-dominio --password <clave> --role admin --name "Admin"'
```

6. Opcional: `make db-test` (pruebas de RLS, necesita Docker) y `make db-types` (tipos TypeScript).

## Variables de entorno

**backend/.env**

| Variable | Descripción |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Proyecto y clave de servicio |
| `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | Al menos una |
| `LLM_ORDER` | Orden de failover, p. ej. `groq,gemini,openrouter` |
| `TABLE_SESSION_SECRET` | Firma de las sesiones de mesa (mín. 32 caracteres; `setup.sh` la genera) |
| `EMAIL_PROVIDER` | `console` (el correo va al log) o `resend` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Clave de Resend y remitente verificado |
| `PUBLIC_APP_URL` | URL del frontend para el enlace de cancelación del correo |
| `RESERVATION_MINUTES` | Duración de una reserva (por defecto 120) |
| `RATE_LIMIT_PUBLIC`, `RATE_LIMIT_CHAT` | Opcionales; por defecto `60/minute` y `20/minute` |
| `CORS_ORIGINS` | Orígenes permitidos del frontend |

**supabase/.env**

| Variable | Descripción |
|---|---|
| `SUPABASE_DB_URL` | Conexión del pooler en modo sesión para migraciones y seed |

**frontend/.env**

| Variable | Descripción |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Proyecto y clave pública |
| `VITE_API_URL` | URL pública del backend en producción. Vacía en desarrollo: Vite reenvía `/api` a `localhost:8000` (necesario en Codespaces) |

## Despliegue (preview en Fase 4, definitivo en Fase 9)

| Pieza | Opción gratuita sugerida |
|---|---|
| Frontend | Vercel o Netlify |
| Backend | Render o Railway (contenedor con `uvicorn app.main:app`) |
| Datos | Supabase |

Para la exposición, lo más seguro es correr todo desde el Codespace con puertos públicos y tener el despliegue como respaldo.

## CI

`.github/workflows/ci.yml` ejecuta ruff, pytest, ESLint, tipos, Vitest y build en cada push y pull request.

`.github/workflows/eval-agent.yml` evalúa al agente cada semana con los secretos del repositorio (ver `08-pruebas.md`).
