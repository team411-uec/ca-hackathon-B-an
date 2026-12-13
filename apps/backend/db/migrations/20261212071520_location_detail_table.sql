-- migrate:up
CREATE TABLE location_details(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position_x REAL NOT NULL,
    position_y REAL NOT NULL,
    area_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);

-- migrate:down
DROP TABLE location_details;
