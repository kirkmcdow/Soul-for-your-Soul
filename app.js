(() => {
  const C = window.MUSIC_CONFIG;
  const $ = (s) => document.querySelector(s);
  const view = $("#view");
  const CACHE_MS = (C.cacheMinutes ?? 60) * 60e3;
  const SORTS = { newest: "Newest", oldest: "Oldest", az: "A–Z", za: "Z–A", list: "Playlist order" };

  const state = {
    sort: SORTS[localStorage.getItem("sort")] ? localStorage.getItem("sort") : "newest",
    q: "",
    songs: [],     // songs in the open view
    shown: [],     // after search + sort
    queue: [],
    qi: -1,
    player: null,
    playerReady: false,
    apiReady: false,
    errors: 0,
  };

  // ── Config ────────────────────────────────────────────────
  const idFrom = (v) => {
    const s = String(v || "").trim();
    const m = s.match(/[?&]list=([\w-]+)/);
    return m ? m[1] : s;
  };
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");
  // No API key → "simple" mode: playlist buttons that play each playlist whole.
  // Add ?demo to the URL to preview search/sort with sample songs.
  const simple = !C.apiKey;
  const demo = simple && /[?&]demo\b/.test(location.search);
  const buttonsOnly = simple && !demo;

  const sections = C.sections
    .map((s) => ({
      ...s,
      playlists: s.playlists
        .map((p) => ({ ...p, id: idFrom(p.url || p.id), section: s.heading, slug: slug(`${s.heading} ${p.name}`) }))
        .filter((p) => p.id || demo),
    }))
    .filter((s) => s.playlists.length);
  const playlists = sections.flatMap((s) => s.playlists);
  const bySlug = Object.fromEntries(playlists.flatMap(p => p.legacySlug ? [[p.slug, p], [p.legacySlug, p]] : [[p.slug, p]]));

  // ── Helpers ───────────────────────────────────────────────
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "");

  // "Song — Band — Official Audio" → name "Song", rest "Band · Official Audio"
  function splitTitle(t) {
    const parts = t.split(/\s+[—–|]\s+|\s+-\s+/);
    return { name: parts[0], rest: parts.slice(1).join(" · ") };
  }

  // Expand the whole player panel, not the iframe: controls stay underneath.
  const fullscreen = () => document.fullscreenElement || document.webkitFullscreenElement;
  const expanded = (el) => fullscreen() === el || el.classList.contains("theater");
  let screenOp = 0;
  function syncScreen() {
    document.querySelectorAll(".screen-toggle").forEach((btn) => {
      const open = expanded(btn.closest(".player-panel"));
      btn.textContent = open ? "Exit full screen" : "Full screen";
      btn.setAttribute("aria-pressed", String(open));
    });
    document.body.classList.toggle("theater-open", Boolean(document.querySelector(".player-panel.theater")));
    const appScreen = $("#home-fullscreen");
    if (appScreen) {
      const full = fullscreen() === document.documentElement;
      appScreen.textContent = full ? "Exit full screen" : "Full screen";
      appScreen.setAttribute("aria-pressed", String(full));
    }
  }
  function closeScreen(el) {
    ++screenOp;
    if (!el) return;
    el.classList.remove("theater");
    if (fullscreen() === el) {
      try { Promise.resolve((document.exitFullscreen || document.webkitExitFullscreen).call(document)).catch(() => {}); } catch {}
    }
    syncScreen();
  }
  async function goFull(el) {
    if (!el || expanded(el)) return;
    if (fullscreen() === document.documentElement) {
      el.classList.add("theater");
      syncScreen();
      return;
    }
    if (fullscreen()) return;
    const op = ++screenOp;
    const request = el.requestFullscreen || el.webkitRequestFullscreen;
    if (request) {
      try { await request.call(el); syncScreen(); return; } catch {}
    }
    if (op !== screenOp || !el.isConnected) return;
    el.classList.add("theater");
    syncScreen();
  }
  function toggleScreen(el) { expanded(el) ? closeScreen(el) : goFull(el); }
  document.addEventListener("fullscreenchange", syncScreen);
  document.addEventListener("webkitfullscreenchange", syncScreen);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeScreen(document.querySelector(".player-panel.theater"));
  });

  // Keep the phone display awake only while visible music is actually playing.
  const onPhone = matchMedia("(pointer: coarse)").matches || /android|iphone|ipad|ipod/i.test(navigator.userAgent || "");
  let listening = false, screenLock = null, wakePending = false;
  const shouldStayAwake = () => onPhone && listening && document.visibilityState === "visible";
  async function syncWakeLock() {
    if (!shouldStayAwake()) {
      const old = screenLock;
      screenLock = null;
      if (old && !old.released) await old.release().catch(() => {});
      return;
    }
    if (!navigator.wakeLock || wakePending || (screenLock && !screenLock.released)) return;
    wakePending = true;
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (!shouldStayAwake()) { await lock.release(); return; }
      screenLock = lock;
      lock.addEventListener("release", () => { if (screenLock === lock) screenLock = null; }, { once: true });
    } catch {
      // Browser or battery settings may disallow keeping the display awake.
    } finally { wakePending = false; }
  }
  function updateListening(value) {
    if (listening === value) return;
    listening = value;
    void syncWakeLock();
  }
  function playerWakeState(code) {
    if (code === YT.PlayerState.PLAYING) updateListening(true);
    else if (code !== YT.PlayerState.BUFFERING) updateListening(false);
  }
  document.addEventListener("visibilitychange", () => { void syncWakeLock(); });
  window.addEventListener("pagehide", () => updateListening(false));

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 3500);
  }

  // ── Data ──────────────────────────────────────────────────
  const inflight = {};
  function load(p) {
    if (demo) return Promise.resolve(demoSongs(p));
    const key = "pl:" + p.id;
    try {
      const c = JSON.parse(localStorage.getItem(key));
      if (c && Date.now() - c.t < CACHE_MS) return Promise.resolve(c.items);
    } catch {}
    return (inflight[p.id] ||= fetchPlaylist(p.id).then((items) => {
      try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), items })); } catch {}
      delete inflight[p.id];
      return items;
    }, (e) => { delete inflight[p.id]; throw e; }));
  }

  async function fetchPlaylist(id) {
    const items = [];
    let page = "";
    do {
      const u = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      u.search = new URLSearchParams({ part: "snippet,contentDetails", maxResults: 50, playlistId: id, key: C.apiKey, ...(page && { pageToken: page }) });
      const j = await (await fetch(u)).json();
      if (j.error) throw new Error(j.error.message);
      for (const it of j.items || []) {
        const s = it.snippet;
        if (!it.contentDetails.videoPublishedAt && /^(Private|Deleted) video$/.test(s.title)) continue;
        const th = s.thumbnails || {};
        items.push({
          videoId: it.contentDetails.videoId,
          title: s.title,
          date: it.contentDetails.videoPublishedAt || s.publishedAt,
          thumb: (th.medium || th.default || {}).url || "",
          pos: s.position,
        });
      }
      page = j.nextPageToken;
    } while (page);
    return items;
  }

  function demoSongs(p) {
    const words = ["Morning", "Grace", "River", "Light", "Groove", "Mercy", "Fire", "Home", "Rise", "Still", "Water", "Golden", "Shine", "Deep", "Free", "Love"];
    const seed = [...p.slug].reduce((a, c) => a + c.charCodeAt(0), 0);
    return Array.from({ length: 14 }, (_, i) => {
      const a = words[(seed + i * 7) % words.length], b = words[(seed + i * 3 + 5) % words.length];
      return {
        demo: true,
        videoId: `${p.slug}-${i}`,
        title: `${a} ${b} — ${p.section} — Official Audio`,
        date: new Date(2022, 0, 1 + ((seed * (i + 3)) % 1000)).toISOString(),
        thumb: "icon.jpg",
        pos: i,
      };
    });
  }

  // ── Router ────────────────────────────────────────────────
  function route({ autoplay = false } = {}) {
    closeScreen(view.querySelector(".player-panel"));
    if (state.playlistPlayer) { updateListening(false); state.playlistPlayer.destroy(); }
    state.playlistPlayer = null;
    state.onApi = null;
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    if (h === "all") return renderList(null);
    if (bySlug[h]) return renderList(bySlug[h], autoplay);
    renderHome();
  }
  window.addEventListener("hashchange", route);
  view.addEventListener("click", (e) => {
    if (!buttonsOnly || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (!document.body.classList.contains("home")) return;
    const tile = e.target.closest("a.tile[href^='#/']");
    if (!tile) return;
    const target = tile.getAttribute("href");
    if (!bySlug[target.slice(2)]) return;
    e.preventDefault();
    history.pushState(null, "", target);
    route({ autoplay: true });
  });
  $("#back").onclick = () => (state.cameFromHome ? history.back() : (location.hash = ""));

  function setHeader(title, back) {
    $("#title").textContent = title;
    document.body.classList.toggle("home", !back);
    $("#back").hidden = !back;
    document.title = title;
  }

  // ── Home ──────────────────────────────────────────────────

  // A browser shortcut is enough; do not send visitors into an install flow.
  function setupHomeHelp() {
    const homeHelp = $("#home-help");
    if (!homeHelp) return;
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    if (standalone) homeHelp.hidden = true;
    const help = $("#home-help-dialog");
    const link = new URL(location.pathname, location.origin).href;
    $("#home-link").value = link;
    const ua = navigator.userAgent || "";
    const preferred = /android/i.test(ua) ? "android"
      : /iphone|ipad|ipod/i.test(ua) || (/mac/i.test(ua) && navigator.maxTouchPoints > 1) ? "apple"
      : "desktop";
    help.querySelector(`[data-home-guide="${preferred}"]`).open = true;
    homeHelp.onclick = () => {
      if (typeof help.showModal === "function") help.showModal();
      else help.setAttribute("open", "");
    };
    $("#copy-home-link").onclick = async () => {
      try {
        await navigator.clipboard.writeText(link);
        $("#copy-home-status").textContent = "Link copied.";
      } catch {
        $("#home-link").focus();
        $("#home-link").select();
        $("#copy-home-status").textContent = "The link is selected. Choose Copy to save it.";
      }
    };
  }
  function renderHome() {
    state.cameFromHome = true;
    setHeader(C.title, false);
    view.innerHTML = `
      ${demo ? `<p class="banner">Preview mode — showing sample songs. Add your API key and playlist links in <b>config.js</b>.</p>` : ""}
      <section class="welcome" aria-label="Welcome">
        <div class="welcome-copy">
          <p class="eyebrow">Music for the Spirit</p>
          <p class="welcome-title">${esc(C.tagline)}</p>
          <p class="welcome-note">Choose a playlist. Stay for a song.</p>
        </div>
        <div class="record" aria-hidden="true"></div>
        <button class="pill home-fullscreen" id="home-fullscreen" type="button" aria-pressed="false">Full screen</button>
      </section>
      ${buttonsOnly ? "" : `<form class="search-row" id="home-search">
        <input id="hq" type="search" placeholder="Search all songs…" autocomplete="off" enterkeyhint="search">
      </form>`}
      ${sections.map((s) => {
        const library = s.playlists.find(p => p.featured);
        const lists = library ? s.playlists.filter(p => p !== library) : s.playlists;
        return `
        <section class="collection" aria-label="${esc(s.heading)}">
          ${library ? `<h2 class="collection-title"><a class="tile big" href="#/${library.slug}">
            <span class="tile-name">${esc(s.heading)}</span>
            <span class="tile-note">Full library</span>
          </a></h2>` : `<h2>${esc(s.heading)}</h2>`}
          ${s.intro ? `<p class="section-intro">${esc(s.intro)}</p>` : ""}
          ${library || lists.length ? `<div class="grid">
            ${library ? `<a class="tile library-tile" href="#/${library.slug}" aria-label="All Tracks: ${esc(s.heading)}">
              <span class="tile-name">All Tracks</span>
              <span class="tile-note">Play the full library</span>
            </a>` : ""}
            ${lists.map((p) => `
              <a class="tile" href="#/${p.slug}">
                <span class="tile-name">${esc(p.name)}</span>
                ${p.note ? `<span class="tile-note">${esc(p.note)}</span>` : ""}
              </a>`).join("")}
          </div>` : ""}
        </section>`;
      }).join("")}
      ${buttonsOnly ? "" : `<a class="tile all" href="#/all"><span class="tile-name">All songs</span><span class="tile-note">Everything, searchable</span></a>`}
      <footer class="home-help" aria-labelledby="shortcut-section-title">
        <h2 id="shortcut-section-title">Save a shortcut</h2>
        <button type="button" class="pill" id="home-help" aria-haspopup="dialog">Add to Home Screen</button>
        <p>Save a shortcut for next time.</p>
        <nav class="shortcut-video-links" aria-label="Guides for saving a shortcut">
          <a href="?guide=android" data-android-guide>Android phone: step-by-step guide</a>
          <a href="shortcut-guide.html?device=iphone&voice=3">Watch: iPhone</a>
          <a href="shortcut-guide.html?device=windows&voice=3">Watch: Windows computer</a>
          <a href="shortcut-guide.html?device=mac&voice=3">Watch: Mac computer</a>
        </nav>
      </footer>
      <dialog id="home-help-dialog" aria-labelledby="home-help-title">
        <h2 id="home-help-title">Keep the music a tap away</h2>
        <p>Save a shortcut. You don’t need to download anything.</p>
        <details data-home-guide="android">
          <summary>Android phone</summary>
          <ol>
            <li>If you came from a message, open this page in <strong>Chrome</strong> first.</li>
            <li>Tap the <strong>three dots ⋮</strong> at the top of Chrome.</li>
            <li>Tap <strong>Add to Home screen</strong> or <strong>Install and create shortcut</strong>. If you see a choice, pick <strong>Create shortcut</strong>, then tap <strong>Add</strong>.</li>
          </ol>
        </details>
        <details data-home-guide="apple">
          <summary>iPhone or iPad</summary>
          <ol>
            <li>Open this page in <strong>Safari</strong>.</li>
            <li>Tap <strong>Share</strong> (the square with an upward arrow). If you don’t see it, tap <strong>More ⋯</strong> first.</li>
            <li>Scroll to <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>. If you see <strong>Open as Web App</strong>, you can turn it off to keep opening in Safari.</li>
          </ol>
        </details>
        <details data-home-guide="desktop">
          <summary>Computer</summary>
          <p>To bookmark this page, press <strong>Ctrl + D</strong> on Windows or <strong>⌘ + D</strong> on a Mac.</p>
        </details>
        <details>
          <summary>Need to open it in another browser?</summary>
          <p>Copy this link and paste it into Chrome or Safari.</p>
          <input type="url" id="home-link" aria-label="Music for the Spirit link" readonly>
          <button type="button" class="pill" id="copy-home-link">Copy link</button>
          <p id="copy-home-status" role="status"></p>
        </details>
        <form method="dialog"><button class="pill primary" type="submit">Done</button></form>
      </dialog>
    `;
    setupHomeHelp();
    syncScreen();
    $("#home-fullscreen").onclick = async () => {
      const root = document.documentElement;
      try {
        if (fullscreen() === root) {
          const exitFull = document.exitFullscreen || document.webkitExitFullscreen;
          if (!exitFull) throw Error("unsupported");
          await exitFull.call(document);
        } else {
          const request = root.requestFullscreen || root.webkitRequestFullscreen;
          if (!request) throw Error("unsupported");
          await request.call(root);
        }
        syncScreen();
      } catch {
        toast("Your browser limits full screen here. The player still expands when you press Play.");
      }
    };
    if (!buttonsOnly) $("#home-search").onsubmit = (e) => {
      e.preventDefault();
      state.q = $("#hq").value.trim();
      location.hash = "#/all";
    };
    window.scrollTo(0, 0);
  }

  // ── List ──────────────────────────────────────────────────
  async function renderList(p, autoplay = false) {
    if (buttonsOnly) return p ? renderPlaylist(p, autoplay) : (location.hash = "");
    setHeader(p ? p.name : "All songs", true);
    const q = p ? "" : state.q;
    state.q = "";
    view.innerHTML = `
      ${p && p.featured ? "" : p ? `<p class="crumb">${esc(p.section)}</p>` : ""}
      <div class="search-row">
        <input id="q" type="search" placeholder="Search by title…" value="${esc(q)}" autocomplete="off" enterkeyhint="search">
      </div>
      <div class="sorts" role="group" aria-label="Sort">
        ${Object.entries(SORTS).map(([k, v]) => `<button data-sort="${k}" class="${k === state.sort ? "on" : ""}">${v}</button>`).join("")}
      </div>
      <div class="list-bar"><span id="count"></span>
        <span><button id="play-all" class="pill">▶ Play</button> <button id="shuffle" class="pill">⤮ Shuffle</button></span>
      </div>
      <ol id="songs" class="songs"><li class="msg">Loading…</li></ol>
    `;
    window.scrollTo(0, 0);
    if (!p) view.querySelector(".sorts [data-sort=list]").hidden = true;

    const qi = $("#q");
    let t;
    qi.oninput = () => { clearTimeout(t); t = setTimeout(draw, 120); };
    qi.onkeydown = (e) => e.key === "Enter" && qi.blur();
    view.querySelector(".sorts").onclick = (e) => {
      const k = e.target.dataset.sort;
      if (!k) return;
      state.sort = k;
      localStorage.setItem("sort", k);
      view.querySelectorAll(".sorts button").forEach((b) => b.classList.toggle("on", b.dataset.sort === k));
      draw();
    };
    $("#play-all").onclick = () => startQueue(state.shown, 0);
    $("#shuffle").onclick = () => startQueue(shuffle([...state.shown]), 0);
    $("#songs").onclick = (e) => {
      const li = e.target.closest("[data-i]");
      if (li) startQueue(state.shown, +li.dataset.i);
    };

    const token = (state.token = {});
    try {
      const lists = await Promise.all((p ? [p] : playlists).map(load));
      if (token !== state.token) return;
      const seen = new Set();
      state.songs = lists.flat().filter((s) => !seen.has(s.videoId) && seen.add(s.videoId));
      if (!p && state.sort === "list") state.sort = "newest";
      draw();
    } catch (e) {
      if (token !== state.token) return;
      $("#songs").innerHTML = `<li class="msg">Couldn't load from YouTube: ${esc(e.message)}</li>`;
    }
  }

  // ── Simple mode: one playlist, played whole by YouTube's player ──
  function renderPlaylist(p, autoplay = false) {
    const playlistUrl = `https://www.youtube.com/playlist?list=${encodeURIComponent(p.id)}`;
    const youtubeLink = (extraClass = "") => `<a class="pill ${extraClass}" data-youtube-handoff href="${playlistUrl}" target="_blank" rel="noopener">Open in YouTube ↗</a>`;
    setHeader(p.featured ? `${p.section} · All Tracks` : p.name, true);
    view.innerHTML = `
      <p class="crumb">${esc(p.section)}</p>
      ${p.note ? `<p class="section-intro">${esc(p.note)}</p>` : ""}
      <section class="player-panel pl-panel" aria-label="${esc(p.name)} player">
        <div class="pl-frame"><div id="pl-player"></div></div>
        <p class="autoplay-note" id="autoplay-note" role="status" hidden>Tap Play to start listening.</p>
        <div class="transport" role="group" aria-label="Playback controls">
          <button id="pl-prev" class="pill" disabled>‹ Prev</button>
          <button id="pl-play" class="pill primary" disabled>▶ Play</button>
          <button id="pl-next" class="pill" disabled>Next ›</button>
          <button id="pl-screen" class="pill screen-toggle" aria-pressed="false">Full screen</button>
        </div>
        <div class="pl-full-handoff"><button id="pl-full-shuffle" class="pill" disabled>⤮ Shuffle</button>${youtubeLink()}</div>
      </section>
      <div class="pl-actions">
        <button id="pl-shuffle" class="pill" disabled>⤮ Shuffle</button>
        ${youtubeLink()}
      </div>`;
    window.scrollTo(0, 0);
    let pl, ready = false, started = false, autoExpanded = false;
    const autoExpand = () => {
      if (autoExpanded) return;
      autoExpanded = true;
      goFull(panel);
    };
    const panel = view.querySelector(".pl-panel");
    const playButton = $("#pl-play");
    const autoplayNote = $("#autoplay-note");
    const make = () => {
      if (!panel.isConnected) return;
      pl = state.playlistPlayer = new YT.Player("pl-player", {
        playerVars: { listType: "playlist", list: p.id, playsinline: 1, rel: 0, controls: 1, fs: 0, origin: location.origin, autoplay: autoplay ? 1 : 0 },
        events: {
          onReady: (e) => {
            ready = true;
            panel.querySelectorAll("button").forEach(b => b.disabled = false);
            $("#pl-shuffle").disabled = false;
            if (autoplay && e.target.getPlayerState() !== YT.PlayerState.PLAYING) e.target.playVideo();
          },
          onAutoplayBlocked: () => {
            if (!panel.isConnected) return;
            playButton.textContent = "▶ Play";
            autoplayNote.hidden = false;
          },
          onStateChange: (e) => {
            if (!panel.isConnected) return;
            playerWakeState(e.data);
            const playing = e.data === YT.PlayerState.PLAYING || e.data === YT.PlayerState.BUFFERING;
            if (e.data === YT.PlayerState.PLAYING) {
              started = true;
              autoplayNote.hidden = true;
              updateHandoff();
              autoExpand();
            }
            playButton.textContent = playing ? "❚❚ Pause" : "▶ Play";
          },
          onError: () => { updateListening(false); toast("Can't play this song here. Try Next or Open in YouTube."); },
        },
      });
    };
    function updateHandoff() {
      let url = playlistUrl, exact = false;
      if (ready && started) {
        try {
          const current = new URL(pl.getVideoUrl(), "https://www.youtube.com");
          const id = current.searchParams.get("v") || pl.getPlaylist()?.[pl.getPlaylistIndex()];
          if (/^[a-zA-Z0-9_-]{11}$/.test(id || "")) {
            const watch = new URL("https://www.youtube.com/watch");
            watch.searchParams.set("v", id);
            watch.searchParams.set("list", p.id);
            const elapsed = Number(pl.getCurrentTime());
            if (Number.isFinite(elapsed) && elapsed >= 1) watch.searchParams.set("t", `${Math.floor(elapsed)}s`);
            url = watch.href;
            exact = true;
          }
        } catch { /* Playlist link is the fallback. */ }
      }
      view.querySelectorAll("[data-youtube-handoff]").forEach(a => a.href = url);
      return exact;
    }
    view.querySelectorAll("[data-youtube-handoff]").forEach(a => {
      a.addEventListener("focus", updateHandoff);
      a.addEventListener("pointerdown", updateHandoff);
      a.addEventListener("click", (e) => {
        const exact = updateHandoff();
        if (exact && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
          try { pl.pauseVideo(); } catch {}
        }
      });
    });
    state.apiReady ? make() : (state.onApi = make);
    if (autoplay) autoExpand();
    $("#pl-screen").onclick = () => { autoExpanded = true; toggleScreen(panel); };
    $("#pl-prev").onclick = () => { if (ready) pl.previousVideo(); };
    $("#pl-next").onclick = () => { if (ready) pl.nextVideo(); };
    playButton.onclick = () => {
      if (!ready) return;
      autoplayNote.hidden = true;
      const phase = pl.getPlayerState();
      if (phase === YT.PlayerState.PLAYING || phase === YT.PlayerState.BUFFERING) return pl.pauseVideo();
      if (!started) { started = true; autoExpand(); pl.playVideoAt(0); }
      else pl.playVideo();
    };
    $("#pl-shuffle").onclick = $("#pl-full-shuffle").onclick = () => {
      if (!ready) return;
      started = true;
      autoExpand();
      pl.setShuffle(true);
      pl.playVideoAt(0);
    };
  }

  function draw() {
    const words = norm($("#q")?.value || "").split(/\s+/).filter(Boolean);
    let list = state.songs.filter((s) => { const t = norm(s.title); return words.every((w) => t.includes(w)); });
    const name = (s) => norm(splitTitle(s.title).name);
    const cmp = {
      newest: (a, b) => (b.date || "").localeCompare(a.date || ""),
      oldest: (a, b) => (a.date || "").localeCompare(b.date || ""),
      az: (a, b) => name(a).localeCompare(name(b)),
      za: (a, b) => name(b).localeCompare(name(a)),
      list: (a, b) => a.pos - b.pos,
    }[state.sort];
    list = [...list].sort(cmp);
    state.shown = list;
    $("#count").textContent = `${list.length} song${list.length === 1 ? "" : "s"}`;
    const cur = state.queue[state.qi]?.videoId;
    $("#songs").innerHTML = list.length
      ? list.map((s, i) => {
          const { name, rest } = splitTitle(s.title);
          return `<li data-i="${i}" data-v="${esc(s.videoId)}" class="${s.videoId === cur ? "playing" : ""}">
            <img src="${esc(s.thumb)}" alt="" loading="lazy">
            <div class="meta"><div class="name">${esc(name)}</div><div class="sub">${esc(rest)}</div></div>
            <div class="date">${fmtDate(s.date)}</div>
          </li>`;
        }).join("")
      : `<li class="msg">No songs match.</li>`;
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // ── Player ────────────────────────────────────────────────
  function startQueue(list, i) {
    if (!list.length) return;
    if (list[i].demo) return toast("Preview mode — add your API key in config.js to play real songs.");
    state.queue = list;
    state.errors = 0;
    play(i);
    goFull($("#player-wrap"));
  }

  function play(i) {
    const s = state.queue[i];
    if (!s) return;
    state.qi = i;
    const { name, rest } = splitTitle(s.title);
    $("#now-title").textContent = name;
    $("#now-sub").textContent = rest;
    $("#player-wrap").hidden = false;
    document.querySelectorAll(".songs li").forEach((li) => li.classList.toggle("playing", li.dataset.v === s.videoId));
    if (state.playerReady) state.player.loadVideoById(s.videoId);
    else ensurePlayer();
  }

  function ensurePlayer() {
    if (state.player || !state.apiReady || state.qi < 0) return;
    state.player = new YT.Player("player", {
      videoId: state.queue[state.qi].videoId,
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, controls: 1, fs: 0, origin: location.origin },
      events: {
        onReady: (e) => {
          state.playerReady = true;
          const v = state.queue[state.qi]?.videoId;
          if (v && e.target.getVideoData?.().video_id !== v) e.target.loadVideoById(v);
          else e.target.playVideo();
        },
        onStateChange: (e) => {
          playerWakeState(e.data);
          if (e.data === YT.PlayerState.PLAYING) state.errors = 0;
          if (e.data === YT.PlayerState.ENDED) next();
        },
        onError: () => {
          updateListening(false);
          if (++state.errors < 5) { toast("That song can't play here — skipping."); next(); }
        },
      },
    });
  }
  window.onYouTubeIframeAPIReady = () => { state.apiReady = true; state.onApi?.(); state.onApi = null; ensurePlayer(); };

  function next() { if (state.qi < state.queue.length - 1) play(state.qi + 1); }
  $("#player-wrap").classList.add("player-panel");
  $("#queue-screen").onclick = () => toggleScreen($("#player-wrap"));
  $("#queue-toggle").onclick = () => {
    if (!state.playerReady) return;
    const p = state.player;
    if (p.getPlayerState() === YT.PlayerState.PLAYING || p.getPlayerState() === YT.PlayerState.BUFFERING) p.pauseVideo();
    else p.playVideo();
  };
  $("#next").onclick = next;
  $("#prev").onclick = () => {
    if (state.playerReady && state.player.getCurrentTime() > 4) state.player.seekTo(0);
    else if (state.qi > 0) play(state.qi - 1);
  };

  // A non-modal card that stays on the real page people want to save.
  function setupAndroidWalkthrough() {
    const card = $("#android-walkthrough");
    const steps = [
      { title:"Open this page in Chrome", body:"If you already see Chrome’s address bar, you’re in the right place. If you opened from a message, copy the music link below. Open Chrome, then paste it into the address bar.", example:"Chrome browser", copy:true },
      { title:"Tap Chrome’s three dots", body:"Look next to Chrome’s address bar. Tap the three dots, then choose Install and create shortcut. On some phones it says Add to Home screen.", example:"⋮  →  Install and create shortcut" },
      { title:"Choose Create shortcut", body:"If Chrome gives you a choice, tap Create shortcut, not Install. Keep the name Music for the Spirit, then tap Add.", example:"Create shortcut  →  Add" },
      { title:"Find the new icon", body:"Go to your phone’s home screen and look for Music for the Spirit. If it isn’t on the first screen, swipe to the next one. Tap the icon anytime to come back.", example:"Music for the Spirit  ·  Home screen" }
    ];
    const link = new URL(location.pathname,location.origin).href;
    const title = $("#walk-title"), move = $("#walk-move"), next = $("#walk-next");
    const back = $("#walk-back"), grip = $("#walk-grip"), address = $("#walk-address");
    let step=0, placement="bottom", drag=null, origin=null;
    address.value=link;
    const redraw = () => {
      const s=steps[step];
      $("#walk-number").textContent=`Android · Step ${step+1} of ${steps.length}`;
      title.textContent=s.title;
      $("#walk-copy").textContent=s.body;
      $("#walk-example").textContent=s.example;
      $("#walk-utilities").hidden=!s.copy;
      address.hidden=true;
      $("#walk-status").textContent="";
      back.hidden=step===0;
      next.textContent=step===steps.length-1?"Done":"Next step ›";
      card.scrollTop=0;
      title.focus({preventScroll:true});
    };
    const bounds = () => {
      const vv=window.visualViewport;
      return { left:vv?.offsetLeft??0, top:vv?.offsetTop??0, width:vv?.width??innerWidth, height:vv?.height??innerHeight };
    };
    function park(side) {
      placement=side;
      const b=bounds(), r=card.getBoundingClientRect();
      card.style.left=`${Math.max(8+b.left,b.left+(b.width-r.width)/2)}px`;
      card.style.top=`${side==="top"?b.top+9:Math.max(b.top+9,b.top+b.height-r.height-12)}px`;
      move.textContent=side==="top"?"Move to bottom":"Move to top";
    }
    function constrain() {
      if (card.hidden) return;
      if (placement!=="free") return park(placement);
      const b=bounds(), r=card.getBoundingClientRect();
      const x=Math.max(b.left+8,Math.min(r.left,b.left+b.width-r.width-8));
      const y=Math.max(b.top+8,Math.min(r.top,b.top+b.height-r.height-8));
      card.style.left=`${x}px`;
      card.style.top=`${y}px`;
      move.textContent=y+r.height/2>b.top+b.height/2?"Move to top":"Move to bottom";
    }
    function open(from=null) {
      origin=from;step=0;card.hidden=false;redraw();park("bottom");
    }
    function close() {
      if(card.hidden)return;
      card.hidden=true;
      if (origin?.isConnected) origin.focus({preventScroll:true});
    }
    move.onclick=()=>park(move.textContent==="Move to top"?"top":"bottom");
    next.onclick=()=>{if(step===steps.length-1)return close();step++;redraw();constrain();};
    back.onclick=()=>{if(step){step--;redraw();constrain();}};
    $("#walk-close").onclick=close;
    card.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();close();}});
    grip.addEventListener("pointerdown",e=>{
      if(e.button!==0) return;
      const r=card.getBoundingClientRect();
      drag={x:e.clientX-r.left,y:e.clientY-r.top,id:e.pointerId};
      placement="free";
      grip.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    grip.addEventListener("pointermove",e=>{
      if (!drag||drag.id!==e.pointerId) return;
      card.style.left=`${e.clientX-drag.x}px`;
      card.style.top=`${e.clientY-drag.y}px`;
      constrain();
    });
    for(const evt of ["pointerup","pointercancel","lostpointercapture"])grip.addEventListener(evt,()=>{drag=null;});
    window.addEventListener("resize",constrain);
    window.visualViewport?.addEventListener("resize",constrain);
    window.visualViewport?.addEventListener("scroll",constrain);
    $("#walk-copy-link").onclick=async()=>{
      try{await navigator.clipboard.writeText(link);$("#walk-status").textContent="Copied. Open Chrome and paste into the address bar.";}
      catch{address.hidden=false;address.focus();address.select();$("#walk-status").textContent="The link is selected. Choose Copy.";}
      constrain();
    };
    view.addEventListener("click",e=>{
      const a=e.target.closest("[data-android-guide]");
      if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();open(a);
    });
    const url=new URL(location.href);
    if(url.searchParams.get("guide")==="android"){
      // Save the clean music URL, not a shortcut that opens this guide every time.
      url.searchParams.delete("guide");
      history.replaceState(history.state,"",url);
      open();
    }
  }

  route();
  setupAndroidWalkthrough();
})();
