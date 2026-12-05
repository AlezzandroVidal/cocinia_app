import asyncio
from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Header
from supabase import Client

from app.core.config import get_settings
from app.core.errors import forbidden, unauthorized
from app.core.table_session import decode_table_token
from app.core.visitor_token import decode_visitor_token
from app.db.client import get_db

STAFF = ("admin", "waiter", "kitchen")
FRONT = ("admin", "waiter")


@dataclass(frozen=True)
class Actor:
    role: str  # customer | waiter | kitchen | admin | visitor
    restaurant_id: str
    table_id: str | None = None
    session_id: str | None = None
    user_id: str | None = None
    name: str | None = None  # solo el personal
    visitor_id: str | None = None  # solo el visitante de la landing

    @property
    def is_customer(self) -> bool:
        return self.role == "customer"


def _staff_actor(db: Client, token: str) -> Actor:
    user = db.auth.get_user(token)
    if user is None or user.user is None:
        raise unauthorized()
    rows = (
        db.table("profiles")
        .select("role, restaurant_id, full_name")
        .eq("id", user.user.id)
        .eq("is_active", True)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise unauthorized("Usuario sin perfil activo")
    row = rows[0]
    return Actor(row["role"], row["restaurant_id"], user_id=user.user.id, name=row["full_name"])


def _customer_actor(db: Client, token: str) -> Actor:
    claims = decode_table_token(token, get_settings())
    still_open = (
        db.table("table_sessions")
        .select("id")
        .eq("id", claims.session_id)
        .is_("closed_at", "null")
        .limit(1)
        .execute()
        .data
    )
    if not still_open:
        raise unauthorized("La mesa ya fue cerrada")
    return Actor(
        "customer",
        claims.restaurant_id,
        table_id=claims.table_id,
        session_id=claims.session_id,
    )


async def get_actor(
    db: Annotated[Client, Depends(get_db)],
    authorization: Annotated[str | None, Header()] = None,
    x_table_session: Annotated[str | None, Header()] = None,
    x_visitor: Annotated[str | None, Header()] = None,
) -> Actor:
    if authorization and authorization.lower().startswith("bearer "):
        return await asyncio.to_thread(_staff_actor, db, authorization[7:])
    if x_table_session:
        return await asyncio.to_thread(_customer_actor, db, x_table_session)
    if x_visitor:
        claims = decode_visitor_token(x_visitor, get_settings())
        return Actor("visitor", claims.restaurant_id, visitor_id=claims.visitor_id)
    raise unauthorized()


def require_roles(*roles: str):
    async def checker(actor: Annotated[Actor, Depends(get_actor)]) -> Actor:
        if actor.role not in roles:
            raise forbidden()
        return actor

    return checker
