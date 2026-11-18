import asyncio
from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header
from supabase import Client

from app.core.errors import forbidden, unauthorized
from app.db.client import get_db


@dataclass(frozen=True)
class Actor:
    role: str  # customer | waiter | kitchen | admin
    restaurant_id: str
    table_id: str | None = None
    user_id: str | None = None


def _staff_actor(db: Client, token: str) -> Actor:
    user = db.auth.get_user(token)
    if user is None or user.user is None:
        raise unauthorized()
    rows = (
        db.table("profiles")
        .select("role, restaurant_id")
        .eq("id", user.user.id)
        .eq("is_active", True)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise unauthorized("Usuario sin perfil activo")
    return Actor(rows[0]["role"], rows[0]["restaurant_id"], user_id=user.user.id)


def _table_actor(db: Client, token: str) -> Actor:
    try:
        UUID(token)
    except ValueError as exc:
        raise unauthorized("Token de mesa inválido") from exc
    rows = (
        db.table("dining_tables")
        .select("id, restaurant_id")
        .eq("qr_token", token)
        .eq("is_active", True)
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise unauthorized("Token de mesa inválido")
    return Actor("customer", rows[0]["restaurant_id"], table_id=rows[0]["id"])


async def get_actor(
    db: Annotated[Client, Depends(get_db)],
    authorization: Annotated[str | None, Header()] = None,
    x_table_token: Annotated[str | None, Header()] = None,
) -> Actor:
    if authorization and authorization.lower().startswith("bearer "):
        return await asyncio.to_thread(_staff_actor, db, authorization[7:])
    if x_table_token:
        return await asyncio.to_thread(_table_actor, db, x_table_token)
    raise unauthorized()


def require_roles(*roles: str):
    async def checker(actor: Annotated[Actor, Depends(get_actor)]) -> Actor:
        if actor.role not in roles:
            raise forbidden()
        return actor

    return checker
