import html
from dataclasses import dataclass
from pathlib import Path
from string import Template

from app.integrations.email import Email

# Los correos no leen CSS externo: la plantilla lleva los colores de la marca en línea
TEMPLATE = Template((Path(__file__).parent / "templates" / "reservation.html").read_text())
AREA_LABEL = {"indoor": "Salón", "terrace": "Terraza"}


@dataclass(frozen=True)
class Booking:
    to: str
    guest: str
    restaurant: str
    when: str
    party: int
    area: str
    cancel_url: str
    app_url: str


def reservation_email(b: Booking) -> Email:
    values = {
        "guest": b.guest,
        "restaurant": b.restaurant,
        "when": b.when,
        "people": f"{b.party} {'persona' if b.party == 1 else 'personas'}",
        "area": AREA_LABEL.get(b.area, b.area),
        "cancel_url": b.cancel_url,
        "app_url": b.app_url.rstrip("/"),
    }
    body = TEMPLATE.substitute({k: html.escape(v) for k, v in values.items()})
    return Email(to=b.to, subject=f"Reserva confirmada en {b.restaurant} 🔥", html=body)
