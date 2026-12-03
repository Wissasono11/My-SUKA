"""Pengerasan keamanan: ENV aman-secara-bawaan, sesi allowlist + idle non-sliding + sinkronisasi aktivitas, Redis,
rotasi rahasia, batas widget, log audit tanpa data pribadi, dan header API."""
import json
import logging

import fakeredis
import httpx
import pytest

from app import audit, security, store, widgets
from app.config import get_settings
from app.services import get_service
from app.tokens import decode_session, derive_user, sign_token
from tests.conftest import GOOD_WIDGET, launch_with_pkce, secret_of


def exchange(client, code, app="sukaketemu", secret=None, verifier="v" * 64, redirect_uri=None):
    return client.post(
        "/api/sso/exchange",
        json={
            "grant_type": "authorization_code",
            "code": code,
            "client_id": app,
            "client_secret": secret or secret_of(app),
            "redirect_uri": redirect_uri or f"https://mysuka.test/{app}/sso-callback",
            "code_verifier": verifier,
        },
    )


# ----------------------------------------------------------------------------- ENV aman-secara-bawaan
def test_env_kosong_atau_salah_eja_dianggap_produksi(monkeypatch):
    monkeypatch.delenv("ENV")
    s = get_settings()
    assert s.production and s.session_cookie == "__Host-mysuka_session" and s.oidc_cookie == "__Host-mysuka_oidc"
    monkeypatch.setenv("ENV", "prod")
    assert get_settings().production
    for ok in ("development", "test"):
        monkeypatch.setenv("ENV", ok)
        assert not get_settings().production


def test_login_dev_tidak_aktif_bila_env_kosong(client, monkeypatch):
    monkeypatch.delenv("ENV")
    monkeypatch.setenv("DEV_LOGIN", "1")
    assert client.get("/api/sso/login").headers["location"].endswith("error=config")


def test_cookie_oidc_produksi_host_prefix_secure_path_root(client, monkeypatch):
    monkeypatch.setenv("ENV", "production")
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "sec")
    c = client.get("/api/sso/login").headers["set-cookie"]
    assert c.startswith("__Host-mysuka_oidc=") and "Secure" in c and "Path=/;" in c + ";" and "Domain" not in c and "HttpOnly" in c


def test_startup_produksi_menolak_http_dan_memperingatkan_tanpa_redis(monkeypatch):
    from app.config import validate_startup
    monkeypatch.setenv("ENV", "production")
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "x" * 64)
    monkeypatch.setenv("APP_BASE_URL", "http://mysuka.test")
    with pytest.raises(RuntimeError, match="https"):
        validate_startup(get_settings(), ["sukaketemu"])
    monkeypatch.setenv("APP_BASE_URL", "https://mysuka.test")
    warnings = validate_startup(get_settings(), ["sukaketemu"])
    assert any("REDIS_URL" in w for w in warnings)


# ----------------------------------------------------------------------------- sesi: allowlist + idle non-sliding + mutlak
def test_cookie_bertanda_tangan_sah_tetapi_tak_terdaftar_ditolak(client, user):
    token = sign_token(user, 3600)
    store.reset()
    client.cookies.set("mysuka_session", token)
    assert client.get("/api/sso/session").status_code == 401


def test_polling_session_dan_check_tidak_memperpanjang_idle(client, session_cookie, user, monkeypatch):
    monkeypatch.setenv("SESSION_IDLE_SECONDS", "600")
    token = sign_token(user, 3600)
    sid = decode_session(token)["sid"]
    client.cookies.set("mysuka_session", token)

    t0 = store._now()
    monkeypatch.setattr(store, "_now", lambda: t0 + 500)
    r_poll = client.get("/api/sso/session")
    assert r_poll.status_code == 200 and r_poll.json()["warn_before_seconds"] == 120
    r_chk = client.post(
        "/api/sso/session/check",
        json={"client_id": "sukaketemu", "client_secret": secret_of("sukaketemu"), "sid": sid, "sub": user["id"]},
    )
    assert r_chk.status_code == 200 and r_chk.json()["active"] is True

    # Polling pada t0+500 TIDAK memperpanjang idle -> pada t0+650 sesi harus mati!
    monkeypatch.setattr(store, "_now", lambda: t0 + 650)
    assert client.get("/api/sso/session").status_code == 401
    assert client.post(
        "/api/sso/session/check",
        json={"client_id": "sukaketemu", "client_secret": secret_of("sukaketemu"), "sid": sid, "sub": user["id"]},
    ).json() == {"active": False}


def test_keepalive_dan_activity_memperpanjang_idle_dan_picu_backchannel_saat_idle(client, user, monkeypatch):
    monkeypatch.setenv("SESSION_IDLE_SECONDS", "600")
    seen_bcl = []
    monkeypatch.setenv("SUKAKETEMU_BACKCHANNEL_LOGOUT_URL", "https://sukaketemu.upstream/sukaketemu/api/backchannel-logout")

    from app.deps import http_client
    from app.main import app

    def handler(req: httpx.Request) -> httpx.Response:
        seen_bcl.append(req)
        return httpx.Response(200)

    app.dependency_overrides[http_client] = lambda: httpx.AsyncClient(transport=httpx.MockTransport(handler))

    token = sign_token(user, 3600)
    sid = decode_session(token)["sid"]
    client.cookies.set("mysuka_session", token)
    code, verifier, _, cb, _ = launch_with_pkce(client, {"mysuka_session": token}, "sukaketemu")
    assert exchange(client, code, "sukaketemu", verifier=verifier, redirect_uri=cb).status_code == 200

    t0 = store._now()
    monkeypatch.setattr(store, "_now", lambda: t0 + 400)
    act = client.post(
        "/api/sso/session/activity",
        json={"client_id": "sukaketemu", "client_secret": secret_of("sukaketemu"), "sid": sid, "sub": user["id"]},
    )
    assert act.status_code == 200 and act.json()["active"] is True and act.json()["idle_expires_at"] == int(t0 + 1000)

    monkeypatch.setattr(store, "_now", lambda: t0 + 800)
    ka = client.post("/api/sso/session/keepalive", headers={"origin": "https://mysuka.test"})
    assert ka.status_code == 200 and ka.json()["idle_expires_at"] == int(t0 + 1400)

    monkeypatch.setattr(store, "_now", lambda: t0 + 1450)
    chk = client.post(
        "/api/sso/session/check",
        json={"client_id": "sukaketemu", "client_secret": secret_of("sukaketemu"), "sid": sid, "sub": user["id"]},
    )
    assert chk.status_code == 200 and chk.json() == {"active": False}
    assert len(seen_bcl) == 1
    bcl_payload = json.loads(seen_bcl[0].content.decode())
    assert "logout_token" in bcl_payload


def test_batas_mutlak_tidak_bisa_diperpanjang_oleh_aktivitas(client, user, monkeypatch):
    token = sign_token(user, 1000)
    client.cookies.set("mysuka_session", token)
    t0 = store._now()
    for step in range(1, 10):
        monkeypatch.setattr(store, "_now", lambda step=step: t0 + step * 100)
        ka = client.post("/api/sso/session/keepalive", headers={"origin": "https://mysuka.test"})
        assert ka.status_code == 200
    monkeypatch.setattr(store, "_now", lambda: t0 + 1001)
    assert client.get("/api/sso/session").status_code == 401


def test_logout_mencabut_sesi_cookie_curian_mati_dan_membersihkan_storage(client, session_cookie):
    client.cookies.update(session_cookie)
    stolen = dict(session_cookie)
    r = client.post("/api/sso/logout", headers={"origin": "https://mysuka.test"})
    assert "storage" in r.headers["clear-site-data"]
    client.cookies.clear()
    client.cookies.update(stolen)
    assert client.get("/api/sso/session").status_code == 401


def test_exchange_ditolak_bila_sesi_berakhir_selama_kode_beredar(client, session_cookie):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie)
    client.post("/api/sso/logout", headers={"origin": "https://mysuka.test"})
    client.cookies.clear()
    r = exchange(client, code, verifier=verifier, redirect_uri=cb)
    assert r.status_code == 400 and r.json()["error"] == "invalid_grant"


# ----------------------------------------------------------------------------- rotasi rahasia
def test_rotasi_rahasia_client_dua_nilai_diterima(client, session_cookie, monkeypatch):
    nxt = "next-secret-".ljust(40, "n")
    monkeypatch.setenv("SSO_CLIENT_SECRET_SUKAKETEMU_NEXT", nxt)
    c1, v1, _, cb1, _ = launch_with_pkce(client, session_cookie)
    assert exchange(client, c1, secret=nxt, verifier=v1, redirect_uri=cb1).status_code == 200
    c2, v2, _, cb2, _ = launch_with_pkce(client, session_cookie)
    assert exchange(client, c2, verifier=v2, redirect_uri=cb2).status_code == 200
    c3, v3, _, cb3, _ = launch_with_pkce(client, session_cookie)
    assert exchange(client, c3, secret="x" * 40, verifier=v3, redirect_uri=cb3).status_code == 401
    monkeypatch.setenv("SSO_CLIENT_SECRET_SUKAKETEMU_NEXT", "pendek")
    c4, v4, _, cb4, _ = launch_with_pkce(client, session_cookie)
    assert exchange(client, c4, secret="pendek", verifier=v4, redirect_uri=cb4).status_code == 401


# ----------------------------------------------------------------------------- Redis (fakeredis)
@pytest.fixture
def redis_env(monkeypatch):
    server = fakeredis.FakeServer()
    url = "redis://redis-test:6379/0"
    monkeypatch.setenv("REDIS_URL", url)
    store.use_client(url, fakeredis.FakeRedis(server=server, decode_responses=True))
    yield server, url


def test_redis_kode_sekali_pakai_dan_dibagi_antar_worker(redis_env):
    server, url = redis_env
    code = store.issue_code({"user": {"id": "u"}, "sid": "s", "service": "paas", "challenge": "c"}, 30)
    store.use_client(url, fakeredis.FakeRedis(server=server, decode_responses=True))
    assert store.consume_code(code)["service"] == "paas"
    assert store.consume_code(code) is None


def test_redis_sesi_dicabut_di_satu_worker_mati_di_semua(redis_env, user):
    server, url = redis_env
    token = sign_token(user, 3600)
    sid = decode_session(token)["sid"]
    store.record_session_service(sid, "campusfix")
    store.use_client(url, fakeredis.FakeRedis(server=server, decode_responses=True))
    revoked = store.revoke_session(sid)
    assert revoked and revoked["services"] == ["campusfix"]
    assert decode_session(token) is None


def test_redis_rate_limit_global(redis_env):
    results = [security.rate_limit("k", 3, 60)[0] for _ in range(5)]
    assert results == [True, True, True, False, False]


def test_redis_mati_sesi_gagal_tertutup_dan_kode_ditolak(monkeypatch, user):
    import redis

    class Dead:
        def __getattr__(self, name):
            def boom(*a, **k):
                raise redis.ConnectionError("down")
            return boom

    url = "redis://dead:6379/0"
    monkeypatch.setenv("REDIS_URL", url)
    store.use_client(url, Dead())
    assert store.touch_session("apa-saja") is False
    assert store.consume_code("apa-saja") is None
    with pytest.raises(store.StoreUnavailable):
        store.issue_code({}, 30)
    assert security.rate_limit("k", 1, 60)[0] is True
    assert security.rate_limit("k", 1, 60)[0] is False


def test_launch_503_bila_penyimpanan_mati(client, session_cookie, monkeypatch):
    client.cookies.update(session_cookie)

    def boom(*a, **k):
        raise store.StoreUnavailable("down")

    monkeypatch.setattr(store, "issue_code", boom)
    r = client.get("/api/sso/launch", params={"app": "paas", "state": "state-12345678901234", "code_challenge": "a" * 43, "code_challenge_method": "S256"})
    assert r.status_code == 503


# ----------------------------------------------------------------------------- masukan dari IdP
def test_nama_dibersihkan_dan_foto_hanya_dari_google():
    u = derive_user("a@student.uin-suka.ac.id", "Bud\u202ei\x00 " + "X" * 500, "https://lh3.googleusercontent.com/a/x")
    assert "\u202e" not in u["name"] and "\x00" not in u["name"] and len(u["name"]) <= 120
    assert u["picture_url"].startswith("https://lh3.googleusercontent.com/")
    assert "picture_url" not in derive_user("a@student.uin-suka.ac.id", "A", "https://evil.example/x.png")
    assert "picture_url" not in derive_user("a@student.uin-suka.ac.id", "A", "https://googleusercontent.com.evil.example/x")
    assert "picture_url" not in derive_user("a@student.uin-suka.ac.id", "A", "http://lh3.googleusercontent.com/x")
    assert derive_user("zam@student.uin-suka.ac.id", "\u202e\x00")["name"] == "zam"


# ----------------------------------------------------------------------------- widget dari layanan tak tepercaya
async def _fetch(body: bytes | dict, status=200):
    def handler(request):
        content = body if isinstance(body, bytes) else json.dumps(body).encode()
        return httpx.Response(status, content=content, headers={"content-type": "application/json"})
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as c:
        return await widgets.fetch_widget(get_service("sukaketemu"), "tok", c)


def with_data(**over):
    return {"status": "success", "data": {**GOOD_WIDGET["data"], **over}}


@pytest.mark.anyio
async def test_widget_valid_lolos():
    assert (await _fetch(GOOD_WIDGET))["app_id"] == "sukaketemu"


@pytest.mark.anyio
@pytest.mark.parametrize("over", [
    {"action_url": "javascript:alert(1)"},
    {"action_url": "//evil.example/x"},
    {"action_url": "https://evil.example/"},
    {"action_url": "/campusfix/dashboard"},
    {"action_url": "/sukaketemu\\..\\x"},
    {"active_count": -1},
])
async def test_widget_menolak_tautan_atau_angka_berbahaya(over):
    assert await _fetch(with_data(**over)) is None


@pytest.mark.anyio
async def test_widget_menolak_teks_terlalu_panjang_dan_terlalu_banyak_item():
    item = GOOD_WIDGET["data"]["recent_items"][0]
    assert await _fetch(with_data(summary_title="x" * 500)) is None
    assert await _fetch(with_data(recent_items=[item] * 11)) is None


@pytest.mark.anyio
async def test_widget_menolak_respons_raksasa():
    valid_but_huge = json.dumps({**GOOD_WIDGET, "pad": "a" * (widgets.MAX_BODY_BYTES + 10)}).encode()
    assert await _fetch(GOOD_WIDGET) is not None
    assert await _fetch(valid_but_huge) is None
    assert await _fetch(b"[1,2,3]") is None
    assert await _fetch(b"bukan json") is None


# ----------------------------------------------------------------------------- log audit
def test_log_audit_tanpa_data_pribadi(client, session_cookie, user, caplog):
    caplog.set_level(logging.INFO, logger="mysuka.audit")
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie)
    exchange(client, code, verifier=verifier, redirect_uri=cb)
    exchange(client, code, verifier=verifier, redirect_uri=cb)
    exchange(client, "x" * 30, secret="salah" * 10)
    client.post("/api/sso/logout", headers={"origin": "https://mysuka.test"})
    lines = [json.loads(r.message) for r in caplog.records if r.name == "mysuka.audit"]
    names = [l["event"] for l in lines]
    assert {"launch", "exchange_ok", "exchange_fail", "logout"} <= set(names)
    blob = "\n".join(r.message for r in caplog.records)
    for secret in (user["email"], user["name"], user["nim_nip"], code, secret_of("sukaketemu"), session_cookie["mysuka_session"]):
        assert secret not in blob
    assert all(set(l) <= {"event", "service", "reason", "user", "ip", "sid_hash", "count"} for l in lines)


def test_mask_ip():
    assert audit.mask_ip("203.0.113.77") == "203.0.113.0/24"
    assert audit.mask_ip("2001:db8:abcd:1234::1") == "2001:db8:abcd:1200::/56"
    assert audit.mask_ip("bukan-ip") == "-" and audit.mask_ip(None) == "-"


# ----------------------------------------------------------------------------- header API
def test_header_keamanan_api(client, monkeypatch):
    r = client.get("/healthz")
    assert r.headers["x-frame-options"] == "DENY" and "frame-ancestors 'none'" in r.headers["content-security-policy"]
    assert "geolocation=()" in r.headers["permissions-policy"] and "strict-transport-security" not in r.headers
    monkeypatch.setenv("ENV", "production")
    assert "max-age=63072000" in client.get("/healthz").headers["strict-transport-security"]
