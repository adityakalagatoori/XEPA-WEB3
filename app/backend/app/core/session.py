"""Signed session tokens. No server memory is needed, so they work when requests reach different instances."""

import base64
import hashlib
import hmac
import os
import secrets

# Set XEPA_SESSION_SECRET when running more than one instance. Otherwise tokens last until a restart.
_SECRET = (os.getenv("XEPA_SESSION_SECRET") or secrets.token_hex(32)).encode()


def _sign(body: str) -> str:
    return hmac.new(_SECRET, body.encode(), hashlib.sha256).hexdigest()


def issue_token(email: str) -> str:
    body = base64.urlsafe_b64encode(email.encode()).decode()
    return f"{body}.{_sign(body)}"


def email_from_token(token: str) -> str | None:
    body, _, signature = token.partition(".")
    if not hmac.compare_digest(_sign(body).encode(), signature.encode()):
        return None
    return base64.urlsafe_b64decode(body).decode()
