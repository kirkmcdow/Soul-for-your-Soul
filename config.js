// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE to set up your music page.
//  For each playlist, paste its YouTube link (or just the ID that
//  starts with "PL…") between the quotes after `url:`.
//  Lists with an empty URL are hidden.
// ─────────────────────────────────────────────────────────────
window.MUSIC_CONFIG = {
  // YouTube Data API key (see README.md, step 1). Leave empty for live YouTube playlist playback without search.
  apiKey: "",

  title: "Music for the Spirit",
  tagline: "Music to lift your spirit and move your feet.",

  // How long a visitor's browser keeps a playlist before re-checking YouTube.
  cacheMinutes: 60,

  sections: [
    {
      heading: "Soul for Your Soul",
      intro: "Scripture, prayer, and soul. Come as you are. Every song is rooted in the teachings of Jesus.",
      playlists: [
        { name: "Soul for Your Soul", note: "The full collection · Christian soul", featured: true, url: "PLktQ9F8zYxodVZwJkmF4Yww349OuEXL5z" },
        { name: "Prayers", note: "The prayers of Jesus set to music", url: "PLQlw6hDS0Huo" },
      ],
    },
    {
      heading: "What the Funk",
      intro: "Funk, soul, and more, with songs about personal transformation and Christian faith.",
      playlists: [
        { name: "All Songs", note: "The complete What the Funk collection", featured: true, url: "PLktQ9F8zYxocLFaR0SrOe5H6CTsBELmn3" },
        { name: "Funk", url: "PLktQ9F8zYxodpzfsmCIwr4g6dTeVyrVQQ" },
        { name: "Soul", url: "PLktQ9F8zYxofsYdBRx0z2HOuqr8Rlqa9s" },
        { name: "Dance", url: "PLktQ9F8zYxodEyUMlIf2G6P0RfEFpYgkk" },
        { name: "Chill", url: "PLktQ9F8zYxofNwG9ZPfD1u5_aiZfzk8Zc" },
        { name: "Pop", url: "PLktQ9F8zYxodXGnMgwvmTrh0IRl4ow2CK" },
        { name: "Christian", url: "PLktQ9F8zYxocjwQWtaTUBEt_vy8bFtg26" },
        { name: "World Beat", url: "PLktQ9F8zYxoeFmLqBMT14uhUZkrfzK_L4" },
        { name: "Latin Funk", url: "PLktQ9F8zYxocihazuv0VIVoZz2224iXI5" },
        { name: "Rock", url: "PLktQ9F8zYxoftXx-hZjGMnKXQbqo9M5KF" },
        { name: "Blues", url: "PLktQ9F8zYxodBxPFwvTjWNtsdmVL3GxNF" },
        { name: "Ballads", url: "PLktQ9F8zYxocL4HBJPNvRYbbeqszZa9c4" },
        { name: "Visionary", note: "All Visionary songs", url: "PLktQ9F8zYxocoxv_WnnZHUeBGxyMyF-Cb" },
        { name: "Visionary 3.1", url: "PLktQ9F8zYxofLDZeNrrCsIqCPFFoNXdzM" },
        { name: "Visionary 4", url: "PLktQ9F8zYxodTjxcPl_YoyUWljAkiHYVC" },
        { name: "Visionary 5", url: "PLktQ9F8zYxoevBaif7WWIC-4uUZOEgxNq" },
      ],
    },
    {
      heading: "Narrow Road",
      intro: "Christian classic rock and country.",
      playlists: [
        { name: "Narrow Road", note: "Christian classic rock and country", featured: true, legacySlug: "what-the-funk-narrow-road", url: "PLNqA2f3JRVo4" },
      ],
    },
    {
      heading: "Rooted",
      intro: "Christian worship.",
      playlists: [
        { name: "Rooted", note: "Christian worship", featured: true, legacySlug: "what-the-funk-rooted", url: "PLktQ9F8zYxoevcI_wE4M3K0DthJ9MSTWk" },
      ],
    },
    {
      heading: "Sanctified",
      intro: "Christian New Orleans second-line funk.",
      playlists: [
        { name: "Sanctified", note: "Christian New Orleans second-line funk", featured: true, url: "PLK4BVnSdL3T8" },
      ],
    },
  ],
};
