from typing import Any

from supabase import Client

from app.core.errors import DomainError, conflict, not_found
from app.core.money import to_money
from app.core.pagination import Page
from app.modules.orders.status import can_transition
from app.modules.orders.views import ORDER_COLUMNS, build_view, build_views

Row = dict[str, Any]
MAX_QUANTITY_PER_LINE = 20


def _find_draft(db: Client, session_id: str) -> Row | None:
    rows = (
        db.table("orders")
        .select(ORDER_COLUMNS)
        .eq("session_id", session_id)
        .eq("status", "draft")
        .limit(1)
        .execute()
        .data
    )
    return rows[0] if rows else None


def _get_order(db: Client, restaurant_id: str, order_id: str) -> Row:
    rows = (
        db.table("orders")
        .select(ORDER_COLUMNS)
        .eq("id", order_id)
        .eq("restaurant_id", restaurant_id)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise not_found("Pedido no encontrado")
    return rows[0]


def _available_item(db: Client, restaurant_id: str, menu_item_id: str) -> Row:
    rows = (
        db.table("menu_items")
        .select("id, price, is_available")
        .eq("id", menu_item_id)
        .eq("restaurant_id", restaurant_id)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise not_found("Plato no encontrado")
    if not rows[0]["is_available"]:
        raise conflict("item_unavailable", "El plato está agotado")
    return rows[0]


def get_draft(db: Client, session: Row) -> Row | None:
    draft = _find_draft(db, session["id"])
    return build_view(db, draft) if draft else None


def _get_or_create_draft(db: Client, restaurant_id: str, session: Row) -> Row:
    draft = _find_draft(db, session["id"])
    if draft:
        return draft
    row = {
        "restaurant_id": restaurant_id,
        "table_id": session["table_id"],
        "session_id": session["id"],
        "status": "draft",
    }
    return db.table("orders").insert(row).execute().data[0]


def add_item(
    db: Client,
    restaurant_id: str,
    session: Row,
    menu_item_id: str,
    quantity: int,
    notes: str | None,
) -> Row:
    item = _available_item(db, restaurant_id, menu_item_id)
    draft = _get_or_create_draft(db, restaurant_id, session)
    lines = db.table("order_items").select("id, menu_item_id, quantity, notes")
    same = [
        line
        for line in lines.eq("order_id", draft["id"]).execute().data
        if line["menu_item_id"] == menu_item_id and line["notes"] == notes
    ]
    if same:
        new_quantity = min(same[0]["quantity"] + quantity, MAX_QUANTITY_PER_LINE)
        db.table("order_items").update({"quantity": new_quantity}).eq("id", same[0]["id"]).execute()
    else:
        line = {
            "order_id": draft["id"],
            "restaurant_id": restaurant_id,
            "menu_item_id": menu_item_id,
            "quantity": quantity,
            "unit_price": str(to_money(item["price"])),
            "notes": notes,
        }
        db.table("order_items").insert(line).execute()
    return build_view(db, draft)


def set_draft_notes(db: Client, restaurant_id: str, session: Row, notes: str | None) -> Row:
    """Nota del pedido entero (p. ej. «todo junto», «es un cumpleaños»)."""
    draft = _get_or_create_draft(db, restaurant_id, session)
    updated = db.table("orders").update({"notes": notes}).eq("id", draft["id"]).execute().data
    return build_view(db, updated[0])


def remove_item(db: Client, session: Row, line_id: str) -> Row:
    draft = _find_draft(db, session["id"])
    if draft is None:
        raise not_found("No hay pedido en curso")
    removed = (
        db.table("order_items").delete().eq("id", line_id).eq("order_id", draft["id"]).execute()
    )
    if not removed.data:
        raise not_found("Línea no encontrada")
    return build_view(db, draft)


def confirm(
    db: Client, restaurant_id: str, order_id: str, session_id: str | None, source: str = "menu"
) -> Row:
    order = _get_order(db, restaurant_id, order_id)
    if session_id is not None and order["session_id"] != session_id:
        raise not_found("Pedido no encontrado")
    if order["status"] != "draft":
        return build_view(db, order)
    view = build_view(db, order)
    if not view["items"]:
        raise conflict("empty_order", "El pedido no tiene platos")
    # Condicional: un segundo toque simultáneo no lo envía dos veces
    updated = (
        db.table("orders")
        .update({"status": "pending", "source": source})
        .eq("id", order_id)
        .eq("status", "draft")
        .execute()
        .data
    )
    return build_view(db, updated[0] if updated else _get_order(db, restaurant_id, order_id))


def list_session_orders(db: Client, session_id: str) -> list[Row]:
    orders = (
        db.table("orders")
        .select(ORDER_COLUMNS)
        .eq("session_id", session_id)
        .neq("status", "draft")
        .order("created_at")
        .execute()
        .data
    )
    return build_views(db, orders)


def list_orders(db: Client, restaurant_id: str, statuses: list[str], page: Page) -> list[Row]:
    query = db.table("orders").select(ORDER_COLUMNS).eq("restaurant_id", restaurant_id)
    if statuses:
        query = query.in_("status", statuses)
    orders = query.order("created_at").range(page.offset, page.last).execute().data
    return build_views(db, orders)


def change_status(db: Client, restaurant_id: str, order_id: str, target: str, role: str) -> Row:
    order = _get_order(db, restaurant_id, order_id)
    if not can_transition(order["status"], target, role):
        raise DomainError("invalid_transition", "Cambio de estado no permitido", 409)
    updated = (
        db.table("orders")
        .update({"status": target})
        .eq("id", order_id)
        .eq("status", order["status"])
        .execute()
        .data
    )
    if not updated:
        raise conflict("stale_status", "El pedido cambió; vuelve a cargarlo")
    return build_view(db, updated[0])
