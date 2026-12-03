// Pocket song analysis — runs in the browser on a song file.
// Finds: tempo and beats, where bar 1 falls, the key, a chord for each bar (or half bar),
// and the song's sections (intro / verse / chorus / bridge / outro) from what repeats.
// Usage: const chart = await PocketAnalyze(arrayBuffer, (pct, msg) => {...})
(function () {
  const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const tick = () => new Promise(r => setTimeout(r, 0));

  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < h; k++) {
          const a = i + k, b = a + h, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
          const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }

  // Short-time spectrum: calls each(frameIndex, magnitudes) for every frame.
  async function spectra(y, N, hop, each, prog) {
    const win = new Float32Array(N).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
    const re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(N / 2);
    const frames = Math.max(0, Math.floor((y.length - N) / hop) + 1);
    for (let f = 0; f < frames; f++) {
      const o = f * hop;
      for (let i = 0; i < N; i++) { re[i] = y[o + i] * win[i]; im[i] = 0; }
      fft(re, im);
      for (let k = 0; k < N / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
      each(f, mag);
      if (f % 400 === 0) { prog && prog(f / frames); await tick(); }
    }
    return frames;
  }

  const norm = v => { let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s) || 1; return v.map(x => x / s); };
  const cos = (a, b) => { let s = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return s / (Math.sqrt(na * nb) || 1); };
  const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const std = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))) || 1; };
  const add = (a, b) => { for (let i = 0; i < a.length; i++) a[i] += b[i]; return a; };

  window.PocketAnalyze = async function (arrayBuffer, progress = () => {}) {
    progress(2, 'Decoding the song…');
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const tmp = new Ctx();
    const decoded = await tmp.decodeAudioData(arrayBuffer);
    tmp.close && tmp.close();
    const sr = 22050;
    const off = new OfflineAudioContext(1, Math.ceil(decoded.duration * sr), sr);
    const s = off.createBufferSource(); s.buffer = decoded; s.connect(off.destination); s.start();
    const y = (await off.startRendering()).getChannelData(0);

    // ---- 1. Onset strength (where notes and drum hits start) ----
    const N1 = 1024, H1 = 512, fr = sr / H1;
    const onset = [], low = [], rms = [];
    let prev = null;
    const lowBins = Math.round(150 * N1 / sr);
    await spectra(y, N1, H1, (f, m) => {
      let flux = 0, lf = 0, e = 0;
      const cur = new Float32Array(m.length);
      for (let k = 1; k < m.length; k++) {
        cur[k] = Math.log1p(100 * m[k]); e += m[k] * m[k];
        if (prev) { const d = cur[k] - prev[k]; if (d > 0) { flux += d; if (k <= lowBins) lf += d; } }
      }
      onset.push(flux); low.push(lf); rms.push(Math.sqrt(e)); prev = cur;
    }, p => progress(5 + 25 * p, 'Listening for the beat…'));
    const n = onset.length;
    // remove slow trend so only sharp attacks count
    const W = Math.round(fr), O = new Float32Array(n);
    for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let j = Math.max(0, i - W); j < Math.min(n, i + W); j++) { a += onset[j]; c++; } O[i] = Math.max(0, onset[i] - a / c); }
    const sO = std(Array.from(O)); for (let i = 0; i < n; i++) O[i] /= sO;

    // ---- 2. Tempo: the repeating period of the onsets, favouring 70–160 bpm ----
    let bestL = 0, bestS = -1;
    const lagScore = L => { let s = 0; for (let i = L; i < n; i++) s += O[i] * O[i - L]; return s / (n - L); };
    for (let L = Math.floor(fr * 60 / 200); L <= Math.ceil(fr * 60 / 55); L++) {
      const bpm = 60 * fr / L, w = Math.exp(-0.5 * (Math.log2(bpm / 112) / 0.8) ** 2);
      const sc = lagScore(L) * w;
      if (sc > bestS) { bestS = sc; bestL = L; }
    }
    progress(35, 'Finding the downbeat…'); await tick();

    // ---- 3. Beat tracking (dynamic programming: strong onsets, steady spacing) ----
    const P = bestL, C = new Float32Array(n), back = new Int32Array(n).fill(-1), tight = 100;
    for (let t = 0; t < n; t++) {
      let best = -Infinity, bi = -1;
      for (let tau = Math.max(0, t - 2 * P); tau <= t - Math.round(P / 2); tau++) {
        const v = C[tau] - tight * Math.log((t - tau) / P) ** 2;
        if (v > best) { best = v; bi = tau; }
      }
      C[t] = O[t] + (bi >= 0 ? best : 0); back[t] = bi;
    }
    let t = n - 1, bm = -Infinity;
    for (let i = Math.max(0, n - P); i < n; i++) if (C[i] > bm) { bm = C[i]; t = i; }
    const beatF = [];
    while (t >= 0) { beatF.unshift(t); t = back[t]; }
    const beatT = beatF.map(f => (f * H1 + N1 / 2) / sr);
    const ivals = beatT.slice(1).map((b, i) => b - beatT[i]).sort((a, b) => a - b);
    let tempo = 60 / ivals[Math.floor(ivals.length / 2)];
    if (tempo > 165) tempo /= 2; if (tempo < 62) tempo *= 2;

    // ---- 4. Pitch content (chroma) for each beat ----
    const N2 = 8192, H2 = 2048, nb = beatT.length;
    const beatC = Array.from({ length: nb }, () => new Float32Array(12));
    const beatB = Array.from({ length: nb }, () => new Float32Array(12));
    const pcOf = new Int8Array(N2 / 2).fill(-1), isBass = new Uint8Array(N2 / 2);
    for (let k = 1; k < N2 / 2; k++) {
      const f = k * sr / N2; if (f < 40 || f > 2000) continue;
      pcOf[k] = ((Math.round(69 + 12 * Math.log2(f / 440)) % 12) + 12) % 12;
      isBass[k] = f < 200 ? 1 : 0;
    }
    let bi2 = 0;
    await spectra(y, N2, H2, (f, m) => {
      const tc = (f * H2 + N2 / 2) / sr;
      while (bi2 < nb - 1 && beatT[bi2 + 1] <= tc) bi2++;
      if (tc < beatT[0]) return;
      for (let k = 1; k < m.length; k++) {
        const pc = pcOf[k]; if (pc < 0) continue;
        const v = Math.sqrt(m[k]);
        if (k * sr / N2 >= 60) beatC[bi2][pc] += v;
        if (isBass[k]) beatB[bi2][pc] += v;
      }
    }, p => progress(40 + 35 * p, 'Hearing the chords…'));

    // ---- 5. Downbeat: bar 1 is where the kick lands and chords tend to change ----
    const lowAt = beatF.map(f => { let m = 0; for (let j = Math.max(0, f - 2); j <= Math.min(n - 1, f + 2); j++) m = Math.max(m, low[j]); return m; });
    const change = beatC.map((c, i) => i ? 1 - cos(c, beatC[i - 1]) : 0);
    const zl = std(lowAt), zc = std(change);
    let phase = 0, ps = -Infinity;
    for (let p = 0; p < 4; p++) {
      const sc = mean(beatC.map((_, i) => i % 4 === p ? lowAt[i] / zl + 1.5 * change[i] / zc : null).filter(x => x !== null));
      if (sc > ps) { ps = sc; phase = p; }
    }

    // ---- 6. Bars ----
    const beatE = beatT.map((b, i) => {
      const a = Math.floor(b * fr), e = Math.floor((beatT[i + 1] || b + 60 / tempo) * fr);
      return mean(rms.slice(a, Math.max(a + 1, e)));
    });
    let bars = [];
    for (let b = phase; b + 3 < nb; b += 4) {
      const ch = new Float32Array(12), bs = new Float32Array(12), h1 = new Float32Array(12), h2 = new Float32Array(12), hb1 = new Float32Array(12), hb2 = new Float32Array(12);
      for (let k = 0; k < 4; k++) { add(ch, beatC[b + k]); add(bs, beatB[b + k]); add(k < 2 ? h1 : h2, beatC[b + k]); add(k < 2 ? hb1 : hb2, beatB[b + k]); }
      bars.push({ t: beatT[b], ch, bs, h: [h1, h2], hb: [hb1, hb2], e: mean(beatE.slice(b, b + 4)) });
    }
    // drop near-silent bars at the start and end
    const eMax = Math.max(...bars.map(b => b.e));
    while (bars.length && bars[0].e < eMax * 0.06) bars.shift();
    while (bars.length && bars[bars.length - 1].e < eMax * 0.06) bars.pop();
    if (bars.length < 8) throw new Error('Could not find a steady beat in this file.');
    progress(80, 'Working out the key…'); await tick();

    // ---- 7. Key (Krumhansl–Schmuckler profiles) ----
    const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
    const MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
    const tot = new Float32Array(12); bars.forEach(b => add(tot, norm(b.ch)));
    let key = { pc: 0, minor: false }, ks = -2;
    for (let pc = 0; pc < 12; pc++) for (const [prof, minor] of [[MAJ, false], [MIN, true]]) {
      const r = cos(Array.from(tot).map(x => x - mean(Array.from(tot))), prof.map((_, i) => prof[(i - pc + 12) % 12] - mean(prof)));
      if (r > ks) { ks = r; key = { pc, minor }; }
    }
    const majPc = key.minor ? (key.pc + 3) % 12 : key.pc;
    const diat = new Set([[0, 0], [2, 1], [4, 1], [5, 0], [7, 0], [9, 1]].map(([iv, m]) => ((majPc + iv) % 12) + (m ? 'm' : '')));

    // ---- 8. Chords: best-matching major/minor triad, helped by the bass note and the key ----
    const chordFor = (ch, bs) => {
      const c = norm(Array.from(ch)), b = Array.from(bs), bmx = Math.max(...b) || 1;
      let best = null, bsc = -9, second = -9;
      for (let r = 0; r < 12; r++) for (const m of [0, 1]) {
        const tpl = new Array(12).fill(0); tpl[r] = 1; tpl[(r + (m ? 3 : 4)) % 12] = 1; tpl[(r + 7) % 12] = 1;
        const sc = cos(c, tpl) + 0.35 * b[r] / bmx + (diat.has(r + (m ? 'm' : '')) ? 0.08 : 0);
        if (sc > bsc) { second = bsc; bsc = sc; best = { r, m }; } else if (sc > second) second = sc;
      }
      return { name: NAMES[best.r] + (best.m ? 'm' : ''), sc: bsc };
    };
    bars.forEach(b => {
      const whole = chordFor(b.ch, b.bs), a = chordFor(b.h[0], b.hb[0]), z = chordFor(b.h[1], b.hb[1]);
      b.chord = a.name !== z.name && a.sc > whole.sc + 0.02 && z.sc > whole.sc + 0.02 ? a.name + ' ' + z.name : whole.name;
    });
    progress(88, 'Finding the sections…'); await tick();

    // ---- 9. Sections ----
    // Each bar is described by its own and the next 3 bars' pitch content, so repeats of a whole phrase stand out.
    const nB = bars.length;
    const D = bars.map((_, i) => norm([0, 1, 2, 3].flatMap(k => Array.from(bars[Math.min(i + k, nB - 1)].ch).map(x => x / (Math.hypot(...bars[Math.min(i + k, nB - 1)].ch) || 1)))));
    const raw = D.map(a => D.map(b => cos(a, b))), flat = raw.flat(), mu = mean(flat), sd = std(flat);
    const Z = raw.map(r => r.map(v => (v - mu) / sd));
    const blockMean = (a0, a1, b0, b1) => { let s = 0, c = 0; for (let i = a0; i < a1; i++) for (let j = b0; j < b1; j++) { s += Z[i][j]; c++; } return s / (c || 1); };
    const novelty = (b, w) => { const lo = Math.max(0, b - w), hi = Math.min(nB, b + w); return blockMean(lo, b, lo, b) + blockMean(b, hi, b, hi) - 2 * blockMean(lo, b, b, hi); };
    const eArr = bars.map(b => b.e), eMu = mean(eArr), eS = std(eArr), ez = eArr.map(e => (e - eMu) / eS);
    const score = [];
    for (let b = 2; b < nB - 1; b++) {
      const ej = Math.abs(mean(ez.slice(b, b + 4)) - mean(ez.slice(Math.max(0, b - 4), b)));
      score.push({ b, v: (novelty(b, 4) + 0.5 * novelty(b, 8) + 0.8 * ej) * (b % 4 === 0 ? 1 : b % 2 === 0 ? 0.85 : 0.6) });
    }
    // keep the strongest changes, about one per 10 bars, at least 4 bars apart
    const K = Math.max(3, Math.round(nB / 10)), cuts = [];
    score.sort((p, q) => q.v - p.v).forEach(({ b }) => { if (cuts.length < K && cuts.every(c => Math.abs(b - c) >= 4)) cuts.push(b); });
    cuts.sort((p, q) => p - q);
    const segs = [0, ...cuts].map((a, i) => ({ a, z: cuts[i] ?? nB }));
    const segSim = (p, q) => { const L = Math.min(p.z - p.a, q.z - q.a); let s = 0; for (let k = 0; k < L; k++) s += Z[p.a + k][q.a + k]; return s / L; };
    segs.forEach(sg => { sg.e = mean(ez.slice(sg.a, sg.z)); });
    let nextId = 0;
    segs.forEach((sg, i) => {
      let best = -9, bj = -1;
      for (let j = 0; j < i; j++) { const v = segSim(sg, segs[j]); if (v > best) { best = v; bj = j; } }
      sg.id = best > 0.9 ? segs[bj].id : nextId++;
    });
    // name the groups: repeated + loudest = chorus, other repeated = verse, single ones by position
    const count = {}, energy = {};
    segs.forEach(sg => { count[sg.id] = (count[sg.id] || 0) + 1; (energy[sg.id] = energy[sg.id] || []).push(sg.e); });
    const repeated = Object.keys(count).filter(k => count[k] > 1).map(Number).sort((a, b) => mean(energy[b]) - mean(energy[a]));
    const chorusId = repeated[0], verseId = repeated[1];
    const loudest = segs.reduce((m, sg) => sg.e > m.e ? sg : m, segs[0]);
    segs.forEach((sg, i) => {
      sg.name = sg.id === chorusId ? 'Chorus' : sg.id === verseId ? 'Verse'
        : i === 0 ? 'Intro' : i === segs.length - 1 ? 'Outro'
        : chorusId === undefined && sg === loudest ? 'Chorus' : i === 1 ? 'Verse' : 'Bridge';
    });
    const sections = [];
    segs.forEach(sg => { const last = sections[sections.length - 1]; if (!last || last.name !== sg.name) sections.push({ name: sg.name, start: sg.a }); });
    progress(100, 'Done.');
    return {
      tempo: Math.round(tempo), key: NAMES[key.pc] + (key.minor ? 'm' : ''),
      duration: +decoded.duration.toFixed(1),
      barTimes: bars.map(b => +b.t.toFixed(2)), chords: bars.map(b => b.chord), sections
    };
  };
})();
