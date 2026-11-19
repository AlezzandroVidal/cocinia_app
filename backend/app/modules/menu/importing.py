from typing import Any

from supabase import Client

Row = dict[str, Any]


def import_items(db: Client, restaurant_id: str, items: list[Row]) -> Row:
    categories = {
        c["name"].lower(): c["id"]
        for c in db.table("menu_categories")
        .select("id, name")
        .eq("restaurant_id", restaurant_id)
        .execute()
        .data
    }
    existing = {
        i["name"].lower()
        for i in db.table("menu_items")
        .select("name")
        .eq("restaurant_id", restaurant_id)
        .execute()
        .data
    }
    created, skipped = 0, []
    for item in items:
        if item["name"].lower() in existing:
            skipped.append(item["name"])
            continue
        category = item.get("category", "").strip()
        if category and category.lower() not in categories:
            row = {
                "restaurant_id": restaurant_id,
                "name": category,
                "sort_order": len(categories) + 1,
            }
            categories[category.lower()] = (
                db.table("menu_categories").insert(row).execute().data[0]["id"]
            )
        db.table("menu_items").insert(
            {
                "restaurant_id": restaurant_id,
                "category_id": categories.get(category.lower()) if category else None,
                "name": item["name"],
                "description": item.get("description", ""),
                "ingredients": item.get("ingredients", []),
                "allergens": item.get("allergens", []),
                "price": item["price"],
            }
        ).execute()
        existing.add(item["name"].lower())
        created += 1
    return {"created": created, "skipped": skipped}
