-- migrate:up
CREATE TABLE lostitems(
    id INTEGER PRIMARY KEY,
    image_id TEXT NOT NULL,
    name TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    correct_location_detail_id INTEGER NOT NULL,
    found_location_detail_ids TEXT NOT NULL DEFAULT '[]'
            CHECK(json_valid(found_locationDetail_ids))
    created_at TEXT DEFAULT (datetime('now','localtime'))
);

-- migrate:down
DROP TABLE lostitems;
