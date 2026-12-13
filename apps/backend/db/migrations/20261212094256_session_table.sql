-- migrate:up
CREATE TABLE sessions(
    id TEXT PRIMARY KEY NOT NULL, -- 推測できないランダムな文字列とaiに言われました
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

-- migrate:down
DROP TABLE sessions;
