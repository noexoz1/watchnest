// Gives a user the ADMIN role (or takes it away). There is deliberately no
// way to do this from the website itself: only someone with access to the
// database credentials can create an admin.
//
// Usage:
//   npm run make-admin -- <username>            local database (DATABASE_URL)
//   npm run make-admin -- <username> --turso    deployed site's Turso database
//   add --revoke to turn an admin back into a normal user
import "dotenv/config";
import { createClient } from "@libsql/client";

const args = process.argv.slice(2);
const username = args.find((arg) => !arg.startsWith("--"));
const turso = args.includes("--turso");
const role = args.includes("--revoke") ? "USER" : "ADMIN";

if (!username) {
  console.error("Usage: npm run make-admin -- <username> [--turso] [--revoke]");
  process.exit(1);
}

const url = turso ? process.env.TURSO_DATABASE_URL : process.env.DATABASE_URL;
const authToken = turso ? process.env.TURSO_AUTH_TOKEN : undefined;
if (!url) {
  console.error(turso ? "Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in .env." : "Set DATABASE_URL in .env.");
  process.exit(1);
}

const db = createClient({ url, authToken });
const result = await db.execute({ sql: "UPDATE User SET role = ? WHERE username = ?", args: [role, username] });
const where = turso ? "Turso (live site)" : "local database";
if (result.rowsAffected === 0) {
  console.error(`No user called "${username}" in the ${where}. Sign up on the site first.`);
  process.exitCode = 1;
} else {
  console.log(`${username} is now ${role === "ADMIN" ? "an admin" : "a normal user"} in the ${where}.`);
  console.log("Log out and back in (or reload) to see the change.");
}
db.close();
