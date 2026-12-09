// Creates or updates the tables in the Turso database (the deployed site's
// database) by running Prisma's migration files in order.
//
// `prisma migrate dev` keeps working for the local SQLite file; this script is
// only for Turso. Each migration runs once: applied ones are recorded in a
// small `_turso_migrations` table, so running the script again is safe.
//
// Usage: put TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env, then
//   npm run db:migrate:turso
import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { createClient } from "@libsql/client";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
// A "file:" URL also works, to try the script on a throwaway local copy first.
if (!url || (url.startsWith("libsql://") ? !authToken : !url.startsWith("file:"))) {
  console.error("Set TURSO_DATABASE_URL (libsql://…) and TURSO_AUTH_TOKEN in .env first.");
  process.exit(1);
}

const db = createClient({ url, authToken });
await db.execute(
  "CREATE TABLE IF NOT EXISTS _turso_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)",
);
const done = new Set((await db.execute("SELECT name FROM _turso_migrations")).rows.map((r) => r.name));

const dir = new URL("../prisma/migrations/", import.meta.url);
const names = (await readdir(dir, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort(); // folder names start with a timestamp, so this is the order they were made in

let applied = 0;
for (const name of names) {
  if (done.has(name)) continue;
  const sql = await readFile(new URL(`${name}/migration.sql`, dir), "utf8");
  // One migration = one batch: if any statement fails, none of it is kept.
  await db.batch(
    [
      ...splitStatements(sql),
      { sql: "INSERT INTO _turso_migrations (name, applied_at) VALUES (?, ?)", args: [name, new Date().toISOString()] },
    ],
    "write",
  );
  console.log(`applied ${name}`);
  applied++;
}
console.log(applied ? `${applied} migration(s) applied.` : "Database is already up to date.");
db.close();

// Prisma's migration files are plain SQL separated by semicolons; drop comments
// and empty pieces. (They contain no semicolons inside strings.)
function splitStatements(sql) {
  return sql
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}
