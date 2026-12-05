import random
from datetime import UTC, datetime

import pytest

from scripts.demo_qr import demo_qr
from scripts.demo_service import build_service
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


def test_demo_service_fills_every_state_and_is_repeatable():
    db = demo_db()
    now = datetime(2026, 11, 21, 20, 0, tzinfo=UTC)
    first = build_service(db, RESTAURANT, now, random.Random(1))
    assert build_service(db, RESTAURANT, now, random.Random(1)) == first
    statuses = {o["status"] for o in db.rows("orders") if o.get("demo_tag") == "servicio-demo"}
    assert statuses == {"pending", "preparing", "ready", "served"}
    assert len([o for o in db.rows("orders") if o.get("demo_tag") == "servicio-demo"]) == first
    assert all(o["session_id"] for o in db.rows("orders"))
