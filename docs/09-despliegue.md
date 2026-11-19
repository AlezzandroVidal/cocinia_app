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
| `LLM_ORDER` | Orden de failover, p. ej. `gemini,groq,openrouter` |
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

## Despliegue de respaldo

Para la exposición, lo más seguro es correr todo desde el Codespace con puertos públicos y tener el despliegue como respaldo.

| Pieza | Servicio | Archivo |
|---|---|---|
| Backend | Render (plan gratuito, contenedor) | `render.yaml`, `backend/Dockerfile` |
| Frontend | Vercel | `frontend/vercel.json` |
| Datos | Supabase | `supabase/migrations/` |

### Antes de publicar

1. Cambia las contraseñas de los usuarios de demo (Supabase → Authentication → Users, o `make create-staff` con una clave nueva).
2. Rota la service key de Supabase y las claves de LLM; actualiza `backend/.env` y los secretos de GitHub (`eval-agent.yml`).
3. Usa un `TABLE_SESSION_SECRET` nuevo (Render lo genera). Las sesiones de mesa abiertas dejan de valer.

### Backend en Render

1. New → Blueprint → elige el repositorio: Render lee `render.yaml` y crea `cocinia-api` desde `backend/Dockerfile`.
2. Completa las variables marcadas sin valor: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, al menos una clave de LLM, `PUBLIC_APP_URL` (URL de Vercel) y `CORS_ORIGINS` en JSON, p. ej. `["https://cocinia.vercel.app"]`.
3. Verifica `https://<servicio>.onrender.com/health`. El plan gratuito se duerme sin tráfico: ábrelo unos minutos antes de la demo.

La imagen se puede probar en local: `docker build -t cocinia-api backend && docker run --env-file backend/.env -p 8000:8000 cocinia-api`.

### Frontend en Vercel

1. Importa el repositorio con *Root Directory* `frontend` (Vite se detecta solo; `vercel.json` reescribe las rutas de la SPA).
2. Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_API_URL` con la URL de Render.
3. Genera el QR de la mesa de demo con la URL pública: `make demo-qr ARGS='--base-url https://<proyecto>.vercel.app'`.

## CI

`.github/workflows/ci.yml` ejecuta ruff, pytest, ESLint, tipos, Vitest y build en cada push y pull request.

`.github/workflows/eval-agent.yml` evalúa al agente cada semana con los secretos del repositorio (ver `08-pruebas.md`).
