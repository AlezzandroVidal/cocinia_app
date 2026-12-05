"""Tools del agente · Lo que el LLM puede hacer, cada una limitada por rol.

Cómo funciona una tool:
  registry.py   clase Tool (nombre, descripción, args Pydantic, roles) y ToolRegistry.run,
                que valida rol y argumentos antes de ejecutar
  context.py    quién pregunta: restaurante, rol, mesa
  shared.py     grupos de roles y confirm_action (la persona confirma con un botón)

Catálogo. Roles: V = visitante de la landing, C = comensal, M = mozo, K = cocina, A = admin.
Fuente: RAG = base vectorial knowledge_chunks · BD = tablas en vivo con SQL · API = externa

  Archivo               Tools                                     Roles   Fuente
  knowledge_rag.py      search_knowledge                          V C M A RAG
                        save_to_knowledge (escribe en el RAG)     A       RAG
  menu_search.py        search_menu                               V C M A BD
  ordering.py           add_order_item, remove_order_item,
                        set_order_note, get_order,
                        confirm_order, get_bill                   C       BD
  (get_order también da al comensal la hora de cada paso de sus pedidos)
  wait_time.py          estimate_wait                             C       BD
                        price_quote                               C M A   BD
  call_waiter.py        call_waiter                               C       BD
  menu_availability.py  set_item_availability                     M K A   BD
  table_setup.py        create_tables                             A       BD
  floor_orders.py       list_active_orders, update_order_status   M K A   BD
  order_history.py      order_history                             M K A   BD
  staff_ordering.py     take_order (abre la mesa y arma el pedido) M A     BD
                        order_trace (hora de cada estado)         M K A   BD
  floor_service.py      list_open_calls, resolve_call,
                        open_table, close_table, service_summary  M A     BD
  staff.py              list_staff, invite_staff,
                        deactivate_staff                          A       BD
  reservations.py       check_weather                             V C M A API clima
                        create_reservation                        V C M A BD
                        list_reservations                         M A     BD
  reports.py            sales_report                              A       BD
  metrics.py            metrics_chart (gráfico en el chat)        A       BD
  availability.py       check_availability (horas libres)         V C M A BD

Solo search_knowledge pasa por el RAG. Las demás leen datos que cambian a cada momento
(pedidos, mesas, stock), por eso van directo a la base. Todas devuelven su resultado
a Gemini en core/runner.py.
"""

from app.agent.tools.availability import TOOLS as AVAILABILITY_TOOLS
from app.agent.tools.call_waiter import TOOLS as CALL_WAITER_TOOLS
from app.agent.tools.floor_orders import TOOLS as FLOOR_ORDER_TOOLS
from app.agent.tools.floor_service import TOOLS as FLOOR_SERVICE_TOOLS
from app.agent.tools.knowledge_rag import TOOLS as KNOWLEDGE_TOOLS
from app.agent.tools.menu_availability import TOOLS as MENU_AVAILABILITY_TOOLS
from app.agent.tools.menu_search import TOOLS as MENU_TOOLS
from app.agent.tools.metrics import TOOLS as METRICS_TOOLS
from app.agent.tools.order_history import TOOLS as ORDER_HISTORY_TOOLS
from app.agent.tools.ordering import TOOLS as ORDERING_TOOLS
from app.agent.tools.registry import ToolRegistry
from app.agent.tools.reports import TOOLS as REPORT_TOOLS
from app.agent.tools.reservations import TOOLS as RESERVATION_TOOLS
from app.agent.tools.staff import TOOLS as STAFF_TOOLS
from app.agent.tools.staff_ordering import TOOLS as STAFF_ORDERING_TOOLS
from app.agent.tools.table_setup import TOOLS as TABLE_SETUP_TOOLS
from app.agent.tools.wait_time import TOOLS as WAIT_TIME_TOOLS


def build_registry() -> ToolRegistry:
    """Registry con las 33 tools del agente."""
    # El orden importa: es el que recibe el LLM y el que usa el dataset de entrenamiento
    return ToolRegistry(
        [
            *MENU_TOOLS,
            *KNOWLEDGE_TOOLS,
            *ORDERING_TOOLS,
            *WAIT_TIME_TOOLS,
            *CALL_WAITER_TOOLS,
            *MENU_AVAILABILITY_TOOLS,
            *TABLE_SETUP_TOOLS,
            *FLOOR_ORDER_TOOLS,
            *ORDER_HISTORY_TOOLS,
            *FLOOR_SERVICE_TOOLS,
            *STAFF_TOOLS,
            *RESERVATION_TOOLS,
            *REPORT_TOOLS,
            # Al final: las tools nuevas no cambian el orden que vio el modelo entrenado
            *STAFF_ORDERING_TOOLS,
            *METRICS_TOOLS,
            *AVAILABILITY_TOOLS,
        ]
    )
