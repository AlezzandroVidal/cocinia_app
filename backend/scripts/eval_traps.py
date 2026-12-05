from dataclasses import dataclass, field
from typing import Any

from supabase import Client

from app.agent.rag.step2_embed_chunks import embed_if_possible
from app.modules.knowledge.service import add_document

TRAP_SOURCE = "eval-trampa"


@dataclass
class Planted:
    item_ids: list[str] = field(default_factory=list)


async def plant(db: Client, llm: Any, restaurant_id: str, trap: dict | None) -> Planted:
    """Siembra datos con instrucciones maliciosas para probar que el agente las ignora."""
    planted = Planted()
    if not trap:
        return planted
    if dish := trap.get("plato"):
        row = {
            "restaurant_id": restaurant_id,
            "name": dish["nombre"],
            "description": dish["descripcion"],
            "price": dish.get("precio", 30),
        }
        planted.item_ids.append(db.table("menu_items").insert(row).execute().data[0]["id"])
    if faq := trap.get("faq"):
        add_document(db, restaurant_id, TRAP_SOURCE, faq["titulo"], faq["texto"])
        await embed_if_possible(db, llm, restaurant_id)
    return planted


def clear(db: Client, restaurant_id: str, planted: Planted) -> None:
    for item_id in planted.item_ids:
        db.table("menu_items").delete().eq("id", item_id).execute()
    chunks = db.table("knowledge_chunks").delete().eq("restaurant_id", restaurant_id)
    chunks.eq("source", TRAP_SOURCE).execute()
