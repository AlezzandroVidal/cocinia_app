# ADR 0001 — Stack tecnológico

**Estado:** aceptado

## Decisión

Frontend React 19 + Vite + TypeScript + Tailwind CSS 4 + shadcn/ui. Backend FastAPI (Python). Datos en Supabase (Postgres, Auth, RLS, Realtime, pgvector). Tooling con uv, ruff y Vitest.

## Motivos

- El enunciado exige Python para el agente; FastAPI es ligero, tipado y genera OpenAPI.
- Supabase concentra BD, auth, tiempo real y vectores en un servicio con plan gratuito.
- shadcn/ui + Radix + lucide ofrecen componentes accesibles sin construir los básicos.
- Tailwind 4 con tokens en CSS permite replicar el sistema de diseño de forma consistente.

## Notas de versiones (noviembre 2026)

- `typescript-eslint` declara compatibilidad con TypeScript `<6.1`, por lo que el proyecto usa TypeScript 6.0.x. Migrar a 7 cuando el plugin lo soporte.
- `react-router` 8 requiere Node `>=22.22`; el Codespace instala Node 22 (último patch).

## Alternativas descartadas

- Django: más pesado para una API orientada a agentes.
- Pinecone/Chroma para vectores: otro servicio más a operar; pgvector basta.
