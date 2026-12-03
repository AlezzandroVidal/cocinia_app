from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.agent.api.chat_router import router as agent_router
from app.agent.api.threads_router import router as agent_threads_router
from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.core.logging import configure_logging, request_context
from app.core.rate_limit import limiter
from app.modules.calls.router import router as calls_router
from app.modules.health.router import router as health_router
from app.modules.insights.router import router as insights_router
from app.modules.knowledge.router import router as knowledge_router
from app.modules.menu.import_router import router as menu_import_router
from app.modules.menu.router import router as menu_router
from app.modules.orders.router import router as orders_router
from app.modules.reports.router import router as reports_router
from app.modules.reservations.router import router as reservations_router
from app.modules.restaurants.router import router as restaurants_router
from app.modules.sessions.router import router as sessions_router
from app.modules.staff.router import router as staff_router
from app.modules.tables.photo_router import router as tables_photo_router
from app.modules.tables.router import router as tables_router

API_PREFIX = "/api/v1"
API_ROUTERS = [
    tables_router,
    tables_photo_router,
    sessions_router,
    restaurants_router,
    menu_router,
    menu_import_router,
    orders_router,
    calls_router,
    staff_router,
    knowledge_router,
    reservations_router,
    reports_router,
    insights_router,
    agent_router,
    agent_threads_router,
]


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging()
    app = FastAPI(title=settings.app_name)
    app.state.limiter = limiter
    app.middleware("http")(request_context)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID"],
    )
    register_error_handlers(app)
    app.include_router(health_router)
    for router in API_ROUTERS:
        app.include_router(router, prefix=API_PREFIX)
    return app


app = create_app()
