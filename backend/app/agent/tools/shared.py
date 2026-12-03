"""Piezas comunes de las tools: grupos de roles, buscar mesa y pedir confirmación."""

from typing import Any

from supabase import Client

from app.core.errors import not_found

FRONT = frozenset({"waiter", "admin"})
STAFF = frozenset({"waiter", "kitchen", "admin"})
ADMIN = frozenset({"admin"})


def table_by_number(db: Client, restaurant_id: str, number: int) -> dict[str, Any]:
    """Mesa activa por su número."""
    rows = (
        db.table("dining_tables")
        .select("id, number")
        .eq("restaurant_id", restaurant_id)
        .eq("number", number)
        .eq("is_active", True)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise not_found(f"No existe la mesa {number}")
    return rows[0]


def confirm_action(
    title: str, description: str, method: str, path: str, body: dict | None = None
) -> dict[str, Any]:
    """Propone una acción para que la persona la confirme con un botón."""
    # El modelo nunca ejecuta acciones sensibles: propone y la persona confirma con un botón
    action = {
        "title": title,
        "description": description,
        "method": method,
        "path": path,
        "body": body,
    }
    return {
        "needs_confirmation": True,
        "instruction": "Explica la acción y pide que pulse «Confirmar».",
        "ui": {"type": "confirm_action", "data": action},
    }
