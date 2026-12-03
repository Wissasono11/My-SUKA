import re
import time
import uuid
from typing import Any
from urllib.parse import urlparse

import jwt

from . import store
from .config import get_settings
from .identity import CampusUser, profile_claims, session_user
from .keys import ALG, load_keys

# Audience dibedakan per tujuan agar token tidak bisa dipakai silang (token confusion):
#   sesi portal  -> aud "mysuka-portal", typ "session"
#   serah-terima -> aud = id layanan, typ "mysuka_sso" atau "mysuka_widget"
#   logout       -> aud = id layanan, typ "mysuka_backchannel_logout"
SESSION_AUDIENCE = "mysuka-portal"
TYP_SESSION = "session"
TYP_HANDOFF = "mysuka_sso"
TYP_WIDGET = "mysuka_widget"
TYP_BACKCHANNEL_LOGOUT = "mysuka_backchannel_logout"


def sign_token(
    user: dict[str, Any], ttl_seconds: int, service: str | None = None, purpose: str = TYP_HANDOFF, sid: str | None = None,
) -> str:
    """service=None: token sesi portal. service diisi: Handoff JWT (`mysuka_sso`) atau widget (`mysuka_widget`)."""
    s = get_settings()
    private, _ = load_keys()
    now = int(time.time())
    payload: dict[str, Any] = {"iss": s.issuer, "iat": now, "exp": now + ttl_seconds, "jti": str(uuid.uuid4())}
    if service is None:
        sid_val = sid or str(uuid.uuid4())
        payload.update(sub=user["id"], aud=SESSION_AUDIENCE, typ=TYP_SESSION, sid=sid_val, user=user)
        store.start_session(sid_val, user, payload["exp"])
    elif purpose == TYP_WIDGET:
        payload.update(
            aud=service,
            sub=user["id"],
            typ=TYP_WIDGET,
            service_id=service,
            profile={"role": user.get("role") or user["primary_role"], "status": user.get("status", "active")},
        )
    else:
        payload.update(
            aud=service,
            sub=user["id"],
            typ=purpose,
            service_id=service,
            profile=profile_claims(user),
        )
        if sid:
            payload["sid"] = sid
    return jwt.encode(payload, private, algorithm=ALG, headers={"kid": s.key_id, "typ": "JWT"})


def sign_logout_token(user_id: str, sid: str, service: str) -> str:
    """Logout token back-channel (Kontrak § 9.4): dikirim server-ke-server ke layanan."""
    s = get_settings()
    private, _ = load_keys()
    now = int(time.time())
    payload = {
        "iss": s.issuer,
        "aud": service,
        "sub": user_id,
        "iat": now,
        "exp": now + 60,
        "jti": str(uuid.uuid4()),
        "typ": TYP_BACKCHANNEL_LOGOUT,
        "sid": sid,
    }
    return jwt.encode(payload, private, algorithm=ALG, headers={"kid": s.key_id, "typ": "JWT"})


def decode_session_with_state(token: str, *, slide: bool = False) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    """Verifikasi token sesi portal. Mengembalikan `(payload, None)` jika aktif, atau `(None, expired_state)` jika baru kedaluwarsa."""
    s = get_settings()
    _, jwk = load_keys()
    try:
        public = jwt.PyJWK(jwk).key
        payload = jwt.decode(
            token,
            public,
            algorithms=[ALG],
            issuer=s.issuer,
            audience=SESSION_AUDIENCE,
            leeway=s.clock_skew_seconds,
            options={"require": ["exp", "iat", "iss", "aud", "sub", "jti"]},
        )
    except jwt.PyJWTError:
        return None, None
    sid = payload.get("sid")
    if payload.get("typ") != TYP_SESSION or not isinstance(sid, str) or not sid:
        return None, None
    state = store.get_session_state(sid, slide=slide)
    if state is None:
        return None, None
    if state.get("expired"):
        return None, state
    user = payload.get("user")
    if not isinstance(user, dict) or not isinstance(user.get("id"), str) or not isinstance(user.get("email"), str):
        return None, None
    payload["idle_expires_at"] = int(state["idle_exp"])
    payload["abs_expires_at"] = int(state["abs_exp"])
    return payload, None


def decode_session(token: str, *, slide: bool = False) -> dict[str, Any] | None:
    """Verifikasi penuh token sesi portal: RS256, iss, aud, exp, typ, sid, dan allowlist server (non-sliding secara bawaan)."""
    payload, _ = decode_session_with_state(token, slide=slide)
    return payload


def verify_token(token: str, *, slide: bool = False) -> dict[str, Any] | None:
    """Pengguna dari token sesi yang sah, atau None."""
    payload = decode_session(token, slide=slide)
    return payload["user"] if payload else None


_CTRL = re.compile(r"[\x00-\x1f\x7f\u2028\u2029\u202a-\u202e\u2066-\u2069]")


def clean_name(name: str, fallback: str) -> str:
    """Nama dari IdP adalah masukan tak tepercaya: buang karakter kontrol/bidi dan batasi panjang."""
    out = _CTRL.sub("", name or "").strip()[:120]
    return out or _CTRL.sub("", fallback)[:120]


def safe_picture(url: str | None) -> str | None:
    """Foto profil hanya dari host Google."""
    if not url or len(url) > 512:
        return None
    u = urlparse(url)
    host = (u.hostname or "").lower()
    if u.scheme != "https" or u.username or u.password or not (host == "googleusercontent.com" or host.endswith(".googleusercontent.com")):
        return None
    return url


def derive_user(email: str, name: str, picture_url: str | None = None) -> dict[str, Any]:
    """Adaptor pengembangan lokal tanpa Identity Directory; membangkitkan UUID deterministik dari email."""
    s = get_settings()
    name = clean_name(name, email.split("@")[0])
    local, _, domain = email.lower().partition("@")
    if email.lower() in s.admin_emails:
        role = "ADMIN"
    elif domain in s.student_domains:
        role = "MAHASISWA"
    else:
        role = "DOSEN"
    uid = str(uuid.uuid5(uuid.NAMESPACE_DNS, email.lower()))
    photo = picture_url if safe_picture(picture_url) else None
    cu = CampusUser(
        id=uid,
        email=email,
        name=name,
        role=role,
        nim_nip=local,
        status="active",
        photo_url=photo,
    )
    user = session_user(cu)
    if photo:
        user["picture_url"] = photo
    return user
