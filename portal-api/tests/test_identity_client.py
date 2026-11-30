import asyncio
import httpx
import pytest
from app.config import get_settings
from app.identity_client import resolve_user, UserNotRegistered, UserNotActive, IdentityUnavailable


def test_resolve_user_maps_database_identity(monkeypatch):
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)
    def handler(request):
        assert request.headers["authorization"] == "Bearer " + "k" * 64
        assert request.url.path == "/internal/v1/identity/resolve"
        return httpx.Response(200, json={"success": True, "user": {
            "id": "a5f6d3f0-77f7-4a73-9d9a-1d7bda8e99f0", "nim_nip": "23106050001",
            "email": "student@uin-suka.ac.id", "name": "Student", "role": "MAHASISWA",
            "faculty": "SAINTEK", "department": "Informatika", "status": "ACTIVE",
            "photo_url": "https://cdn.example.test/student.jpg"}})
    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await resolve_user(get_settings(), client, "STUDENT@UIN-SUKA.AC.ID")
    user = asyncio.run(run())
    assert user["campus_id"] == "a5f6d3f0-77f7-4a73-9d9a-1d7bda8e99f0"
    assert user["nim_nip"] == "23106050001" and user["primary_role"] == "MAHASISWA"
    assert user["picture_url"] == "https://cdn.example.test/student.jpg"


@pytest.mark.parametrize("status,exc", [(404, UserNotRegistered), (403, UserNotActive), (503, IdentityUnavailable)])
def test_resolve_user_fails_closed(monkeypatch, status, exc):
    monkeypatch.setenv("IDENTITY_API_URL", "http://identity-api:8100")
    monkeypatch.setenv("IDENTITY_API_KEY", "k" * 64)
    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda req: httpx.Response(status))) as client:
            await resolve_user(get_settings(), client, "user@uin-suka.ac.id")
    with pytest.raises(exc):
        asyncio.run(run())
