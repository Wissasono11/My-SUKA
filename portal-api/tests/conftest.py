import os
from urllib.parse import parse_qs, urlparse

os.environ["ENV"] = "development"  # app.main membaca ENV saat impor

import httpx
import pytest
from fastapi.testclient import TestClient

from app import keys, security, store, widgets
from app.deps import http_client
from app.main import app


@pytest.fixture(autouse=True)
def env(monkeypatch):
    del_keys = [
        "REDIS_URL", "SESSION_IDLE_SECONDS", "SESSION_WARN_SECONDS", "SSO_CLOCK_SKEW_SECONDS",
        "DEV_LOGIN", "ENV", "SSO_PRIVATE_KEY_PEM", "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET",
        "ADMIN_EMAILS", "SESSION_COOKIE_NAME", "TRUST_PROXY", "SSO_RETIRED_JWKS",
        "SISKA_PUBLIC_ORIGIN", "IDENTITY_API_URL", "IDENTITY_API_KEY",
    ]
    for sid in ("sukaketemu", "campusfix", "siska", "archive", "paas", "terassc"):
        del_keys.append(f"{sid.upper()}_BACKCHANNEL_LOGOUT_URL")
        del_keys.append(f"SSO_SERVICE_ENABLED_{sid.upper()}")
        del_keys.append(f"SSO_CLIENT_SECRET_{sid.upper()}_NEXT")
    for k in del_keys:
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("ENV", "development")
    monkeypatch.setenv("APP_BASE_URL", "https://mysuka.test")
    monkeypatch.setenv("SUKAKETEMU_ORIGIN", "https://sukaketemu.upstream")
    monkeypatch.setenv("SISKA_ORIGIN", "https://siska.upstream")
    for sid in ("sukaketemu", "campusfix", "siska", "archive", "paas", "terassc"):
        monkeypatch.setenv(f"SSO_CLIENT_SECRET_{sid.upper()}", f"secret-{sid}-".ljust(40, "x"))
    keys._load.cache_clear()
    store.reset()
    security.reset_rate_limits()
    widgets.reset_widget_cache()
    yield
    app.dependency_overrides.clear()


GOOD_WIDGET = {"status": "success", "data": {
    "summary_title": "Status", "active_count": 2, "count_label": "Laporan Aktif", "badge_label": "1 Kecocokan Baru!",
    "recent_items": [{"id": "r1", "title": "KTM", "subtitle": "Pos Satpam", "updated_at": "2026-11-20T10:15:00Z"}],
    "action_url": "/sukaketemu/dashboard"}}


@pytest.fixture
def calls():
    return []


@pytest.fixture
def client(calls, user):
    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        if request.url.host == "sukaketemu.upstream":
            return httpx.Response(200, json=GOOD_WIDGET)
        if request.url.host == "identity-api" and request.url.path.startswith("/internal/v1/identity/users/"):
            return httpx.Response(200, json={
                "success": True,
                "user": {
                    "id": user["id"],
                    "nim_nip": user["nim_nip"] or None,
                    "email": user["email"],
                    "name": user["name"],
                    "role": user["role"],
                    "faculty": user["faculty"],
                    "department": user["department"],
                    "status": "active",
                    "photo_url": None,
                },
            })
        return httpx.Response(404)

    mock = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    app.dependency_overrides[http_client] = lambda: mock
    with TestClient(app, base_url="https://mysuka.test", follow_redirects=False) as c:
        yield c


@pytest.fixture
def user():
    from app.tokens import derive_user
    return {**derive_user("23106050017@student.uin-suka.ac.id", "Ahmad Zamroni"), "faculty": "SAINTEK", "department": "Informatika"}


def secret_of(service_id: str) -> str:
    return f"secret-{service_id}-".ljust(40, "x")


@pytest.fixture
def session_cookie(user):
    from app.tokens import sign_token
    return {"mysuka_session": sign_token(user, 3600)}


def pkce_pair():
    from app import google
    verifier = google.random_token(48)
    return verifier, google.pkce_challenge(verifier)


def launch_with_pkce(client, session_cookie, service="sukaketemu", state="state-valid-12345678", redirect_uri=None):
    client.cookies.update(session_cookie)
    verifier, challenge = pkce_pair()
    params = {
        "app": service,
        "state": state,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    }
    if redirect_uri is not None:
        params["redirect_uri"] = redirect_uri
    r = client.get("/api/sso/launch", params=params)
    assert r.status_code == 302, r.text
    parsed = urlparse(r.headers["location"])
    qs = parse_qs(parsed.query)
    return qs["code"][0], verifier, qs["state"][0], f"{parsed.scheme}://{parsed.netloc}{parsed.path}", r


def decode_unverified(token):
    import jwt
    return jwt.decode(token, options={"verify_signature": False}), jwt.get_unverified_header(token)
