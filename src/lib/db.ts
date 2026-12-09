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

function createClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;
  return new PrismaClient({ adapter: new PrismaLibSql({ url, authToken }) });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
