-- CreateTable
CREATE TABLE "LikedTitle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tmdbId" INTEGER NOT NULL,
    "mediaType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "posterPath" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LikedTitle_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Ratings become decimal (7.5) and optional. SQLite can't change a column's type, so the table
-- is copied. No other table refers to Review, so the PRAGMA lines Prisma adds
-- around this (switching foreign key checks off) are not needed.
CREATE TABLE "new_Review" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tmdbId" INTEGER NOT NULL,
    "mediaType" TEXT NOT NULL,
    "rating" REAL,
    "text" TEXT,
    "title" TEXT NOT NULL DEFAULT '',
    "posterPath" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Review" ("createdAt", "id", "mediaType", "posterPath", "rating", "text", "title", "tmdbId", "updatedAt", "userId") SELECT "createdAt", "id", "mediaType", "posterPath", "rating", "text", "title", "tmdbId", "updatedAt", "userId" FROM "Review";
DROP TABLE "Review";
ALTER TABLE "new_Review" RENAME TO "Review";
CREATE INDEX "Review_tmdbId_mediaType_idx" ON "Review"("tmdbId", "mediaType");
CREATE UNIQUE INDEX "Review_userId_tmdbId_mediaType_key" ON "Review"("userId", "tmdbId", "mediaType");

-- CreateIndex
CREATE UNIQUE INDEX "LikedTitle_userId_tmdbId_mediaType_key" ON "LikedTitle"("userId", "tmdbId", "mediaType");

