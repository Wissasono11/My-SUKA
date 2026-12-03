import re
from datetime import datetime
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator

NIM_NIP_RE = re.compile(r"^[A-Za-z0-9._-]{3,30}$")


def normalize_nim_nip(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if not NIM_NIP_RE.match(cleaned):
        raise ValueError("nim_nip tidak valid")
    return cleaned


class UserCreate(BaseModel):
    nim_nip: str | None = Field(default=None, max_length=30)
    email: str = Field(min_length=5, max_length=255)
    name: str = Field(min_length=1, max_length=150)
    role: str
    faculty: str = Field(default="", max_length=150)
    department: str = Field(default="", max_length=150)
    status: str = "active"
    photo_url: str | None = Field(default=None, max_length=2048)

    @field_validator("nim_nip")
    @classmethod
    def valid_nim_nip(cls, v):
        return normalize_nim_nip(v)
    @field_validator("email")
    @classmethod
    def normalize_email(cls, v):
        v=v.strip().lower()
        if v.count("@") != 1 or any(c.isspace() for c in v): raise ValueError("email tidak valid")
        return v
    @field_validator("role")
    @classmethod
    def valid_role(cls, v):
        v=v.strip().upper()
        if v not in {"MAHASISWA","DOSEN","STAF","ADMIN"}: raise ValueError("role tidak valid")
        return v
    @field_validator("status")
    @classmethod
    def valid_status(cls, v):
        v=v.strip().lower()
        if v not in {"active","inactive","suspended"}: raise ValueError("status tidak valid")
        return v
class UserOut(BaseModel):
    model_config=ConfigDict(from_attributes=True)
    id: UUID; nim_nip: str | None; email: str; name: str; role: str; faculty: str; department: str; status: str; photo_url: str|None; is_dummy: bool; created_at: datetime; updated_at: datetime


class PasswordAuthenticate(BaseModel):
    identifier: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=256)

    @field_validator("identifier")
    @classmethod
    def normalize_identifier(cls, value):
        value = value.strip()
        if not value or any(c.isspace() for c in value):
            raise ValueError("identifier tidak valid")
        return value.lower() if "@" in value else value.upper()
