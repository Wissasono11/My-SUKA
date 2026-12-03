import uuid

import httpx
import jwt
import pytest
from starlette.testclient import TestClient

from app import store
from app.deps import http_client
from app.keys import load_keys
from app.main import app
from tests.conftest import decode_unverified, launch_with_pkce, pkce_pair, secret_of


def exchange(client, code, service="sukaketemu", secret=None, verifier="v" * 64, redirect_uri=None, grant_type="authorization_code"):
    return client.post(
        "/api/sso/exchange",
        json={
            "grant_type": grant_type,
            "code": code,
            "client_id": service,
            "client_secret": secret or secret_of(service),
            "redirect_uri": redirect_uri or f"https://mysuka.test/{service}/sso-callback",
            "code_verifier": verifier,
        },
    )


def test_kode_ditukar_jadi_jwt_v1_1_beraudience_layanan(client, session_cookie, user):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie)
    r = exchange(client, code, verifier=verifier, redirect_uri=cb)
    assert r.status_code == 200 and r.headers["cache-control"] == "no-store"
    body = r.json()
    payload, header = decode_unverified(body["access_token"])
    assert body["token_type"] == "Bearer" and body["expires_in"] == 60
    assert payload["aud"] == "sukaketemu" and payload["typ"] == "mysuka_sso" and payload["service_id"] == "sukaketemu"
    assert uuid.UUID(payload["sub"]) == uuid.UUID(user["id"])
    assert payload["exp"] - payload["iat"] == 60 and uuid.UUID(payload["jti"])
    assert payload["profile"]["status"] == "active" and payload["profile"]["email"] == user["email"]
    assert header["alg"] == "RS256" and header["typ"] == "JWT"
    _, jwk = load_keys()
    jwt.decode(body["access_token"], jwt.PyJWK(jwk).key, algorithms=["RS256"], audience="sukaketemu", issuer="https://mysuka.test")


def test_kode_hanya_berlaku_sekali(client, session_cookie):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie)
    assert exchange(client, code, verifier=verifier, redirect_uri=cb).status_code == 200
    r = exchange(client, code, verifier=verifier, redirect_uri=cb)
    assert r.status_code == 400 and r.json()["error"] == "invalid_grant" and "error_description" in r.json()


def test_kode_kedaluwarsa_tepat_setelah_30_detik(client, session_cookie, monkeypatch):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie)
    real = store._now()
    monkeypatch.setattr(store, "_now", lambda: real + 31)
    r = exchange(client, code, verifier=verifier, redirect_uri=cb)
    assert r.status_code == 400 and r.json()["error"] == "invalid_grant"


def test_kode_terikat_ke_layanan_dan_redirect_uri_serta_terbakar_bila_disalahgunakan(client, session_cookie):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie, "sukaketemu")
    assert exchange(client, code, "campusfix", verifier=verifier).status_code == 400
    assert exchange(client, code, "sukaketemu", verifier=verifier, redirect_uri=cb).status_code == 400  # terbakar

    code2, verifier2, _, _, _ = launch_with_pkce(client, session_cookie, "sukaketemu")
    r = exchange(client, code2, "sukaketemu", verifier=verifier2, redirect_uri="https://mysuka.test/campusfix/sso-callback")
    assert r.status_code == 400 and r.json()["error"] == "invalid_grant"


def test_exchange_menolak_grant_type_client_id_dan_secret_salah_serta_missing_400(client, session_cookie):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie)
    assert exchange(client, code, verifier=verifier, redirect_uri=cb, grant_type="client_credentials").status_code == 400
    assert exchange(client, code, secret="x" * 40, verifier=verifier, redirect_uri=cb).status_code == 401
    assert exchange(client, code, "nope", verifier=verifier).status_code == 404
    assert exchange(client, code, verifier=verifier, redirect_uri=cb).status_code == 200

    missing = client.post("/api/sso/exchange", json={"client_id": "sukaketemu"})
    assert missing.status_code == 400 and missing.json()["error"] == "invalid_request" and "error_description" in missing.json()


def test_tebakan_rahasia_dibatasi(client, session_cookie):
    codes = [exchange(client, "c" * 30, secret="x" * 40).status_code for _ in range(12)]
    assert codes[:10] == [401] * 10 and codes[10:] == [429, 429]


def test_pkce_wajib_cocok_pada_exchange(client, session_cookie):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie)
    assert exchange(client, code, verifier="w" * 64, redirect_uri=cb).status_code == 400
    code2, verifier2, _, cb2, _ = launch_with_pkce(client, session_cookie)
    assert exchange(client, code2, verifier=verifier2, redirect_uri=cb2).status_code == 200


def test_challenge_tidak_valid_ditolak(client, session_cookie):
    client.cookies.update(session_cookie)
    assert client.get("/api/sso/launch", params={"app": "paas", "state": "state-12345678901234", "code_challenge": "pendek", "code_challenge_method": "S256"}).status_code == 400
    assert client.get("/api/sso/launch", params={"app": "paas", "state": "state-12345678901234", "code_challenge": "a" * 43, "code_challenge_method": "plain"}).status_code == 400
    assert client.get("/api/sso/launch", params={"app": "paas", "state": "short", "code_challenge": "a" * 43, "code_challenge_method": "S256"}).status_code == 400


def test_token_serah_terima_tidak_bisa_jadi_cookie_sesi(client, session_cookie):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie)
    token = exchange(client, code, verifier=verifier, redirect_uri=cb).json()["access_token"]
    client.cookies.clear()
    client.cookies.set("mysuka_session", token)
    assert client.get("/api/widget/summary").status_code == 401
    assert client.get("/api/sso/session").status_code == 401


def test_token_sesi_tidak_diterima_untuk_audience_layanan(user):
    from app.tokens import sign_token
    payload, _ = decode_unverified(sign_token(user, 60))
    assert payload["aud"] == "mysuka-portal" and payload["typ"] == "session" and uuid.UUID(payload["sid"])


def test_token_widget_hanya_role_dan_status(user):
    from app.tokens import TYP_WIDGET, sign_token
    payload, _ = decode_unverified(sign_token(user, 60, service="sukaketemu", purpose=TYP_WIDGET))
    assert payload["typ"] == "mysuka_widget" and payload["service_id"] == "sukaketemu"
    assert set(payload["profile"]) == {"role", "status"}


def test_sid_sama_di_sesi_dan_sub_uuid_konsisten_antar_layanan(client, session_cookie):
    c1, v1, _, cb1, _ = launch_with_pkce(client, session_cookie, "sukaketemu")
    p1 = decode_unverified(exchange(client, c1, "sukaketemu", verifier=v1, redirect_uri=cb1).json()["access_token"])[0]
    c2, v2, _, cb2, _ = launch_with_pkce(client, session_cookie, "siska")
    p2 = decode_unverified(exchange(client, c2, "siska", verifier=v2, redirect_uri=cb2).json()["access_token"])[0]
    assert p1["sub"] == p2["sub"] and uuid.UUID(p1["sub"])
    assert p1["sid"] == p2["sid"]


def test_logout_mencabut_sesi_di_server_walau_cookie_dicuri(client, session_cookie):
    client.cookies.update(session_cookie)
    assert client.get("/api/sso/session").status_code == 200
    assert client.post("/api/sso/logout", headers={"origin": "https://mysuka.test"}).status_code == 303
    client.cookies.update(session_cookie)
    assert client.get("/api/sso/session").status_code == 401
    assert client.get("/api/widget/summary").status_code == 401
    _, ch = pkce_pair()
    assert client.get("/api/sso/launch", params={"app": "sukaketemu", "state": "state-12345678901234", "code_challenge": ch, "code_challenge_method": "S256"}).headers["location"].startswith("https://mysuka.test/login")


def test_logout_mengirim_back_channel_logout_token_hanya_ke_layanan_aktif_dan_retry(session_cookie, monkeypatch):
    attempts = []

    def handler(request: httpx.Request) -> httpx.Response:
        attempts.append(request)
        if len(attempts) == 1:
            return httpx.Response(503)  # retry pada 5xx
        return httpx.Response(200)

    monkeypatch.setenv("SUKAKETEMU_BACKCHANNEL_LOGOUT_URL", "https://sukaketemu.upstream/sukaketemu/api/backchannel-logout")
    monkeypatch.setenv("CAMPUSFIX_BACKCHANNEL_LOGOUT_URL", "https://campusfix.upstream/campusfix/api/backchannel-logout")
    mock = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    app.dependency_overrides[http_client] = lambda: mock
    with TestClient(app, base_url="https://mysuka.test", follow_redirects=False) as c:
        code, verifier, _, cb, _ = launch_with_pkce(c, session_cookie, "sukaketemu")
        assert exchange(c, code, "sukaketemu", verifier=verifier, redirect_uri=cb).status_code == 200
        assert c.post("/api/sso/logout", headers={"origin": "https://mysuka.test"}).status_code == 303
    assert len(attempts) == 2
    assert all(str(req.url).startswith("https://sukaketemu.upstream") for req in attempts)
    body = attempts[0].content.decode()
    import json
    token = json.loads(body)["logout_token"]
    payload, header = decode_unverified(token)
    assert header["typ"] == "JWT" and payload["typ"] == "mysuka_backchannel_logout"
    assert payload["aud"] == "sukaketemu" and uuid.UUID(payload["sub"]) and payload["exp"] - payload["iat"] == 60
    _, jwk = load_keys()
    jwt.decode(token, jwt.PyJWK(jwk).key, algorithms=["RS256"], audience="sukaketemu", issuer="https://mysuka.test")


def test_jwks_memuat_kunci_lama_saat_rotasi_dan_menolak_kunci_privat(client, monkeypatch):
    import json
    from app.keys import load_jwks
    retired = {"kty": "RSA", "kid": "mysuka-superapp-key-2026-v0", "n": "abc", "e": "AQAB"}
    monkeypatch.setenv("SSO_RETIRED_JWKS", json.dumps([retired]))
    kids = [k["kid"] for k in client.get("/.well-known/jwks.json").json()["keys"]]
    assert kids == ["mysuka-superapp-key-2026-v1", "mysuka-superapp-key-2026-v0"]
    monkeypatch.setenv("SSO_RETIRED_JWKS", json.dumps([{**retired, "d": "rahasia"}]))
    with pytest.raises(RuntimeError, match="PRIVAT"):
        load_jwks()


def test_header_keamanan_api(client):
    r = client.get("/api/widget/summary")
    assert r.headers["x-content-type-options"] == "nosniff" and r.headers["referrer-policy"] == "no-referrer"
    assert r.headers["cache-control"] == "no-store"


def test_validate_startup_produksi_dan_keunikan_secret(monkeypatch):
    from app.config import get_settings, validate_startup
    monkeypatch.setenv("ENV", "production")
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "x" * 64)
    monkeypatch.setenv("SISKA_PUBLIC_ORIGIN", "http://siska.mysuka.test")
    with pytest.raises(RuntimeError, match="PUBLIC_ORIGIN"):
        validate_startup(get_settings(), ["siska"])
    monkeypatch.setenv("SISKA_PUBLIC_ORIGIN", "https://siska.mysuka.test/siska")
    with pytest.raises(RuntimeError, match="PUBLIC_ORIGIN"):
        validate_startup(get_settings(), ["siska"])
    monkeypatch.setenv("SISKA_PUBLIC_ORIGIN", "https://siska.mysuka.test")
    monkeypatch.delenv("SSO_CLIENT_SECRET_SISKA")
    assert any("SSO_CLIENT_SECRET_SISKA" in w for w in validate_startup(get_settings(), ["siska"]))
    monkeypatch.setenv("SISKA_BACKCHANNEL_LOGOUT_URL", "http://x/y")
    with pytest.raises(RuntimeError, match="https"):
        validate_startup(get_settings(), ["siska"])

    monkeypatch.setenv("ENV", "development")
    shared = "shared-secret-value-at-least-32-chars"
    monkeypatch.setenv("SSO_CLIENT_SECRET_SISKA", shared)
    monkeypatch.setenv("SSO_CLIENT_SECRET_CAMPUSFIX", shared)
    with pytest.raises(RuntimeError, match="sama antar-layanan"):
        validate_startup(get_settings(), ["siska", "campusfix"])
