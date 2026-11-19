import json
from unittest.mock import MagicMock

from scripts.upload_dish_images import upload_dish_images
from tests.fakes.data import LOMO, RESTAURANT, demo_db


def test_uploads_and_links_images_by_dish_name(tmp_path):
    (tmp_path / "lomo.webp").write_bytes(b"webp")
    credits = [
        {"file": "lomo.webp", "dish": "Lomo saltado"},
        {"file": "lomo.webp", "dish": "Inexistente"},
    ]
    (tmp_path / "credits.json").write_text(json.dumps(credits))
    db = demo_db()
    bucket = MagicMock()
    bucket.get_public_url.side_effect = lambda path: f"https://cdn/{path}"
    db.storage = MagicMock(from_=lambda _: bucket)

    assert upload_dish_images(db, "demo", tmp_path) == 1
    lomo = next(i for i in db.rows("menu_items") if i["id"] == LOMO)
    assert lomo["image_url"] == f"https://cdn/{RESTAURANT}/lomo.webp"
    assert bucket.upload.call_args.args[2]["upsert"] == "true"
