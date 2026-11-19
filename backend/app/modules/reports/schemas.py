from datetime import date

from pydantic import BaseModel

from app.core.money import Money


class DaySales(BaseModel):
    date: date
    orders: int
    total: Money


class ItemSales(BaseModel):
    name: str
    quantity: int
    total: Money


class HourOrders(BaseModel):
    hour: int
    orders: int


class SalesReport(BaseModel):
    days: int
    total: Money
    orders: int
    average_ticket: Money
    by_day: list[DaySales]
    top_items: list[ItemSales]
    by_hour: list[HourOrders]
