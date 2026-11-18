from typing import Literal

OrderStatus = Literal["draft", "pending", "preparing", "ready", "served", "cancelled"]

# Quién puede mover un pedido de un estado a otro; el admin puede todo lo permitido
_TRANSITIONS: dict[tuple[str, str], frozenset[str]] = {
    ("pending", "preparing"): frozenset({"kitchen", "admin"}),
    ("preparing", "ready"): frozenset({"kitchen", "admin"}),
    ("ready", "served"): frozenset({"waiter", "admin"}),
    ("pending", "cancelled"): frozenset({"waiter", "admin"}),
    ("draft", "cancelled"): frozenset({"waiter", "admin"}),
}


def can_transition(current: str, target: str, role: str) -> bool:
    return role in _TRANSITIONS.get((current, target), frozenset())
