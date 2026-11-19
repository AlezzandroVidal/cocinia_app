import argparse
import asyncio
import statistics
from collections import defaultdict
from time import perf_counter

import httpx

from app.db.client import get_db
from app.modules.sessions import service as sessions

API = "/api/v1"
Samples = dict[str, list[tuple[float, bool]]]


async def _timed(samples: Samples, name: str, request) -> httpx.Response | None:
    started = perf_counter()
    try:
        response = await request()
    except httpx.HTTPError:
        samples[name].append(((perf_counter() - started) * 1000, False))
        return None
    samples[name].append(((perf_counter() - started) * 1000, response.is_success))
    return response


async def _chat(client: httpx.AsyncClient, headers: dict, message: str) -> httpx.Response:
    # Se consume el stream completo: la latencia es la de la respuesta entera del agente
    async with client.stream(
        "POST", f"{API}/agent/chat", json={"message": message}, headers=headers
    ) as response:
        async for _ in response.aiter_bytes():
            pass
        return response


async def simulate_table(
    client: httpx.AsyncClient, qr: str, rounds: int, message: str | None, samples: Samples
) -> None:
    session = await _timed(
        samples,
        "POST /public/session",
        lambda: client.post(f"{API}/public/session", json={"qr_token": qr}),
    )
    if session is None or not session.is_success:
        return
    headers = {"X-Table-Session": session.json()["token"]}
    for _ in range(rounds):
        await _timed(
            samples, "GET /public/menu", lambda: client.get(f"{API}/public/menu", headers=headers)
        )
    if message:
        await _timed(samples, "POST /agent/chat", lambda: _chat(client, headers, message))


async def run_load(
    client: httpx.AsyncClient, qr_tokens: list[str], rounds: int, message: str | None
) -> Samples:
    samples: Samples = defaultdict(list)
    await asyncio.gather(
        *(simulate_table(client, qr, rounds, message, samples) for qr in qr_tokens)
    )
    return samples


def summarize(samples: Samples) -> str:
    lines = [
        "| Endpoint | Peticiones | Errores | Mediana | p95 | Máx. |",
        "|---|---|---|---|---|---|",
    ]
    for name, rows in samples.items():
        times = sorted(ms for ms, _ in rows)
        p95 = times[min(len(times) - 1, round(0.95 * (len(times) - 1)))]
        errors = sum(not ok for _, ok in rows)
        lines.append(
            f"| {name} | {len(rows)} | {errors} | {statistics.median(times):.0f} ms "
            f"| {p95:.0f} ms | {times[-1]:.0f} ms |"
        )
    return "\n".join(lines)


def _prepare_tables(db, slug: str, count: int) -> tuple[list[str], list[tuple[str, str]]]:
    restaurant_id = db.table("restaurants").select("id").eq("slug", slug).execute().data[0]["id"]
    tables = (
        db.table("dining_tables")
        .select("id, qr_token")
        .eq("restaurant_id", restaurant_id)
        .eq("is_active", True)
        .order("number")
        .limit(count)
        .execute()
        .data
    )
    opened = []
    for table in tables:
        # Se abren como lo haría el mozo: así la prueba no depende del horario de atención
        if not sessions.find_open_session(db, restaurant_id, table["id"]):
            session = sessions.open_session(db, restaurant_id, table["id"], None)
            opened.append((restaurant_id, session["id"]))
    return [t["qr_token"] for t in tables], opened


async def main_async(args: argparse.Namespace) -> None:
    db = get_db()
    qr_tokens, opened = _prepare_tables(db, args.restaurant, args.tables)
    try:
        async with httpx.AsyncClient(base_url=args.base_url, timeout=60) as client:
            started = perf_counter()
            samples = await run_load(client, qr_tokens, args.rounds, args.chat)
            elapsed = perf_counter() - started
    finally:
        for restaurant_id, session_id in opened:
            sessions.close_session(db, restaurant_id, session_id)
    print(f"{len(qr_tokens)} mesas a la vez · {elapsed:.1f} s en total\n")
    print(summarize(samples))


def main() -> None:
    parser = argparse.ArgumentParser(description="Prueba de carga ligera de la carta y el chat")
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--restaurant", default="demo")
    parser.add_argument("--tables", type=int, default=5, help="Mesas simultáneas")
    parser.add_argument("--rounds", type=int, default=10, help="Cargas de la carta por mesa")
    parser.add_argument(
        "--chat", help="Mensaje que cada mesa envía al agente (gasta cuota del LLM)"
    )
    asyncio.run(main_async(parser.parse_args()))


if __name__ == "__main__":
    main()
