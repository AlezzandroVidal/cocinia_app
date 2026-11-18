import asyncio
from collections.abc import Callable
from functools import lru_cache

from supabase import Client, create_client

from app.core.config import get_settings


@lru_cache
def get_db() -> Client:
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_service_key)


async def run_db[T](work: Callable[[], T]) -> T:
    # supabase-py es síncrono: se ejecuta en un hilo para no bloquear el event loop
    return await asyncio.to_thread(work)
