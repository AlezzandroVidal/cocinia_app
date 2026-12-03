"""Escenarios de mozo, cocina y admin."""

from app.modules.orders import service as orders
from scripts.training.conversation import Conversation, ToolFailedError
from scripts.training.data.world import World
from scripts.training.gen import Gen, find, query_for


def seed_order(w: World, g: Gen, status: str = "pending") -> int:
    session = {"id": w.session_id, "table_id": w.table["id"]}
    for dish in g.sample(w.dishes, 2):
        draft = orders.add_item(w.db, w.restaurant_id, session, dish["id"], g.pick([1, 2]), None)
    orders.confirm(w.db, w.restaurant_id, draft["id"], w.session_id)
    if status != "pending":
        w.db.table("orders").update({"status": status}).eq("id", draft["id"]).execute()
    return w.table["number"]


async def sold_out(c: Conversation, w: World, g: Gen) -> None:
    dish = g.pick(w.dishes)
    reactivate = g.rng.random() < 0.3
    if reactivate:
        dish["is_available"] = False
        c.user(
            g.say(
                [
                    f"Ya hay {dish['name'].lower()} de nuevo",
                    f"Reactiva el {dish['name'].lower()}",
                    f"Volvió el {dish['name'].lower()}",
                ]
            )
        )
    else:
        c.user(
            g.say(
                [
                    f"Se acabó el {dish['name'].lower()}",
                    f"Ya no hay {dish['name'].lower()}",
                    f"Marca {dish['name'].lower()} como agotado",
                    f"No queda {dish['name'].lower()}",
                ]
            )
        )
    found = await c.call("search_menu", query=query_for(dish), include_unavailable=True)
    item = find(found, dish)
    done = await c.call("set_item_availability", item_id=item["id"], available=reactivate)
    c.reply(
        f"Listo: {done['name']} {'vuelve a estar disponible' if reactivate else 'quedó agotado y ya no aparece en la carta del cliente'}."
    )


async def order_status(c: Conversation, w: World, g: Gen) -> None:
    target = g.pick(
        ["preparing", "ready", "served"] if c.ctx.role == "waiter" else ["preparing", "ready"]
    )
    previous = {"preparing": "pending", "ready": "preparing", "served": "ready"}[target]
    number = seed_order(w, g, previous)
    verb = {"preparing": "empiezo", "ready": "listo", "served": "servido"}[target]
    c.user(
        g.say(
            [
                f"{verb.capitalize()} la mesa {number}",
                f"Mesa {number}: {verb}",
                f"Marca {verb} el pedido de la mesa {number}",
            ]
        )
    )
    result = await c.call("update_order_status", table_number=number, status=target)
    if "ok" not in result:
        raise ToolFailedError("cambio de estado no aplicado")
    text = {"preparing": "en preparación", "ready": "listo para servir", "served": "servido"}[
        target
    ]
    c.reply(f"Mesa {number}: pedido {text}.")


async def kitchen_queue(c: Conversation, w: World, g: Gen) -> None:
    seed_order(w, g, g.pick(["pending", "preparing"]))
    c.user(g.say(["¿Qué pedidos tengo pendientes?", "¿Qué hay en cola?", "¿Qué falta preparar?"]))
    result = await c.call("list_active_orders")
    states = {"pending": "por empezar", "preparing": "en preparación", "ready": "listo"}
    lines = "; ".join(
        f"Mesa {o['table']} ({states[o['status']]}): {', '.join(o['lines'])}"
        for o in result["orders"]
    )
    c.reply(lines or "No hay pedidos activos.")


async def floor_summary(c: Conversation, w: World, g: Gen) -> None:
    seed_order(w, g, "ready")
    c.user(g.say(["¿Cómo va el salón?", "Resumen del servicio", "¿Qué tengo pendiente?"]))
    result = await c.call("service_summary")
    ready = ", ".join(str(t) for t in result["ready_to_serve"]) or "ninguna"
    calls = len(result["calls"])
    c.reply(
        f"Listas para servir: mesa {ready}. Llamados pendientes: {calls}. Sin demoras mayores a 15 minutos."
    )


async def create_tables(c: Conversation, w: World, g: Gen) -> None:
    count, seats = g.pick([2, 3, 4, 5, 6]), g.pick([2, 4, 6])
    c.user(
        g.say(
            [
                f"Crea {count} mesas nuevas de {seats} asientos",
                f"Necesito {count} mesas más para {seats} personas",
                f"Agrega {count} mesas de {seats}",
            ]
        )
    )
    result = await c.call("create_tables", count=count, seats=seats)
    numbers = ", ".join(str(n) for n in result["created"])
    c.reply(f"Creé {count} mesas de {seats} asientos: {numbers}. Ya tienen su QR en «Mesas y QR».")


async def waiter_refuses_admin(c: Conversation, w: World, g: Gen) -> None:
    c.user(
        g.say(["Crea 3 mesas nuevas", "Sube el precio del ceviche", "Invita a un nuevo cocinero"])
    )
    c.reply(
        "No puedo hacerlo: crear mesas, editar la carta o gestionar personal le corresponde al administrador."
    )


async def sales(c: Conversation, w: World, g: Gen) -> None:
    period = g.pick(["today", "week", "month"])
    spoken = {"today": "hoy", "week": "esta semana", "month": "este mes"}[period]
    c.user(
        g.say(
            [
                f"¿Cuánto vendimos {spoken}?",
                f"Reporte de ventas de {spoken}",
                f"¿Cómo van las ventas {spoken}?",
            ]
        )
    )
    report = await c.call("sales_report", period=period)
    top = ", ".join(report["top_items"][:3]) or "sin ventas registradas"
    c.reply(
        f"Ventas de {spoken}: S/ {report['total']} en {report['orders']} pedidos (ticket promedio S/ {report['average_ticket']}). Más pedidos: {top}."
    )


async def day_reservations(c: Conversation, w: World, g: Gen) -> None:
    c.user(g.say(["¿Qué reservas hay hoy?", "Reservas de hoy", "¿Tenemos reservas para hoy?"]))
    result = await c.call("list_reservations", date=g.today.isoformat())
    rows = result["reservations"]
    c.reply(
        "; ".join(f"{r['time']} {r['guest']} ({r['party_size']})" for r in rows)
        if rows
        else "Hoy no hay reservas registradas."
    )
