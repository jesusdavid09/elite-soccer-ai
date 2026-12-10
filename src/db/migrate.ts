import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pool } from "./pool.js";

async function migrate(): Promise<void> {
  if (!pool) throw new Error("DATABASE_URL is required to run migrations.");
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    filename TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);

  const directory = resolve(process.cwd(), "db/migrations");
  const files = (await readdir(directory))
    .filter(file => /^\d+_[a-z0-9_]+\.sql$/i.test(file))
    .sort();

  for (const filename of files) {
    const existing = await pool.query(
      "SELECT 1 FROM schema_migrations WHERE filename = $1",
      [filename]
    );
    if (existing.rowCount) continue;

    const sql = await readFile(resolve(directory, filename), "utf8");
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
      await client.query("COMMIT");
      process.stdout.write(`Applied ${filename}\n`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  process.stdout.write("Database migrations are up to date.\n");
}

async function main(): Promise<void> {
  try {
    await migrate();
  } catch (error) {
    process.stderr.write(`Migration failed: ${error instanceof Error ? error.message : "unknown error"}\n`);
    process.exitCode = 1;
  } finally {
    await pool?.end();
  }
}

void main();
