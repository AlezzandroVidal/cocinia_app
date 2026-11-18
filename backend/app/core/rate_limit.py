from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import get_settings


def _client_key(request: Request) -> str:
    # Una sesión de mesa comparte IP con el wifi del local: se limita por sesión cuando existe
    return request.headers.get("x-table-session") or get_remote_address(request)


limiter = Limiter(key_func=_client_key)


def public_limit() -> str:
    return get_settings().rate_limit_public


def chat_limit() -> str:
    return get_settings().rate_limit_chat
