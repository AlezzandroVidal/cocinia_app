"""Token del visitante anónimo de la landing: restaurante e identidad, firmados."""

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt

from app.core.config import Settings
from app.core.errors import unauthorized

ALGORITHM = "HS256"
AUDIENCE = "visitor"
LIFETIME = timedelta(days=7)


@dataclass(frozen=True)
class VisitorClaims:
    restaurant_id: str
    visitor_id: str


def issue_visitor_token(restaurant_id: str, settings: Settings) -> tuple[str, datetime]:
    expires_at = datetime.now(UTC) + LIFETIME
    payload = {"rid": restaurant_id, "vid": str(uuid4()), "aud": AUDIENCE, "exp": expires_at}
    return jwt.encode(payload, settings.table_session_secret, algorithm=ALGORITHM), expires_at


def decode_visitor_token(token: str, settings: Settings) -> VisitorClaims:
    try:
        payload = jwt.decode(
            token,
            settings.table_session_secret,
            algorithms=[ALGORITHM],
            audience=AUDIENCE,
            options={"require": ["exp", "rid", "vid"]},
        )
    except jwt.PyJWTError as exc:
        raise unauthorized("Visita inválida o vencida") from exc
    return VisitorClaims(payload["rid"], payload["vid"])
