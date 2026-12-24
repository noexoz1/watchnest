import { HeartIcon } from "@/components/library/HeartIcon";
import { EyeIcon, ListIcon } from "@/components/library/icons";
import { getTitleStats } from "@/lib/data/library";
import { formatNumber } from "@/lib/i18n/config";
import { getLocale, getText } from "@/lib/i18n/server";
import type { MediaType } from "@/lib/tmdb/types";

// Under the poster: how many WatchNest users watched and liked the title, and
// how many lists it is in. Only totals, never who. Rendered inside <Suspense>.
export async function TitleStats({ mediaType, tmdbId }: { mediaType: MediaType; tmdbId: number }) {
  const [stats, locale, t] = await Promise.all([getTitleStats(mediaType, tmdbId), getLocale(), getText()]);
  const items = [
    { icon: <EyeIcon size={16} className="text-emerald-400" />, count: stats.watched, label: t.stats.watched(stats.watched) },
    { icon: <ListIcon size={16} className="text-accent-text" />, count: stats.lists, label: t.stats.lists(stats.lists) },
    { icon: <HeartIcon filled />, count: stats.likes, label: t.stats.likes(stats.likes) },
  ];
  return (
    <ul aria-label={t.stats.label} className="grid grid-cols-3 text-center">
      {items.map(({ icon, count, label }, i) => (
        <li key={i}>
          <span className="flex items-center justify-center gap-1.5 font-semibold">
            {icon}
            {formatNumber(count, locale)}
          </span>{" "}
          <span className="text-xs text-muted">{label}</span>
        </li>
      ))}
    </ul>
  );
}
