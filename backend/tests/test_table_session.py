from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi import HTTPException

from app.core.config import get_settings
from app.core.table_session import (
    ALGORITHM,
    AUDIENCE,
    TableClaims,
    decode_table_token,
    issue_table_token,
)

CLAIMS = TableClaims("r-1", "t-4", "s-1")


def test_round_trip():
    token, expires_at = issue_table_token(CLAIMS, get_settings())
    assert decode_table_token(token, get_settings()) == CLAIMS
    assert expires_at > datetime.now(UTC)


def test_rejects_tampered_signature():
    token = jwt.encode({"rid": "r-2", "tid": "t", "sid": "s", "aud": AUDIENCE,
                        "exp": datetime.now(UTC) + timedelta(hours=1)},
                       "otro-secreto-de-al-menos-32-caracteres!!", algorithm=ALGORITHM)  # fmt: skip
    with pytest.raises(HTTPException) as exc:
        decode_table_token(token, get_settings())
    assert exc.value.status_code == 401


def test_rejects_expired_token():
    payload = {"rid": "r-1", "tid": "t-4", "sid": "s-1", "aud": AUDIENCE,
               "exp": datetime.now(UTC) - timedelta(minutes=1)}  # fmt: skip
    token = jwt.encode(payload, get_settings().table_session_secret, algorithm=ALGORITHM)
    with pytest.raises(HTTPException):
        decode_table_token(token, get_settings())
