-- migrate:up
CREATE TABLE images(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- migrate:down
DROP TABLE images;
