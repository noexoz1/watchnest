-- CreateIndex
CREATE INDEX "LikedTitle_tmdbId_mediaType_idx" ON "LikedTitle"("tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "ListItem_tmdbId_mediaType_idx" ON "ListItem"("tmdbId", "mediaType");

-- CreateIndex
CREATE INDEX "WatchlistItem_tmdbId_mediaType_idx" ON "WatchlistItem"("tmdbId", "mediaType");

