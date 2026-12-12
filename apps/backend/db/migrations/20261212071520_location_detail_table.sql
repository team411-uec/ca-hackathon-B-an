-- migrate:up
CREATE TABLE locationDetail(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position_x INTEGER NOT NULL,
    position_y INTEGER NOT NULL,
    area_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL
);

-- migrate:down
DROP TABLE locationDetail;
