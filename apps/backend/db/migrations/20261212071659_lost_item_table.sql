-- migrate:up
CREATE TABLE lostitems(
    id INTEGER PRIMARY KEY,
    image TEXT NOT NULL,
    name TEXT NOT NULL,
    user_id INTEGER,
    correct_locationDetail_id INTEGER NOT NULL,
    found_locationDetail_ids TEXT NOT NULL DEFAULT '[]'
            CHECK(json_valid(found_locationDetail_ids))
);

-- migrate:down
DROP TABLE lostitems;
