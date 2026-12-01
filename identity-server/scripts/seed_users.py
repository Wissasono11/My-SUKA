import os

from argon2 import PasswordHasher
from sqlalchemy import select

from app.database import SessionLocal
from app.models import User

if os.getenv("ENV", "production").lower() == "production" or os.getenv("ALLOW_DUMMY_SEED") != "1":
    raise SystemExit("Refusing seed; set ENV=development and ALLOW_DUMMY_SEED=1")

dummy_password = os.getenv("DUMMY_USER_PASSWORD", "mysukauin@2026")
if len(dummy_password) < 12 or len(dummy_password) > 128:
    raise SystemExit("DUMMY_USER_PASSWORD harus 12-128 karakter")

hasher = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)
faculties = {
    "SAINTEK": ["Informatika", "Sistem Informasi", "Matematika"],
    "FEBI": ["Manajemen Keuangan Syariah", "Ekonomi Syariah"],
    "FISHUM": ["Ilmu Komunikasi", "Psikologi"],
    "FITK": ["Pendidikan Agama Islam", "Pendidikan Bahasa Arab"],
}
roles = ["MAHASISWA"] * 70 + ["DOSEN"] * 15 + ["STAF"] * 10 + ["ADMIN"] * 5
names = [
    "Andi Pratama", "Siti Rahma", "Budi Santoso", "Rina Permata",
    "Dewi Anggraini", "Fajar Nugraha", "Nadia Putri", "Rizky Maulana",
    "Intan Safitri", "Dimas Saputra",
]
inactive_ids = {10, 20, 30, 40, 50, 60, 70}
suspended_ids = {80, 90, 100}

with SessionLocal() as db:
    for i, role in enumerate(roles, 1):
        faculty = list(faculties)[(i - 1) % 4]
        values = dict(
            nim_nip=f"DUMMY-{role[:3]}-{i:05d}",
            email=f"dummy.user{i:03d}@example.test",
            name=f"{names[(i - 1) % 10]} {i:03d}",
            role=role,
            faculty="UNIVERSITAS" if role == "ADMIN" else faculty,
            department="Administrasi" if role == "ADMIN" else faculties[faculty][(i - 1) % len(faculties[faculty])],
            status="INACTIVE" if i in inactive_ids else "SUSPENDED" if i in suspended_ids else "ACTIVE",
            photo_url=None,
            is_dummy=True,
            password_hash=hasher.hash(dummy_password),
        )
        row = db.scalar(select(User).where(User.nim_nip == values["nim_nip"]))
        if row:
            for key, value in values.items():
                setattr(row, key, value)
        else:
            db.add(User(**values))
    db.commit()

print("Seeded/updated 100 dummy users with Argon2id password hashes")
print("Dummy password: gunakan nilai DUMMY_USER_PASSWORD (default hanya untuk development)")
