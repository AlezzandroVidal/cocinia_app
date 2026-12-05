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
make db-demo-history   # opcional: 30 días de pedidos servidos para los reportes
make db-demo-service   # opcional: servicio de hoy con pedidos en cada estado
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
| `GEMINI_BACKUP_API_KEY` | Otra cuenta de Gemini; se usa como `gemini_backup` en `LLM_ORDER` |
| `LLM_ORDER` | Orden de failover, p. ej. `gemini,groq,openrouter,gemini_backup` |
| `TABLE_SESSION_SECRET` | Firma de las sesiones de mesa (mín. 32 caracteres; `setup.sh` la genera) |
| `EMAIL_PROVIDER` | `console` (el correo va al log) o `resend` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Clave de Resend y remitente verificado |
| `PUBLIC_APP_URL` | URL del frontend para el enlace de cancelación del correo |
| `RESERVATION_MINUTES` | Duración de una reserva (por defecto 120) |
| `RATE_LIMIT_PUBLIC`, `RATE_LIMIT_CHAT` | Opcionales; por defecto `60/minute` y `20/minute` |
| `CORS_ORIGINS` | Orígenes permitidos del frontend |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_TIMEOUT_SECONDS` | Modelo propio con Ollama (`training/README.md`); añade `ollama` a `LLM_ORDER` |

**supabase/.env**

| Variable | Descripción |
|---|---|
| `SUPABASE_DB_URL` | Conexión del pooler en modo sesión para migraciones y seed |

**frontend/.env**

| Variable | Descripción |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Proyecto y clave pública |
| `VITE_API_URL` | URL pública del backend en producción. Vacía en desarrollo: Vite reenvía `/api` a `localhost:8000` (necesario en Codespaces) |

## Producción en Vercel

Desplegado el 2026-11-20. Backend y frontend son dos proyectos de Vercel; los datos siguen en Supabase.

| Pieza | URL | Proyecto |
|---|---|---|
| Frontend | https://cocinia-web-five.vercel.app | `cocinia-web` (raíz `frontend/`, Vite + `vercel.json` para la SPA) |
| Backend | https://cocinia-api.vercel.app (`/health`) | `cocinia-api` (raíz `backend/`, FastAPI detectado desde `app/main.py`, función Python con streaming SSE) |
| Datos | Supabase | `supabase/migrations/` |

- **Variables del backend:** las de `backend/.env` sin las de Ollama, `LLM_ORDER=gemini,groq,openrouter,gemini_backup`, `CORS_ORIGINS=["https://cocinia-web-five.vercel.app"]` y `PUBLIC_APP_URL` con la URL del frontend. El modelo propio queda solo en local: Vercel no ejecuta Ollama.
- **Variables del frontend:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_API_URL=https://cocinia-api.vercel.app`. Se leen al compilar: tras cambiarlas hay que volver a desplegar.
- **`.vercelignore`** en cada carpeta evita subir `.env`, pruebas y scripts.
- **Desplegar de nuevo:** `cd backend && vercel deploy --prod` y `cd frontend && vercel deploy --prod` (con `VERCEL_TOKEN` o sesión iniciada). Cambiar una variable: `vercel env rm NOMBRE production --confirm-name NOMBRE` y `vercel env add NOMBRE production`.
- **Verificado:** los 3 E2E pasan contra producción, incluida la demo con el agente real (`E2E_BASE_URL=https://cocinia-web-five.vercel.app npm run e2e`).
- **QR de demo:** `make demo-qr ARGS='--base-url https://cocinia-web-five.vercel.app'`.

### Antes de una demo pública

1. Cambia las contraseñas de los usuarios de demo (`make create-staff` con una clave nueva; actualiza la contraseña si el usuario ya existe).
2. Rota la service key de Supabase, las claves de LLM y el token de Vercel; actualiza `backend/.env`, las variables de Vercel y los secretos de GitHub (`eval-agent.yml`).
3. Usa un `TABLE_SESSION_SECRET` nuevo. Las sesiones de mesa abiertas dejan de valer.

### Alternativa: backend en Render

`render.yaml` y `backend/Dockerfile` siguen sirviendo para un contenedor en Render (el plan gratuito se duerme sin tráfico). La imagen se prueba en local con `docker build -t cocinia-api backend && docker run --env-file backend/.env -p 8000:8000 cocinia-api`.

## CI

`.github/workflows/ci.yml` ejecuta ruff, pytest, ESLint, tipos, Vitest y build en cada push y pull request.

`.github/workflows/eval-agent.yml` evalúa al agente cada semana con los secretos del repositorio (ver `08-pruebas.md`).
