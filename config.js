// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE to set up your music page.
//  For each playlist, paste its YouTube link (or just the ID that
//  starts with "PL…") between the quotes after `url:`.
//  Lists with an empty url are hidden once the API key is set.
// ─────────────────────────────────────────────────────────────
window.MUSIC_CONFIG = {
  // YouTube Data API key (see README.md, step 1). Leave empty to preview with demo songs.
  apiKey: "",

  title: "Soul for Your Soul · What the Funk",
  tagline: "Tap a list, search, sort, and play.",

  // How long a visitor's browser keeps a playlist before re-checking YouTube.
  cacheMinutes: 60,

  sections: [
    {
      heading: "Soul for Your Soul",
      playlists: [
        { name: "Soul for Your Soul", note: "The full collection", featured: true, url: "" },
      ],
    },
    {
      heading: "What the Funk",
      playlists: [
        { name: "Play Everything", note: "The master list", featured: true, url: "" },
        // Rename these to your genre playlists and paste their links:
        { name: "Genre 1", url: "" },
        { name: "Genre 2", url: "" },
        { name: "Genre 3", url: "" },
        { name: "Genre 4", url: "" },
        { name: "Genre 5", url: "" },
        { name: "Genre 6", url: "" },
        { name: "Genre 7", url: "" },
        { name: "Genre 8", url: "" },
        { name: "Genre 9", url: "" },
        { name: "Genre 10", url: "" },
      ],
    },
  ],
};
