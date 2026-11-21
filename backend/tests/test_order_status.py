import pytest

from app.modules.orders.status import can_transition


@pytest.mark.parametrize(
    ("current", "target", "role", "allowed"),
    [
        ("pending", "preparing", "kitchen", True),
        ("preparing", "ready", "kitchen", True),
        ("ready", "served", "waiter", True),
        ("pending", "cancelled", "waiter", True),
        ("ready", "served", "kitchen", False),
        ("pending", "preparing", "waiter", False),
        ("preparing", "cancelled", "admin", False),
        ("served", "pending", "admin", False),
        ("preparing", "pending", "kitchen", True),
        ("ready", "preparing", "kitchen", True),
        ("served", "ready", "waiter", True),
        ("served", "ready", "kitchen", False),
        ("cancelled", "pending", "admin", False),
        ("draft", "pending", "admin", False),
        ("ready", "served", "admin", True),
    ],
)
def test_transitions_by_role(current, target, role, allowed):
    assert can_transition(current, target, role) is allowed
