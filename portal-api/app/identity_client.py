import logging
from typing import Any
import httpx
from .config import Settings
from .identity import CampusUser, session_user
log=logging.getLogger("mysuka.identity_client")
class IdentityUnavailable(Exception): pass
class UserNotRegistered(Exception): pass
class UserNotActive(Exception): pass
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
