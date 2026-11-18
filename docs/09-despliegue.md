# Despliegue y entorno

## Desarrollo en Codespaces

1. Abre el repo en un Codespace: `scripts/setup.sh` instala uv, dependencias y la skill de Emil Kowalski.
2. Completa `backend/.env` y `frontend/.env`.
3. `make api` (puerto 8000) y `make web` (puerto 5173). Haz públicos los puertos si vas a probar desde el móvil.

## Supabase

1. Crea un proyecto en supabase.com (plan gratuito).
2. Habilita la extensión `vector` (la migración inicial lo hace).
3. Enlaza y aplica el esquema:

```bash
npx supabase@latest login
npx supabase@latest link --project-ref <ref>
make db-push
```

4. Opcional: ejecuta `supabase/seed.sql` desde el SQL Editor para cargar el restaurante de demo.
5. Crea el primer usuario administrador en Authentication y su fila en `profiles` (guía en Fase 1).

## Variables de entorno

**backend/.env**

| Variable | Descripción |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Proyecto y clave de servicio |
| `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | Al menos una |
| `LLM_ORDER` | Orden de failover, p. ej. `groq,gemini,openrouter` |
| `CORS_ORIGINS` | Orígenes permitidos del frontend |

**frontend/.env**

| Variable | Descripción |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Proyecto y clave pública |
| `VITE_API_URL` | URL del backend |

## Despliegue (Fase 8)

| Pieza | Opción gratuita sugerida |
|---|---|
| Frontend | Vercel o Netlify |
| Backend | Render o Railway (contenedor con `uvicorn app.main:app`) |
| Datos | Supabase |

Para la exposición, lo más seguro es correr todo desde el Codespace con puertos públicos y tener el despliegue como respaldo.

## CI

`.github/workflows/ci.yml` ejecuta ruff, pytest, ESLint, tipos, Vitest y build en cada push y pull request.
