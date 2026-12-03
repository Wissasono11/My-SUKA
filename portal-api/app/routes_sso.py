import asyncio
import hashlib
import json
import logging
import re
from typing import Any
from urllib.parse import quote, urlencode

import httpx
import jwt
from fastapi import APIRouter, BackgroundTasks, Depends, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse, PlainTextResponse, RedirectResponse, Response
from pydantic import BaseModel, Field

from . import audit, captcha, google, store
from .config import Settings, backchannel_logout_url, client_secrets
from .deps import http_client, settings_dep
from .identity_client import (
    IdentityUnavailable,
    InvalidCredentials,
    UserNotActive,
    UserNotRegistered,
    authenticate_user,
    get_user_by_id,
    resolve_user,
)
from .security import client_ip, is_same_origin, rate_limit, rate_limited, safe_return_to
from .services import SERVICES, Service, callback_url_for, get_service, is_service_enabled, start_url_for
from .tokens import decode_session, decode_session_with_state, derive_user, sign_logout_token, sign_token

log = logging.getLogger("mysuka.sso")
router = APIRouter(prefix="/api/sso")
NO_STORE = {"Cache-Control": "no-store"}
_DUMMY_SECRET = "dummy-constant-time-client-secret-padding-32"


def oauth_error(
    error: str,
    description: str,
    status: int,
    extra_headers: dict[str, str] | None = None,
) -> JSONResponse:
    return JSONResponse(
        {"error": error, "error_description": description},
        status_code=status,
        headers={**NO_STORE, "Pragma": "no-cache", **(extra_headers or {})},
    )


def _set_session(resp: Response, s: Settings, user: dict) -> None:
    resp.set_cookie(
        s.session_cookie, sign_token(user, s.session_ttl), max_age=s.session_ttl,
        httponly=True, secure=s.production, samesite="lax", path="/",
    )


def _redirect(url: str, status: int = 307) -> RedirectResponse:
    return RedirectResponse(url, status_code=status, headers=NO_STORE)


class PasswordLoginRequest(BaseModel):
    identifier: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=256)
    captcha_id: str = Field(min_length=16, max_length=128)
    captcha_answer: str = Field(min_length=1, max_length=16)


@router.get("/captcha")
async def get_captcha(request: Request):
    """Terbitkan gambar Distorted Text CAPTCHA (#bd9aa3) dengan masa berlaku 180 detik."""
    ip = client_ip(request)
    ok, retry = rate_limit(f"captcha:{ip}", 30, 60)
    if not ok:
        audit.event("rate_limited", reason="captcha", ip=audit.mask_ip(ip))
        return oauth_error(
            "rate_limited",
            "Too many CAPTCHA requests.",
            429,
            {"Retry-After": str(max(1, retry))},
        )
    try:
        challenge = captcha.create_captcha(captcha.CAPTCHA_TTL_SECONDS)
    except store.StoreUnavailable:
        return oauth_error("unavailable", "CAPTCHA store is temporarily unavailable.", 503)
    return JSONResponse(challenge, headers={**NO_STORE, "Pragma": "no-cache"})


@router.get("/captcha/audio")
async def get_captcha_audio(captcha_id: str, request: Request):
    """Putar suara ejaan CAPTCHA (WAV 16 kHz mono) tanpa menghanguskan tantangan aktif."""
    ip = client_ip(request)
    ok, retry = rate_limit(f"captcha-audio:{ip}", 30, 60)
    if not ok:
        audit.event("rate_limited", reason="captcha_audio", ip=audit.mask_ip(ip))
        return oauth_error(
            "rate_limited",
            "Too many CAPTCHA audio requests.",
            429,
            {"Retry-After": str(max(1, retry))},
        )
    if not (16 <= len(captcha_id) <= 128):
        return oauth_error("invalid_captcha", "Invalid captcha_id.", 400)
    try:
        wav = captcha.get_captcha_audio(captcha_id)
    except store.StoreUnavailable:
        return oauth_error("unavailable", "CAPTCHA store is temporarily unavailable.", 503)
    if wav is None:
        return oauth_error("invalid_captcha", "CAPTCHA is invalid or expired.", 404)
    return Response(content=wav, media_type="audio/wav", headers={**NO_STORE, "Pragma": "no-cache"})


@router.post("/password")
async def password_login(
    payload: PasswordLoginRequest, request: Request,
    s: Settings = Depends(settings_dep), client: httpx.AsyncClient = Depends(http_client),
):
    """Login password melalui direktori pusat; wajib lolos verifikasi CAPTCHA."""
    ip = client_ip(request)
    if not is_same_origin(request, s.base_url, s.allowed_origins, allow_loopback=not s.production):
        return oauth_error("forbidden", "Cross-origin password login is not permitted.", 403)
    identifier = payload.identifier.strip()
    identifier_key = hashlib.sha256(identifier.lower().encode()).hexdigest()
    ip_ok, ip_retry = rate_limit(f"password-login-ip:{ip}", 10, 60)
    id_ok, id_retry = rate_limit(f"password-login-id:{identifier_key}", 5, 300)
    if not ip_ok or not id_ok:
        audit.event("rate_limited", reason="password_login", ip=audit.mask_ip(ip))
        retry = max(ip_retry if not ip_ok else 0, id_retry if not id_ok else 0)
        return oauth_error(
            "rate_limited",
            "Too many password login attempts.",
            429,
            {"Retry-After": str(max(1, retry))},
        )
    if not captcha.verify_captcha(payload.captcha_id, payload.captcha_answer):
        audit.event("login_denied", reason="captcha_invalid", ip=audit.mask_ip(ip))
        return oauth_error("invalid_captcha", "CAPTCHA is invalid or expired.", 400)
    try:
        user = await authenticate_user(s, client, identifier, payload.password)
    except InvalidCredentials:
        audit.event("login_denied", reason="password_invalid", ip=audit.mask_ip(ip))
        return oauth_error("invalid_credentials", "Invalid identifier or password.", 401)
    except UserNotActive:
        audit.event("login_denied", reason="account_inactive", ip=audit.mask_ip(ip))
        return oauth_error("access_denied", "Account is inactive or not permitted.", 403)
    except IdentityUnavailable:
        audit.event("login_denied", reason="identity_unavailable", ip=audit.mask_ip(ip))
        return oauth_error("identity_unavailable", "Identity directory is temporarily unavailable.", 503)

    user.update({
        "identity_provider": "password",
        "email_verified": False,
        "identity_source": "central_identity_directory",
    })
    response = JSONResponse({"success": True}, headers=NO_STORE)
    try:
        _set_session(response, s, user)
    except store.StoreUnavailable:
        audit.event("login_denied", reason="session_store_unavailable", ip=audit.mask_ip(ip))
        return oauth_error("unavailable", "Session store is temporarily unavailable.", 503)
    audit.event("login_success", user=user["id"], reason="password", ip=audit.mask_ip(ip))
    return response


@router.get("/login")
async def login(request: Request, returnTo: str | None = None, s: Settings = Depends(settings_dep)):
    if not rate_limit(f"login:{client_ip(request)}", 10, 60)[0]:
        audit.event("rate_limited", reason="login", ip=audit.mask_ip(client_ip(request)))
        return _redirect(f"{s.base_url}/login?error=ratelimit")
    target = safe_return_to(returnTo)

    if not s.google_configured and not s.production and s.dev_login:  # hanya pengembangan lokal
        resp = _redirect(f"{s.base_url}{target}")
        user = {
            **derive_user("23106050017@student.uin-suka.ac.id", "Ahmad Zamroni"),
            "faculty": "SAINTEK",
            "department": "Informatika",
            "identity_provider": "development",
            "email_verified": False,
            "identity_source": "development_fixture",
        }
        _set_session(resp, s, user)
        return resp
    if not s.google_configured:
        return _redirect(f"{s.base_url}/login?error=config")

    state, nonce, verifier = google.random_token(), google.random_token(), google.random_token(48)
    resp = _redirect(google.authorize_url(s, state, nonce, google.pkce_challenge(verifier)))
    resp.set_cookie(
        s.oidc_cookie, json.dumps({"state": state, "nonce": nonce, "verifier": verifier, "returnTo": target}),
        max_age=600, httponly=True, secure=s.production, samesite="lax", path=s.oidc_cookie_path,
    )
    return resp


@router.get("/callback")
async def callback(
    request: Request, code: str | None = None, state: str | None = None,
    s: Settings = Depends(settings_dep), client: httpx.AsyncClient = Depends(http_client),
):
    ip = audit.mask_ip(client_ip(request))

    def fail(reason: str) -> RedirectResponse:
        audit.event("login_denied", reason=reason, ip=ip)
        r = _redirect(f"{s.base_url}/login?error={reason}")
        r.delete_cookie(s.oidc_cookie, path=s.oidc_cookie_path, secure=s.production, httponly=True, samesite="lax")
        return r

    if not rate_limit(f"callback:{client_ip(request)}", 20, 60)[0]:
        return fail("ratelimit")
    raw = request.cookies.get(s.oidc_cookie)
    if not raw or not code or not state:
        return fail("invalid")
    try:
        saved = json.loads(raw)
        saved_state, nonce, verifier, return_to = saved["state"], saved["nonce"], saved["verifier"], saved["returnTo"]
    except (ValueError, KeyError, TypeError):
        return fail("invalid")
    if not store.constant_time_equals(str(saved_state), state):
        return fail("state")
    try:
        id_token = await google.exchange_code(s, client, code, verifier)
        claims = await run_in_threadpool(google.verify_id_token, s, id_token, nonce)
    except (google.LoginDenied, httpx.HTTPError, jwt.PyJWTError) as e:
        log.error("callback gagal: %s", type(e).__name__)
        return fail("denied")
    directory_used = bool(s.identity_api_url and s.identity_api_key)
    try:
        if directory_used:
            user = await resolve_user(s, client, claims["email"])
        elif s.production:
            return fail("identity_unavailable")
        else:
            user = derive_user(claims["email"], claims.get("name") or claims["email"], claims.get("picture"))
    except UserNotRegistered:
        return fail("not_registered")
    except UserNotActive:
        return fail("account_inactive")
    except IdentityUnavailable:
        return fail("identity_unavailable")

    user.update({
        "identity_provider": "google",
        "email_verified": claims.get("email_verified") is True,
        "identity_source": "central_identity_directory" if directory_used else "google_profile_fallback",
    })
    resp = _redirect(f"{s.base_url}{safe_return_to(return_to)}")
    try:
        _set_session(resp, s, user)
    except store.StoreUnavailable:
        return fail("unavailable")
    resp.delete_cookie(s.oidc_cookie, path=s.oidc_cookie_path, secure=s.production, httponly=True, samesite="lax")
    audit.event("login_success", user=user["id"], ip=ip)
    return resp


_STATE = re.compile(r"^[A-Za-z0-9._~-]{16,128}$")
_CHALLENGE = re.compile(r"^[A-Za-z0-9_-]{43}$")  # BASE64URL(SHA-256) tanpa padding


@router.get("/launch")
async def launch(
    app: str,
    request: Request,
    state: str | None = None,
    code_challenge: str | None = None,
    code_challenge_method: str | None = None,
    redirect_uri: str | None = None,
    s: Settings = Depends(settings_dep),
    client: httpx.AsyncClient = Depends(http_client),
):
    """Launch SSO Kontrak v1.1.0: Authorization Code + PKCE S256 + state wajib."""
    service = get_service(app)
    if not service or not is_service_enabled(service.id):
        return oauth_error("unknown_service", "Service ID is not registered or enabled.", 404)

    expected_callback = callback_url_for(service, s)
    start_url = start_url_for(service, s)

    if redirect_uri is not None and redirect_uri != expected_callback:
        return oauth_error("invalid_request", "redirect_uri does not match registered callback URL.", 400)

    token = request.cookies.get(s.session_cookie)

    if state is None and code_challenge is None and code_challenge_method is None:
        session = decode_session(token, slide=True) if token else None
        if not session:
            return_path = f"/api/sso/launch?{urlencode({'app': service.id})}"
            return _redirect(f"{s.base_url}/login?returnTo={quote(return_path, safe='')}")
        return RedirectResponse(start_url, status_code=302, headers={**NO_STORE, "Referrer-Policy": "no-referrer"})

    if (
        not state
        or not _STATE.match(state)
        or not code_challenge
        or code_challenge_method != "S256"
        or not _CHALLENGE.match(code_challenge)
    ):
        return oauth_error("invalid_request", "state and PKCE S256 parameters are required and must be valid.", 400)

    session = decode_session(token, slide=True) if token else None
    if not session:
        return_params: dict[str, str] = {
            "app": service.id,
            "state": state,
            "code_challenge": code_challenge,
            "code_challenge_method": code_challenge_method,
        }
        if redirect_uri is not None:
            return_params["redirect_uri"] = redirect_uri
        return_path = f"/api/sso/launch?{urlencode(return_params)}"
        return _redirect(f"{s.base_url}/login?returnTo={quote(return_path, safe='')}")

    user, sid = session["user"], session["sid"]
    ok, retry = rate_limit(f"launch:{user['id']}", 30, 60)
    if not ok:
        return oauth_error("rate_limited", "Too many launch requests.", 429, {"Retry-After": str(retry)})

    fresh_user = user
    if s.identity_api_url and s.identity_api_key:
        try:
            fresh_user = await get_user_by_id(s, client, user["id"])
        except (UserNotActive, UserNotRegistered):
            try:
                store.revoke_session(sid)
            except store.StoreUnavailable:
                pass
            audit.event("launch_denied", service=service.id, user=user["id"], reason="account_inactive")
            accept = request.headers.get("accept", "")
            if "application/json" in accept and "text/html" not in accept:
                resp: Response = oauth_error("access_denied", "Account is inactive or not registered.", 403)
            else:
                resp = _redirect(f"{s.base_url}/login?error=account_inactive")
            resp.delete_cookie(s.session_cookie, path="/", secure=s.production, httponly=True, samesite="lax")
            return resp
        except IdentityUnavailable:
            audit.event("launch_denied", service=service.id, user=user["id"], reason="identity_unavailable")
            return oauth_error("identity_unavailable", "Identity directory is temporarily unavailable.", 503)

    if not client_secrets(service.id):
        log.error("launch ditolak: SSO_CLIENT_SECRET_%s belum dikonfigurasi", service.id.upper())
        audit.event("launch_denied", service=service.id, reason="no_client_secret")
        return oauth_error("server_error", "Service SSO client secret is not configured.", 500)

    try:
        code = store.issue_code(
            {
                "user": fresh_user,
                "sid": sid,
                "service": service.id,
                "redirect_uri": expected_callback,
                "challenge": code_challenge,
            },
            s.code_ttl,
        )
    except store.StoreUnavailable:
        return oauth_error("unavailable", "Session store is temporarily unavailable.", 503, {"Retry-After": "5"})

    audit.event("launch", service=service.id, user=fresh_user["id"], reason="pkce")
    headers = {**NO_STORE, "Referrer-Policy": "no-referrer"}
    target = f"{expected_callback}?{urlencode({'code': code, 'state': state})}"
    return RedirectResponse(target, status_code=302, headers=headers)


def _authenticate_client(
    client_id: str, client_secret: str, ip: str, *, count_failure: bool = True,
) -> tuple[Service | None, JSONResponse | None]:
    service = get_service(client_id)
    enabled = bool(service and is_service_enabled(service.id))
    secrets_ok = client_secrets(service.id) if enabled and service else []
    candidates = secrets_ok or [_DUMMY_SECRET]
    matches = [store.constant_time_equals(client_secret, sec) for sec in candidates]
    if not service or not enabled:
        audit.event("exchange_fail", reason="unknown_service", service=client_id[:40], ip=audit.mask_ip(ip))
        return None, oauth_error("unknown_service", "Service ID is not registered or enabled.", 404)
    if not secrets_ok or not any(matches):
        if count_failure:
            rate_limit(f"exchange-fail:{ip}", 10, 60)
        audit.event("exchange_fail", reason="invalid_client", service=service.id, ip=audit.mask_ip(ip))
        return None, oauth_error("invalid_client", "Client authentication failed.", 401)
    return service, None


class ExchangeRequest(BaseModel):
    grant_type: str = Field(min_length=1, max_length=40)
    client_id: str = Field(min_length=1, max_length=40)
    client_secret: str = Field(min_length=1, max_length=256)
    code: str = Field(min_length=20, max_length=200)
    redirect_uri: str = Field(min_length=1, max_length=512)
    code_verifier: str = Field(min_length=43, max_length=128)


@router.post("/exchange")
async def exchange(body: ExchangeRequest, request: Request, s: Settings = Depends(settings_dep)):
    """Back-channel (server-ke-server): tukar kode sekali pakai dengan Handoff JWT RS256."""
    ip = client_ip(request)
    if rate_limited(f"exchange-fail:{ip}", 10) or not rate_limit(f"exchange:{body.client_id}:{ip}", 120, 60)[0]:
        audit.event("rate_limited", reason="exchange", service=body.client_id[:40], ip=audit.mask_ip(ip))
        return oauth_error("rate_limited", "Too many token exchange requests.", 429)
    if body.grant_type != "authorization_code":
        return oauth_error("invalid_request", "Unsupported grant_type; expected authorization_code.", 400)

    service, err = _authenticate_client(body.client_id, body.client_secret, ip)
    if err or not service:
        return err

    entry = store.consume_code(body.code)
    expected_cb = callback_url_for(service, s)
    if (
        entry is None
        or entry["service"] != service.id
        or entry.get("redirect_uri") != body.redirect_uri
        or body.redirect_uri != expected_cb
    ):
        audit.event("exchange_fail", reason="invalid_grant", service=service.id, ip=audit.mask_ip(ip))
        return oauth_error("invalid_grant", "Authorization code is invalid, expired, or redirect_uri mismatch.", 400)

    if not entry.get("challenge") or not store.constant_time_equals(google.pkce_challenge(body.code_verifier), entry["challenge"]):
        audit.event("exchange_fail", reason="pkce_mismatch", service=service.id, ip=audit.mask_ip(ip))
        return oauth_error("invalid_grant", "PKCE verification failed.", 400)

    if not store.session_alive(entry["sid"]):
        audit.event("exchange_fail", reason="session_ended", service=service.id, ip=audit.mask_ip(ip))
        return oauth_error("invalid_grant", "Central session is no longer active.", 400)

    if entry["user"].get("status", "active") != "active":
        audit.event("exchange_fail", reason="account_inactive", service=service.id, ip=audit.mask_ip(ip))
        return oauth_error("access_denied", "User account is not active.", 403)

    store.record_session_service(entry["sid"], service.id)
    audit.event("exchange_ok", service=service.id, user=entry["user"]["id"])
    access_token = sign_token(entry["user"], s.handoff_ttl, service=service.id, sid=entry["sid"])
    return JSONResponse(
        {"token_type": "Bearer", "access_token": access_token, "expires_in": s.handoff_ttl},
        headers={**NO_STORE, "Pragma": "no-cache"},
    )


async def _notify_backchannel(
    client: httpx.AsyncClient, user_id: str, sid: str, services: list[str] | None = None,
) -> None:
    targets = [
        (sv.id, backchannel_logout_url(sv.id))
        for sv in SERVICES
        if backchannel_logout_url(sv.id) and (not services or sv.id in services)
    ]

    async def one(service_id: str, url: str) -> None:
        token = sign_logout_token(user_id, sid, service_id)
        backoffs = (0.5, 1.5)
        for attempt in range(1, 4):
            try:
                res = await client.post(url, json={"logout_token": token}, timeout=2.0)
                if res.status_code < 400:
                    audit.event("backchannel_logout_ok", service=service_id, count=attempt)
                    return
                reason = f"http_{res.status_code}"
                if res.status_code < 500 or attempt == 3:
                    log.warning("back-channel logout ditolak layanan=%s status=%s attempt=%s", service_id, res.status_code, attempt)
                    audit.event("backchannel_logout_failed", service=service_id, reason=reason, count=attempt)
                    return
            except httpx.HTTPError as exc:
                reason = type(exc).__name__
                if attempt == 3:
                    log.warning("back-channel logout gagal: layanan=%s %s attempt=%s", service_id, reason, attempt)
                    audit.event("backchannel_logout_failed", service=service_id, reason=reason, count=attempt)
                    return
            await asyncio.sleep(backoffs[attempt - 1])

    if targets:
        await asyncio.gather(*(one(service_id, url) for service_id, url in targets))


@router.get("/session")
async def session_status(
    request: Request,
    background: BackgroundTasks,
    s: Settings = Depends(settings_dep),
    client: httpx.AsyncClient = Depends(http_client),
):
    """Periksa status sesi portal tanpa menggeser idle timer."""
    token = request.cookies.get(s.session_cookie)
    payload, expired = decode_session_with_state(token, slide=False) if token else (None, None)
    if expired:
        background.add_task(_notify_backchannel, client, expired["user"]["id"], expired["sid"], expired["services"])
    if not payload:
        return oauth_error("unauthenticated", "Session is inactive or expired.", 401)
    return JSONResponse(
        {
            "active": True,
            "idle_expires_at": payload["idle_expires_at"],
            "abs_expires_at": payload["abs_expires_at"],
            "warn_before_seconds": s.session_warn_seconds,
        },
        headers=NO_STORE,
    )


@router.post("/session/keepalive")
async def session_keepalive(request: Request, s: Settings = Depends(settings_dep)):
    """Perbarui idle timer sesi portal akibat interaksi manusia di portal."""
    if not is_same_origin(request, s.base_url, s.allowed_origins, allow_loopback=not s.production):
        return oauth_error("forbidden", "Cross-origin keepalive is not permitted.", 403)
    token = request.cookies.get(s.session_cookie)
    payload = decode_session(token, slide=False) if token else None
    if not payload:
        return oauth_error("unauthenticated", "Session is inactive or expired.", 401)
    ok, retry = rate_limit(f"keepalive:{payload['user']['id']}", 30, 60)
    if not ok:
        return oauth_error("rate_limited", "Too many keepalive requests.", 429, {"Retry-After": str(retry)})
    slid = decode_session(token, slide=True) if token else None
    if not slid:
        return oauth_error("unauthenticated", "Session is inactive or expired.", 401)
    return JSONResponse(
        {
            "active": True,
            "idle_expires_at": slid["idle_expires_at"],
            "abs_expires_at": slid["abs_expires_at"],
        },
        headers=NO_STORE,
    )


class SessionSyncRequest(BaseModel):
    client_id: str = Field(min_length=1, max_length=40)
    client_secret: str = Field(min_length=1, max_length=256)
    sid: str = Field(min_length=1, max_length=128)
    sub: str = Field(min_length=1, max_length=128)


@router.post("/session/check")
async def session_check(
    body: SessionSyncRequest,
    request: Request,
    background: BackgroundTasks,
    client: httpx.AsyncClient = Depends(http_client),
):
    """Server-ke-server: microapp memeriksa keaktifan sesi pusat tanpa memperpanjang idle timer."""
    ip = client_ip(request)
    if rate_limited(f"exchange-fail:{ip}", 10):
        return oauth_error("rate_limited", "Too many authentication failures.", 429)
    service, err = _authenticate_client(body.client_id, body.client_secret, ip)
    if err or not service:
        return err
    state = store.get_session_state(body.sid, slide=False)
    if state is not None and state.get("expired"):
        background.add_task(_notify_backchannel, client, state["user"]["id"], state["sid"], state["services"])
        return JSONResponse({"active": False}, headers=NO_STORE)
    if state is None or state["user"]["id"] != body.sub:
        return JSONResponse({"active": False}, headers=NO_STORE)
    return JSONResponse(
        {
            "active": True,
            "idle_expires_at": int(state["idle_exp"]),
            "abs_expires_at": int(state["abs_exp"]),
        },
        headers=NO_STORE,
    )


@router.post("/session/activity")
async def session_activity(
    body: SessionSyncRequest,
    request: Request,
    background: BackgroundTasks,
    client: httpx.AsyncClient = Depends(http_client),
):
    """Server-ke-server: microapp melaporkan aktivitas bermakna manusia untuk memperbarui idle timer pusat."""
    ip = client_ip(request)
    if rate_limited(f"exchange-fail:{ip}", 10):
        return oauth_error("rate_limited", "Too many authentication failures.", 429)
    service, err = _authenticate_client(body.client_id, body.client_secret, ip)
    if err or not service:
        return err
    state = store.get_session_state(body.sid, slide=False)
    if state is None:
        return JSONResponse({"active": False}, headers=NO_STORE)
    if state.get("expired"):
        background.add_task(_notify_backchannel, client, state["user"]["id"], state["sid"], state["services"])
        return JSONResponse({"active": False}, headers=NO_STORE)
    if state["user"]["id"] != body.sub:
        return JSONResponse({"active": False}, headers=NO_STORE)
    ok, retry = rate_limit(f"activity:{body.sid}", 60, 60)
    if not ok:
        return oauth_error("rate_limited", "Too many activity reports.", 429, {"Retry-After": str(retry)})
    slid = store.get_session_state(body.sid, slide=True)
    if not slid or slid.get("expired"):
        return JSONResponse({"active": False}, headers=NO_STORE)
    return JSONResponse(
        {
            "active": True,
            "idle_expires_at": int(slid["idle_exp"]),
            "abs_expires_at": int(slid["abs_exp"]),
        },
        headers=NO_STORE,
    )


@router.post("/logout")
async def logout(
    request: Request, background: BackgroundTasks, s: Settings = Depends(settings_dep),
    client: httpx.AsyncClient = Depends(http_client),
):
    """Global logout dari portal: mencabut sid pusat dan mengirim back-channel logout."""
    if not is_same_origin(request, s.base_url, s.allowed_origins, allow_loopback=not s.production):
        log.warning("logout ditolak: origin=%s diharapkan=%s", request.headers.get("origin"), s.base_url)
        return PlainTextResponse(
            "Forbidden: Origin tidak cocok dengan APP_BASE_URL. Buka portal lewat alamat yang sama dengan APP_BASE_URL.",
            status_code=403, headers=NO_STORE,
        )
    token = request.cookies.get(s.session_cookie)
    session = decode_session(token, slide=False) if token else None
    if session:
        services: list[str] = []
        try:
            revoked = store.revoke_session(session["sid"])
            if revoked:
                services = list(revoked.get("services") or [])
        except store.StoreUnavailable:
            audit.event("logout_revoke_failed", user=session["user"]["id"])
        else:
            audit.event("logout", user=session["user"]["id"])
        background.add_task(_notify_backchannel, client, session["user"]["id"], session["sid"], services)
    resp = _redirect(f"{s.base_url}/login", 303)
    resp.delete_cookie(s.session_cookie, path="/", secure=s.production, httponly=True, samesite="lax")
    resp.headers["Clear-Site-Data"] = '"cache", "storage"'
    return resp
