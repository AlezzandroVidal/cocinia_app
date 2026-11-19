from datetime import datetime

import jwt

from app.core.config import Settings
from app.core.errors import DomainError

AUDIENCE = "reservation-cancel"


def issue_cancel_token(
    reservation_id: str, restaurant_id: str, expires_at: datetime, settings: Settings
) -> str:
    payload = {"res": reservation_id, "rid": restaurant_id, "aud": AUDIENCE, "exp": expires_at}
    return jwt.encode(payload, settings.table_session_secret, algorithm="HS256")


def decode_cancel_token(token: str, settings: Settings) -> tuple[str, str]:
    try:
        payload = jwt.decode(
            token, settings.table_session_secret, algorithms=["HS256"], audience=AUDIENCE
        )
    except jwt.PyJWTError as exc:
        raise DomainError("invalid_link", "El enlace no es válido o la reserva ya pasó") from exc
    return payload["res"], payload["rid"]
