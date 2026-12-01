from pathlib import Path
from sqlalchemy import text
from .database import engine

migrations = sorted((Path(__file__).resolve().parents[1] / "migrations").glob("[0-9]*.sql"))
with engine.begin() as conn:
    conn.execute(text(
        "CREATE TABLE IF NOT EXISTS schema_migrations("
        "version VARCHAR(100) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())"
    ))
    for migration in migrations:
        applied = conn.execute(
            text("SELECT 1 FROM schema_migrations WHERE version=:v"),
            {"v": migration.name},
        ).first()
        if applied:
            continue
        for statement in migration.read_text().split(";"):
            if statement.strip():
                conn.exec_driver_sql(statement)
        conn.execute(
            text("INSERT INTO schema_migrations(version) VALUES (:v)"),
            {"v": migration.name},
        )
        print(f"Applied {migration.name}")
print("Identity migrations applied")
