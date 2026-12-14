-- migrate:up
CREATE TABLE lost_items(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    correct_location_detail_id INTEGER NOT NULL,
    found_location_detail_ids TEXT NOT NULL DEFAULT '[]'
            CHECK(json_valid(found_location_detail_ids) AND json_type(found_location_detail_ids) = 'array'),
    created_at TEXT DEFAULT (datetime('now','localtime'))
);

-- migrate:down
DROP TABLE lost_items;
