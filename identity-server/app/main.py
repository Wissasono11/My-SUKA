from contextlib import asynccontextmanager
from uuid import UUID
from fastapi import Depends, FastAPI, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from .database import SessionLocal, ping
from .models import User
from .schemas import PasswordAuthenticate, UserCreate, UserOut, normalize_nim_nip
from .security import require_admin, require_lookup
from argon2 import PasswordHasher, exceptions as argon2_exceptions
@asynccontextmanager
async def lifespan(app):
    ping(); yield
app=FastAPI(title="My-SUKA Identity Directory", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
def db_session():
    db=SessionLocal()
    try: yield db
    finally: db.close()
@app.middleware("http")
async def hardening(request, call_next):
    r=await call_next(request); r.headers["Cache-Control"]="no-store"; r.headers["X-Content-Type-Options"]="nosniff"; r.headers["Referrer-Policy"]="no-referrer"; r.headers["X-Frame-Options"]="DENY"; return r
@app.get("/healthz", include_in_schema=False)
def healthz(): ping(); return {"status":"ok"}
@app.post("/internal/v1/identity/resolve", dependencies=[Depends(require_lookup)])
def resolve_identity(payload: dict, db: Session=Depends(db_session)):
    email=payload.get("email") if isinstance(payload,dict) else None
    if not isinstance(email,str) or len(email)>255 or email.count("@")!=1: raise HTTPException(422,"invalid_request")
    u=db.scalar(select(User).where(User.email==email.strip().lower()))
    if u is None: raise HTTPException(404,"user_not_registered")
    if u.status!="active": raise HTTPException(403,"user_not_active")
    return {"success":True,"user":UserOut.model_validate(u).model_dump(mode="json")}


@app.get("/internal/v1/identity/users/{user_id}", dependencies=[Depends(require_lookup)])
def get_identity_user(user_id: UUID, db: Session = Depends(db_session)):
    u = db.get(User, user_id)
    if u is None:
        raise HTTPException(404, "user_not_found")
    if u.status != "active":
        raise HTTPException(403, "user_not_active")
    return {"success": True, "user": UserOut.model_validate(u).model_dump(mode="json")}


_password_hasher = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)
_dummy_password_hash = _password_hasher.hash("constant-time-dummy-password")


@app.post("/internal/v1/identity/authenticate", dependencies=[Depends(require_lookup)])
def authenticate_identity(payload: PasswordAuthenticate, db: Session = Depends(db_session)):
    """Verifikasi password lokal; endpoint hanya dapat dijangkau melalui jaringan privat + lookup API key."""
    if "@" in payload.identifier:
        cond = User.email == payload.identifier
    else:
        cond = User.nim_nip.is_not(None) & (User.nim_nip == payload.identifier)
    user = db.scalar(select(User).where(cond))
    stored_hash = user.password_hash if user and user.password_hash else _dummy_password_hash
    try:
        password_ok = _password_hasher.verify(stored_hash, payload.password)
    except (argon2_exceptions.VerificationError, argon2_exceptions.InvalidHashError):
        password_ok = False
    if not user or not password_ok or not user.password_hash:
        raise HTTPException(401, "invalid_credentials")
    if user.status != "active":
        raise HTTPException(403, "user_not_active")
    return {"success": True, "user": UserOut.model_validate(user).model_dump(mode="json")}

@app.get("/internal/v1/users", dependencies=[Depends(require_admin)])
def list_users(q: str|None=None, role: str|None=None, status: str|None=None, limit: int=Query(50,ge=1,le=200), offset: int=Query(0,ge=0), db: Session=Depends(db_session)):
    stmt=select(User).order_by(User.name).limit(limit).offset(offset)
    if q:
        like=f"%{q.strip()}%"; stmt=stmt.where((User.email.ilike(like))|(User.name.ilike(like))|(User.nim_nip.is_not(None)&User.nim_nip.ilike(like)))
    if role: stmt=stmt.where(User.role==role.upper())
    if status: stmt=stmt.where(User.status==status.lower())
    return {"items":[UserOut.model_validate(u).model_dump(mode="json") for u in db.scalars(stmt)],"limit":limit,"offset":offset}
@app.post("/internal/v1/users", status_code=201, dependencies=[Depends(require_admin)])
def create_user(payload: UserCreate, db: Session=Depends(db_session)):
    data=payload.model_dump()
    if data.get("photo_url") and not data["photo_url"].startswith("https://"): raise HTTPException(422,"photo_url_must_use_https")
    u=User(**data); db.add(u)
    try: db.commit(); db.refresh(u)
    except Exception: db.rollback(); raise HTTPException(409,"duplicate_or_invalid_user")
    return UserOut.model_validate(u).model_dump(mode="json")
@app.patch("/internal/v1/users/{user_id}", dependencies=[Depends(require_admin)])
def update_user(user_id: UUID, payload: dict, db: Session=Depends(db_session)):
    allowed={"nim_nip","email","name","role","faculty","department","status","photo_url"}
    if not isinstance(payload,dict) or not payload or set(payload)-allowed: raise HTTPException(422,"invalid_fields")
    u=db.get(User,user_id)
    if u is None: raise HTTPException(404,"user_not_found")
    for k,v in payload.items():
        if k == "nim_nip":
            if v is not None and not isinstance(v, str): raise HTTPException(422, "invalid_field")
            try: v = normalize_nim_nip(v)
            except ValueError: raise HTTPException(422, "invalid_nim_nip")
        if k in {"name","email","faculty","department"} and (not isinstance(v,str) or len(v)>({"name":150,"email":255,"faculty":150,"department":150}[k])): raise HTTPException(422,"invalid_field")
        if k == "email":
            v=v.strip().lower()
            if v.count("@") != 1 or any(c.isspace() for c in v): raise HTTPException(422,"invalid_email")
        if k == "role":
            v=v.strip().upper() if isinstance(v,str) else ""
            if v not in {"MAHASISWA","DOSEN","STAF","ADMIN"}: raise HTTPException(422,"invalid_role")
        if k == "status":
            v=v.strip().lower() if isinstance(v,str) else ""
            if v not in {"active","inactive","suspended"}: raise HTTPException(422,"invalid_status")
        if k == "photo_url" and v is not None and (not isinstance(v,str) or not v.startswith("https://") or len(v)>2048): raise HTTPException(422,"invalid_photo_url")
        setattr(u,k,v)
    try: db.commit(); db.refresh(u)
    except Exception: db.rollback(); raise HTTPException(409,"duplicate_or_invalid_user")
    return UserOut.model_validate(u).model_dump(mode="json")
