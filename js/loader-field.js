/* =========================================================
   The splash (shared by js/loader-worker.js and the main-thread fallback in js/loader.js): on black, only the loading
   percentage, built out of monospace characters — every cell inside the number's shape carries a dense glyph that
   slowly cycles and breathes. The number counts up smoothly. At 100 it hands over: it reports every one of its
   characters (the portrait's dust starts from exactly those spots, js/dust.js) and each character melts into a point
   and fades while the dust lifts off and flies into the face.
   ========================================================= */
self.LoaderField = (canvas) => {
  const x = canvas.getContext("2d");
  const HEAVY = "08@#%&$BMWQR".split(""); // the inkiest characters, so the number reads solid
  const mc = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(1, 1) : document.createElement("canvas");
  const mx = mc.getContext("2d", { willReadFrequently: true });
  let W = 0, H = 0, CW = 10, CH = 14, cols = 0, rows = 0, mask = null, cells = [], maskFor = -1, font = "Georgia, serif";
  let shown = 0, target = 0, outAt = -1, outDur = 1, last = 0, pending = null;
  const t0 = performance.now();
  const hash = (i, j, k = 0) => { let h = (i * 374761393 + j * 668265263 + k * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  const size = (w, h, dpr) => {
    W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    CW = w < 760 ? 7 : 10; CH = w < 760 ? 10 : 14;
    cols = Math.ceil(w / CW); rows = Math.ceil(h / CH);
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.textBaseline = "top";
    maskFor = -1;
  };
  // the number, drawn at screen size into a grid-sized mask (one pixel per cell); the cells inside it are the characters
  const buildMask = (num) => {
    maskFor = num; mc.width = cols; mc.height = rows;
    mx.setTransform(1 / CW, 0, 0, 1 / CH, 0, 0); mx.clearRect(0, 0, W, H);
    const S = Math.min(H * 0.42, W * (W < 760 ? 0.34 : 0.28));
    mx.fillStyle = "#fff"; mx.textAlign = "center"; mx.textBaseline = "middle";
    mx.font = `700 ${S}px ${font}`; mx.fillText(String(num), W / 2, H / 2);
    const d = mx.getImageData(0, 0, cols, rows).data;
    mask = new Float32Array(cols * rows); cells = [];
    for (let c = 0; c < cols * rows; c++) { mask[c] = d[c * 4 + 3] / 255; if (mask[c] > 0.3) cells.push(c); }
  };

  const draw = (now) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const out = outAt >= 0, s = out ? (now - outAt) / 1000 / outDur : -1;
    const t = (now - t0) / 1000;
    if (!out) shown += (target - shown) * (1 - Math.exp(-dt * (pending ? 9 : 5))); // counts smoothly towards the real progress
    if (pending && !out && shown > 99.5) { const p = pending; pending = null; p.cb(handOver(p.seconds)); return -1; } // hand over only once it truly reads 100
    const num = Math.min(100, Math.round(shown));
    if (num !== maskFor || !mask) buildMask(num);
    // the hand-over: each character melts to a point (shrinks toward its centre) and fades, a little out of step
    const k = out ? Math.min(1, Math.max(0, s)) : 0;
    x.clearRect(0, 0, W, H);
    x.fillStyle = "#f2b5b8";
    const fs = Math.round(CH * 0.78);
    for (const c of cells) {
      const i = c % cols, j = (c / cols) | 0, r = hash(i, j, 5);
      const kk = out ? Math.min(1, Math.max(0, (k - r * 0.35) / 0.65)) : 0, ke = kk * kk * (3 - 2 * kk);
      const a = Math.min(1, mask[c] * 1.15) * (0.82 + 0.18 * Math.sin(t * 2 + r * 6.283)) * (1 - ke);
      if (a <= 0.01) continue;
      const size = fs * (1 - ke * 0.9);
      x.globalAlpha = a;
      x.font = `600 ${Math.max(1, Math.round(size))}px "JetBrains Mono", ui-monospace, Menlo, monospace`;
      x.fillText(HEAVY[(hash(i, j, Math.floor(t * 1.4 + r * 7)) * HEAVY.length) | 0], i * CW + (CW - size * 0.6) / 2, j * CH + (CH - size) / 2);
    }
    x.globalAlpha = 1;
    return s;
  };
  // freeze at 100 and hand back every character's centre (x, y pairs) for the dust to start from
  const handOver = (seconds) => {
    shown = target = 100; buildMask(100);
    const pts = new Float32Array(cells.length * 2);
    cells.forEach((c, n) => { pts[n * 2] = (c % cols) * CW + CW / 2; pts[n * 2 + 1] = ((c / cols) | 0) * CH + CH / 2; });
    outDur = seconds; outAt = performance.now();
    return pts;
  };
  const requestOut = (seconds, cb) => { target = 100; pending = { seconds, cb }; };
  return { size, draw, handOver, requestOut, setTarget: (v) => { target = Math.max(target, Math.min(100, v)); }, setFont: (f) => { font = f; maskFor = -1; } };
};
