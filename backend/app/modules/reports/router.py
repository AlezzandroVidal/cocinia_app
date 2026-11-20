from typing import Annotated

from fastapi import APIRouter, Depends, Query
from supabase import Client

from app.core.deps import Actor, require_roles
from app.core.periods import Period, period_params
from app.db.client import get_db, run_db
from app.modules.reports.schemas import SalesReport
from app.modules.reports.service import sales_report

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/sales")
async def sales(
    actor: Annotated[Actor, Depends(require_roles("admin"))],
    db: Annotated[Client, Depends(get_db)],
    period: Annotated[Period | None, Depends(period_params)],
    days: Annotated[int, Query(ge=1, le=90)] = 7,
) -> SalesReport:
    """Últimos `days` días, o del `start` al `end` (fechas locales) si se indican."""
    return await run_db(lambda: sales_report(db, actor.restaurant_id, days, period=period))
