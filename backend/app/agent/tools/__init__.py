from app.agent.tools.admin import TOOLS as ADMIN_TOOLS
from app.agent.tools.base import ToolRegistry
from app.agent.tools.customer import TOOLS as CUSTOMER_TOOLS
from app.agent.tools.worker import TOOLS as WORKER_TOOLS


def build_registry() -> ToolRegistry:
    return ToolRegistry([*CUSTOMER_TOOLS, *WORKER_TOOLS, *ADMIN_TOOLS])
