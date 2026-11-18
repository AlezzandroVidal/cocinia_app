# Convenciones de código

## Generales

- Modular, simple, escalable. Archivos de menos de 200 líneas; funciones de menos de 30.
- Comentarios muy pocos y cortos; solo el porqué.
- Idioma: código en inglés; interfaz y documentación en español.
- Últimas versiones estables; verifica antes de añadir dependencias.
- Commits convencionales: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- Ramas: `main` protegida, trabajo en `fase-N/<tema>` y pull request con CI en verde.

## Python

- Python 3.13, type hints en todo, ruff para lint y formato (`line-length = 100`).
- Pydantic v2 para entrada y salida; `pydantic-settings` para configuración.
- Nombres: `snake_case` funciones y módulos, `PascalCase` clases.
- Sin lógica en routers; sin acceso a `os.environ` fuera de `core/config.py`.

## TypeScript / React

- TypeScript `strict`, sin `any`. ESLint + Prettier.
- Archivos en `kebab-case`, componentes en `PascalCase`, hooks `useXxx`.
- Un componente por archivo; props con `interface`.
- Imports con alias `@/` (apunta a `src/`).
- Estilos solo con clases Tailwind y tokens del tema; `cn()` para combinar clases.

## SQL

- `snake_case`, tablas en plural, claves `uuid`, `timestamptz` para fechas.
- RLS en la misma migración que la tabla. Migraciones inmutables una vez aplicadas.

## Pull requests

Descripción corta, fase a la que pertenece, capturas si hay UI, y casillas del doc de fase marcadas.
