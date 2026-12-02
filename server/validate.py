"""Small input helpers shared by the routes."""
import re

from fastapi import Request

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


async def json_body(request: Request):
    """Read a JSON object body; anything else is treated as empty."""
    try:
        data = await request.json()
    except Exception:
        return {}
    return data if isinstance(data, dict) else {}


def text(value):
    return value.strip() if isinstance(value, str) else ""


def clean_email(value):
    return text(value).lower()


def is_email(value):
    return bool(EMAIL_RE.match(value))
