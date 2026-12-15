CREATE TABLE "schema_migrations" (version varchar(128) primary key);
CREATE TABLE test (
  id serial primary key,
  name text not null
);
CREATE TABLE areas(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
, image_id TEXT NOT NULL);
CREATE TABLE location_details(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position_x INTEGER NOT NULL,
    position_y INTEGER NOT NULL,
    area_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
);
CREATE TABLE lost_items(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    correct_location_detail_id INTEGER NOT NULL,
    found_location_detail_ids TEXT NOT NULL DEFAULT '[]'
            CHECK(json_valid(found_location_detail_ids) AND json_type(found_location_detail_ids) = 'array'),
    created_at TEXT DEFAULT (datetime('now','localtime'))
, image_id TEXT NOT NULL);
CREATE TABLE users(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE sessions(
    id TEXT PRIMARY KEY NOT NULL, -- 推測できないランダムな文字列とaiに言われました
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);
-- Dbmate schema migrations
INSERT INTO "schema_migrations" (version) VALUES
  ('20261212063529'),
  ('20261212064550'),
  ('20261212071520'),
  ('20261212071659'),
  ('20261212084655'),
  ('20261212093744'),
  ('20261212094256'),
  ('20261215015530');
