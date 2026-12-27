export const DAY_MS = 86_400_000;

// The site's day starts at midnight here. One time zone for everybody: the
// daily parts of a page can then be cached instead of made for each visitor.
const TIME_ZONE = "Europe/Riga";

/** The calendar date at `now` as days since 1970; summer time is handled. */
export function siteDay(now: number) {
  // "en-CA" writes dates as 2026-12-28.
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, dateStyle: "short" }).format(now);
  return Date.parse(date) / DAY_MS;
}
