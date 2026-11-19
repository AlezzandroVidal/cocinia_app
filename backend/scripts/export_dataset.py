import argparse
import json
from pathlib import Path

from app.db.client import get_db

ROOT = Path(__file__).resolve().parents[2]


def export_chunks(db, slug: str) -> list[dict]:
    restaurant_id = db.table("restaurants").select("id").eq("slug", slug).execute().data[0]["id"]
    rows = (
        db.table("knowledge_chunks")
        .select("source, content, metadata")
        .eq("restaurant_id", restaurant_id)
        .order("source")
        .execute()
        .data
    )
    # Los embeddings se regeneran con make index-knowledge: no aportan al entregable
    return [
        {"source": r["source"], "content": r["content"], "metadata": r["metadata"]} for r in rows
    ]


def main() -> None:
    parser = argparse.ArgumentParser(description="Exporta el dataset del RAG a JSON")
    parser.add_argument("--restaurant", default="demo")
    parser.add_argument("--out", type=Path, default=ROOT / "docs/evaluacion/dataset-rag.json")
    args = parser.parse_args()
    chunks = export_chunks(get_db(), args.restaurant)
    args.out.write_text(json.dumps(chunks, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(chunks)} fragmentos en {args.out}")


if __name__ == "__main__":
    main()
