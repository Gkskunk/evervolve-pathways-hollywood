CREATE TABLE IF NOT EXISTS demo_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_hash TEXT NOT NULL,
    request_id TEXT NOT NULL,
    input_hash TEXT NOT NULL,
    envelope TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    progress TEXT NOT NULL DEFAULT '{}',
    retired INTEGER NOT NULL DEFAULT 0,
    UNIQUE (owner_hash, request_id)
);
CREATE INDEX IF NOT EXISTS demo_plans_owner ON demo_plans(owner_hash, retired, expires_at, id);
