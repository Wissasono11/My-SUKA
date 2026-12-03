import uuid

from app.identity import CampusUser, profile_claims, session_user
from app.tokens import TYP_HANDOFF, derive_user, sign_token
from tests.conftest import decode_unverified, launch_with_pkce, secret_of


def test_session_user_menggunakan_uuid_dan_profile_claims_sesuai_kontrak():
    uid = str(uuid.uuid4())
    cu = CampusUser(
        id=uid,
        email="staf@uin-suka.ac.id",
        name="Staf Akademik",
        role="STAF",
        nim_nip=None,
        faculty="SAINTEK",
        department="Tata Usaha",
        status="active",
        photo_url="https://cdn.example.test/staf.jpg",
    )
    u = session_user(cu)
    assert u["id"] == uid and u["nim_nip"] == "" and u["status"] == "active"
    p = profile_claims(u)
    assert p == {
        "nim_nip": None,
        "email": "staf@uin-suka.ac.id",
        "name": "Staf Akademik",
        "role": "STAF",
        "faculty": "SAINTEK",
        "department": "Tata Usaha",
        "status": "active",
        "photo_url": "https://cdn.example.test/staf.jpg",
    }


def test_handoff_jwt_semua_layanan_termasuk_siska_memakai_uuid_sub_konsisten(user):
    t_siska, _ = decode_unverified(sign_token(user, 60, service="siska", purpose=TYP_HANDOFF, sid="sid-1"))
    t_paas, _ = decode_unverified(sign_token(user, 60, service="paas", purpose=TYP_HANDOFF, sid="sid-1"))
    assert t_siska["typ"] == "mysuka_sso" and t_siska["service_id"] == "siska"
    assert t_paas["typ"] == "mysuka_sso" and t_paas["service_id"] == "paas"
    assert t_siska["sub"] == t_paas["sub"] == user["id"]
    assert uuid.UUID(t_siska["sub"])
    assert t_siska["profile"]["email"] == user["email"]
    assert t_siska["profile"]["status"] == "active"


def test_derive_user_menghasilkan_uuid_deterministik():
    a = derive_user("23106050017@student.uin-suka.ac.id", "Ahmad Zamroni")
    b = derive_user("23106050017@student.uin-suka.ac.id", "Ahmad Zamroni")
    assert a["id"] == b["id"] and uuid.UUID(a["id"])


def test_launch_siska_via_api_menghasilkan_handoff_v1_1(client, session_cookie, user):
    code, verifier, _, cb, _ = launch_with_pkce(client, session_cookie, "siska")
    ex = client.post(
        "/api/sso/exchange",
        json={
            "grant_type": "authorization_code",
            "code": code,
            "client_id": "siska",
            "client_secret": secret_of("siska"),
            "redirect_uri": cb,
            "code_verifier": verifier,
        },
    )
    payload, _ = decode_unverified(ex.json()["access_token"])
    assert payload["typ"] == "mysuka_sso"
    assert payload["service_id"] == "siska"
    assert payload["aud"] == "siska"
    assert payload["sub"] == user["id"]
    assert payload["profile"]["status"] == "active"
