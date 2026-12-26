-- Written by hand: Prisma's generated version rebuilt the whole "User" table,
-- and dropping the old one could take everyone's lists and reviews with it
-- (ON DELETE CASCADE). Adding a column touches no existing data.
ALTER TABLE "User" ADD COLUMN "emailStatus" TEXT NOT NULL DEFAULT 'OLD';

-- CreateTable
CREATE TABLE "EmailCode" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmailCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
