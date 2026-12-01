import logging
from typing import Any
import httpx
from .config import Settings
from .identity import CampusUser, session_user
log=logging.getLogger("mysuka.identity_client")
class IdentityUnavailable(Exception): pass
class UserNotRegistered(Exception): pass
class UserNotActive(Exception): pass
class InvalidCredentials(Exception): pass
async def resolve_user(s: Settings, client: httpx.AsyncClient, email: str) -> dict[str,Any]:
 if not s.identity_api_url or not s.identity_api_key: raise IdentityUnavailable
 try:
  r=await client.post(f"{s.identity_api_url}/internal/v1/identity/resolve",json={"email":email.lower()},headers={"Authorization":f"Bearer {s.identity_api_key}","Accept":"application/json"},timeout=httpx.Timeout(3.0,connect=1.0))
 except httpx.HTTPError as e:
  log.error("identity API transport failure: %s",type(e).__name__); raise IdentityUnavailable from e
 if r.status_code==404: raise UserNotRegistered
 if r.status_code==403: raise UserNotActive
 if r.status_code!=200: log.error("identity API returned status %s",r.status_code); raise IdentityUnavailable
 try:
  d=r.json()["user"]; cu=CampusUser(campus_id=str(d["id"]),email=d["email"],name=d["name"],role=d["role"],nim=d["nim_nip"] if d["role"]=="MAHASISWA" else None,nip=d["nim_nip"] if d["role"]!="MAHASISWA" else None,faculty=d["faculty"],department=d["department"])
  user=session_user(cu); photo=d.get("photo_url")
  if isinstance(photo,str) and photo.startswith("https://") and len(photo)<=2048: user["picture_url"]=photo
  return user
 except (KeyError,TypeError,ValueError): log.error("identity API response schema invalid"); raise IdentityUnavailable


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
    if response.status_code != 200:
        log.error("identity password API returned status %s", response.status_code)
        raise IdentityUnavailable
    try:
        data = response.json()["user"]
        campus_user = CampusUser(
            campus_id=str(data["id"]), email=data["email"], name=data["name"],
            role=data["role"],
            nim=data["nim_nip"] if data["role"] == "MAHASISWA" else None,
            nip=data["nim_nip"] if data["role"] != "MAHASISWA" else None,
            faculty=data["faculty"], department=data["department"],
        )
        user = session_user(campus_user)
        photo = data.get("photo_url")
        if isinstance(photo, str) and photo.startswith("https://") and len(photo) <= 2048:
            user["picture_url"] = photo
        return user
    except (KeyError, TypeError, ValueError):
        log.error("identity password API response schema invalid")
        raise IdentityUnavailable
