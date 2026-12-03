import asyncio
import httpx
import pytest
from app.config import get_settings
from app.identity_client import (
    IdentityUnavailable,
    InvalidCredentials,
    UserNotActive,
    UserNotRegistered,
    authenticate_user,
    get_user_by_id,
    resolve_user,
)


def test_resolve_user_maps_database_identity(monkeypatch):
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)

    def handler(request):
        assert request.headers["authorization"] == "Bearer " + "k" * 64
        assert request.url.path == "/internal/v1/identity/resolve"
        return httpx.Response(200, json={"success": True, "user": {
            "id": "a5f6d3f0-77f7-4a73-9d9a-1d7bda8e99f0", "nim_nip": None,
            "email": "staf@uin-suka.ac.id", "name": "Staf", "role": "STAF",
            "faculty": "SAINTEK", "department": "Tata Usaha", "status": "active",
            "photo_url": "https://cdn.example.test/staf.jpg",
        }})

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await resolve_user(get_settings(), client, "STAF@UIN-SUKA.AC.ID")

    user = asyncio.run(run())
    assert user["id"] == "a5f6d3f0-77f7-4a73-9d9a-1d7bda8e99f0"
    assert user["nim_nip"] == "" and user["primary_role"] == "STAF" and user["status"] == "active"
    assert user["photo_url"] == "https://cdn.example.test/staf.jpg"


@pytest.mark.parametrize("status,exc", [(404, UserNotRegistered), (403, UserNotActive), (503, IdentityUnavailable)])
def test_resolve_user_fails_closed(monkeypatch, status, exc):
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda req: httpx.Response(status))) as client:
            await resolve_user(get_settings(), client, "user@uin-suka.ac.id")

    with pytest.raises(exc):
        asyncio.run(run())


def test_authenticate_user_maps_central_directory_user(monkeypatch):
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)

    def handler(request):
        assert request.url.path == "/internal/v1/identity/authenticate"
        assert request.headers["authorization"] == "Bearer " + "k" * 64
        assert request.read()
        return httpx.Response(200, json={"success": True, "user": {
            "id": "a5f6d3f0-77f7-4a73-9d9a-1d7bda8e99f0",
            "nim_nip": "DUMMY-MAH-00001", "email": "dummy@example.test",
            "name": "Dummy User", "role": "MAHASISWA", "faculty": "SAINTEK",
            "department": "Informatika", "status": "active",
            "photo_url": None,
        }})

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await authenticate_user(get_settings(), client, "DUMMY-MAH-00001", "MySuka@2026!")

    user = asyncio.run(run())
    assert user["id"] == "a5f6d3f0-77f7-4a73-9d9a-1d7bda8e99f0"
    assert user["nim_nip"] == "DUMMY-MAH-00001"
    assert user["primary_role"] == "MAHASISWA"
    assert user["email"] == "dummy@example.test"
    assert "password" not in user and "password_hash" not in user


@pytest.mark.parametrize("status,exc", [(401, InvalidCredentials), (403, UserNotActive)])
def test_authenticate_user_rejects_invalid_or_inactive(monkeypatch, status, exc):
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)

    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda req: httpx.Response(status))) as client:
            await authenticate_user(get_settings(), client, "not-found", "wrong-password")

    with pytest.raises(exc):
        asyncio.run(run())


def test_get_user_by_id_checks_uuid_and_active_status(monkeypatch):
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)
    uid = "a5f6d3f0-77f7-4a73-9d9a-1d7bda8e99f0"

    def ok_handler(request):
        assert request.url.path == f"/internal/v1/identity/users/{uid}"
        return httpx.Response(200, json={"success": True, "user": {
            "id": uid, "nim_nip": None, "email": "staf@uin-suka.ac.id",
            "name": "Staf", "role": "STAF", "faculty": "SAINTEK",
            "department": "TU", "status": "active", "photo_url": None,
        }})

    async def run_ok():
        async with httpx.AsyncClient(transport=httpx.MockTransport(ok_handler)) as client:
            return await get_user_by_id(get_settings(), client, uid)

    assert asyncio.run(run_ok())["id"] == uid

    async def run_403():
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(403))) as client:
            await get_user_by_id(get_settings(), client, uid)

    with pytest.raises(UserNotActive):
        asyncio.run(run_403())
