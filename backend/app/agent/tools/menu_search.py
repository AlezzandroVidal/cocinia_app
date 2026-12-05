"""Tool de la carta · Busca platos con filtros de texto, categoría, precio y alérgenos.

No usa el RAG: lee la carta en vivo (precios y platos agotados al día) y filtra
en código para que las alergias sean deterministas. El RAG también tiene un fragmento
por plato, que sirve a search_knowledge para preguntas abiertas."""

from typing import Any

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.core.money import to_money
from app.db.client import run_db
from app.modules.menu.schemas import ALLERGENS
from app.modules.menu.search import search_items


class SearchMenuArgs(BaseModel):
    query: str = Field(default="", max_length=100, description="Palabras del plato o ingrediente")
    category: str = Field(default="", max_length=60)
    max_price: float | None = Field(default=None, ge=0)
    include_unavailable: bool = Field(
        default=False, description="Solo personal: incluir platos agotados (para reactivarlos)"
    )
    exclude_allergens: list[str] = Field(
        default_factory=list,
        description=f"Alérgenos a evitar. Vocabulario: {', '.join(ALLERGENS)}",
    )


# visitor, customer, waiter, admin · busca platos en la carta · sin confirmación
async def search_menu(ctx: ToolContext, args: SearchMenuArgs) -> dict[str, Any]:
    # ── 1. Separar alérgenos conocidos de los que no tenemos registrados ──
    known = [a for a in args.exclude_allergens if a in ALLERGENS]
    unknown = [a for a in args.exclude_allergens if a not in ALLERGENS]
    # El público nunca ve platos agotados aunque el modelo lo pida
    with_unavailable = args.include_unavailable and ctx.role not in ("customer", "visitor")
    # ── 2. Filtrar la carta (modules/menu/search.py) ──────────────────
    items = await run_db(
        lambda: search_items(
            ctx.db,
            ctx.restaurant_id,
            args.query,
            args.category,
            args.max_price,
            known,
            with_unavailable,
        )
    )
    # ── 3. Respuesta para el LLM + tarjetas de platos para la interfaz ──
    result: dict[str, Any] = {
        "items": [
            {
                "id": i["id"],
                "name": i["name"],
                "price": str(to_money(i["price"])),
                "category": i["category"],
                "allergens": i["allergens"],
                "description": i["description"],
                "available": i["is_available"],
                "prep_minutes": i["prep_minutes"],
            }
            for i in items
        ],
    }
    if unknown:
        # Sin dato registrado no se puede afirmar que un plato sea seguro
        result["unknown_allergens"] = unknown
        result["warning"] = "No hay datos de esos alérgenos: deriva al personal."
    if items:
        card_fields = ("id", "name", "image_url", "allergens")
        cards = [{**{f: i[f] for f in card_fields}, "price": float(i["price"])} for i in items]
        result["ui"] = {"type": "items", "data": {"items": cards}}
    return result


TOOLS = [
    Tool(
        name="search_menu",
        description=(
            "Busca platos disponibles en la carta por texto, categoría o precio, excluyendo "
            "alérgenos. Úsala para recomendar, para precios y SIEMPRE ante preguntas de alergias."
        ),
        params=SearchMenuArgs,
        handler=search_menu,
        roles=frozenset({"visitor", "customer", "waiter", "admin"}),
        label="Buscando en la carta…",
    ),
]
