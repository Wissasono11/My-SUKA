import httpx

from tests.conftest import launch_with_pkce, pkce_pair


def test_healthz_dan_jwks_publik(client):
    assert client.get("/healthz").json() == {"status": "ok"}
    r = client.get("/.well-known/jwks.json")
    key = r.json()["keys"][0]
    assert key["kty"] == "RSA" and key["alg"] == "RS256" and "d" not in key and "p" not in key
    assert "max-age=300" in r.headers["cache-control"]


def test_docs_aktif_di_mode_pengembangan(client):
    assert client.get("/api/docs").status_code == 200


def test_login_tanpa_google_dan_tanpa_dev_login_mengarah_ke_config(client):
    r = client.get("/api/sso/login")
    assert r.status_code == 307 and r.headers["location"] == "https://mysuka.test/login?error=config"


def test_login_dev_membuat_cookie_sesi(client, monkeypatch):
    monkeypatch.setenv("DEV_LOGIN", "1")
    r = client.get("/api/sso/login", params={"returnTo": "/layanan"})
    assert r.headers["location"] == "https://mysuka.test/layanan"
    assert "mysuka_session=" in r.headers["set-cookie"] and "HttpOnly" in r.headers["set-cookie"]


def test_login_dev_mati_di_produksi(client, monkeypatch):
    monkeypatch.setenv("DEV_LOGIN", "1")
    monkeypatch.setenv("ENV", "production")
    assert client.get("/api/sso/login").headers["location"].endswith("error=config")


def test_login_google_memakai_pkce_dan_state(client, monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "sec")
    r = client.get("/api/sso/login", params={"returnTo": "https://evil.com"})
    loc = r.headers["location"]
    assert loc.startswith("https://accounts.google.com/") and "code_challenge_method=S256" in loc and "state=" in loc and "nonce=" in loc
    assert "mysuka_oidc=" in r.headers["set-cookie"] and "Path=/api/sso" in r.headers["set-cookie"]


def test_login_dibatasi_10_per_menit_per_ip(client):
    codes = [client.get("/api/sso/login", headers={"x-forwarded-for": "9.9.9.9"}).headers["location"] for _ in range(12)]
    assert codes[9].endswith("error=config") and codes[10].endswith("error=ratelimit")
    assert client.get("/api/sso/login", headers={"x-forwarded-for": "8.8.8.8"}).headers["location"].endswith("error=config")


def test_callback_tanpa_cookie_atau_state_salah_ditolak(client):
    assert client.get("/api/sso/callback", params={"code": "c", "state": "s"}).headers["location"].endswith("error=invalid")
    client.cookies.set("mysuka_oidc", '{"state":"a","nonce":"n","verifier":"v","returnTo":"/"}')
    assert client.get("/api/sso/callback", params={"code": "c", "state": "b"}).headers["location"].endswith("error=state")


def test_launch_tanpa_sesi_ke_login_mempertahankan_parameter_pkce(client):
    r0 = client.get("/api/sso/launch", params={"app": "sukaketemu"})
    assert r0.status_code == 307 and "/login?returnTo=%2Fapi%2Fsso%2Flaunch%3Fapp%3Dsukaketemu" in r0.headers["location"]

    _, challenge = pkce_pair()
    r1 = client.get("/api/sso/launch", params={
        "app": "campusfix",
        "state": "state-12345678901234",
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "redirect_uri": "https://mysuka.test/campusfix/sso-callback",
    })
    assert r1.status_code == 307
    loc = r1.headers["location"]
    assert "state-12345678901234" in loc and challenge in loc and "redirect_uri" in loc


def test_launch_portal_first_tanpa_state_mengarah_ke_sso_start(client, session_cookie):
    client.cookies.update(session_cookie)
    r = client.get("/api/sso/launch", params={"app": "campusfix"})
    assert r.status_code == 302 and r.headers["location"] == "https://mysuka.test/campusfix/sso-start"


def test_launch_layanan_tak_dikenal_atau_nonaktif_404(client, session_cookie, monkeypatch):
    client.cookies.update(session_cookie)
    r = client.get("/api/sso/launch", params={"app": "nope"})
    assert r.status_code == 404 and r.json()["error"] == "unknown_service" and "error_description" in r.json()
    monkeypatch.setenv("SSO_SERVICE_ENABLED_TERASSC", "0")
    assert client.get("/api/sso/launch", params={"app": "terassc"}).status_code == 404


def test_launch_mengirim_kode_dan_state_bukan_jwt(client, session_cookie):
    code, _, state, cb, r = launch_with_pkce(client, session_cookie, "sukaketemu")
    assert r.headers["referrer-policy"] == "no-referrer" and r.headers["cache-control"] == "no-store"
    loc = r.headers["location"]
    assert cb == "https://mysuka.test/sukaketemu/sso-callback"
    assert f"code={code}" in loc and f"state={state}" in loc and "token=" not in loc
    assert "eyJ" not in loc, "JWT tidak boleh ada di URL"


def test_launch_redirect_uri_tidak_cocok_ditolak_400(client, session_cookie):
    client.cookies.update(session_cookie)
    _, challenge = pkce_pair()
    r = client.get("/api/sso/launch", params={
        "app": "sukaketemu",
        "state": "state-12345678901234",
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "redirect_uri": "https://evil.example/cb",
    })
    assert r.status_code == 400 and r.json()["error"] == "invalid_request" and "error_description" in r.json()


def test_launch_tanpa_rahasia_client_ditolak_500(client, session_cookie, monkeypatch):
    monkeypatch.delenv("SSO_CLIENT_SECRET_SUKAKETEMU")
    client.cookies.update(session_cookie)
    _, challenge = pkce_pair()
    r = client.get("/api/sso/launch", params={
        "app": "sukaketemu",
        "state": "state-12345678901234",
        "code_challenge": challenge,
        "code_challenge_method": "S256",
    })
    assert r.status_code == 500 and r.json()["error"] == "server_error"


def test_launch_memakai_origin_publik_terpisah(client, session_cookie, monkeypatch):
    monkeypatch.setenv("SISKA_PUBLIC_ORIGIN", "https://siska.mysuka.test")
    _, _, _, cb, r = launch_with_pkce(client, session_cookie, "siska")
    assert cb == "https://siska.mysuka.test/siska/sso-callback"
    assert "state=" in r.headers["location"]


def test_launch_dibatasi_30_per_menit_per_pengguna(client, session_cookie):
    client.cookies.update(session_cookie)
    _, challenge = pkce_pair()
    params = {"app": "paas", "state": "state-12345678901234", "code_challenge": challenge, "code_challenge_method": "S256"}
    codes = [client.get("/api/sso/launch", params=params).status_code for _ in range(32)]
    assert codes[:30] == [302] * 30 and codes[30:] == [429, 429]


def test_launch_menolak_akun_nonaktif_secara_realtime_dan_mencabut_sesi(client, session_cookie, monkeypatch):
    from app.deps import http_client
    from app.main import app

    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)
    mock = httpx.AsyncClient(transport=httpx.MockTransport(lambda req: httpx.Response(403, json={"detail": "user_not_active"})))
    app.dependency_overrides[http_client] = lambda: mock
    client.cookies.update(session_cookie)
    _, challenge = pkce_pair()
    r = client.get(
        "/api/sso/launch",
        headers={"accept": "application/json"},
        params={"app": "campusfix", "state": "state-12345678901234", "code_challenge": challenge, "code_challenge_method": "S256"},
    )
    assert r.status_code == 403 and r.json()["error"] == "access_denied"
    assert client.get("/api/sso/session").status_code == 401


def test_logout_hanya_post_dengan_origin_sah(client):
    assert client.get("/api/sso/logout").status_code == 405
    assert client.post("/api/sso/logout").status_code == 403
    assert client.post("/api/sso/logout", headers={"origin": "https://evil.example"}).status_code == 403
    r = client.post("/api/sso/logout", headers={"origin": "https://mysuka.test"})
    assert r.status_code == 303 and r.headers["location"] == "https://mysuka.test/login"
    assert "Max-Age=0" in r.headers["set-cookie"]


def test_widget_summary_tanpa_sesi_401(client):
    assert client.get("/api/widget/summary").status_code == 401


def test_widget_summary_agregasi_siska_dikecualikan(client, session_cookie, calls):
    client.cookies.update(session_cookie)
    r = client.get("/api/widget/summary")
    body = r.json()
    assert r.status_code == 200 and body["status"] == "success"
    assert [w["app_id"] for w in body["data"]["widgets"]] == ["sukaketemu"]
    assert all(c.url.host != "siska.upstream" for c in calls)
    assert calls[0].headers["authorization"].startswith("Bearer ")
    assert r.headers["cache-control"] == "private, no-store"


def test_nama_cookie_mengikuti_env_dan_dapat_ditimpa(monkeypatch):
    from app.config import get_settings
    assert get_settings().session_cookie == "mysuka_session"
    monkeypatch.setenv("ENV", "production")
    assert get_settings().session_cookie == "__Host-mysuka_session"
    monkeypatch.setenv("SESSION_COOKIE_NAME", "x_session")
    assert get_settings().session_cookie == "x_session"


def test_logout_dev_menerima_loopback_dan_produksi_menolak(client, monkeypatch):
    lo = {"origin": "http://127.0.0.1:3000"}
    assert client.post("/api/sso/logout", headers=lo).status_code == 303
    monkeypatch.setenv("ENV", "production")
    r = client.post("/api/sso/logout", headers=lo)
    assert r.status_code == 403 and "APP_BASE_URL" in r.text
    monkeypatch.setenv("ALLOWED_ORIGINS", "http://127.0.0.1:3000")
    assert client.post("/api/sso/logout", headers=lo).status_code == 303


def test_launch_terassc_berhasil(client, session_cookie):
    code, _, state, cb, _ = launch_with_pkce(client, session_cookie, "terassc")
    assert cb == "https://mysuka.test/terassc/sso-callback" and code and state


def test_password_login_sets_http_only_portal_session(client, monkeypatch):
    from app.deps import http_client
    from app.main import app

    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)

    def handler(request):
        assert request.url.path == "/internal/v1/identity/authenticate"
        assert request.headers["authorization"] == "Bearer " + "k" * 64
        return httpx.Response(200, json={"success": True, "user": {
            "id": "a5f6d3f0-77f7-4a73-9d9a-1d7bda8e99f0",
            "nim_nip": "DUMMY-MAH-00001", "email": "dummy@example.test",
            "name": "Dummy User", "role": "MAHASISWA", "faculty": "SAINTEK",
            "department": "Informatika", "status": "active", "photo_url": None,
        }})

    mock = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    app.dependency_overrides[http_client] = lambda: mock
    response = client.post(
        "/api/sso/password",
        headers={"origin": "https://mysuka.test"},
        json={"identifier": "DUMMY-MAH-00001", "password": "MySuka@2026!"},
    )
    assert response.status_code == 200 and response.json() == {"success": True}
    cookie = response.headers["set-cookie"]
    assert "mysuka_session=" in cookie and "HttpOnly" in cookie and "SameSite=lax" in cookie
    from app.tokens import decode_session
    session = decode_session(client.cookies.get("mysuka_session"))
    assert session["user"]["identity_provider"] == "password"
    assert session["user"]["identity_source"] == "central_identity_directory"


def test_password_login_rejects_cross_origin(client):
    response = client.post(
        "/api/sso/password",
        headers={"origin": "https://attacker.example"},
        json={"identifier": "DUMMY-MAH-00001", "password": "MySuka@2026!"},
    )
    assert response.status_code == 403


def test_password_login_invalid_credentials_and_inactive_403(client, monkeypatch):
    from app.deps import http_client
    from app.main import app

    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)
    app.dependency_overrides[http_client] = lambda: httpx.AsyncClient(transport=httpx.MockTransport(lambda request: httpx.Response(401)))
    response = client.post(
        "/api/sso/password",
        headers={"origin": "https://mysuka.test"},
        json={"identifier": "DUMMY-MAH-00001", "password": "wrong-password"},
    )
    assert response.status_code == 401 and response.json()["error"] == "invalid_credentials"

    app.dependency_overrides[http_client] = lambda: httpx.AsyncClient(transport=httpx.MockTransport(lambda request: httpx.Response(403)))
    inactive = client.post(
        "/api/sso/password",
        headers={"origin": "https://mysuka.test"},
        json={"identifier": "DUMMY-MAH-00001", "password": "MySuka@2026!"},
    )
    assert inactive.status_code == 403 and inactive.json()["error"] == "access_denied"
