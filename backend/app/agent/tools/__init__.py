"""Catálogo de tools · build_registry() junta todas en un orden fijo.

El orden importa: es el que recibe el LLM y el que usa el dataset de entrenamiento."""

from app.agent.tools.call_waiter import TOOLS as CALL_WAITER_TOOLS
from app.agent.tools.floor_orders import TOOLS as FLOOR_ORDER_TOOLS
from app.agent.tools.floor_service import TOOLS as FLOOR_SERVICE_TOOLS
from app.agent.tools.knowledge import TOOLS as KNOWLEDGE_TOOLS
from app.agent.tools.menu import TOOLS as MENU_TOOLS
from app.agent.tools.menu_availability import TOOLS as MENU_AVAILABILITY_TOOLS
from app.agent.tools.ordering import TOOLS as ORDERING_TOOLS
from app.agent.tools.registry import ToolRegistry
from app.agent.tools.reports import TOOLS as REPORT_TOOLS
from app.agent.tools.reservations import TOOLS as RESERVATION_TOOLS
from app.agent.tools.staff import TOOLS as STAFF_TOOLS
from app.agent.tools.table_setup import TOOLS as TABLE_SETUP_TOOLS


def build_registry() -> ToolRegistry:
    """Registry con todas las tools del agente."""
    return ToolRegistry(
        [
            *MENU_TOOLS,
            *KNOWLEDGE_TOOLS,
            *ORDERING_TOOLS,
            *CALL_WAITER_TOOLS,
            *MENU_AVAILABILITY_TOOLS,
            *TABLE_SETUP_TOOLS,
            *FLOOR_ORDER_TOOLS,
            *FLOOR_SERVICE_TOOLS,
            *STAFF_TOOLS,
            *RESERVATION_TOOLS,
            *REPORT_TOOLS,
        ]
    )
