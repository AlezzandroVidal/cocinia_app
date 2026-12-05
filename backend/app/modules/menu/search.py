"""Búsqueda en la carta con filtros, en código (sin LLM ni vectores).

La usa la tool search_menu: así los alérgenos se filtran de forma exacta."""

import unicodedata
from typing import Any

from supabase import Client

Row = dict[str, Any]
MAX_RESULTS = 8


def _normalize(text: str) -> str:
    """Minúsculas y sin tildes: «Ají» y «aji» coinciden."""
    folded = unicodedata.normalize("NFKD", text.lower())
    return "".join(c for c in folded if not unicodedata.combining(c))


def _haystack(item: Row, category: str) -> str:
    """Todo el texto buscable de un plato, normalizado."""
    return _normalize(" ".join([item["name"], item["description"], category, *item["ingredients"]]))


def search_items(
    db: Client,
    restaurant_id: str,
    query: str = "",
    category: str = "",
    max_price: float | None = None,
    exclude_allergens: list[str] | None = None,
    include_unavailable: bool = False,
) -> list[Row]:
    """Platos que cumplen todos los filtros (máximo MAX_RESULTS)."""
    categories = {
        c["id"]: c["name"]
        for c in db.table("menu_categories")
        .select("id, name")
        .eq("restaurant_id", restaurant_id)
        .execute()
        .data
    }
    columns = (
        "id, category_id, name, description, ingredients, allergens, price, image_url, prep_minutes"
    )
    rows = db.table("menu_items").select(f"{columns}, is_available")
    rows = rows.eq("restaurant_id", restaurant_id)
    if not include_unavailable:
        rows = rows.eq("is_available", True)
    items = rows.order("name").execute().data
    words = _normalize(query).split()
    wanted_category = _normalize(category)
    avoid = set(exclude_allergens or [])
    results = []
    # Un plato queda solo si pasa todos los filtros
    for item in items:
        category_name = categories.get(item["category_id"], "")
        haystack = _haystack(item, category_name)
        if words and not all(word in haystack for word in words):
            continue
        if wanted_category and wanted_category not in _normalize(category_name):
            continue
        if max_price is not None and float(item["price"]) > max_price:
            continue
        # Basta un alérgeno en común para descartar el plato
        if avoid & set(item["allergens"]):
            continue
        results.append({**item, "category": category_name})
    return results[:MAX_RESULTS]
