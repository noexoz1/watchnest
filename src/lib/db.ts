import "server-only";

import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

// One adapter for both places the app runs:
// - locally, DATABASE_URL="file:./dev.db" is a plain SQLite file;
// - when deployed, DATABASE_URL="libsql://…" points at a Turso database (SQLite
//   in the cloud), with DATABASE_AUTH_TOKEN as its password. A hosting service
//   such as Vercel doesn't keep files written at runtime, so the database
//   can't be a file there.
//
// Reuse one client across hot reloads in development; otherwise every file
// change would open a new database connection.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Reads an environment variable, ignoring surrounding whitespace and quotes.
// In a .env file `KEY="value"` loses its quotes when loaded, but a hosting
// dashboard (e.g. Vercel's) stores exactly what was pasted, so a value copied
// with its quotes would otherwise break the database URL.
function envValue(name: string) {
  const value = process.env[name]?.trim().replace(/^(["'])(.*)\1$/, "$2");
  return value || undefined;
}

function createClient() {
  const url = envValue("DATABASE_URL");
  if (!url) throw new Error("DATABASE_URL is not set");
  const authToken = envValue("DATABASE_AUTH_TOKEN");
  // Local file only (Turso ignores it): wait up to 5 s if another program, such
  // as Prisma Studio, is using the file. Without it a write failed at once and
  // could leave its transaction open, which blocked every later write until the
  // server was restarted (found while testing lists).
  const timeout = 5000;
  return new PrismaClient({ adapter: new PrismaLibSql({ url, authToken, timeout }) });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
