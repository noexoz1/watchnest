// Finds typing mistakes in the part after the @ ("gmial.com"). Many of those
// addresses exist (someone registered them to catch lost mail), so a server check
// can't find them. It is only a suggestion: the visitor decides.

const COMMON = [
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "yahoo.com",
  "icloud.com",
  "yandex.com",
  "proton.me",
  "protonmail.com",
  "windowslive.com",
  "inbox.lv",
];

// Real services that look like a mistake in one of the names above.
const ALSO_REAL = new Set([
  "mail.com", "email.com", "ymail.com", "rocketmail.com", "googlemail.com", "fastmail.com", "zohomail.com",
  "hotmail.co.uk", "hotmail.com.tr", "outlook.com.tr", "yahoo.com.tr", "yahoo.co.uk", "yahoo.co.jp", "yahoo.co.in",
  "pm.me", "inbox.com", "inbox.ru", "inbox.lt", "inbox.eu", "yandex.com.tr",
]);
// Their addresses in other countries: hotmail.fr, yahoo.de, yandex.ru...
const COUNTRY_VERSION = /^(hotmail|outlook|yahoo|yandex|live|gmx)\.(?!co$|cm$|om$|ne$)[a-z]{2}$/;

/** The address with the likely right ending, or null if it looks fine. */
export function suggestEmail(value: string): string | null {
  const at = value.trim().lastIndexOf("@");
  if (at < 1) return null;
  const name = value.trim().slice(0, at);
  const domain = value.trim().slice(at + 1).toLowerCase();
  if (domain.length < 5 || COMMON.includes(domain) || ALSO_REAL.has(domain) || COUNTRY_VERSION.test(domain)) return null;
  // One mistake in short names, up to two in longer ones.
  const match = COMMON.map((real) => ({ real, off: distance(domain, real) }))
    .filter(({ real, off }) => off <= (real.length >= 9 ? 2 : 1))
    .sort((a, b) => a.off - b.off)[0];
  return match ? `${name}@${match.real}` : null;
}

/** Letters to add, remove, change or swap with their neighbour to get from a to b. */
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
