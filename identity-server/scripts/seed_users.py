import os
from sqlalchemy import select
from app.database import SessionLocal
from app.models import User
if os.getenv("ENV","production").lower()=="production" or os.getenv("ALLOW_DUMMY_SEED")!="1": raise SystemExit("Refusing seed; set ENV=development and ALLOW_DUMMY_SEED=1")
faculties={"SAINTEK":["Informatika","Sistem Informasi","Matematika"],"FEBI":["Manajemen Keuangan Syariah","Ekonomi Syariah"],"FISHUM":["Ilmu Komunikasi","Psikologi"],"FITK":["Pendidikan Agama Islam","Pendidikan Bahasa Arab"]}
roles=["MAHASISWA"]*70+["DOSEN"]*15+["STAF"]*10+["ADMIN"]*5
names=["Andi Pratama","Siti Rahma","Budi Santoso","Rina Permata","Dewi Anggraini","Fajar Nugraha","Nadia Putri","Rizky Maulana","Intan Safitri","Dimas Saputra"]
with SessionLocal() as db:
 for i,role in enumerate(roles,1):
  faculty=list(faculties)[(i-1)%4]; vals=dict(nim_nip=f"DUMMY-{role[:3]}-{i:05d}",email=f"dummy.user{i:03d}@example.test",name=f"{names[(i-1)%10]} {i:03d}",role=role,faculty="UNIVERSITAS" if role=="ADMIN" else faculty,department="Administrasi" if role=="ADMIN" else faculties[faculty][(i-1)%len(faculties[faculty])],status="ACTIVE" if i<=90 else "INACTIVE" if i<=97 else "SUSPENDED",photo_url=None,is_dummy=True)
  row=db.scalar(select(User).where(User.nim_nip==vals["nim_nip"]))
  if row:
   for k,v in vals.items(): setattr(row,k,v)
  else: db.add(User(**vals))
 db.commit()
print("Seeded/updated 100 dummy users")
