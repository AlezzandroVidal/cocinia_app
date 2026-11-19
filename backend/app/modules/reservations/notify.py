from datetime import datetime

from app.core.config import Settings
from app.integrations.email import reservation_email, send_email
from app.modules.reservations.tokens import issue_cancel_token

DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]


def human_date(moment: datetime) -> str:
    return f"{DAYS[moment.weekday()]} {moment.day:02d}/{moment.month:02d} a las {moment:%H:%M}"


async def send_confirmation(
    settings: Settings,
    reservation: dict,
    restaurant_id: str,
    restaurant: str,
    local_start: datetime,
) -> bool:
    expires = datetime.fromisoformat(str(reservation["ends_at"]))
    token = issue_cancel_token(str(reservation["id"]), restaurant_id, expires, settings)
    cancel_url = f"{settings.public_app_url}/reservas/cancelar?token={token}"
    email = reservation_email(
        reservation["email"],
        reservation["guest_name"],
        restaurant,
        human_date(local_start),
        reservation["party_size"],
        reservation["area"],
        cancel_url,
    )
    return await send_email(settings, email)
