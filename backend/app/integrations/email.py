import html
from dataclasses import dataclass

import httpx

from app.core.config import Settings
from app.core.logging import logger

RESEND_URL = "https://api.resend.com/emails"


@dataclass(frozen=True)
class Email:
    to: str
    subject: str
    html: str


async def send_email(
    settings: Settings, email: Email, client: httpx.AsyncClient | None = None
) -> bool:
    if settings.email_provider != "resend" or not settings.resend_api_key:
        logger.info("email", extra={"fields": {"to": email.to, "subject": email.subject}})
        return False
    payload = {
        "from": settings.email_from,
        "to": [email.to],
        "subject": email.subject,
        "html": email.html,
    }
    headers = {"Authorization": f"Bearer {settings.resend_api_key}"}
    owned = client is None
    client = client or httpx.AsyncClient(timeout=10)
    try:
        response = await client.post(RESEND_URL, json=payload, headers=headers)
        return response.is_success
    except httpx.HTTPError:
        return False
    finally:
        if owned:
            await client.aclose()


AREA_LABEL = {"indoor": "salón", "terrace": "terraza"}


def reservation_email(
    to: str, guest: str, restaurant: str, when: str, party: int, area: str, cancel_url: str
) -> Email:
    guest, restaurant = html.escape(guest), html.escape(restaurant)
    body = f"""
    <div style="font-family:sans-serif;max-width:480px;margin:auto;color:#1c1714">
      <h2 style="color:#b81f0a">¡Tu reserva está confirmada!</h2>
      <p>Hola {guest}, te esperamos en <b>{restaurant}</b>.</p>
      <p><b>{html.escape(when)}</b> · {party} personas · {AREA_LABEL.get(area, area)}</p>
      <p>Guardamos la mesa 15 minutos. Si no puedes venir, cancela aquí:</p>
      <p><a href="{html.escape(cancel_url)}" style="color:#b81f0a">Cancelar mi reserva</a></p>
    </div>"""
    return Email(to=to, subject=f"Reserva confirmada en {restaurant}", html=body)
