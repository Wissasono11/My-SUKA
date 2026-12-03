"""Contoh FastAPI lengkap untuk satu layanan (Kontrak SSO v1.1.0).

Alur: /sso-start -> portal -> /sso-callback -> JIT mapping sub -> sesi lokal (auth_source='mysuka') -> /dashboard.
"""
from __future__ import annotations

import html
import json
import secrets
from urllib.parse import parse_qs

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, RedirectResponse

from mysuka_sso import (
    CentralSessionSync,
    SessionIndex,
    SsoConfig,
    SsoError,
    Verifier,
    exchange_code,
    new_login_transaction,
    safe_next,
    security_headers,
    session_cookie,
    verify_state,
)


def create_app(
    cfg: SsoConfig,
    *,
    verifier: Verifier | None = None,
    sync: CentralSessionSync | None = None,
    sensitive: bool = False,
    post=None,
) -> FastAPI:
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None if cfg.production else "/openapi.json")
    verifier = verifier or Verifier(cfg)
    sync = sync or CentralSessionSync(cfg, post=post)
    sessions: dict[str, dict] = {}
    users_by_sub: dict[str, dict] = {}
    index = SessionIndex()
    base = f"/{cfg.service_id}"
    cookie_name, cookie_kw = session_cookie(cfg, path="/")
    tx_cookie = "__Host-sso_tx" if cfg.production else "sso_tx"

    @app.middleware("http")
    async def headers(request: Request, call_next):
        resp = await call_next(request)
        for k, v in security_headers(sensitive=sensitive, hsts=cfg.production).items():
            resp.headers.setdefault(k, v)
        return resp

    def current(request: Request) -> dict:
        s = sessions.get(request.cookies.get(cookie_name, ""))
        if not s:
            raise HTTPException(401, "unauthenticated")
        return s

    @app.get(f"{base}/sso-start")
    async def sso_start(request: Request, next: str | None = None):
        existing = sessions.get(request.cookies.get(cookie_name, ""))
        if existing and existing.get("auth_source") == "mysuka":
            if sync.check_session(existing["portal_sid"], existing["sub"]):
                return RedirectResponse(f"{base}/dashboard", 302, headers={"Cache-Control": "no-store"})
            sessions.pop(request.cookies.get(cookie_name, ""), None)

        tx = new_login_transaction(cfg)
        return_to = safe_next(next, f"{base}/dashboard")
        if not return_to.startswith(f"{base}/"):
            return_to = f"{base}/dashboard"
        r = RedirectResponse(tx["authorize_url"], 302, headers={"Cache-Control": "no-store"})
        r.set_cookie(
            tx_cookie,
            json.dumps({"state": tx["state"], "verifier": tx["verifier"], "return_to": return_to}),
            max_age=300,
            httponly=True,
            secure=cfg.production,
            samesite="lax",
            path="/",
        )
        return r

    @app.get(f"{base}/sso-callback")
    async def sso_callback(request: Request, code: str | None = None, state: str | None = None):
        raw_tx = request.cookies.get(tx_cookie)
        if not raw_tx or not code or not state:
            return PlainTextResponse("Permintaan tidak valid", status_code=400, headers={"Cache-Control": "no-store"})
        try:
            tx = json.loads(raw_tx)
            expected_state = tx["state"]
            code_verifier = tx["verifier"]
            return_to = safe_next(tx.get("return_to"), f"{base}/dashboard")
        except (ValueError, KeyError, TypeError):
            return PlainTextResponse("Transaksi tidak valid", status_code=400, headers={"Cache-Control": "no-store"})

        if not verify_state(expected_state, state):
            return PlainTextResponse("State tidak cocok", status_code=400, headers={"Cache-Control": "no-store"})

        try:
            raw_jwt = exchange_code(cfg, code, code_verifier, post=post)
            claims = verifier.verify_handoff(raw_jwt)
        except SsoError:
            return PlainTextResponse("Masuk gagal. Mulai lagi dari portal.", status_code=401, headers={"Cache-Control": "no-store"})

        existing_user = users_by_sub.get(claims.sub)
        local_role = existing_user["local_role"] if existing_user else "USER"
        users_by_sub[claims.sub] = {
            "sub": claims.sub,
            "profile": claims.profile,
            "local_role": local_role,
        }

        local_id = secrets.token_urlsafe(32)
        sessions[local_id] = {
            "sub": claims.sub,
            "profile": claims.profile,
            "local_role": local_role,
            "portal_sid": claims.sid,
            "auth_source": "mysuka",
        }
        index.bind(local_id, claims.sid, sub=claims.sub, auth_source="mysuka")
        target = return_to if return_to.startswith(f"{base}/") else f"{base}/dashboard"
        r = RedirectResponse(target, 303, headers={"Cache-Control": "no-store"})
        r.set_cookie(cookie_name, local_id, **cookie_kw)
        r.delete_cookie(tx_cookie, path="/")
        return r

    @app.get(f"{base}/dashboard", response_class=HTMLResponse)
    async def dashboard(request: Request):
        s = current(request)
        if s["auth_source"] == "mysuka":
            if not sync.check_session(s["portal_sid"], s["sub"]):
                sessions.pop(request.cookies.get(cookie_name, ""), None)
                return RedirectResponse(f"{cfg.issuer}/login?error=idle", 302)
            sync.report_activity(s["portal_sid"], s["sub"])
        profile = s["profile"]
        name = html.escape(str(profile.get("name", "")))
        role = html.escape(str(s["local_role"]))
        auth_source = html.escape(str(s["auth_source"]))
        portal_url = html.escape(cfg.issuer)
        return HTMLResponse(
            f'<superapp-navbar active-app="{html.escape(cfg.service_id)}" auth-source="{auth_source}" '
            f'portal-url="{portal_url}" user-name="{name}" user-role="{role}"></superapp-navbar>'
            f'<main><h1>{name}</h1><p>{html.escape(str(profile.get("nim_nip") or ""))}</p></main>',
            headers={"Cache-Control": "no-store"},
        )

    @app.post(f"{base}/api/logout")
    async def local_logout(request: Request):
        sid = request.cookies.get(cookie_name, "")
        s = sessions.get(sid)
        if s and s.get("auth_source") == "local":
            sessions.pop(sid, None)
        r = JSONResponse({"success": True}, headers={"Cache-Control": "no-store"})
        r.delete_cookie(cookie_name, path="/")
        return r

    @app.post(f"{base}/api/backchannel-logout")
    async def backchannel_logout(request: Request):
        raw = await request.body()
        if len(raw) > 8192:
            return JSONResponse({"error": "invalid_request"}, status_code=400, headers={"Cache-Control": "no-store"})
        content_type = request.headers.get("content-type", "").lower()
        logout_token = ""
        if "application/json" in content_type:
            try:
                body = json.loads(raw.decode("utf-8"))
                logout_token = body.get("logout_token", "") if isinstance(body, dict) else ""
            except (ValueError, UnicodeDecodeError):
                logout_token = ""
        else:
            values = parse_qs(raw.decode("ascii", "ignore")).get("logout_token", [])
            if len(values) == 1:
                logout_token = values[0]
        try:
            claims = verifier.verify_logout(logout_token)
        except SsoError:
            return JSONResponse({"error": "invalid_request"}, status_code=400, headers={"Cache-Control": "no-store"})
        index.end_by_portal_sid(claims.sid, lambda i: sessions.pop(i, None))
        if claims.sub:
            index.end_by_sub(claims.sub, lambda i: sessions.pop(i, None))
        return JSONResponse({}, headers={"Cache-Control": "no-store"})

    @app.get(f"{base}/api/widget/summary")
    async def widget(authorization: str | None = Header(default=None)):
        if not authorization or not authorization.lower().startswith("bearer "):
            raise HTTPException(401, "unauthenticated")
        try:
            verifier.verify_widget(authorization[7:].strip())
        except SsoError:
            raise HTTPException(401, "unauthenticated") from None
        return {
            "status": "success",
            "data": {
                "summary_title": "Status",
                "active_count": 0,
                "count_label": "Laporan Aktif",
                "recent_items": [],
                "action_url": f"{base}/dashboard",
            },
        }

    @app.get(f"{base}/me")
    async def me(request: Request):
        s = current(request)
        return {
            "id": s["sub"],
            "role": s["local_role"],
            "auth_source": s["auth_source"],
            "profile": s["profile"],
        }

    return app
