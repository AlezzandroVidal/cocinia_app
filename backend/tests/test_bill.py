from decimal import Decimal

from app.modules.sessions.bill import compute_totals

IGV = Decimal("0.18")


def test_igv_is_included_in_menu_prices():
    totals = compute_totals([Decimal("84.00")], IGV, Decimal(0))
    assert totals.total == Decimal("84.00")
    assert totals.taxable == Decimal("71.19")
    assert totals.tax == Decimal("12.81")
    assert totals.taxable + totals.tax == totals.total


def test_service_charge_is_added_before_tax_breakdown():
    totals = compute_totals([Decimal("42.00"), Decimal("12.00")], IGV, Decimal("0.10"))
    assert totals.subtotal == Decimal("54.00")
    assert totals.service == Decimal("5.40")
    assert totals.total == Decimal("59.40")
    assert totals.taxable + totals.tax == totals.total


def test_rounding_half_up_to_cents():
    totals = compute_totals([Decimal("0.05")], IGV, Decimal("0.10"))
    assert totals.service == Decimal("0.01")


def test_empty_bill_is_zero():
    totals = compute_totals([], IGV, Decimal(0))
    assert totals.total == Decimal(0)
    assert totals.tax == Decimal(0)
