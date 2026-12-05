from types import SimpleNamespace

from app.agent.llm.client import LLMUnavailableError
from app.agent.rag.step3_search_chunks import retrieve
from app.agent.tools.context import ToolContext
from tests.fakes.data import RESTAURANT

ROWS = [
    {"source": "faq", "content": "Aceptamos Yape", "similarity": 0.81234, "lexical": False},
    {"source": "faq", "content": "Mascotas en terraza", "similarity": 0.1, "lexical": True},
    {"source": "faq", "content": "Ruido", "similarity": 0.2, "lexical": False},
]


class RpcDb:
    def __init__(self):
        self.params = None

    def rpc(self, name, params):
        assert name == "match_knowledge_hybrid"
        self.params = params
        return SimpleNamespace(execute=lambda: SimpleNamespace(data=ROWS))


class Embedder:
    def __init__(self, fail=False):
        self.fail = fail

    async def embed(self, texts):
        if self.fail:
            raise LLMUnavailableError("sin clave")
        return [[0.5] * 3 for _ in texts]


def ctx(db, llm):
    return ToolContext(db=db, restaurant_id=RESTAURANT, role="customer", llm=llm)


async def test_retrieve_keeps_lexical_or_close_matches_only():
    db = RpcDb()
    chunks = await retrieve(ctx(db, Embedder()), "yape")
    assert [c["content"] for c in chunks] == ["Aceptamos Yape", "Mascotas en terraza"]
    assert chunks[0]["similarity"] == 0.812
    assert db.params["p_embedding"] == [0.5] * 3 and db.params["p_restaurant"] == RESTAURANT


async def test_retrieve_falls_back_to_text_without_embeddings():
    for llm in (None, Embedder(fail=True)):
        db = RpcDb()
        await retrieve(ctx(db, llm), "yape")
        assert db.params["p_embedding"] is None
