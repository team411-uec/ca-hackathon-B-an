-- migrate:up
DROP TABLE images;


CREATE TEMP TABLE tmp_areas AS SELECT * FROM areas;
DELETE FROM areas;

ALTER TABLE areas DROP COLUMN image_id;
ALTER TABLE areas ADD COLUMN image_id TEXT NOT NULL;

INSERT INTO areas (id, image_id, name, user_id, created_at)
SELECT id, '', name, user_id, created_at FROM tmp_areas;

DROP TABLE tmp_areas;


CREATE TEMP TABLE tmp_lost_items AS SELECT * FROM lost_items;
DELETE FROM lost_items;

ALTER TABLE lost_items DROP COLUMN image_id;
ALTER TABLE lost_items ADD COLUMN image_id TEXT NOT NULL;

INSERT INTO lost_items (
    id, image_id, name, user_id,
    correct_location_detail_id, found_location_detail_ids, created_at
)
SELECT
    id, '', name, user_id,
    correct_location_detail_id, found_location_detail_ids, created_at
FROM tmp_lost_items;

DROP TABLE tmp_lost_items;

-- migrate:down
-- 破壊的変更でめんどくさいのでロールバック不可
SELECT * FROM __irreversible_migration_error__;
