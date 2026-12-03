import logging
import uuid
from typing import Any

import httpx

from .config import Settings
from .identity import CampusUser, session_user

log = logging.getLogger("mysuka.identity_client")


class IdentityUnavailable(Exception):
    pass


class UserNotRegistered(Exception):
    pass


class UserNotActive(Exception):
    pass


class InvalidCredentials(Exception):
    pass


def _map_directory_user(data: dict[str, Any]) -> dict[str, Any]:
    uid = str(uuid.UUID(str(data["id"])))
    photo = data.get("photo_url")
    photo_url = photo if isinstance(photo, str) and photo.startswith("https://") and len(photo) <= 2048 else None
    cu = CampusUser(
        id=uid,
        email=data["email"],
        name=data["name"],
        role=data["role"],
        nim_nip=data.get("nim_nip"),
        faculty=data.get("faculty") or "",
        department=data.get("department") or "",
        status=str(data.get("status", "active")).lower(),
        photo_url=photo_url,
    )
    user = session_user(cu)
    if photo_url:
        user["picture_url"] = photo_url
    return user


async def resolve_user(s: Settings, client: httpx.AsyncClient, email: str) -> dict[str, Any]:
    if not s.identity_api_url or not s.identity_api_key:
        raise IdentityUnavailable
    try:
        r = await client.post(
            f"{s.identity_api_url}/internal/v1/identity/resolve",
            json={"email": email.lower()},
            headers={"Authorization": f"Bearer {s.identity_api_key}", "Accept": "application/json"},
            timeout=httpx.Timeout(3.0, connect=1.0),
        )
    except httpx.HTTPError as e:
        log.error("identity API transport failure: %s", type(e).__name__)
        raise IdentityUnavailable from e
    if r.status_code == 404:
        raise UserNotRegistered
    if r.status_code == 403:
        raise UserNotActive
    if r.status_code != 200:
        log.error("identity API returned status %s", r.status_code)
        raise IdentityUnavailable
    try:
        return _map_directory_user(r.json()["user"])
    except (KeyError, TypeError, ValueError):
        log.error("identity API response schema invalid")
        raise IdentityUnavailable


async def authenticate_user(s: Settings, client: httpx.AsyncClient, identifier: str, password: str) -> dict[str, Any]:
    """Autentikasi password melalui Identity Directory; kredensial tidak pernah disimpan di Portal API."""
    if not s.identity_api_url or not s.identity_api_key:
        raise IdentityUnavailable
    try:
        response = await client.post(
            f"{s.identity_api_url}/internal/v1/identity/authenticate",
            json={"identifier": identifier, "password": password},
            headers={"Authorization": f"Bearer {s.identity_api_key}", "Accept": "application/json"},
            timeout=httpx.Timeout(5.0, connect=1.0),
        )
    except httpx.HTTPError as exc:
        log.error("identity password API transport failure: %s", type(exc).__name__)
        raise IdentityUnavailable from exc
    if response.status_code == 401:
        raise InvalidCredentials
    if response.status_code == 403:
        raise UserNotActive
    if response.status_code != 200:
        log.error("identity password API returned status %s", response.status_code)
        raise IdentityUnavailable
    try:
        return _map_directory_user(response.json()["user"])
    except (KeyError, TypeError, ValueError):
        log.error("identity password API response schema invalid")
        raise IdentityUnavailable


async def get_user_by_id(s: Settings, client: httpx.AsyncClient, user_id: str) -> dict[str, Any]:
    """Ambil profil dan verifikasi status aktif terkini berdasarkan UUID users.id."""
    if not s.identity_api_url or not s.identity_api_key:
        raise IdentityUnavailable
    try:
        uid = str(uuid.UUID(user_id))
        r = await client.get(
            f"{s.identity_api_url}/internal/v1/identity/users/{uid}",
            headers={"Authorization": f"Bearer {s.identity_api_key}", "Accept": "application/json"},
            timeout=httpx.Timeout(3.0, connect=1.0),
        )
    except ValueError as exc:
        raise UserNotRegistered from exc
    except httpx.HTTPError as exc:
        log.error("identity lookup API transport failure: %s", type(exc).__name__)
        raise IdentityUnavailable from exc
    if r.status_code == 404:
        raise UserNotRegistered
    if r.status_code == 403:
        raise UserNotActive
    if r.status_code != 200:
        log.error("identity lookup API returned status %s", r.status_code)
        raise IdentityUnavailable
    try:
        return _map_directory_user(r.json()["user"])
    except (KeyError, TypeError, ValueError):
        log.error("identity lookup API response schema invalid")
        raise IdentityUnavailable
