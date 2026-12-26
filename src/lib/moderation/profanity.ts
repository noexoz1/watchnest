import "server-only";

// Finds swear words in Turkish and English. Used in two ways:
//   - reviews: the word is shown as "s***" to everyone; the text is stored as written,
//     so a better word list also fixes old reviews and a wrong hit loses nothing
//   - nicks, list names and list descriptions: refused
// No word list is complete, so admins can still delete a review.
//
// How the words below are written: lowercase letters match themselves in either
// case, and capitals match look-alikes too: I = i/ı, C = c/ç, S = s/ş, G = g/ğ.
// "i" and "ı" are kept apart on purpose: "sık" (often) and "sıkıcı" (boring) are
// ordinary words in a film review. A final "*" also accepts any ending.
// Left out because they'd hit normal text: "got" (English), "pic", "am",
// "götür-" (to take), "sikici" (typed for "sıkıcı"), "Dick" (a name).

const WORDS = [
  // Turkish
  "orospu*", "oç", "siktir*", "sIktIr gIt", "siktiG*", "siktim*", "siktin*", "sikey*", "siker", "sikeri*", "sikerler*",
  "sikiş*", "sikik", "sikim*", "sik", "amk", "amq", "aq", "amına*", "amina koy*", "amina kod*", "aminako*", "amcIk*", "amcIG*",
  "yarrak*", "yarraG*", "yarak", "yaraG*", "taşak*", "taşaG*", "göt", "götü", "götün*", "göte", "götten", "götveren*",
  "gotveren*", "götlek*", "piç*", "ibne*", "pezevenk*", "pezeveng*", "kaltak*", "puşt*", "gavat*", "yavSak*", "yavSaG*",
  "sürtük*", "bok", "boktan",
  // English
  "fuck*", "motherfuck*", "mothafuck*", "shIt", "shIts", "shItty", "bullshIt*", "horseshIt", "bItch*", "cunt*",
  "asshole*", "arsehole*", "dIckhead*", "cocksuck*", "nIgger*", "nIgga*", "faggot*", "fag", "whore*", "slut*",
  "pussy", "pussies", "twat*", "wanker*", "retarded",
];

// Refused in a nick even in the middle of it ("xXfuckXx"). Only words that don't
// turn up inside innocent ones ("Ashitaka", "Octopussy").
const ANYWHERE_IN_NICK = [
  "fuck", "orospu", "siktir", "sikerim", "sikeyim", "yarrak", "amcik", "aminako", "pezevenk", "gotveren", "nigger", "nigga",
  "faggot", "asshole", "bitch", "whore", "hitler", "pedofil", "pedophil", "porno",
];
// Fine to discuss in a review, but not to call yourself.
const ALONE_IN_NICK = ["nazi*", "cock", "penis", "vagina", "vajina", "porn", "rapist", "tecavuz*", "kahpe*"];

const LETTERS: Record<string, string> = {
  a: "aA4@", e: "eE3", o: "oO0", s: "sS5$", t: "tT7",
  i: "iİ1!", ı: "ıI",
  I: "iİıI1!", C: "cCçÇ", S: "sSşŞ5$", G: "gGğĞ",
};
// Between two letters: "s.h.i.t", "f_u_c_k".
const GAP = "[._*\\-]{0,2}";

function pattern(word: string) {
  const open = word.endsWith("*");
  const letters = (open ? word.slice(0, -1) : word).match(/(.)\1*/gu) ?? [];
  const body = letters
    .map((run) => {
      if (run === " ") return "\\s+";
      const letter = run[0];
      const set = LETTERS[letter] ?? letter + letter.toLocaleUpperCase("tr");
      // Repeats count as one letter ("fuuuck"), but a double letter must be at
      // least double, so "Niger" isn't mistaken for something else.
      return `[${set}]${run.length > 1 ? `{${run.length},}` : "+"}`;
    })
    .join(GAP)
    .replaceAll(`${GAP}\\s+${GAP}`, "\\s+");
  return open ? `${body}\\p{L}*` : body;
}

const alone = (words: string[], flags: string) =>
  new RegExp(`(?<!\\p{L})(?:${words.map(pattern).join("|")})(?!\\p{L})`, flags);

const IN_TEXT = alone(WORDS, "gu");
const IN_NICK = [
  // Nicks have no Turkish letters, so here a plain "I" can only be an "i"
  // (and "amına" can't be written, only the name "Amina").
  alone([...WORDS, ...ALONE_IN_NICK].filter((word) => word !== "amına*").map((word) => word.replaceAll("i", "I")), "u"),
  new RegExp(ANYWHERE_IN_NICK.map((word) => pattern(word.replaceAll("i", "I"))).join("|"), "u"),
];

/** "sik sik" is "sık sık" (often) typed without Turkish letters. */
const OFTEN = /(?<!\p{L})sik\s+sik(?!\p{L})/giu;

/** The text with every swear word reduced to its first letter and stars. */
export function maskProfanity(text: string) {
  // Swapped for same-length placeholders first, and put back afterwards.
  const kept: string[] = [];
  const shielded = text.replace(OFTEN, (match) => {
    kept.push(match);
    return "\uE000".repeat(match.length);
  });
  const masked = shielded.replace(IN_TEXT, (match) => match[0] + "*".repeat(match.length - 1));
  return masked.replace(/\uE000+/g, (run) => kept.shift() ?? run);
}

export function hasProfanity(text: string) {
  return maskProfanity(text) !== text;
}

export function isOffensiveNick(nick: string) {
  return IN_NICK.some((regex) => regex.test(nick));
}
