// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE to set up your music page.
//  For each playlist, paste its YouTube link (or just the ID that
//  starts with "PL…") between the quotes after `url:`.
//  Lists with an empty URL are hidden.
// ─────────────────────────────────────────────────────────────
window.MUSIC_CONFIG = {
  // YouTube Data API key (see README.md, step 1). Leave empty for live YouTube playlist playback without search.
  apiKey: "",

  title: "Kingdom Groove Music",
  tagline: "Music to lift your spirit and move your feet.",

  playlistStatsChecked: "December 14, 2026",

  // How long a visitor's browser keeps a playlist before re-checking YouTube.
  cacheMinutes: 60,

  sections: [
    {
      heading: "Soul for Your Soul",
      intro: "Scripture, prayer, and soul. Come as you are. Every song is rooted in the teachings of Jesus.",
      playlists: [
        { name: "Soul for Your Soul", note: "The full collection · Christian soul", featured: true, url: "PLktQ9F8zYxodVZwJkmF4Yww349OuEXL5z", tracks: 117, seconds: 27653 },
        { name: "Prayers", note: "The prayers of Jesus set to music", url: "PLQlw6hDS0Huo", tracks: 3, seconds: 706 },
      ],
    },
    {
      heading: "What the Funk",
      intro: "Funk, soul, and more, with songs about personal transformation and Christian faith.",
      playlists: [
        { name: "All Songs", note: "The complete What the Funk collection", featured: true, url: "PLktQ9F8zYxocLFaR0SrOe5H6CTsBELmn3", tracks: 356, seconds: 78288 },
        { name: "Funk", url: "PLktQ9F8zYxodpzfsmCIwr4g6dTeVyrVQQ", tracks: 106, seconds: 23142 },
        { name: "Soul", url: "PLktQ9F8zYxofsYdBRx0z2HOuqr8Rlqa9s", tracks: 226, seconds: 49419 },
        { name: "Dance", url: "PLktQ9F8zYxodEyUMlIf2G6P0RfEFpYgkk", tracks: 145, seconds: 31546 },
        { name: "Chill", url: "PLktQ9F8zYxofNwG9ZPfD1u5_aiZfzk8Zc", tracks: 181, seconds: 41090 },
        { name: "Pop", url: "PLktQ9F8zYxodXGnMgwvmTrh0IRl4ow2CK", tracks: 84, seconds: 17607 },
        { name: "Christian", url: "PLktQ9F8zYxocjwQWtaTUBEt_vy8bFtg26", tracks: 32, seconds: 7319 },
        { name: "World Beat", url: "PLktQ9F8zYxoeFmLqBMT14uhUZkrfzK_L4", tracks: 27, seconds: 6700 },
        { name: "Latin Funk", url: "PLktQ9F8zYxocihazuv0VIVoZz2224iXI5", tracks: 4, seconds: 1174 },
        { name: "Rock", url: "PLktQ9F8zYxoftXx-hZjGMnKXQbqo9M5KF", tracks: 17, seconds: 4051 },
        { name: "Blues", url: "PLktQ9F8zYxodBxPFwvTjWNtsdmVL3GxNF", tracks: 2, seconds: 462 },
        { name: "Ballads", url: "PLktQ9F8zYxocL4HBJPNvRYbbeqszZa9c4", tracks: 15, seconds: 3448 },
        { name: "Visionary", note: "All Visionary songs", url: "PLktQ9F8zYxocoxv_WnnZHUeBGxyMyF-Cb", tracks: 181, seconds: 39355 },
        { name: "Visionary 3.1", url: "PLktQ9F8zYxofLDZeNrrCsIqCPFFoNXdzM", tracks: 61, seconds: 13060 },
        { name: "Visionary 4", url: "PLktQ9F8zYxodTjxcPl_YoyUWljAkiHYVC", tracks: 60, seconds: 13545 },
        { name: "Visionary 5", url: "PLktQ9F8zYxoevBaif7WWIC-4uUZOEgxNq", tracks: 63, seconds: 13162 },
      ],
    },
    {
      heading: "Narrow Road",
      intro: "Christian classic rock and country.",
      playlists: [
        { name: "Narrow Road", note: "Christian classic rock and country", featured: true, legacySlug: "what-the-funk-narrow-road", url: "PLNqA2f3JRVo4", tracks: 2, seconds: 605 },
      ],
    },
    {
      heading: "Rooted",
      intro: "Christian worship.",
      playlists: [
        { name: "Rooted", note: "Christian worship", featured: true, legacySlug: "what-the-funk-rooted", url: "PLktQ9F8zYxoevcI_wE4M3K0DthJ9MSTWk", tracks: 37, seconds: 9815 },
      ],
    },
    {
      heading: "Sanctified",
      intro: "Christian New Orleans second-line funk.",
      playlists: [
        { name: "Sanctified", note: "Christian New Orleans second-line funk", featured: true, url: "PLK4BVnSdL3T8", tracks: 7, seconds: 1707 },
      ],
    },
    {
      heading: "Funk Pets",
      intro: "The village pets bring their groove to the stage.",
      playlists: [
        { name: "Funk Pets", note: "Funky animal band · Original recordings", featured: true, id: "local-funk-pets", tracks: 1, seconds: 201, watchVideoId: "7FLkRAZ6vRU",
          localCovers: [{videoId: "local-funk-pets-we-came-to-play", name: "We Came to Play", artist: "Funk Pets", art: "funk-pets-cover.webp"}] },
      ],
    },
  ],
};

