import { memoriesOfDay } from "@/lib/data/memories";
import { getLocale } from "@/lib/i18n/server";
import { findDetails } from "@/lib/tmdb/tmdb";
import { mediaPath, tmdbImage } from "@/lib/tmdb/urls";
import { today } from "@/lib/today";
import { MemoryStage, type Memory } from "./MemoryStage";

// "Remember this scene?": four hand-picked films a day (lib/data/memories.ts)
// with a famous scene each. Names, years and directors come from TMDB in the
// page's language.
export async function Memories() {
  const [locale, day] = await Promise.all([getLocale(), today()]);
  const found = await Promise.all(
    memoriesOfDay(day).map(async (pick): Promise<Memory | null> => {
      // One film that can't be loaded shouldn't take the whole section away.
      const film = await findDetails("movie", pick.id, locale).catch(() => null);
      if (!film) return null;
      return {
        id: pick.id,
        mood: pick.mood,
        title: film.title,
        titleLang: film.titleLang,
        facts: [film.year, film.creators.slice(0, 2).join(", ")].filter(Boolean).join(" · "),
        line: pick.line[locale],
        href: mediaPath("movie", pick.id, film.slug),
        still: tmdbImage(pick.still, "original")!,
        focus: pick.focus,
        video: pick.video,
      };
    }),
  );
  const films = found.filter((film) => film !== null);
  // A new key each day, so a tab left open doesn't keep pointing at yesterday's film.
  return films.length > 0 && <MemoryStage key={day} films={films} />;
}
