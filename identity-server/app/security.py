import hmac
from fastapi import Header, HTTPException
from .config import LOOKUP_API_KEY, ADMIN_API_KEY
def _valid(header, expected):
    return bool(expected and header and header.startswith("Bearer ") and hmac.compare_digest(header[7:].strip().encode(), expected.encode()))
def require_lookup(authorization: str | None = Header(default=None)):
    if not _valid(authorization, LOOKUP_API_KEY): raise HTTPException(401, "unauthorized", headers={"WWW-Authenticate":"Bearer"})
def require_admin(authorization: str | None = Header(default=None)):
    if not _valid(authorization, ADMIN_API_KEY): raise HTTPException(403, "forbidden")
