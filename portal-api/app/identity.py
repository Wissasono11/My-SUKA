"""
Identitas pengguna lintas layanan (Kontrak SSO v1.1.0).

`sub` adalah UUID `users.id` dari My-SUKA Identity Directory yang stabil di seluruh layanan.
"""
import uuid
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class CampusUser:
    id: str                 # UUID users.id dari My-SUKA Identity Directory
    email: str
    name: str
    role: str               # MAHASISWA | DOSEN | STAF | ADMIN
    nim_nip: str | None = None
    faculty: str = ""
    department: str = ""
    status: str = "active"
    photo_url: str | None = None


def session_user(cu: CampusUser) -> dict[str, Any]:
    """Isi sesi portal (cookie HttpOnly)."""
    return {
        "id": str(uuid.UUID(cu.id)),
        "nim_nip": cu.nim_nip or "",
        "email": cu.email,
        "name": cu.name,
        "role": cu.role,
        "primary_role": cu.role,
        "faculty": cu.faculty,
        "department": cu.department,
        "status": cu.status.lower(),
        "photo_url": cu.photo_url,
    }


def profile_claims(user: dict[str, Any]) -> dict[str, Any]:
    """Objek `profile` pada Handoff JWT sesuai Kontrak § 6.2."""
    return {
        "nim_nip": user.get("nim_nip") or None,
        "email": user["email"],
        "name": user["name"],
        "role": user.get("role") or user["primary_role"],
        "faculty": user.get("faculty") or "",
        "department": user.get("department") or "",
        "status": user.get("status", "active"),
        "photo_url": user.get("photo_url") or user.get("picture_url") or None,
    }
