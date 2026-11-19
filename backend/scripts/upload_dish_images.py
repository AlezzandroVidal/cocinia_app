import argparse
import json
from pathlib import Path

from supabase import Client

from app.db.client import get_db

BUCKET = "menu-images"
IMAGES_DIR = Path(__file__).resolve().parents[2] / "supabase" / "seed-images"


def upload_dish_images(db: Client, restaurant_slug: str, images_dir: Path = IMAGES_DIR) -> int:
    restaurant = db.table("restaurants").select("id").eq("slug", restaurant_slug).execute().data
    if not restaurant:
        raise LookupError(f"No existe el restaurante {restaurant_slug}")
    restaurant_id = restaurant[0]["id"]
    bucket = db.storage.from_(BUCKET)
    updated = 0
    for credit in json.loads((images_dir / "credits.json").read_text(encoding="utf-8")):
        path = f"{restaurant_id}/{credit['file']}"
        content = (images_dir / credit["file"]).read_bytes()
        bucket.upload(path, content, {"content-type": "image/webp", "upsert": "true"})
        rows = (
            db.table("menu_items")
            .update({"image_url": bucket.get_public_url(path)})
            .eq("restaurant_id", restaurant_id)
            .eq("name", credit["dish"])
            .execute()
            .data
        )
        updated += len(rows)
    return updated


def main() -> None:
    parser = argparse.ArgumentParser(description="Sube las fotos de la carta demo al bucket")
    parser.add_argument("--restaurant", default="demo")
    args = parser.parse_args()
    print(f"Platos con foto: {upload_dish_images(get_db(), args.restaurant)}")


if __name__ == "__main__":
    main()
