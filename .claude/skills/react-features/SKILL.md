---
name: react-features
description: Estructura por features del frontend React de Cocinia. Úsala al crear pantallas, componentes, hooks o llamadas a la API.
---

# Features en React

```
src/features/<feature>/
  api.ts          Funciones de red y query keys (TanStack Query)
  hooks/          useXxx que envuelven queries y mutaciones
  components/     Componentes propios del feature
  pages/          Páginas enlazadas desde app/router.tsx
```

## Reglas

- Un feature no importa de otro feature. Lo compartido sube a `src/components/` o `src/lib/` (`lib/auth/` sesión y rol, `lib/resources/` queries de la API usadas por varios features).
- Tipos de la API desde `src/lib/api.types.ts` (generado con `make api-types`); no los dupliques a mano.
- Páginas delgadas: componen componentes y hooks, sin lógica de red directa.
- Datos del servidor con TanStack Query; formularios con React Hook Form + Zod.
- Tiempo real (cocina, llamados) con Supabase Realtime dentro de un hook que invalida queries.
- Componentes base de shadcn/ui en `src/components/ui/`; no se editan salvo para tokens.
- Un componente por archivo, nombre del archivo en `kebab-case`, componente en `PascalCase`.
- Props tipadas con `interface`; sin `any`; sin `useEffect` para derivar estado.
- Textos de interfaz en español, centralizados si se repiten.
