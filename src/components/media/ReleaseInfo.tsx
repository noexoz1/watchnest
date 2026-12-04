import { connection } from "next/server";
import type { MediaType } from "@/lib/tmdb/types";

// How long after its release a film counts as "in cinemas" when no streaming,
// rental or purchase option exists yet. Cinema runs are usually 4–8 weeks.
const CINEMA_WINDOW_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;

// Shown above the streaming options on a details page when a title isn't out
// yet (a small calendar leaf with the release date) or a film has just come out
// in cinemas. Uses TMDB's main release date, the same date for every country.
//
// The status depends on today's date, so this waits for the request
// (connection()) instead of being decided once at build time.
export async function ReleaseInfo({
  mediaType,
  releaseDate,
  hasProviders,
}: {
  mediaType: MediaType;
  releaseDate: string | null;
  hasProviders: boolean;
}) {
  await connection();
  const days = releaseDate ? daysFromToday(releaseDate) : null;

  if (releaseDate && days !== null && days > 0) {
    const [, month, day] = releaseDate.split("-").map(Number);
    return (
      <Box
        className={hasProviders ? "mb-3" : undefined}
        icon={
          // Calendar leaf: decorative, the full date is in the text next to it.
          <div aria-hidden className="w-12 shrink-0 overflow-hidden rounded-lg border border-line-strong text-center">
            <div className="bg-accent py-0.5 text-[10px] font-bold uppercase tracking-widest text-on-accent">
              {MONTHS[month - 1]}
            </div>
            <div className="py-0.5 font-display text-2xl leading-tight">{day}</div>
          </div>
        }
        title={
          <>
            {mediaType === "movie" ? "In cinemas" : "Premieres"} <ReleaseDate iso={releaseDate} />
          </>
        }
        detail={relative(days)}
      />
    );
  }

  if (mediaType === "movie" && releaseDate && days !== null && !hasProviders && days > -CINEMA_WINDOW_DAYS) {
    return (
      <>
        <Box
          icon={
            <div
              aria-hidden
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent"
            >
              <TicketIcon />
            </div>
          }
          title="In cinemas now"
          detail={
            <>
              Released <ReleaseDate iso={releaseDate} />
            </>
          }
        />
        <p className="mt-3 text-sm text-muted">Not on streaming services here yet.</p>
      </>
    );
  }

  return hasProviders ? null : <NotAvailable />;
}

export function NotAvailable() {
  return <p className="text-sm text-muted">Not available to stream, rent or buy here right now.</p>;
}

function Box({
  icon,
  title,
  detail,
  className = "",
}: {
  icon: React.ReactNode;
  title: React.ReactNode;
  detail: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-3 rounded-xl border border-line bg-surface p-3 ${className}`}>
      {icon}
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{detail}</p>
      </div>
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function ReleaseDate({ iso }: { iso: string }) {
  const text = new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return <time dateTime={iso}>{text}</time>;
}

/** Whole days from today (UTC) to the date: 1 = tomorrow, -1 = yesterday. */
function daysFromToday(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((Date.UTC(y, m - 1, d) - today) / DAY_MS);
}

// "Tomorrow", "In 12 days", "In 3 months".
function relative(days: number) {
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const text = days < 45 ? rtf.format(days, "day") : rtf.format(Math.round(days / 30), "month");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function TicketIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" />
      <path d="M15 7v2M15 11.5v1M15 15v2" />
    </svg>
  );
}
