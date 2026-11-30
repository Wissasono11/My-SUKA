from pathlib import Path
from sqlalchemy import text
from .database import engine
m=Path(__file__).resolve().parents[1]/"migrations"/"001_create_users.sql"
with engine.begin() as c:
 c.execute(text("CREATE TABLE IF NOT EXISTS schema_migrations(version VARCHAR(100) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())"))
 if not c.execute(text("SELECT 1 FROM schema_migrations WHERE version=:v"),{"v":m.name}).first():
  for statement in m.read_text().split(";"):
   if statement.strip(): c.exec_driver_sql(statement)
  c.execute(text("INSERT INTO schema_migrations(version) VALUES (:v)"),{"v":m.name})
print("Identity migrations applied")
