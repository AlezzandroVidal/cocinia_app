"""Tools del agente · Lo que el LLM puede hacer, cada una limitada por rol.

Cómo funciona una tool:
  registry.py   clase Tool (nombre, descripción, args Pydantic, roles) y ToolRegistry.run,
                que valida rol y argumentos antes de ejecutar
  context.py    quién pregunta: restaurante, rol, mesa
  shared.py     grupos de roles y confirm_action (la persona confirma con un botón)

Catálogo (C = comensal, M = mozo, K = cocina, A = admin):
  menu_search.py        search_menu                                   C M A
  knowledge_rag.py      search_knowledge (RAG)                        C M A
                        save_to_knowledge                             A
  ordering.py           add_order_item, remove_order_item, get_order,
                        confirm_order, get_bill                       C
  call_waiter.py        call_waiter                                   C
  menu_availability.py  set_item_availability                         M K A
  table_setup.py        create_tables                                 A
  floor_orders.py       list_active_orders, update_order_status       M K A
  floor_service.py      list_open_calls, resolve_call, open_table,
                        close_table, service_summary                  M A
  staff.py              list_staff, invite_staff, deactivate_staff    A
  reservations.py       check_weather, create_reservation             C M A
                        list_reservations                             M A
  reports.py            sales_report                                  A
"""

from app.agent.tools.call_waiter import TOOLS as CALL_WAITER_TOOLS
from app.agent.tools.floor_orders import TOOLS as FLOOR_ORDER_TOOLS
from app.agent.tools.floor_service import TOOLS as FLOOR_SERVICE_TOOLS
from app.agent.tools.knowledge_rag import TOOLS as KNOWLEDGE_TOOLS
from app.agent.tools.menu_availability import TOOLS as MENU_AVAILABILITY_TOOLS
from app.agent.tools.menu_search import TOOLS as MENU_TOOLS
from app.agent.tools.ordering import TOOLS as ORDERING_TOOLS
from app.agent.tools.registry import ToolRegistry
from app.agent.tools.reports import TOOLS as REPORT_TOOLS
from app.agent.tools.reservations import TOOLS as RESERVATION_TOOLS
from app.agent.tools.staff import TOOLS as STAFF_TOOLS
from app.agent.tools.table_setup import TOOLS as TABLE_SETUP_TOOLS


def build_registry() -> ToolRegistry:
    """Registry con las 25 tools del agente."""
    # El orden importa: es el que recibe el LLM y el que usa el dataset de entrenamiento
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
