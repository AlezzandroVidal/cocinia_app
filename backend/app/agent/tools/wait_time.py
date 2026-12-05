"""Tools de espera y cuentas para el comensal: cuánto falta y cuánto saldría.

Datos en vivo de la mesa del comensal; nunca cifras del restaurante (ventas, pedidos del día)."""

from datetime import UTC, datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field

from app.agent.tools.context import ToolContext
from app.agent.tools.registry import Tool
from app.db.client import run_db
from app.modules.orders import service as orders
from app.modules.orders import timing
from app.modules.sessions.bill import compute_totals

CUSTOMER = frozenset({"customer"})
QUOTE_ROLES = frozenset({"customer", "waiter", "admin"})


class NoArgs(BaseModel):
    pass


def _dishes(order: dict[str, Any]) -> list[str]:
    """Platos del pedido como texto corto para el LLM."""
    return [f"{i['quantity']} × {i['name']}" for i in order["items"]]


def _wait(ctx: ToolContext) -> dict[str, Any]:
    """Espera de los pedidos ya enviados de esta mesa y del borrador si se enviara ahora."""
    session = ctx.table_session()
    now = datetime.now(UTC)
    typical = timing.dish_minutes(ctx.db, ctx.restaurant_id, now)
    sent = [
        {
            "dishes": _dishes(o),
            "status": o["status"],
            **timing.estimate(
                o,
                typical,
                timing.orders_ahead(ctx.db, ctx.restaurant_id, str(o["created_at"])),
                now,
            ),
        }
        for o in orders.list_session_orders(ctx.db, session["id"])
        if o["status"] not in ("served", "cancelled")
    ]
    ahead = timing.orders_ahead(ctx.db, ctx.restaurant_id)
    draft = orders.get_draft(ctx.db, session)
    if_sent_now = (
        {"dishes": _dishes(draft), **timing.estimate(draft, typical, ahead, now)}
        if draft and draft["items"]
        else None
    )
    return {"sent": sent, "if_sent_now": if_sent_now, "kitchen_load": timing.kitchen_load(ahead)}


# customer · estima cuánto falta para sus pedidos · sin confirmación
async def estimate_wait(ctx: ToolContext, _: NoArgs) -> dict[str, Any]:
    return await run_db(lambda: _wait(ctx))


class QuoteLine(BaseModel):
    menu_item_id: UUID = Field(description="id obtenido con search_menu")
    quantity: int = Field(default=1, ge=1, le=50)


class QuoteArgs(BaseModel):
    lines: list[QuoteLine] = Field(min_length=1, max_length=30)
    people: int = Field(default=1, ge=1, le=30, description="Personas para dividir la cuenta")


def _quote(ctx: ToolContext, args: QuoteArgs) -> dict[str, Any]:
    """Precio exacto de una combinación con la carta real: subtotal, IGV, total y por persona."""
    ids = [str(line.menu_item_id) for line in args.lines]
    menu = {
        m["id"]: m
        for m in ctx.db.table("menu_items")
        .select("id, name, price, is_available")
        .eq("restaurant_id", ctx.restaurant_id)
        .in_("id", ids)
        .execute()
        .data
    }
    missing = [i for i in ids if i not in menu]
    if missing:
        return {"error": "unknown_dish", "menu_item_ids": missing}
    rates = (
        ctx.db.table("restaurants")
        .select("tax_rate, service_rate")
        .eq("id", ctx.restaurant_id)
        .execute()
        .data[0]
    )
    rows = [(menu[str(line.menu_item_id)], line.quantity) for line in args.lines]
    amounts = [Decimal(str(m["price"])) * q for m, q in rows]
    totals = compute_totals(
        amounts, Decimal(str(rates["tax_rate"])), Decimal(str(rates["service_rate"]))
    )
    return {
        "lines": [
            {"name": m["name"], "quantity": q, "amount": str(a), "available": m["is_available"]}
            for (m, q), a in zip(rows, amounts, strict=True)
        ],
        "total": str(totals.total),
        "igv_included": str(totals.tax),
        "per_person": str((totals.total / args.people).quantize(Decimal("0.01"))),
        "people": args.people,
    }


# customer, waiter, admin · calcula cuánto saldría una combinación de platos · sin confirmación
async def price_quote(ctx: ToolContext, args: QuoteArgs) -> dict[str, Any]:
    return await run_db(lambda: _quote(ctx, args))


TOOLS = [
    Tool(
        "estimate_wait",
        "Estima cuántos minutos faltan para los pedidos de la mesa y cuánto tardaría el "
        "pedido en curso si se envía ahora, según el historial de cocina y la carga actual.",
        NoArgs,
        estimate_wait,
        CUSTOMER,
        "Calculando el tiempo de espera…",
    ),
    Tool(
        "price_quote",
        "Calcula exacto cuánto saldría una combinación de platos (IGV incluido) y cuánto "
        "paga cada persona. Úsala para cualquier cuenta o presupuesto; no calcules de memoria.",
        QuoteArgs,
        price_quote,
        QUOTE_ROLES,
        "Haciendo la cuenta…",
    ),
]
