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


def _issue_known_captcha(client, monkeypatch, code="AB23C"):
    from app import captcha
    seq = iter(code)
    monkeypatch.setattr(captcha.secrets, "choice", lambda _alpha: next(seq))
    r = client.get("/api/sso/captcha")
    assert r.status_code == 200
    return r.json()["captcha_id"], code


def test_captcha_endpoint_renders_png_bd9aa3_with_180s_ttl(client):
    import base64
    import zlib
    from app import captcha, store

    assert captcha.CAPTCHA_ALPHABET == "0123456789"
    r = client.get("/api/sso/captcha")
    assert r.status_code == 200 and r.headers["cache-control"] == "no-store"
    body = r.json()
    assert body["expires_in"] == 180 and len(body["captcha_id"]) >= 20
    entry = store.peek_captcha(body["captcha_id"])
    assert entry is not None and entry["code"].isdigit() and entry["code"].isascii() and len(entry["code"]) == captcha.CAPTCHA_LENGTH
    assert body["image"].startswith("data:image/png;base64,")
    png_bytes = base64.b64decode(body["image"].split(",", 1)[1])
    assert png_bytes.startswith(b"\x89PNG\r\n\x1a\n")
    # Pastikan piksel berwarna mendekati/sama #bd9aa3 (189, 154, 163) tergambar pada buffer PNG
    assert captcha.CAPTCHA_COLOR == (189, 154, 163)
    idat_start = png_bytes.index(b"IDAT") + 4
    idat_len = int.from_bytes(png_bytes[idat_start - 8 : idat_start - 4], "big")
    raw_rgb = zlib.decompress(png_bytes[idat_start : idat_start + idat_len])
    assert bytes((189, 154, 163)) in raw_rgb
    assert captcha.render_captcha_png("01").startswith(b"\x89PNG\r\n\x1a\n")
    assert captcha.render_captcha_wav("01").startswith(b"RIFF")


def test_captcha_single_use_case_insensitive_and_180s_expiry(client, monkeypatch):
    from app import captcha, store

    cid, code = _issue_known_captcha(client, monkeypatch, "K7M4P")
    assert captcha.verify_captcha(cid, code.lower()) is True
    assert captcha.verify_captcha(cid, code) is False  # sekali pakai

    cid2, code2 = _issue_known_captcha(client, monkeypatch, "W8N3Q")
    t0 = store._now()
    monkeypatch.setattr(store, "_now", lambda: t0 + 181)
    assert captcha.verify_captcha(cid2, code2) is False


def test_captcha_audio_returns_wav_without_consuming_captcha(client, monkeypatch):
    import io
    import wave
    from app import store

    cid, code = _issue_known_captcha(client, monkeypatch, "2A7MZ")
    r = client.get("/api/sso/captcha/audio", params={"captcha_id": cid})
    assert r.status_code == 200
    assert r.headers["content-type"] == "audio/wav"
    assert r.headers["cache-control"] == "no-store"
    assert r.content.startswith(b"RIFF") and b"WAVE" in r.content[:16]
    with wave.open(io.BytesIO(r.content), "rb") as wf:
        assert wf.getnchannels() == 1 and wf.getframerate() == 16000 and wf.getnframes() > 8000

    # Audio masih dapat diputar ulang dan CAPTCHA tetap bisa diverifikasi (tidak hangus oleh audio)
    from app import captcha
    assert captcha.verify_captcha(cid, code) is True
    assert client.get("/api/sso/captcha/audio", params={"captcha_id": cid}).status_code == 404

    cid2, _ = _issue_known_captcha(client, monkeypatch, "9B3HP")
    t0 = store._now()
    monkeypatch.setattr(store, "_now", lambda: t0 + 181)
    assert client.get("/api/sso/captcha/audio", params={"captcha_id": cid2}).status_code == 404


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
    cid, code = _issue_known_captcha(client, monkeypatch)
    response = client.post(
        "/api/sso/password",
        headers={"origin": "https://mysuka.test"},
        json={"identifier": "DUMMY-MAH-00001", "password": "MySuka@2026!", "captcha_id": cid, "captcha_answer": code.lower()},
    )
    assert response.status_code == 200 and response.json() == {"success": True}
    cookie = response.headers["set-cookie"]
    assert "mysuka_session=" in cookie and "HttpOnly" in cookie and "SameSite=lax" in cookie
    from app.tokens import decode_session
    session = decode_session(client.cookies.get("mysuka_session"))
    assert session["user"]["identity_provider"] == "password"
    assert session["user"]["identity_source"] == "central_identity_directory"


def test_password_login_rejects_wrong_or_expired_captcha_before_identity_api(client, monkeypatch):
    from app.deps import http_client
    from app.main import app

    called = []
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)
    app.dependency_overrides[http_client] = lambda: httpx.AsyncClient(
        transport=httpx.MockTransport(lambda req: called.append(req) or httpx.Response(200))
    )
    cid, code = _issue_known_captcha(client, monkeypatch)
    bad = client.post(
        "/api/sso/password",
        headers={"origin": "https://mysuka.test"},
        json={"identifier": "DUMMY-MAH-00001", "password": "MySuka@2026!", "captcha_id": cid, "captcha_answer": "WRONG"},
    )
    assert bad.status_code == 400 and bad.json()["error"] == "invalid_captcha"
    assert called == []
    # CAPTCHA hangus setelah 1 percobaan gagal meskipun jawaban benar dicoba ulang
    replay = client.post(
        "/api/sso/password",
        headers={"origin": "https://mysuka.test"},
        json={"identifier": "DUMMY-MAH-00001", "password": "MySuka@2026!", "captcha_id": cid, "captcha_answer": code},
    )
    assert replay.status_code == 400 and replay.json()["error"] == "invalid_captcha"


def test_password_login_rejects_cross_origin(client):
    response = client.post(
        "/api/sso/password",
        headers={"origin": "https://attacker.example"},
        json={"identifier": "DUMMY-MAH-00001", "password": "MySuka@2026!", "captcha_id": "x" * 24, "captcha_answer": "AB23C"},
    )
    assert response.status_code == 403


def test_password_login_invalid_credentials_and_inactive_403(client, monkeypatch):
    from app.deps import http_client
    from app.main import app

    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)
    app.dependency_overrides[http_client] = lambda: httpx.AsyncClient(transport=httpx.MockTransport(lambda request: httpx.Response(401)))
    cid1, code1 = _issue_known_captcha(client, monkeypatch)
    response = client.post(
        "/api/sso/password",
        headers={"origin": "https://mysuka.test"},
        json={"identifier": "DUMMY-MAH-00001", "password": "wrong-password", "captcha_id": cid1, "captcha_answer": code1},
    )
    assert response.status_code == 401 and response.json()["error"] == "invalid_credentials"

    app.dependency_overrides[http_client] = lambda: httpx.AsyncClient(transport=httpx.MockTransport(lambda request: httpx.Response(403)))
    cid2, code2 = _issue_known_captcha(client, monkeypatch)
    inactive = client.post(
        "/api/sso/password",
        headers={"origin": "https://mysuka.test"},
        json={"identifier": "DUMMY-MAH-00001", "password": "MySuka@2026!", "captcha_id": cid2, "captcha_answer": code2},
    )
    assert inactive.status_code == 403 and inactive.json()["error"] == "access_denied"
