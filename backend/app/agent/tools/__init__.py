from app.agent.tools.admin import TOOLS as ADMIN_TOOLS
from app.agent.tools.base import ToolRegistry
from app.agent.tools.customer import TOOLS as CUSTOMER_TOOLS
from app.agent.tools.floor import TOOLS as FLOOR_TOOLS
from app.agent.tools.knowledge import TOOLS as KNOWLEDGE_TOOLS
from app.agent.tools.menu import TOOLS as MENU_TOOLS
from app.agent.tools.ordering import TOOLS as ORDERING_TOOLS
from app.agent.tools.reservations import TOOLS as RESERVATION_TOOLS
from app.agent.tools.staff_admin import TOOLS as STAFF_ADMIN_TOOLS
from app.agent.tools.worker import TOOLS as WORKER_TOOLS


def build_registry() -> ToolRegistry:
    return ToolRegistry(
        [
            *MENU_TOOLS,
            *KNOWLEDGE_TOOLS,
            *ORDERING_TOOLS,
            *CUSTOMER_TOOLS,
            *WORKER_TOOLS,
            *ADMIN_TOOLS,
            *FLOOR_TOOLS,
            *STAFF_ADMIN_TOOLS,
            *RESERVATION_TOOLS,
        ]
    )
