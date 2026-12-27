import type { Locale } from "@/lib/i18n/config";

// Films for the "Remember this scene?" part of the home page. Picked by hand,
// scene by scene: TMDB's ratings can find good films, but not the one picture
// people still remember. `still` is a TMDB backdrop, `video` a YouTube clip
// from the film's distributor, a festival or a licensed channel such as Movieclips,
// never someone's own upload (checked on 27 Dec 2026: all can be embedded
// and play in Turkey, nearly all of them in every country). The lines are our own words.

export const MOODS = ["love", "music", "heart", "mind"] as const;
export type Mood = (typeof MOODS)[number];

export type MemoryPick = {
  /** TMDB movie id. */
  id: number;
  mood: Mood;
  still: string;
  /** Where the subject is, from left (0) to right (100): phones show only a slice of the still. */
  focus: number;
  /** `start` and `end` (seconds) play only that part of the clip. */
  video: { key: string; kind: "scene" | "trailer"; start?: number; end?: number };
  line: Record<Locale, string>;
};

/**
 * The films of one day, one of each mood. Every mood walks through its own films
 * in steps of 5, so (with 12 films) nothing comes back for 12 days, and films
 * that were shown together once meet different ones the next time around.
 */
export function memoriesOfDay(day: number): MemoryPick[] {
  return MOODS.map((mood, i) => {
    const films = MEMORIES.filter((film) => film.mood === mood);
    const round = Math.floor(day / films.length);
    return films[(day * 5 + round * i) % films.length];
  });
}

export const MEMORIES: MemoryPick[] = [
  // Love
  {
    id: 76, // Before Sunrise
    mood: "love",
    still: "/qA2TyqPldTtoTVY3LKrNIG5g6bH.jpg",
    focus: 15,
    video: { key: "y_huDtMLl0k", kind: "scene" },
    line: {
      en: "One night in Vienna, two strangers, and a morning nobody wants.",
      tr: "Viyana'da tek bir gece, iki yabancı ve gelmesin istenen bir sabah.",
    },
  },
  {
    id: 843, // In the Mood for Love
    mood: "love",
    still: "/4y6aWQmGkj1VLSgGQa6Kn3V1q3g.jpg",
    focus: 42,
    video: { key: "m8GuedsQnWQ", kind: "trailer" },
    line: {
      en: "A narrow staircase, a slow waltz, and everything they never said.",
      tr: "Dar bir merdiven, ağır bir vals ve hiç söylenmeyen her şey.",
    },
  },
  {
    id: 38, // Eternal Sunshine of the Spotless Mind
    mood: "love",
    still: "/8AE7M2lMsyvowfT36porzGtmOtI.jpg",
    focus: 55,
    video: { key: "Z3oSxyslN2k", kind: "scene" },
    line: {
      en: "If you could erase someone, which memory would you try to hide first?",
      tr: "Birini hafızandan silebilseydin, önce hangi anıyı saklardın?",
    },
  },
  {
    id: 11036, // The Notebook
    mood: "love",
    still: "/g3I7rAKK51SFzL10bwnPZnukqIf.jpg",
    focus: 55,
    video: { key: "EemLsTG5fX8", kind: "scene", start: 55, end: 113 },
    line: {
      en: "A jetty, a sudden downpour, and a love that waited for years.",
      tr: "Bir iskele, ansızın bastıran yağmur ve yıllarca bekleyen bir aşk.",
    },
  },
  {
    id: 194, // Amélie
    mood: "love",
    still: "/4tqNNLAUY525N5rKGwNQVcuGNzX.jpg",
    focus: 60,
    video: { key: "vD0h-Nb5qhs", kind: "scene" },
    line: {
      en: "A tin box, a ringing phone booth, and a stranger made happy.",
      tr: "Teneke bir kutu, çalan bir telefon kulübesi ve mutlu edilen bir yabancı.",
    },
  },
  {
    id: 153, // Lost in Translation
    mood: "love",
    still: "/6BVW7Tk0HvSGZqJ0NCnd2kLCJO3.jpg",
    focus: 62,
    video: { key: "eJG8vkalnRA", kind: "scene" },
    line: {
      en: "Two people who can't sleep, in a city that doesn't either.",
      tr: "Uyuyamayan iki insan ve onlarla birlikte uyumayan bir şehir.",
    },
  },
  {
    id: 597, // Titanic
    mood: "love",
    still: "/sCzcYW9h55WcesOqA12cgEr9Exw.jpg",
    focus: 50,
    video: { key: "UE5KcYjO5d8", kind: "scene" },
    line: {
      en: "The front of a ship, open arms, and a whole ocean ahead.",
      tr: "Geminin burnu, açılan kollar ve önünde koca bir okyanus.",
    },
  },
  {
    id: 531428, // Portrait of a Lady on Fire
    mood: "love",
    still: "/1Mo6GpnkhnFTkPrUdlwqKbutBGv.jpg",
    focus: 72,
    video: { key: "BE_lGeDtDO0", kind: "scene" },
    line: {
      en: "A bonfire at night, and a look that lasts a lifetime.",
      tr: "Gece yakılan bir ateş ve ömür boyu süren bir bakış.",
    },
  },
  {
    id: 4348, // Pride & Prejudice
    mood: "love",
    still: "/x8xlGwqNRtnyMX9hDLnzxzYFy1D.jpg",
    focus: 50,
    video: { key: "YlETBQHBm9w", kind: "scene" },
    line: {
      en: "Two proud people, one rainstorm, and the worst proposal ever made.",
      tr: "İki gururlu insan, bir sağanak ve gelmiş geçmiş en kötü evlenme teklifi.",
    },
  },
  {
    id: 289, // Casablanca
    mood: "love",
    still: "/bln0pnieTax3KrEpG5ZjN3fi1sw.jpg",
    focus: 45,
    video: { key: "luV2huBlb0s", kind: "scene" },
    line: {
      en: "Fog, a waiting plane, and the hardest goodbye in cinema.",
      tr: "Sis, bekleyen bir uçak ve sinemanın en zor vedası.",
    },
  },
  {
    id: 666277, // Past Lives
    mood: "love",
    still: "/7HR38hMBl23lf38MAN63y4pKsHz.jpg",
    focus: 50,
    video: { key: "t3hH1bRFm5A", kind: "scene" },
    line: {
      en: "A short walk to the taxi, and twenty years of what if.",
      tr: "Taksiye kadar kısa bir yürüyüş ve yirmi yıllık bir keşke.",
    },
  },
  {
    id: 152601, // Her
    mood: "love",
    still: "/1YnZchmaGc8dchgRPDpR1KGrixA.jpg",
    focus: 70,
    video: { key: "J5R_fmB9_uk", kind: "scene" },
    line: {
      en: "A city full of people, and one voice that understands him.",
      tr: "İnsan dolu bir şehir ve onu anlayan tek bir ses.",
    },
  },
  // Music
  {
    id: 313369, // La La Land
    mood: "music",
    still: "/9qic7AS9L0OdRGltWYd3PFx7gd1.jpg",
    focus: 26,
    video: { key: "vVqCU0iWlFM", kind: "scene", start: 0, end: 136 },
    line: {
      en: "A few notes on a piano, and the life they might have had.",
      tr: "Piyanoda birkaç nota ve yaşanabilecek o başka hayat.",
    },
  },
  {
    id: 244786, // Whiplash
    mood: "music",
    still: "/fRGxZuo7jJUWQsVg9PREb98Aclp.jpg",
    focus: 10,
    video: { key: "uOnCSOicJ20", kind: "scene" },
    line: {
      en: "You will hold your breath until the last beat of the drum.",
      tr: "Davulun son vuruşuna kadar nefesini tutacaksın.",
    },
  },
  {
    id: 872, // Singin' in the Rain
    mood: "music",
    still: "/8AHynGWlsVeTox2Cai9QT6hUhn1.jpg",
    focus: 58,
    video: { key: "gAI6hhsDNxc", kind: "scene" },
    line: {
      en: "A lamppost, a closed umbrella, and the happiest rain in cinema.",
      tr: "Bir sokak lambası, kapalı bir şemsiye ve sinemanın en mutlu yağmuru.",
    },
  },
  {
    id: 86829, // Inside Llewyn Davis
    mood: "music",
    still: "/6QOZ7RGucRJLGvm7TH5k2BN0xSp.jpg",
    focus: 52,
    video: { key: "xrOi8sspXpw", kind: "scene" },
    line: {
      en: "A guitar, a borrowed cat, and a winter that won't end.",
      tr: "Bir gitar, emanet bir kedi ve bitmek bilmeyen bir kış.",
    },
  },
  {
    id: 786, // Almost Famous
    mood: "music",
    still: "/rTxn7seKc0DGj08et8FIfjG0KLm.jpg",
    focus: 45,
    video: { key: "YS4MHu4FChE", kind: "scene" },
    line: {
      en: "A tour bus, a notebook, and the year everything was loud.",
      tr: "Bir turne otobüsü, bir not defteri ve her şeyin gürültülü olduğu o yıl.",
    },
  },
  {
    id: 424694, // Bohemian Rhapsody
    mood: "music",
    still: "/jNUpYq2jRSwQM89vST9yQZelMSu.jpg",
    focus: 40,
    video: { key: "7954xNZcRUI", kind: "scene" },
    line: {
      en: "Two stamps, one clap. Your feet already know the rest.",
      tr: "İki ayak, bir alkış. Gerisini ayakların zaten biliyor.",
    },
  },
  {
    id: 279, // Amadeus
    mood: "music",
    still: "/rVEl7P2z3XM1kX5qdeBPlmTzQKa.jpg",
    focus: 50,
    video: { key: "NbLiMjJbh-E", kind: "scene" },
    line: {
      en: "A laugh nobody forgets, and music nobody could match.",
      tr: "Unutulmayan bir kahkaha ve kimsenin yetişemediği bir müzik.",
    },
  },
  {
    id: 332562, // A Star Is Born
    mood: "music",
    still: "/mnDvPokXpvsdPcWSjNRPhiiLOKu.jpg",
    focus: 45,
    video: { key: "O_0Sz8WbNRc", kind: "scene" },
    line: {
      en: "A small bar, a big voice, and the night that changes two lives.",
      tr: "Küçük bir bar, büyük bir ses ve iki hayatı değiştiren gece.",
    },
  },
  {
    id: 44214, // Black Swan
    mood: "music",
    still: "/nsjh6qceR9ev0yI9ZSJHdWd04G7.jpg",
    focus: 45,
    video: { key: "wE5g-cYend8", kind: "scene" },
    line: {
      en: "White feathers, black feathers, and a mirror that looks back.",
      tr: "Beyaz tüyler, siyah tüyler ve sana geri bakan bir ayna.",
    },
  },
  {
    id: 369557, // Sing Street
    mood: "music",
    still: "/36cKt65AIYiSGLd4Eg5mNJhaayO.jpg",
    focus: 50,
    video: { key: "BXvnx3JXMRw", kind: "scene" },
    line: {
      en: "He told her he had a band. Now he needs one.",
      tr: "Kıza bir grubu olduğunu söyledi. Şimdi bir grup bulması lazım.",
    },
  },
  {
    id: 354912, // Coco
    mood: "music",
    still: "/rYr391KuafR6Yql4hhpk5EPZFu7.jpg",
    focus: 45,
    video: { key: "xYUw8ESMXoc", kind: "scene" },
    line: {
      en: "An old song, a wrinkled hand, and a memory that wakes up.",
      tr: "Eski bir şarkı, kırışmış bir el ve uyanan bir hatıra.",
    },
  },
  {
    id: 15121, // The Sound of Music
    mood: "music",
    still: "/zz0LP8OIUL92EKA7RCzwIWcYNr8.jpg",
    focus: 50,
    video: { key: "drnBMAEA3AM", kind: "scene" },
    line: {
      en: "Seven children, one guitar, and mountains that join in.",
      tr: "Yedi çocuk, bir gitar ve onlara eşlik eden dağlar.",
    },
  },
  // Close to the heart
  {
    id: 278, // The Shawshank Redemption
    mood: "heart",
    still: "/v8xVDqt8uCul3c3mgx4VpGCwxJC.jpg",
    focus: 50,
    video: { key: "mmTSBa6eKl0", kind: "scene" },
    line: {
      en: "For a few minutes, music makes everyone behind those walls free.",
      tr: "Bir müzik çalar ve o duvarların ardındaki herkes birkaç dakika özgür olur.",
    },
  },
  {
    id: 11216, // Cinema Paradiso
    mood: "heart",
    still: "/zoVeIgKzGJzpdG6Gwnr7iOYfIMU.jpg",
    focus: 72,
    video: { key: "JMyVSD6OvO8", kind: "trailer" },
    line: {
      en: "A boy, a projectionist, and the reason we love going to the movies.",
      tr: "Bir çocuk, bir makinist ve sinemayı neden sevdiğimizin cevabı.",
    },
  },
  {
    id: 489, // Good Will Hunting
    mood: "heart",
    still: "/4ywKTlsIllvQYRiZJPwYACJIHY8.jpg",
    focus: 20,
    video: { key: "878opMmCdp0", kind: "scene" },
    line: {
      en: "Sometimes one sentence, said often enough, opens every door.",
      tr: "Bazen yeterince tekrarlanan tek bir cümle bütün kapıları açar.",
    },
  },
  {
    id: 655, // Paris, Texas
    mood: "heart",
    still: "/moTOuNKnM2phZCYPF49Y1Hb7WJj.jpg",
    focus: 62,
    video: { key: "fThQk286c2k", kind: "scene" },
    line: {
      en: "A pink sweater, a pane of glass, and a confession over the phone.",
      tr: "Pembe bir kazak, aradaki cam ve telefonda edilen bir itiraf.",
    },
  },
  {
    id: 13, // Forrest Gump
    mood: "heart",
    still: "/8uWbSjUky6NiJnD3Typz6ZN0f9w.jpg",
    focus: 50,
    video: { key: "vdtqSaJO-iM", kind: "scene" },
    line: {
      en: "A bench, a box of chocolates, and a story for anyone who sits down.",
      tr: "Bir bank, bir kutu çikolata ve yanına oturan herkese anlatılan bir hikâye.",
    },
  },
  {
    id: 101, // Léon: The Professional
    mood: "heart",
    still: "/1UWszQdHI7j3zBqA4kx8Lk60Di8.jpg",
    focus: 50,
    video: { key: "Ar2Xjmy_i5o", kind: "scene" },
    line: {
      en: "A girl, a hitman, and a plant that needs somewhere to grow.",
      tr: "Bir kız, bir tetikçi ve kök salacak yer arayan bir saksı çiçeği.",
    },
  },
  {
    id: 497, // The Green Mile
    mood: "heart",
    still: "/amZavErrjrdgDwhsIdpWxHNenIx.jpg",
    focus: 50,
    video: { key: "Bg7epsq0OIQ", kind: "trailer", start: 5 },
    line: {
      en: "A long corridor, and the gentlest man who ever walked it.",
      tr: "Uzun bir koridor ve orada yürüyen en iyi kalpli adam.",
    },
  },
  {
    id: 157336, // Interstellar
    mood: "heart",
    still: "/5C3RriLKkIAQtQMx85JLtu4rVI2.jpg",
    focus: 40,
    video: { key: "xGrbLfi1VJ8", kind: "scene" },
    line: {
      en: "A few hours for him, twenty-three years of messages from home.",
      tr: "Onun için birkaç saat, evden gelen yirmi üç yıllık mesaj.",
    },
  },
  {
    id: 773, // Little Miss Sunshine
    mood: "heart",
    still: "/fs6p6TfZgblhmTk0hCeEINdeCAl.jpg",
    focus: 50,
    video: { key: "L1AIs3BWBNw", kind: "scene" },
    line: {
      en: "One yellow van, six people, and nobody left behind.",
      tr: "Sarı bir minibüs, altı kişi ve geride bırakılmayan kimse.",
    },
  },
  {
    id: 129, // Spirited Away
    mood: "heart",
    still: "/m4TUa2ciEWSlk37rOsjiSIvZDXE.jpg",
    focus: 45,
    video: { key: "W5szC4XgR1s", kind: "scene" },
    line: {
      en: "A bathhouse for spirits, and a train that runs over the sea.",
      tr: "Ruhların hamamı ve denizin üstünden giden bir tren.",
    },
  },
  {
    id: 424, // Schindler's List
    mood: "heart",
    still: "/zb6fM1CX41D9rF9hdgclu0peUmy.jpg",
    focus: 62,
    video: { key: "W9vj2Wf57rQ", kind: "scene" },
    line: {
      en: "A small red coat in a world without colour.",
      tr: "Rengini yitirmiş bir dünyada küçük kırmızı bir palto.",
    },
  },
  {
    id: 77338, // The Intouchables
    mood: "heart",
    still: "/c1xtax5MNEONnhTVgbRuS90qvn2.jpg",
    focus: 50,
    video: { key: "dvdJ--DV0Uo", kind: "trailer" },
    line: {
      en: "A wheelchair, a fast car, and two men who teach each other to live.",
      tr: "Bir tekerlekli sandalye, hızlı bir araba ve birbirine yaşamayı öğreten iki adam.",
    },
  },
  // Mind-bending
  {
    id: 37165, // The Truman Show
    mood: "mind",
    still: "/rmiG2uwcNoGFmBKMoa1pIcf514L.jpg",
    focus: 32,
    video: { key: "gPPN8OPYMsQ", kind: "scene" },
    line: {
      en: "What would you do if you reached the edge of the sky?",
      tr: "Gökyüzünün kıyısına varsaydın ne yapardın?",
    },
  },
  {
    id: 603, // The Matrix
    mood: "mind",
    still: "/bFrAd2tAgmuS81EOSrNobqZ0eks.jpg",
    focus: 18,
    video: { key: "BqlrNLCFaa0", kind: "scene" },
    line: {
      en: "Two pills, one choice. Do you remember which one you wanted to take?",
      tr: "İki hap, tek seçim. Sen hangisini almak istemiştin, hatırlıyor musun?",
    },
  },
  {
    id: 141, // Donnie Darko
    mood: "mind",
    still: "/2GAv2q2MQGvUIPSTCFdfPWOB3ur.jpg",
    focus: 72,
    video: { key: "odgPCvMdaQA", kind: "scene" },
    line: {
      en: "An empty cinema, a man in a rabbit suit, and a clock running out.",
      tr: "Boş bir sinema, tavşan kostümlü biri ve geri sayan bir saat.",
    },
  },
  {
    id: 550, // Fight Club
    mood: "mind",
    still: "/rr7E0NoGKxvbkb89eR1GwfoYjpA.jpg",
    focus: 45,
    video: { key: "dC1yHLp9bWA", kind: "scene", start: 0, end: 78 },
    line: {
      en: "A basement, a bare bulb, and the rule everybody broke.",
      tr: "Bir bodrum, çıplak bir ampul ve herkesin çiğnediği o kural.",
    },
  },
  {
    id: 27205, // Inception
    mood: "mind",
    still: "/gqby0RhyehP3uRrzmdyUZ0CgPPe.jpg",
    focus: 45,
    video: { key: "mpj9dL7swwk", kind: "scene" },
    line: {
      en: "A street that folds, a corridor that turns. Are you awake?",
      tr: "Katlanan bir sokak, dönen bir koridor. Uyanık mısın?",
    },
  },
  {
    id: 1018, // Mulholland Drive
    mood: "mind",
    still: "/y1giivdsGLyo1LCvlsL6mLKyTZ7.jpg",
    focus: 45,
    video: { key: "i0fbWfEPe7c", kind: "scene" },
    line: {
      en: "A blue theatre at night, where nothing is what it sounds like.",
      tr: "Gece yarısı mavi bir tiyatro; duyduğun hiçbir şey göründüğü gibi değil.",
    },
  },
  {
    id: 78, // Blade Runner
    mood: "mind",
    still: "/eIi3klFf7mp3oL5EEF4mLIDs26r.jpg",
    focus: 60,
    video: { key: "jvFYgELj2X0", kind: "scene" },
    line: {
      en: "Rain, a rooftop, and a few last words about everything he saw.",
      tr: "Yağmur, bir çatı ve gördüğü her şeye dair son birkaç söz.",
    },
  },
  {
    id: 62, // 2001: A Space Odyssey
    mood: "mind",
    still: "/6gyZF4SeifiUUYDELkCS8nOqsu2.jpg",
    focus: 50,
    video: { key: "tIjEt_9jIJc", kind: "scene" },
    line: {
      en: "A bone flies up, and four million years pass in one cut.",
      tr: "Havaya bir kemik fırlar ve tek kesmede dört milyon yıl geçer.",
    },
  },
  {
    id: 680, // Pulp Fiction
    mood: "mind",
    still: "/tamCUHl16mptimLh1ZwJ1XH6QOr.jpg",
    focus: 45,
    video: { key: "r1bm09Xxr0Q", kind: "scene" },
    line: {
      en: "Bare feet, a twist contest, and a trophy to take home.",
      tr: "Çıplak ayaklar, bir twist yarışması ve eve götürülecek bir kupa.",
    },
  },
  {
    id: 77, // Memento
    mood: "mind",
    still: "/v4u9FnSOpLEjPIAhbKClM45LJoJ.jpg",
    focus: 40,
    video: { key: "Wyc9TpJxf4A", kind: "trailer" },
    line: {
      en: "A photo that fades, and a story told from the end.",
      tr: "Silinen bir fotoğraf ve sondan başa anlatılan bir hikâye.",
    },
  },
  {
    id: 694, // The Shining
    mood: "mind",
    still: "/mmd1HnuvAzFc4iuVJcnBrhDNEKr.jpg",
    focus: 50,
    video: { key: "d1Zij68dJ_0", kind: "scene" },
    line: {
      en: "A winter hotel, a locked door, and that face in the gap.",
      tr: "Kışın boşalan bir otel, kilitli bir kapı ve aradan bakan o yüz.",
    },
  },
  {
    id: 496243, // Parasite
    mood: "mind",
    still: "/hiKmpZMGZsrkA3cdce8a7Dpos1j.jpg",
    focus: 70,
    video: { key: "isOGD_7hNIY", kind: "trailer" },
    line: {
      en: "Two houses, one staircase, and a smell that gives them away.",
      tr: "İki ev, bir merdiven ve onları ele veren bir koku.",
    },
  },
];
