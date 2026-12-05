from tests.fakes.supabase import FakeSupabase

RESTAURANT = "00000000-0000-0000-0000-0000000000a1"
OTHER_RESTAURANT = "00000000-0000-0000-0000-0000000000b1"
TABLE = "00000000-0000-0000-0000-0000000000a4"
SESSION = "00000000-0000-0000-0000-0000000000a5"
LOMO = "00000000-0000-0000-0000-0000000000c1"
CHICHA = "00000000-0000-0000-0000-0000000000c2"
SOLD_OUT = "00000000-0000-0000-0000-0000000000c3"
CATEGORY = "00000000-0000-0000-0000-0000000000d1"
QR = "00000000-0000-0000-0000-0000000000e4"
PLAN = {"pos_x": 40, "pos_y": 40, "width": 80, "height": 80, "area": "indoor"}
OTHER_TABLE = "00000000-0000-0000-0000-0000000000b4"


def demo_db() -> FakeSupabase:
    return FakeSupabase(
        restaurants=[
            {"id": RESTAURANT, "name": "Demo", "currency": "PEN", "tax_rate": 0.18,
             "service_rate": 0, "slug": "demo", "timezone": "America/Lima", "opening_hours": {},
             "latitude": -12.12, "longitude": -77.03},
            {"id": OTHER_RESTAURANT, "name": "Otro", "currency": "PEN", "tax_rate": 0.18,
             "service_rate": 0, "slug": "otro", "timezone": "America/Lima", "opening_hours": {}},
        ],
        dining_tables=[
            {"id": TABLE, "restaurant_id": RESTAURANT, "number": 4, "seats": 4,
             "qr_token": QR, "is_active": True, **PLAN, "shape": "square"},
            {"id": OTHER_TABLE, "restaurant_id": OTHER_RESTAURANT, "number": 1, "seats": 4,
             "qr_token": "00000000-0000-0000-0000-0000000000e9", "is_active": True,
             **PLAN, "shape": "round"},
        ],
        table_sessions=[
            {"id": SESSION, "restaurant_id": RESTAURANT, "table_id": TABLE,
             "opened_at": "2026-11-18T20:00:00+00:00", "closed_at": None, "opened_by": None},
        ],
        menu_categories=[
            {"id": CATEGORY, "restaurant_id": RESTAURANT, "name": "Platos", "sort_order": 1},
        ],
        menu_items=[
            {"id": LOMO, "restaurant_id": RESTAURANT, "category_id": CATEGORY,
             "name": "Lomo saltado", "price": 42.0, "is_available": True, "description": "",
             "ingredients": [], "allergens": ["soya"], "image_url": None, "prep_minutes": 18},
            {"id": CHICHA, "restaurant_id": RESTAURANT, "category_id": None,
             "name": "Chicha morada", "price": 12.0, "is_available": True, "description": "",
             "ingredients": [], "allergens": [], "image_url": None, "prep_minutes": 2},
            {"id": SOLD_OUT, "restaurant_id": RESTAURANT, "category_id": CATEGORY,
             "name": "Trucha", "price": 40.0, "is_available": False, "description": "",
             "ingredients": [], "allergens": ["pescado"], "image_url": None, "prep_minutes": None},
        ],
    )  # fmt: skip


def demo_session() -> dict[str, str]:
    return {"id": SESSION, "table_id": TABLE}
