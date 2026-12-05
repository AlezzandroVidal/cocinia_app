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
