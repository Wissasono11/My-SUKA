import os
import sys
import uuid
from pathlib import Path
from unittest.mock import patch

import pytest
from argon2 import PasswordHasher
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("IDENTITY_LOOKUP_API_KEY", "lookup-test-secret-key-min-32-chars")
os.environ.setdefault("IDENTITY_ADMIN_API_KEY", "admin-test-secret-key-min-32-chars")


@compiles(PG_UUID, "sqlite")
def _compile_pg_uuid_sqlite(type_, compiler, **kw):
    return "CHAR(36)"


_orig_create_engine = create_engine


def _sqlite_engine(*_args, **_kwargs):
    return _orig_create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )


with patch("sqlalchemy.create_engine", side_effect=_sqlite_engine):
    from app import database, main, models, schemas  # noqa: E402

database.SessionLocal = sessionmaker(bind=database.engine, autoflush=False, expire_on_commit=False)
models.Base.metadata.create_all(bind=database.engine)

_hasher = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)
_LOOKUP_AUTH = {"Authorization": f"Bearer {os.environ['IDENTITY_LOOKUP_API_KEY']}"}
_ADMIN_AUTH = {"Authorization": f"Bearer {os.environ['IDENTITY_ADMIN_API_KEY']}"}


def _reset_db():
    with database.SessionLocal() as db:
        db.query(models.User).delete()
        db.commit()


def test_schema_nim_nip_nullable_and_status_normalized():
    u = schemas.UserCreate(
        nim_nip="   ",
        email="Staf.NoNim@uin-suka.ac.id",
        name="Staf Tanpa NIM",
        role="staf",
        status="ACTIVE",
    )
    assert u.nim_nip is None
    assert u.status == "active"
    assert u.role == "STAF"


def test_authenticate_inactive_returns_403_and_wrong_password_401():
    _reset_db()
    with database.SessionLocal() as db:
        db.add(models.User(
            nim_nip=None,
            email="inactive@uin-suka.ac.id",
            name="Nonaktif",
            role="STAF",
            status="inactive",
            password_hash=_hasher.hash("RahasiaUji123!"),
        ))
        db.commit()

    with TestClient(main.app) as client:
        bad = client.post(
            "/internal/v1/identity/authenticate",
            headers=_LOOKUP_AUTH,
            json={"identifier": "inactive@uin-suka.ac.id", "password": "wrong"},
        )
        assert bad.status_code == 401

        inactive = client.post(
            "/internal/v1/identity/authenticate",
            headers=_LOOKUP_AUTH,
            json={"identifier": "inactive@uin-suka.ac.id", "password": "RahasiaUji123!"},
        )
        assert inactive.status_code == 403


def test_lookup_user_by_uuid_status_checks():
    _reset_db()
    active_id = uuid.uuid4()
    suspended_id = uuid.uuid4()
    with database.SessionLocal() as db:
        db.add(models.User(
            id=active_id,
            nim_nip=None,
            email="active@uin-suka.ac.id",
            name="Aktif",
            role="STAF",
            status="active",
        ))
        db.add(models.User(
            id=suspended_id,
            nim_nip="23106050099",
            email="suspended@student.uin-suka.ac.id",
            name="Ditangguhkan",
            role="MAHASISWA",
            status="suspended",
        ))
        db.commit()

    with TestClient(main.app) as client:
        ok = client.get(f"/internal/v1/identity/users/{active_id}", headers=_LOOKUP_AUTH)
        assert ok.status_code == 200
        body = ok.json()["user"]
        assert body["id"] == str(active_id)
        assert body["nim_nip"] is None
        assert body["status"] == "active"

        susp = client.get(f"/internal/v1/identity/users/{suspended_id}", headers=_LOOKUP_AUTH)
        assert susp.status_code == 403

        missing = client.get(f"/internal/v1/identity/users/{uuid.uuid4()}", headers=_LOOKUP_AUTH)
        assert missing.status_code == 404

        patched = client.patch(
            f"/internal/v1/users/{suspended_id}",
            headers=_ADMIN_AUTH,
            json={"nim_nip": "", "status": "ACTIVE"},
        )
        assert patched.status_code == 200
        assert patched.json()["nim_nip"] is None
        assert patched.json()["status"] == "active"
