from app.agent.rag.reindex import reindex_menu, reindex_menu_item
from tests.fakes.data import RESTAURANT, demo_db


class FakeEmbeddings:
    async def embed(self, texts):
        return [[0.1] * 3 for _ in texts]


def menu_chunks(db):
    return [c for c in db.rows("knowledge_chunks") if c["source"] == "menu"]


async def test_renamed_category_reaches_every_dish_chunk_with_its_vector():
    db = demo_db()
    for category in db.rows("menu_categories"):
        category["name"] = "Especiales"
    assert await reindex_menu(db, FakeEmbeddings(), RESTAURANT) == 3
    chunks = {c["content"].split(" (")[0]: c for c in menu_chunks(db)}
    assert "(Especiales)" in chunks["Plato: Lomo saltado"]["content"]
    assert "(sin categoría)" in chunks["Plato: Chicha morada"]["content"]
    assert all(c["embedding"] == [0.1] * 3 for c in chunks.values())


async def test_edited_dish_replaces_only_its_own_chunk():
    db = demo_db()
    await reindex_menu(db, FakeEmbeddings(), RESTAURANT)
    dish = db.rows("menu_items")[0]
    dish["name"] = "Plato renovado"
    await reindex_menu_item(db, FakeEmbeddings(), RESTAURANT, dish["id"])
    chunks = menu_chunks(db)
    assert len(chunks) == 3
    assert sum("Plato renovado" in c["content"] for c in chunks) == 1
