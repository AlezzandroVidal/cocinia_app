import argparse
from pathlib import Path

import qrcode

from app.core.config import get_settings
from app.db.client import get_db


def table_url(base_url: str, slug: str, qr_token: str) -> str:
    return f"{base_url.rstrip('/')}/r/{slug}/mesa/{qr_token}"


def demo_qr(db, base_url: str, slug: str, number: int, out: Path) -> str:
    restaurant_id = db.table("restaurants").select("id").eq("slug", slug).execute().data[0]["id"]
    rows = (
        db.table("dining_tables")
        .select("qr_token")
        .eq("restaurant_id", restaurant_id)
        .eq("number", number)
        .execute()
        .data
    )
    if not rows:
        raise LookupError(f"No existe la mesa {number}")
    url = table_url(base_url, slug, rows[0]["qr_token"])
    qrcode.make(url).save(out)
    return url


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera el QR de la mesa de demo")
    parser.add_argument("--restaurant", default="demo")
    parser.add_argument("--table", type=int, default=1)
    parser.add_argument("--base-url", default=get_settings().public_app_url)
    # Fuera del repo: quien tenga el QR puede pedir en esa mesa
    parser.add_argument("--out", type=Path, default=Path("../mesa-demo.png"))
    args = parser.parse_args()
    url = demo_qr(get_db(), args.base_url, args.restaurant, args.table, args.out)
    print(f"{url}\nQR guardado en {args.out.resolve()}")


if __name__ == "__main__":
    main()
