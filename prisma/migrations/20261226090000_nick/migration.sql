-- AlterTable
-- Everyone who already has an account chose their username when signing up.
ALTER TABLE "User" ADD COLUMN "nickChosen" BOOLEAN NOT NULL DEFAULT true;

-- Usernames are unique whatever their capitals: with "Noexoz" taken, nobody can
-- register "noexoz" and pass as them. (Prisma's schema can't express NOCASE.)
DROP INDEX "User_username_key";
CREATE UNIQUE INDEX "User_username_key" ON "User"("username" COLLATE NOCASE);
