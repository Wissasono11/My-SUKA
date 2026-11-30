import os
from sqlalchemy import delete
from app.database import SessionLocal
from app.models import User
if os.getenv("CONFIRM_DELETE_DUMMY")!="YES": raise SystemExit("Set CONFIRM_DELETE_DUMMY=YES")
with SessionLocal() as db:
 r=db.execute(delete(User).where(User.is_dummy.is_(True))); db.commit(); print(f"Deleted {r.rowcount} dummy users")
