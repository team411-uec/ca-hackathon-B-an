-- migrate:up
CREATE TABLE users(
    id INTEGER PRIMARY KEY
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now','localtime'))
);

-- migrate:down
DROP TABLE lostitems;
