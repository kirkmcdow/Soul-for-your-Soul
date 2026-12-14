# Soul for Your Soul · What the Funk — music page

One link that opens a simple, phone-friendly menu of the YouTube playlists.
Listeners tap a list, search by title, sort (Newest, Oldest, A–Z, Z–A, playlist order),
and play or shuffle. It reads the playlists live from YouTube, so updating a
playlist on YouTube updates the page (visitors' browsers re-check every hour).

## Set it up (about 20 minutes)

1. **Get a YouTube API key** (free)
   - Go to console.cloud.google.com → create a project.
   - *APIs & Services → Library* → enable **YouTube Data API v3**.
   - *APIs & Services → Credentials → Create credentials → API key*.
   - Edit the key: under *Application restrictions* pick **Websites** and add
     `https://kirkmcdow.github.io/*`; under *API restrictions* pick YouTube Data API v3.
2. **Edit `config.js`** on GitHub (pencil icon):
   - paste the key into `apiKey`;
   - paste each playlist's YouTube link into its `url`, and rename "Genre 1…10".
   - Playlists must be **Public** or **Unlisted**.
3. **Turn on GitHub Pages**: repo *Settings → Pages* → Source: *Deploy from a branch*,
   branch `main`, folder `/ (root)`. The page appears at
   `https://kirkmcdow.github.io/Soul-for-your-Soul/`.

Send people that link. On a phone they can use *Share → Add to Home Screen* to get an app icon.
Each list also has its own link (e.g. `…/#/what-the-funk-play-everything`).

## Notes
- Songs play in YouTube's embedded player (YouTube's rules); a video whose owner
  turned off embedding is skipped.
- Without an API key the page still works: each button plays that whole playlist
  (with Play, Shuffle and Open-in-YouTube). Search and sorting switch on once the key is added.
  Add `?demo` to the address to preview search/sort with sample songs.
- The free API allowance (10,000 units/day) covers several hundred visits a day.
