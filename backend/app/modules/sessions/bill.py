from dataclasses import dataclass
from decimal import Decimal

from app.core.money import to_money


@dataclass(frozen=True)
class BillTotals:
    subtotal: Decimal
    service: Decimal
    total: Decimal
    taxable: Decimal
    tax: Decimal


def compute_totals(amounts: list[Decimal], tax_rate: Decimal, service_rate: Decimal) -> BillTotals:
    # En Perú los precios de carta ya incluyen IGV: se desglosa desde el total
    subtotal = to_money(sum(amounts, Decimal(0)))
    service = to_money(subtotal * service_rate)
    total = subtotal + service
    taxable = to_money(total / (1 + tax_rate))
    return BillTotals(subtotal, service, total, taxable, total - taxable)
