from collections.abc import Callable
from copy import deepcopy
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

Row = dict[str, Any]


def _now() -> str:
    return datetime.now(UTC).isoformat()


# Valores por defecto que en la BD real pone Postgres
DEFAULTS: dict[str, Callable[[], Row]] = {
    "dining_tables": lambda: {
        "qr_token": str(uuid4()),
        "is_active": True,
        "seats": 4,
        "pos_x": 0,
        "pos_y": 0,
        "width": 80,
        "height": 80,
        "shape": "square",
    },
    "table_sessions": lambda: {"opened_at": _now(), "closed_at": None, "opened_by": None},
    "orders": lambda: {
        "status": "draft",
        "notes": None,
        "source": "menu",
        "created_at": _now(),
        "updated_at": _now(),
    },
    "conversations": lambda: {"created_at": _now(), "title": None, "hidden_at": None},
    "messages": lambda: {
        "created_at": _now(),
        "rating": None,
        "error": None,
        "failover": False,
        "attachments": [],
        "superseded_at": None,
    },
    "unanswered_questions": lambda: {"status": "open", "created_at": _now(), "resolved_at": None},
    "order_items": lambda: {"notes": None},
    "waiter_calls": lambda: {"kind": "waiter", "created_at": _now(), "resolved_at": None},
    "menu_categories": lambda: {"sort_order": 0},
    "profiles": lambda: {"is_active": True, "created_at": _now()},
    "knowledge_chunks": lambda: {"metadata": {}, "embedding": None, "created_at": _now()},
    "menu_items": lambda: {
        "description": "",
        "ingredients": [],
        "allergens": [],
        "image_url": None,
        "is_available": True,
        "category_id": None,
    },
}


def _field(row: Row, col: str) -> Any:
    # Soporta filtros JSON de PostgREST como "metadata->>menu_item_id"
    if "->>" in col:
        column, key = col.split("->>")
        return (row.get(column) or {}).get(key)
    return row.get(col)


@dataclass
class Result:
    data: list[Row]
    count: int | None = None


class FakeQuery:
    def __init__(self, store: list[Row], table: str) -> None:
        self._store = store
        self._table = table
        self._op = "select"
        self._payload: Any = None
        self._filters: list[Callable[[Row], bool]] = []
        self._order: tuple[str, bool] | None = None
        self._slice: tuple[int, int | None] = (0, None)
        self._count = False

    def _set(self, op: str, payload: Any = None) -> "FakeQuery":
        self._op, self._payload = op, payload
        return self

    def select(self, *_: Any, count: str | None = None, **__: Any) -> "FakeQuery":
        self._count = count is not None
        return self if self._op != "select" else self._set("select")

    def insert(self, rows: Row | list[Row]) -> "FakeQuery":
        return self._set("insert", rows)

    def update(self, values: Row) -> "FakeQuery":
        return self._set("update", values)

    def delete(self) -> "FakeQuery":
        return self._set("delete")

    def _where(self, check: Callable[[Row], bool]) -> "FakeQuery":
        self._filters.append(check)
        return self

    def eq(self, col: str, value: Any) -> "FakeQuery":
        return self._where(lambda r: str(_field(r, col)) == str(value))

    def neq(self, col: str, value: Any) -> "FakeQuery":
        return self._where(lambda r: str(r.get(col)) != str(value))

    def gte(self, col: str, value: Any) -> "FakeQuery":
        return self._where(lambda r: r.get(col) is not None and r.get(col) >= value)

    def lt(self, col: str, value: Any) -> "FakeQuery":
        return self._where(lambda r: r.get(col) is not None and r.get(col) < value)

    def gt(self, col: str, value: Any) -> "FakeQuery":
        return self._where(lambda r: r.get(col) is not None and r.get(col) > value)

    def in_(self, col: str, values: list[Any]) -> "FakeQuery":
        wanted = {str(v) for v in values}
        return self._where(lambda r: str(r.get(col)) in wanted)

    def is_(self, col: str, value: Any) -> "FakeQuery":
        return self._where(lambda r: r.get(col) is None if value in ("null", None) else True)

    def order(self, col: str, desc: bool = False) -> "FakeQuery":
        self._order = (col, desc)
        return self

    def limit(self, size: int) -> "FakeQuery":
        self._slice = (self._slice[0], self._slice[0] + size)
        return self

    def range(self, start: int, end: int) -> "FakeQuery":
        self._slice = (start, end + 1)
        return self

    def _matches(self) -> list[Row]:
        rows = [r for r in self._store if all(f(r) for f in self._filters)]
        if self._order:
            col, desc = self._order
            rows.sort(key=lambda r: (r.get(col) is None, r.get(col)), reverse=desc)
        return rows

    def _next_id(self) -> object:
        # messages usa identity (entero creciente) y se ordena por id
        return len(self._store) + 1 if self._table == "messages" else str(uuid4())

    def execute(self) -> Result:
        if self._op == "insert":
            payload = self._payload if isinstance(self._payload, list) else [self._payload]
            new = [
                {"id": self._next_id(), **DEFAULTS.get(self._table, dict)(), **p} for p in payload
            ]
            self._store.extend(new)
            return Result(deepcopy(new))
        rows = self._matches()
        if self._op == "update":
            for row in rows:
                row.update(self._payload)
            return Result(deepcopy(rows))
        if self._op == "delete":
            for row in rows:
                self._store.remove(row)
            return Result(deepcopy(rows))
        start, end = self._slice
        return Result(deepcopy(rows[start:end]), len(rows) if self._count else None)


class FakeSupabase:
    def __init__(self, **tables: list[Row]) -> None:
        self.tables: dict[str, list[Row]] = {name: list(rows) for name, rows in tables.items()}

    def table(self, name: str) -> FakeQuery:
        return FakeQuery(self.tables.setdefault(name, []), name)

    def rows(self, name: str) -> list[Row]:
        return self.tables.get(name, [])
