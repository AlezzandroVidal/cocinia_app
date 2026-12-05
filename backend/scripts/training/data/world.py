"""Copia en memoria del restaurante de demo, sin escribir en la base."""

import contextlib
import random
import unicodedata
from copy import deepcopy
from dataclasses import dataclass
from types import SimpleNamespace
from typing import Any
from uuid import uuid4

from app.integrations import weather
from tests.fakes.supabase import FakeSupabase

Row = dict[str, Any]
SNAPSHOT_TABLES = ("menu_categories", "menu_items", "knowledge_chunks", "dining_tables")


def load_snapshot(db, slug: str) -> Row:
    restaurant = db.table("restaurants").select("*").eq("slug", slug).execute().data[0]
    snapshot: Row = {"restaurants": [restaurant]}
    for table in SNAPSHOT_TABLES:
        rows = db.table(table).select("*").eq("restaurant_id", restaurant["id"]).execute().data
        snapshot[table] = [{k: v for k, v in r.items() if k != "embedding"} for r in rows]
    snapshot["knowledge_chunks"] = [
        c for c in snapshot["knowledge_chunks"] if c["source"] != "menu"
    ]
    snapshot["dining_tables"] = [t for t in snapshot["dining_tables"] if t["is_active"]]
    return snapshot


def _words(text: str) -> set[str]:
    folded = unicodedata.normalize("NFKD", text.lower())
    plain = "".join(c for c in folded if not unicodedata.combining(c))
    return {w.strip("¿?¡!.,:;") for w in plain.split() if len(w) > 4}


class WorldDb(FakeSupabase):
    """Supabase en memoria con la búsqueda del RAG por coincidencia de palabras."""

    def rpc(self, name: str, params: Row) -> SimpleNamespace:
        assert name == "match_knowledge_hybrid"
        query = _words(params["p_query"])
        rows = []
        for chunk in self.rows("knowledge_chunks"):
            overlap = len(query & _words(chunk["content"]))
            if overlap:
                similarity = overlap / max(len(query), 1)
                rows.append({**chunk, "similarity": similarity, "lexical": True})
        rows.sort(key=lambda r: -r["similarity"])
        return SimpleNamespace(execute=lambda: SimpleNamespace(data=rows[: params["p_k"]]))


@dataclass
class World:
    db: WorldDb
    restaurant_id: str
    table: Row
    session_id: str
    dishes: list[Row]


def build_world(snapshot: Row, extra_dishes: list[Row], rng: random.Random) -> World:
    data = deepcopy(snapshot)
    restaurant_id = data["restaurants"][0]["id"]
    categories = {c["name"]: c["id"] for c in data["menu_categories"]}
    for dish in extra_dishes:
        category_id = categories.setdefault(dish["category"], str(uuid4()))
        data["menu_items"].append(
            {
                "id": str(uuid4()),
                "restaurant_id": restaurant_id,
                "category_id": category_id,
                "image_url": None,
                "is_available": True,
                "prep_minutes": None,
                **{k: v for k, v in dish.items() if k != "category"},
            }
        )
    known = {c["id"] for c in data["menu_categories"]}
    data["menu_categories"] += [
        {"id": cid, "restaurant_id": restaurant_id, "name": name, "sort_order": 9}
        for name, cid in categories.items()
        if cid not in known
    ]
    table = rng.choice(data["dining_tables"])
    session_id = str(uuid4())
    data["table_sessions"] = [
        {
            "id": session_id,
            "restaurant_id": restaurant_id,
            "table_id": table["id"],
            "opened_at": "2026-01-01T12:00:00+00:00",
            "closed_at": None,
            "opened_by": None,
        }
    ]
    db = WorldDb(**data)
    dishes = [i for i in db.rows("menu_items") if i["is_available"]]
    return World(db, restaurant_id, table, session_id, dishes)


@contextlib.contextmanager
def fake_weather(rain_probability: int, temperature: float):
    # El generador no llama a la API del clima: el pronóstico lo decide el escenario
    async def forecast(*_: Any) -> weather.Forecast:
        summary = "con lluvia" if rain_probability >= weather.RAIN_THRESHOLD else "despejado"
        return weather.Forecast(rain_probability, temperature, summary)

    original = weather.forecast_at
    weather.forecast_at = forecast
    try:
        yield
    finally:
        weather.forecast_at = original
