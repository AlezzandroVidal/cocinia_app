from typing import Annotated

from fastapi import APIRouter, Depends, Request
from supabase import Client

from app.core.config import get_settings
from app.core.deps import Actor, require_roles
from app.core.rate_limit import limiter, public_limit
from app.core.visitor_token import issue_visitor_token
from app.db.client import get_db, run_db
from app.modules.restaurants import service
from app.modules.restaurants.schemas import PublicRestaurantOut, VisitIn, VisitOut

router = APIRouter(tags=["restaurants"])

Db = Annotated[Client, Depends(get_db)]
Guest = Annotated[Actor, Depends(require_roles("customer", "visitor"))]


@router.get("/public/restaurant")
@limiter.limit(public_limit)
async def public_restaurant(request: Request, actor: Guest, db: Db) -> PublicRestaurantOut:
    return await run_db(lambda: service.get_public_info(db, actor.restaurant_id))


@router.post("/public/visit")
@limiter.limit(public_limit)
async def start_visit(request: Request, body: VisitIn, db: Db) -> VisitOut:
    """Identidad anónima para la landing: ver la carta, reservar y hablar con el bot."""
    restaurant_id = await run_db(lambda: service.id_by_slug(db, body.slug))
    token, expires_at = issue_visitor_token(restaurant_id, get_settings())
    return VisitOut(token=token, expires_at=expires_at)
