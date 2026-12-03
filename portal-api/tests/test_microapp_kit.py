"""Uji kit keamanan layanan (microapp-kit/python) dan kompatibilitasnya dengan portal-api nyata (Kontrak v1.1.0)."""
import json
import sys
import time
import uuid
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import fakeredis
import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from starlette.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "microapp-kit" / "python"))
import mysuka_sso as kit  # noqa: E402
from example_fastapi import create_app  # noqa: E402

ISS, SVC = "https://mysuka.test", "sukaketemu"
CB = f"{ISS}/{SVC}/sso-callback"
SECRET = "k" * 40
TEST_SUB = str(uuid.uuid4())


def make_key():
    return rsa.generate_private_key(public_exponent=65537, key_size=2048)


PORTAL, ATTACKER = make_key(), make_key()


class StubJWKS:
    """Meniru PyJWKClient: hanya kid 'portal-1' yang dikenal."""

    def get_signing_key_from_jwt(self, token):
        if jwt.get_unverified_header(token).get("kid") != "portal-1":
            raise jwt.PyJWKClientError("kid tidak dikenal")
        return type("K", (), {"key": PORTAL.public_key()})()


def cfg(**kw):
    base = dict(
        service_id=SVC,
        issuer=ISS,
        jwks_url=f"{ISS}/.well-known/jwks.json",
        exchange_url=f"{ISS}/api/sso/exchange",
        client_secret=SECRET,
        callback_url=CB,
        production=True,
    )
    return kit.SsoConfig(**{**base, **kw})


def verifier(**kw):
    return kit.Verifier(cfg(), jwks_client=StubJWKS(), **kw)


def tok(typ="mysuka_sso", key=PORTAL, alg="RS256", kid="portal-1", headers=None, **over):
    now = int(time.time())
    p = {
        "iss": ISS,
        "aud": SVC,
        "iat": now,
        "exp": now + 60,
        "jti": str(uuid.uuid4()),
        "sub": TEST_SUB,
        "sid": "sid_abc",
        "typ": typ,
        "service_id": SVC,
        "profile": {
            "nim_nip": "23106050017",
            "email": "mhs@student.uin-suka.ac.id",
            "name": "Mahasiswa",
            "role": "MAHASISWA",
            "faculty": "SAINTEK",
            "department": "Informatika",
            "status": "active",
            "photo_url": None,
        },
    }
    p.update(over)
    p = {k: v for k, v in p.items() if v is not None}
    return jwt.encode(p, key, algorithm=alg, headers={"kid": kid, **(headers or {})})


def logout_tok(**over):
    now = int(time.time())
    p = {
        "iss": ISS,
        "aud": SVC,
        "iat": now,
        "exp": now + 60,
        "jti": str(uuid.uuid4()),
        "sub": TEST_SUB,
        "sid": "sid_abc",
        "typ": "mysuka_backchannel_logout",
    }
    p.update(over)
    p = {k: v for k, v in p.items() if v is not None}
    return jwt.encode(p, PORTAL, algorithm="RS256", headers={"kid": "portal-1", "typ": "JWT"})


# ----------------------------------------------------------------------------- handoff
def test_handoff_sah_dan_sekali_pakai():
    v, t = verifier(), tok()
    c = v.verify_handoff(t)
    assert c.sub == TEST_SUB and c.sid == "sid_abc" and c.role == "MAHASISWA"
    with pytest.raises(kit.SsoError, match="replay"):
        v.verify_handoff(t)


def forged_hs256():
    pem = PORTAL.public_key().public_bytes(serialization.Encoding.PEM, serialization.PublicFormat.SubjectPublicKeyInfo)
    now = int(time.time())
    import base64, hashlib, hmac
    b = lambda d: base64.urlsafe_b64encode(d).rstrip(b"=")
    head = b(json.dumps({"alg": "HS256", "typ": "JWT", "kid": "portal-1"}).encode())
    body = b(json.dumps({
        "iss": ISS, "aud": SVC, "iat": now, "exp": now + 60, "jti": str(uuid.uuid4()),
        "sub": TEST_SUB, "sid": "s", "typ": "mysuka_sso", "service_id": SVC,
        "profile": {"status": "active"},
    }).encode())
    sig = b(hmac.new(pem, head + b"." + body, hashlib.sha256).digest())
    return (head + b"." + body + b"." + sig).decode()


def none_alg():
    import base64
    b = lambda d: base64.urlsafe_b64encode(d).rstrip(b"=").decode()
    now = int(time.time())
    return b(json.dumps({"alg": "none", "typ": "JWT", "kid": "portal-1"}).encode()) + "." + b(json.dumps({
        "iss": ISS, "aud": SVC, "iat": now, "exp": now + 60, "jti": str(uuid.uuid4()),
        "sub": TEST_SUB, "sid": "s", "typ": "mysuka_sso", "service_id": SVC,
        "profile": {"status": "active"},
    }).encode()) + "."


@pytest.mark.parametrize("name,token", [
    ("alg none", none_alg()),
    ("HS256 dengan kunci publik sebagai rahasia", forged_hs256()),
    ("ditandatangani penyerang", tok(key=ATTACKER)),
    ("kid tak dikenal", tok(kid="evil")),
    ("kid kosong", tok(kid="")),
    ("aud layanan lain", tok(aud="paas", service_id="paas")),
    ("aud daftar memuat layanan lain", tok(aud=[SVC, "paas"])),
    ("iss lain", tok(iss="https://evil.example")),
    ("typ widget dipakai sebagai handoff", tok(typ="mysuka_widget")),
    ("typ session dipakai sebagai handoff", tok(typ="session", aud="mysuka-portal")),
    ("service_id layanan lain", tok(service_id="paas")),
    ("sub bukan UUID", tok(sub="usr_abc")),
    ("profile tidak aktif", tok(profile={"status": "inactive", "role": "MAHASISWA"})),
    ("kedaluwarsa", tok(iat=int(time.time()) - 400, exp=int(time.time()) - 200)),
    ("iat di masa depan", tok(iat=int(time.time()) + 120, exp=int(time.time()) + 160)),
    ("umur terlalu panjang", tok(exp=int(time.time()) + 120)),
    ("tanpa jti", tok(jti=None)),
    ("tanpa sid", tok(sid=None)),
    ("tanpa exp", tok(exp=None)),
    ("sampah", "bukan.jwt.sama-sekali"),
    ("terlalu panjang", "a" * 9000),
    ("kosong", ""),
])
def test_handoff_palsu_ditolak(name, token):
    with pytest.raises(kit.SsoError):
        verifier().verify_handoff(token)


def test_widget_tidak_sekali_pakai_tetapi_typ_dan_service_id_dikunci():
    v, t = verifier(), tok(typ="mysuka_widget")
    assert v.verify_widget(t).sub == TEST_SUB and v.verify_widget(t).sub == TEST_SUB
    with pytest.raises(kit.SsoError):
        v.verify_widget(tok(typ="mysuka_sso"))
    with pytest.raises(kit.SsoError):
        v.verify_widget(tok(typ="mysuka_widget", service_id="paas"))


# ----------------------------------------------------------------------------- logout token
def test_logout_token_sah_dan_replay_ditolak():
    v, t = verifier(), logout_tok()
    assert v.verify_logout(t).sid == "sid_abc"
    with pytest.raises(kit.SsoError, match="replay"):
        v.verify_logout(t)


@pytest.mark.parametrize("over", [{"typ": "mysuka_sso"}, {"sid": None}, {"aud": "paas"}, {"sub": "bukan-uuid"}])
def test_logout_token_cacat_ditolak(over):
    with pytest.raises(kit.SsoError):
        verifier().verify_logout(logout_tok(**over))


def test_logout_tidak_boleh_jadi_handoff():
    with pytest.raises(kit.SsoError):
        verifier().verify_handoff(logout_tok())


# ----------------------------------------------------------------------------- konfigurasi, cookie, transaksi, sync
def test_config_menolak_rahasia_pendek_dan_http_di_produksi():
    with pytest.raises(kit.SsoError):
        cfg(client_secret="pendek").validate()
    with pytest.raises(kit.SsoError, match="https"):
        cfg(issuer="http://mysuka.example").validate()
    cfg(
        issuer="http://localhost:8000",
        jwks_url="http://localhost:8000/j",
        exchange_url="http://localhost:8000/e",
        callback_url="http://localhost:8000/cb",
    ).validate()
    with pytest.raises(kit.SsoError, match="belum lengkap"):
        kit.SsoConfig.from_env({})

    loaded = kit.SsoConfig.from_env({
        "MYSUKA_CLIENT_ID": "campusfix",
        "MYSUKA_ISSUER": "https://mysuka.web.id",
        "MYSUKA_CLIENT_SECRET": "x" * 32,
        "MYSUKA_CALLBACK_URL": "https://mysuka.web.id/campusfix/sso-callback",
    })
    assert loaded.jwks_url == "https://mysuka.web.id/.well-known/jwks.json"
    assert loaded.session_check_url == "https://mysuka.web.id/api/sso/session/check"


def test_cookie_sesi_host_only_dan_path_sempit():
    name, kw = kit.session_cookie(cfg())
    assert name == "__Host-session" and kw == {"httponly": True, "secure": True, "samesite": "lax", "path": "/"}
    name_path, kw_path = kit.session_cookie(cfg(), path="/sukaketemu")
    assert name_path == "__Secure-sukaketemu_session" and kw_path["path"] == "/sukaketemu"
    assert kit.session_cookie(cfg(production=False))[0] == "session"


def test_safe_next_dan_header_sensitif():
    assert kit.safe_next("/a?b=1") == "/a?b=1"
    for bad in ("//evil.example", "https://evil.example", "/\\evil", "/a\nb", None, ""):
        assert kit.safe_next(bad, "/x") == "/x"
    h = kit.security_headers(sensitive=True)
    assert h["Cache-Control"] == "no-store" and h["Referrer-Policy"] == "same-origin"


def test_transaksi_pkce_state_cocok_dengan_portal():
    from app import google
    tx = kit.new_login_transaction(cfg())
    assert google.pkce_challenge(tx["verifier"]) == tx["challenge"] and len(tx["challenge"]) == 43
    assert "state=" in tx["authorize_url"] and "code_challenge_method=S256" in tx["authorize_url"]
    assert kit.verify_state(tx["state"], tx["state"]) is True
    assert kit.verify_state(tx["state"], "salah") is False


def test_exchange_code_v1_1_dan_penolakan():
    seen = {}

    def post(url, json, timeout, follow_redirects):
        seen.update(url=url, follow=follow_redirects, body=json)
        return type("R", (), {"status_code": 200, "json": lambda self: {"access_token": "t", "token_type": "Bearer"}})()

    assert kit.exchange_code(cfg(), "c" * 30, "v" * 50, post=post) == "t"
    assert seen["follow"] is False and seen["body"]["grant_type"] == "authorization_code"
    assert seen["body"]["redirect_uri"] == CB and seen["body"]["code_verifier"] == "v" * 50
    with pytest.raises(kit.SsoError):
        kit.exchange_code(cfg(), "pendek", "v" * 50)
    with pytest.raises(kit.SsoError):
        kit.exchange_code(cfg(), "c" * 30, "pendek")


def test_replay_cache_redis_dan_memori():
    for cache in (kit.MemoryReplayCache(), kit.RedisReplayCache(fakeredis.FakeRedis())):
        assert cache.seen_before("a", 30) is False
        assert cache.seen_before("a", 30) is True
        assert cache.seen_before("b", 30) is False


def test_session_index_mengabaikan_sesi_local_dan_cabut_by_sid_atau_sub():
    idx, ended = kit.SessionIndex(), []
    idx.bind("l1", "s1", sub="u1", auth_source="mysuka")
    idx.bind("l2", "s1", sub="u1", auth_source="mysuka")
    idx.bind("l_local", "s1", sub="u1", auth_source="local")
    assert idx.end_by_portal_sid("s1", ended.append) == 2 and sorted(ended) == ["l1", "l2"]
    assert idx.end_by_portal_sid("s1", ended.append) == 0

    ended2 = []
    idx.bind("l3", "s2", sub="u2", auth_source="mysuka")
    assert idx.end_by_sub("u2", ended2.append) == 1 and ended2 == ["l3"]


def test_central_session_sync_cache_dan_throttle():
    calls = []

    def post(url, json, timeout, follow_redirects):
        calls.append((url, json))
        return type("R", (), {"status_code": 200, "json": lambda self: {"active": True}})()

    sync = kit.CentralSessionSync(cfg(), check_interval_seconds=60, activity_throttle_seconds=60, post=post)
    assert sync.check_session("sid1", TEST_SUB) is True
    assert sync.check_session("sid1", TEST_SUB) is True
    assert len(calls) == 1
    assert sync.check_session("sid1", TEST_SUB, force=True) is True
    assert len(calls) == 2
    assert sync.report_activity("sid1", TEST_SUB) is True
    assert sync.report_activity("sid1", TEST_SUB) is True
    assert len(calls) == 3


# ----------------------------------------------------------------------------- integrasi: kit <-> portal-api nyata
@pytest.fixture
def flow(client, user):
    from app.keys import load_keys
    from app.tokens import TYP_WIDGET, sign_token

    _, jwk = load_keys()

    class PortalJWKS:
        def get_signing_key_from_jwt(self, token):
            return jwt.PyJWK(jwk)

    def post(url, json, timeout, follow_redirects):
        assert follow_redirects is False
        path = urlparse(url).path
        return client.post(path, json=json)

    c = cfg(client_secret=("secret-sukaketemu-").ljust(40, "x"), production=True)
    sync = kit.CentralSessionSync(c, check_interval_seconds=1, post=post)
    svc_app = create_app(c, verifier=kit.Verifier(c, jwks_client=PortalJWKS()), sync=sync, post=post)
    svc = TestClient(svc_app, base_url="https://mysuka.test", follow_redirects=False)
    client.cookies.set("mysuka_session", sign_token(user, 3600))
    return client, svc, sign_token, user, TYP_WIDGET


def start_and_launch(client, svc):
    r = svc.get("/sukaketemu/sso-start")
    assert r.status_code == 302
    loc = urlparse(r.headers["location"])
    params = {k: v[0] for k, v in parse_qs(loc.query).items()}
    launched = client.get("/api/sso/launch", params=params)
    assert launched.status_code == 302, launched.text
    cb_q = parse_qs(urlparse(launched.headers["location"]).query)
    return cb_q["code"][0], cb_q["state"][0]


def test_alur_penuh_pkce_state_dashboard_widget_dan_backchannel_logout(flow):
    client, svc, sign_token, user, typ_widget = flow
    from app.tokens import decode_session, sign_logout_token

    code, state = start_and_launch(client, svc)
    cb = svc.get("/sukaketemu/sso-callback", params={"code": code, "state": state})
    assert cb.status_code == 303 and cb.headers["location"] == "/sukaketemu/dashboard"
    sc = cb.headers["set-cookie"]
    assert sc.startswith("__Host-session=") and "HttpOnly" in sc and "Secure" in sc and "Domain" not in sc

    dash = svc.get("/sukaketemu/dashboard")
    assert dash.status_code == 200 and 'auth-source="mysuka"' in dash.text and "Kembali ke My-SUKA" not in dash.text  # web component merender label
    me = svc.get("/sukaketemu/me").json()
    assert uuid.UUID(me["id"]) == uuid.UUID(user["id"]) and me["auth_source"] == "mysuka"

    # sudah punya sesi lokal aktif => /sso-start langsung redirect ke /dashboard
    again_start = svc.get("/sukaketemu/sso-start")
    assert again_start.status_code == 302 and again_start.headers["location"] == "/sukaketemu/dashboard"

    # widget: token benar diterima, token untuk layanan lain ditolak (aud)
    own = sign_token(user, 60, service="sukaketemu", purpose=typ_widget)
    other = sign_token(user, 60, service="paas", purpose=typ_widget)
    ok = svc.get("/sukaketemu/api/widget/summary", headers={"authorization": f"Bearer {own}"})
    assert ok.status_code == 200 and ok.json()["status"] == "success"
    assert svc.get("/sukaketemu/api/widget/summary", headers={"authorization": f"Bearer {other}"}).status_code == 401

    # back-channel logout JSON dari portal mengakhiri sesi lokal
    session = decode_session(client.cookies.get("mysuka_session"))
    lt = sign_logout_token(session["user"]["id"], session["sid"], "sukaketemu")
    assert svc.post("/sukaketemu/api/backchannel-logout", json={"logout_token": lt}).status_code == 200
    assert svc.get("/sukaketemu/me").status_code == 401
    assert svc.post("/sukaketemu/api/backchannel-logout", json={"logout_token": lt}).status_code == 400


def test_callback_menolak_state_hilang_atau_palsu_dan_token_lama(flow):
    _, svc, sign_token, user, _ = flow
    assert svc.get("/sukaketemu/sso-callback").status_code == 400
    assert svc.get("/sukaketemu/sso-callback", params={"code": "x" * 30}).status_code == 400
    svc.get("/sukaketemu/sso-start")
    bad_state = svc.get("/sukaketemu/sso-callback", params={"code": "x" * 30, "state": "forged-state"})
    assert bad_state.status_code == 400 and "set-cookie" not in bad_state.headers
    legacy = sign_token(user, 60, service="sukaketemu")
    r = svc.get("/sukaketemu/sso-callback", params={"token": legacy})
    assert r.status_code == 400 and "set-cookie" not in r.headers
