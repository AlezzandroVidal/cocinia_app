from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import Settings
from app.core.errors import unauthorized

ALGORITHM = "HS256"
AUDIENCE = "table-session"


@dataclass(frozen=True)
class TableClaims:
    restaurant_id: str
    table_id: str
    session_id: str


def issue_table_token(claims: TableClaims, settings: Settings) -> tuple[str, datetime]:
    expires_at = datetime.now(UTC) + timedelta(hours=settings.table_session_hours)
    payload = {
        "rid": claims.restaurant_id,
        "tid": claims.table_id,
        "sid": claims.session_id,
        "aud": AUDIENCE,
        "exp": expires_at,
    }
    return jwt.encode(payload, settings.table_session_secret, algorithm=ALGORITHM), expires_at


def decode_table_token(token: str, settings: Settings) -> TableClaims:
    try:
        payload = jwt.decode(
            token,
            settings.table_session_secret,
            algorithms=[ALGORITHM],
            audience=AUDIENCE,
            options={"require": ["exp", "rid", "tid", "sid"]},
        )
    except jwt.PyJWTError as exc:
        raise unauthorized("Sesión de mesa inválida o vencida") from exc
    return TableClaims(payload["rid"], payload["tid"], payload["sid"])
