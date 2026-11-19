import pytest

from scripts.demo_qr import demo_qr
from scripts.export_dataset import export_chunks
from tests.fakes.data import QR, RESTAURANT, demo_db


def test_demo_qr_points_to_the_table_and_saves_png(tmp_path):
    out = tmp_path / "mesa.png"
    url = demo_qr(demo_db(), "https://cocinia.app/", "demo", 4, out)
    assert url == f"https://cocinia.app/r/demo/mesa/{QR}"
    assert out.read_bytes()[:4] == b"\x89PNG"


def test_demo_qr_rejects_unknown_table(tmp_path):
    with pytest.raises(LookupError):
        demo_qr(demo_db(), "http://x", "demo", 99, tmp_path / "x.png")


def test_dataset_export_has_no_embeddings():
    db = demo_db()
    db.table("knowledge_chunks").insert(
        {"restaurant_id": RESTAURANT, "source": "faq", "content": "Yape", "embedding": [0.1]}
    ).execute()
    assert export_chunks(db, "demo") == [{"source": "faq", "content": "Yape", "metadata": {}}]
