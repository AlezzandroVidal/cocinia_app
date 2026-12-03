---
name: agent-tools
description: Cómo crear y registrar tools del agente de IA de Cocinia, con roles y validación. Úsala al añadir o cambiar capacidades del agente, prompts o RAG.
---

# Tools del agente

Código en `backend/app/agent/`. Una tool = un handler corto dentro de `tools/<dominio>.py`, registrado en `tools/__init__.py` (el orden importa: es el que ve el LLM). Encima de cada handler, una línea `# rol(es) · qué hace · confirmación`.

## Anatomía

```python
class Args(BaseModel):          # parámetros validados
    ...

async def handler(ctx: ToolContext, args: Args) -> dict:
    ...                          # usa ctx.db, ctx.restaurant_id, ctx.table_id

Tool(name="verbo_objeto", description="...", params=Args, handler=handler, roles=frozenset({"admin"}))
```

## Reglas

- Nombre en `snake_case` con verbo (`create_tables`, `confirm_order`). Descripción en una frase que diga **cuándo** usarla.
- Los roles permitidos se declaran en la tool y se **vuelven a comprobar al ejecutar**. El modelo solo ve las tools de su rol.
- Nunca confíes en IDs que genere el modelo: resuélvelos contra el restaurante y la mesa del contexto.
- El handler devuelve `dict` pequeño y serializable; errores como `{"error": "codigo"}`, sin trazas.
- Acciones destructivas o que cuestan dinero piden confirmación explícita del usuario antes (el prompt lo exige y la tool recibe `confirmed: bool`).
- El agente no inventa datos de alergias: si el RAG no lo respalda, deriva al personal.
- Cada tool nueva trae prueba de permiso por rol y prueba de argumentos inválidos.
- Prompts por rol en `agent/prompts.py`; sin datos del restaurante incrustados (eso viene del RAG).
