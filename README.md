# Soul for Your Soul · What the Funk

The page is published by GitHub Pages from `main`. It plays live YouTube playlists without a key.

- **Add or replace a song:** edit the corresponding playlist on YouTube. The embedded player uses that playlist’s current contents; there’s no separate song upload or database for this site.
- **Add or rename a playlist button:** edit the name, note, and playlist link in `config.js`. Keep the linked playlist Public or Unlisted and its videos embeddable. If you change its name, the page link derived from that name can change.
- **Full screen:** use the page’s Full screen control. It keeps Previous, Play/Pause, and Next under the video. If the browser does not allow fullscreen, the page expands its own player to use the available window instead. Open in YouTube is available outside the expanded player.
- **Optional search and sort:** set a website-restricted browser key for YouTube Data API v3 in `config.js`. It is not required to see or play the playlists. Do not put an unrestricted or private credential in this public repository.
