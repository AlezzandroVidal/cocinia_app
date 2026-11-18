from typing import Annotated

from fastapi import APIRouter, Depends, Request
from supabase import Client

from app.core.deps import Actor, require_roles
from app.core.rate_limit import limiter, public_limit
from app.db.client import get_db, run_db
from app.modules.restaurants import service
from app.modules.restaurants.schemas import PublicRestaurantOut

router = APIRouter(tags=["restaurants"])

Db = Annotated[Client, Depends(get_db)]
Customer = Annotated[Actor, Depends(require_roles("customer"))]


@router.get("/public/restaurant")
@limiter.limit(public_limit)
async def public_restaurant(request: Request, actor: Customer, db: Db) -> PublicRestaurantOut:
    return await run_db(lambda: service.get_public_info(db, actor.restaurant_id))
