import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import sql, { type Sql } from "sql-template-tag";
import { ensureEnvFilesLoaded } from "./utils.js";

ensureEnvFilesLoaded();
if (!process.env.DATABASE_PATH)
  throw new Error("DATABASE_PATH is not set in the environment variables.");
const db = new DatabaseSync(`file:${process.env.DATABASE_PATH}?mode=rw`);
db.exec(`
	PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
	PRAGMA synchronous = NORMAL;
	PRAGMA temp_store = MEMORY;
	PRAGMA cache_size = -64000;
	PRAGMA mmap_size = 268435456;
`);

export function query(statement: Sql) {
  return db.prepare(statement.sql).all(...(statement.values as SQLInputValue[]));
}

export { sql };

/**
 * 使い方の例
 * import { sql, query } from "./db.js";
 * const result = query(sql`SELECT * FROM users WHERE id = ${userId}`);
 * console.log(result);
 * // [{ id: 1, name: "Alice", password_hash: "...", created_at: "2026-01-01T00:00:00.000Z" }]
 */
