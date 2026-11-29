/* =========================================================
   The portrait, as dust. assets/me.jpg is sampled into tens of thousands of square particles (a halftone:
   brighter = bigger). Each one is a little spring: the cursor shoves them away (and toward you), a click sends a
   shockwave, and they settle back. The snap is driven by scroll (window.__snap.p, set in main.js): patches of the
   face turn to ash and blow away up and to the right, sweeping across — computed in the shader as a pure function
   of p, so scrolling back up reassembles it exactly.
   CPU: the springs (one tight loop, skipped when everything's at rest). GPU: the snap, the colour, the size.
   ========================================================= */
import * as THREE from "three";

const S = (window.__snap = window.__snap || { p: 0 });
const canvas = document.getElementById("dust");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;
const ready = (ok) => dispatchEvent(new CustomEvent("dust:ready", { detail: { ok } }));

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" }); }
catch (e) { renderer = null; }

if (!renderer) { document.documentElement.classList.add("no-gl"); ready(false); }
else {
  const DPR = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  let W = innerWidth, H = innerHeight;
  const camera = new THREE.OrthographicCamera(0, W, 0, H, -10, 10); // pixel units, y down

  // ---------- sample the portrait ----------
  const img = new Image();
  img.src = "assets/me-hood.webp";
  await img.decode();
  const GW = coarse || innerWidth < 760 ? 480 : 880, GH = Math.round((GW * img.height) / img.width);
  // The photo has a halftone printed into it. Sampling those dots on a grid aliases into blotchy "pixels", so first
  // soften it at full size (just enough to melt the printed dots into smooth tone), then downsample with high quality.
  const pre = document.createElement("canvas"); pre.width = img.width; pre.height = img.height;
  const pc = pre.getContext("2d"); pc.filter = `blur(${(img.width / GW) * 0.15}px)`; pc.drawImage(img, 0, 0); // the faintest melt: keep the detail
  const sc = document.createElement("canvas"); sc.width = GW; sc.height = GH;
  const sx = sc.getContext("2d", { willReadFrequently: true });
  sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = "high"; sx.drawImage(pre, 0, 0, GW, GH);
  const px = sx.getImageData(0, 0, GW, GH).data;
  const U = [], V = [], COL = [], SIZE = [], TONE = [];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // An organic mask, not a box: a soft blob around the face whose edge is eroded by fractal noise, so the portrait
  // frays out into the page in uneven tendrils of dust (the light streaks reach further out along the diagonal).
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  };
  const fbm = (x, y) => { let v = 0, amp = 0.5, f = 1; for (let o = 0; o < 5; o++) { v += amp * vnoise(x * f, y * f); f *= 2.03; amp *= 0.5; } return v; };
  // The photo is a cut-out (transparent around the figure). Its own edges are used as they are, no clean-up: each pixel
  // is simply composited onto the black page (brightness x opacity), and fully transparent pixels are skipped.
  const NC = GW * GH, LUM = new Float32Array(NC), bg = new Uint8Array(NC);
  for (let c = 0; c < NC; c++) { const a = px[c * 4 + 3] / 255; LUM[c] = ((0.2126 * px[c * 4] + 0.7152 * px[c * 4 + 1] + 0.0722 * px[c * 4 + 2]) / 255) * a; if (a < 0.03) bg[c] = 1; }
  // sharpen (an unsharp mask): compare each cell with a softened copy and push the difference back in, so pores, stubble,
  // lashes and the edges of the features read crisp instead of smooth
  const bc = document.createElement("canvas"); bc.width = GW; bc.height = GH;
  const bx = bc.getContext("2d", { willReadFrequently: true }); bx.filter = "blur(1.6px)"; bx.drawImage(sc, 0, 0);
  const bp = bx.getImageData(0, 0, GW, GH).data, SHARP = 0.85;
  for (let c = 0; c < NC; c++) {
    if (bg[c]) continue;
    const lb = ((0.2126 * bp[c * 4] + 0.7152 * bp[c * 4 + 1] + 0.0722 * bp[c * 4 + 2]) / 255) * (bp[c * 4 + 3] / 255);
    LUM[c] = Math.min(1, Math.max(0, LUM[c] + (LUM[c] - lb) * SHARP));
  }
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const k = (j * GW + i) * 4, a = px[k + 3] / 255, r = (px[k] / 255) * a, g = (px[k + 1] / 255) * a, b = (px[k + 2] / 255) * a;
    // a shadow lift: the near-black hoodie's folds and the light falling on it come up into faint dust; the lit face barely moves
    const l0 = LUM[j * GW + i], l = l0 + 0.25 * Math.sqrt(l0) * (1 - l0) * (1 - l0);
    const u = i / GW, v = j / GH;
    const n = fbm(u * 5.2, v * 4.2) - 0.5;
    // the hood runs off the bottom and right of the photo: fray those edges into dust (noise-eroded), never a straight cut
    const mask = ss(0, 0.12, 1 - u + n * 0.3) * ss(0, 0.16, 1 - v + n * 0.3) * ss(0, 0.03, u) * ss(0, 0.03, v);
    if (bg[j * GW + i] || l < 0.07 || rnd() > Math.min(1, (l - 0.03) * 2.4) * mask) continue; // backdrop + dark hood + frayed edges thin out
    U.push((i + rnd()) / GW); V.push((j + rnd()) / GH); // scattered inside its cell: no visible grid of rows and columns
    // a contrast curve (deeper shadows, crisper highlights) so the face reads sharp, not washed out
    const lc = Math.pow(Math.min(1, Math.max(0, (l - 0.06) / 0.78)), 1.15);
    const SAT = 0.18; // mostly monochrome, a faint warmth left in
    const DIM = 0.9;
    const kc = l > 0.001 ? lc / l : 0;
    COL.push(Math.min(1, (lc + (r - l) * SAT * kc) * DIM), Math.min(1, (lc + (g - l) * SAT * kc) * DIM), Math.min(1, (lc + (b - l) * SAT * kc) * DIM));
    const gr = rnd(); // film grain: every grain of dust a little brighter or dimmer, a little bigger or smaller
    SIZE.push((0.75 + lc * 0.5) * (0.82 + gr * 0.36));  // a narrow size range: tiny dots step in whole pixels, so…
    TONE.push(Math.min(1, (0.4 + lc * 0.6) * (0.68 + rnd() * 0.5))); // …tone is carried mostly by each dot's opacity, with grit
  }
  const N = U.length;
  S.count = N;

  // ---------- buffers ----------
  const home = new Float32Array(N * 3), off = new Float32Array(N * 3), rand = new Float32Array(N * 4);
  for (let n = 0; n < N; n++) { rand[n * 4] = rnd(); rand[n * 4 + 1] = rnd(); rand[n * 4 + 2] = rnd(); rand[n * 4 + 3] = rnd(); }
  const geo = new THREE.BufferGeometry();
  const aHome = new THREE.BufferAttribute(home, 3), aOff = new THREE.BufferAttribute(off, 3);
  aOff.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("position", aHome);
  geo.setAttribute("aOff", aOff);
  geo.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(COL), 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(SIZE), 1));
  geo.setAttribute("aTone", new THREE.BufferAttribute(new Float32Array(TONE), 1));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
  // after the snap, some of the dust flies back in and becomes the "Selected work" title: each chosen particle gets a
  // spot inside the title's letters (relative to the title's top-left; the title's live position is a uniform)
  const tgt = new Float32Array(N * 2), hasT = new Float32Array(N);
  const aTarget = new THREE.BufferAttribute(tgt, 2), aHasT = new THREE.BufferAttribute(hasT, 1);
  geo.setAttribute("aTarget", aTarget); geo.setAttribute("aHasT", aHasT);
  // where each grain flies in from when the portrait assembles: scattered across the screen by default, or — when the
  // splash hands over (js/loader.js) — the very characters of the splash, so the field of type becomes the face
  const from = new Float32Array(N * 2), aFrom = new THREE.BufferAttribute(from, 2); let fromSet = false;
  geo.setAttribute("aFrom", aFrom);
  const scatterFrom = () => { for (let n = 0; n < N; n++) { from[n * 2] = rand[n * 4] * W + (rand[n * 4 + 2] - 0.5) * W * 0.35; from[n * 2 + 1] = rand[n * 4 + 1] * H + (rand[n * 4 + 3] - 0.5) * W * 0.35; } aFrom.needsUpdate = true; };
  const perm = new Uint32Array(N); for (let n = 0; n < N; n++) perm[n] = n;
  for (let n = N - 1; n > 0; n--) { const k = Math.floor(rnd() * (n + 1)), t = perm[n]; perm[n] = perm[k]; perm[k] = t; }

  const uni = { uSnap: { value: 0 }, uAssemble: { value: 0 }, uFromVis: { value: 0 }, uPx: { value: 3 }, uW: { value: W }, uH: { value: H },
    uForm: { value: 0 }, uTFade: { value: 0 }, uTPx: { value: 3 }, uTOff: { value: new THREE.Vector2() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 aOff; attribute vec3 aColor; attribute float aSize; attribute float aTone; attribute vec4 aRand;
      attribute vec2 aTarget; attribute float aHasT; attribute vec2 aFrom;
      uniform float uSnap, uAssemble, uFromVis, uPx, uW, uH, uForm, uTFade, uTPx; uniform vec2 uTOff;
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec2 p = position.xy + aOff.xy;
        // arrival: each particle flies in from somewhere across the screen, a little out of step with the rest
        float ad = clamp(uAssemble * 1.7 - aRand.w * 0.7, 0.0, 1.0);
        ad = ad * ad * ad * (ad * (ad * 6.0 - 15.0) + 10.0); // ease in and out: lifts off gently, glides, settles softly
        vec2 fly = p - aFrom;
        p = mix(aFrom, p, ad) + vec2(-fly.y, fly.x) * (aRand.z - 0.5) * 0.28 * sin(ad * 3.14159); // a gentle curve, not a straight line
        // the snap: patches go first, sweeping left → right; each turns to ash and drifts away up-right, curling
        float xn = position.x / uW;
        float th = xn * 0.6 + aRand.x * 0.4;
        float lp = smoothstep(th * 0.78, th * 0.78 + 0.26, uSnap);
        float e = lp * lp;
        vec2 drift = vec2(1.0, -0.42) * e * (240.0 + aRand.y * 1250.0);
        drift += vec2(sin(lp * 7.0 + aRand.z * 6.283), cos(lp * 5.0 + aRand.x * 6.283)) * lp * (30.0 + aRand.w * 110.0);
        drift.y -= e * aRand.z * 160.0;
        p += drift;
        // size: halftone (brighter = bigger), pops toward you when shoved (aOff.z), shrinks to dust when snapped
        // (handed over from the splash: the grains start as bright, larger specks on its characters and shrink as they land)
        float size = uPx * aSize * (1.0 + aOff.z) * (1.0 - lp * 0.7) * mix(mix(0.4, 1.35, uFromVis), 1.0, ad);
        vec3 col = mix(aColor, vec3(0.46, 0.39, 0.32), smoothstep(0.0, 0.22, lp)); // ash
        col = mix(col, vec3(0.949, 0.710, 0.722), uFromVis * (1.0 - smoothstep(0.2, 0.9, ad))); // pink like the number, until they settle
        col = mix(col, vec3(1.0, 0.36, 0.08), smoothstep(0.25, 0.55, aOff.z) * 0.6); // shoved far → a hint of signal orange
        float alpha = (1.0 - smoothstep(0.3, 1.0, lp)) * max(ad, uFromVis * 0.6) * mix(aTone, 1.0, smoothstep(0.0, 0.4, aOff.z) + uFromVis * (1.0 - ad));
        // the re-form: the chosen dust swoops (a slight curve, each a little out of step) into the title's letters, turning pink
        if (aHasT > 0.5) {
          float fi = clamp((uForm - aRand.z * 0.4) / 0.45, 0.0, 1.0); // every grain has landed by 85%
          fi = fi * fi * (3.0 - 2.0 * fi);
          vec2 tg = uTOff + aTarget, dir = tg - p;
          p = mix(p, tg, fi) + vec2(-dir.y, dir.x) * (aRand.w - 0.5) * 0.35 * sin(fi * 3.14159);
          size = mix(size, uTPx, fi);
          col = mix(col, vec3(0.949, 0.710, 0.722), smoothstep(0.15, 0.85, fi));
          alpha = max(alpha, smoothstep(0.0, 0.3, fi)) * (1.0 - uTFade);
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
        gl_PointSize = size;
        vColor = col;
        vAlpha = alpha;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor; varying float vAlpha;
      void main() {
        // round, soft-edged dots (a fine halftone), not square pixels
        vec2 c = gl_PointCoord - 0.5; float d = length(c);
        float a = vAlpha * (1.0 - smoothstep(0.38, 0.5, d));
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor, a);
      }`,
  });
  scene.add(new THREE.Points(geo, mat));

  // ---------- layout: the portrait covers the screen ----------
  let cell = 3;
  const layout = () => {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; // its real CSS size (the page minus the scrollbar)
    renderer.setSize(W, H, false);
    camera.right = W; camera.bottom = H; camera.updateProjectionMatrix();
    // the portrait spans the page (the frayed organic mask keeps it from feeling cropped), a touch above centre
    // (a touch smaller = less magnification of the 1500px photo = sharper; nudged right so the face clears the text block)
    // (a tall photo: on desktop it stands full-height, the hood running off the bottom edge; nudged right of the text block)
    const wide = W > 760;
    cell = wide ? Math.min((W * 0.96) / GW, (H * 1.02) / GH) : Math.min((W * 0.96) / GW, (H * 0.92) / GH);
    const shift = wide ? W * 0.09 : 0;
    const ox = (W - GW * cell) / 2 + shift, oy = wide ? H - GH * cell + H * 0.03 : (H - GH * cell) / 2 - H * 0.04;
    for (let n = 0; n < N; n++) { home[n * 3] = ox + U[n] * GW * cell; home[n * 3 + 1] = oy + V[n] * GH * cell; }
    aHome.needsUpdate = true;
    uni.uPx.value = Math.max(1.6, cell * DPR * 1.45); // super-fine round dots (never below ~1.6 device px)
    uni.uW.value = W; uni.uH.value = H;
    if (!fromSet) scatterFrom();
    dirty = true;
  };
  let dirty = true;
  layout();
  addEventListener("resize", layout);
  new ResizeObserver(() => { if (canvas.clientWidth !== W || canvas.clientHeight !== H) layout(); }).observe(canvas); // e.g. the scrollbar appearing after the loader

  // ---------- physics: springs, shoved by the cursor ----------
  const vel = new Float32Array(N * 2);
  const M = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, t: 0 };
  addEventListener("pointermove", (e) => { M.x = e.clientX; M.y = e.clientY; M.t = performance.now(); }, { passive: true });
  addEventListener("pointerleave", () => { M.x = M.y = -9999; });
  let shock = null; // { x, y, f }
  addEventListener("pointerdown", (e) => {
    if (S.p > 0.2 || e.target.closest("a, button, .lab__pit")) return;
    shock = { x: e.clientX, y: e.clientY, f: 1 };
    dispatchEvent(new CustomEvent("dust:shock"));
  });
  let resting = false;
  const step = () => {
    const now = performance.now();
    M.vx = M.x - M.px; M.vy = M.y - M.py; M.px = M.x; M.py = M.y;
    const mouseLive = now - M.t < 120 && M.x > -999;
    if (resting && !mouseLive && !shock && !dirty) return;
    const R = Math.max(70, Math.min(W, H) * 0.11), R2 = R * R, PUSH = 1.9, DRAG = 0.16, K = 0.05, DAMP = 0.87;
    let energy = 0;
    for (let n = 0; n < N; n++) {
      const i3 = n * 3, i2 = n * 2;
      let ox = off[i3], oy = off[i3 + 1], vx = vel[i2], vy = vel[i2 + 1];
      let fx = -ox * K, fy = -oy * K;
      if (mouseLive) {
        const dx = home[i3] + ox - M.x, dy = home[i3 + 1] + oy - M.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) + 0.001, f = 1 - d / R, ff = f * f;
          fx += (dx / d) * ff * PUSH + M.vx * ff * DRAG;
          fy += (dy / d) * ff * PUSH + M.vy * ff * DRAG;
        }
      }
      if (shock) {
        const dx = home[i3] - shock.x, dy = home[i3 + 1] - shock.y, d = Math.sqrt(dx * dx + dy * dy) + 1;
        const f = (shock.f * 60) / (1 + d * 0.012);
        fx += (dx / d) * f; fy += (dy / d) * f;
      }
      vx = (vx + fx) * DAMP; vy = (vy + fy) * DAMP;
      ox += vx; oy += vy;
      off[i3] = ox; off[i3 + 1] = oy;
      off[i3 + 2] = Math.min(0.55, Math.sqrt(ox * ox + oy * oy) / 70); // depth pop (a little toward you)
      vel[i2] = vx; vel[i2 + 1] = vy;
      energy += vx * vx + vy * vy + ox * ox * 0.001;
    }
    shock = null;
    aOff.needsUpdate = true;
    resting = energy / N < 0.0004;
    dirty = false;
  };

  // ---------- the "Selected work" title, as targets ----------
  // The title is drawn offscreen with its own computed font, size and spacing, then sampled on a grid sized so the
  // letters take at most ~55% of the dust; the rest stays ash. Re-sampled when the fonts land and on resize.
  const title = document.querySelector("#work .phead__title");
  const sampleTitle = () => {
    if (!title) return;
    const r = title.getBoundingClientRect(), cs = getComputedStyle(title);
    const bw = Math.ceil(r.width), bh = Math.ceil(r.height); if (!bw || !bh) return;
    // padded: with the tight line-height the capitals reach above (and the tails below) the element's box
    const PX = Math.ceil(bh * 0.25), PY = Math.ceil(bh * 0.6), w = bw + PX * 2, h = bh + PY * 2;
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ("letterSpacing" in x) x.letterSpacing = cs.letterSpacing;
    const text = title.textContent.trim().toUpperCase(), m = x.measureText(text);
    // the baseline, measured off the real text (a zero-size marker sitting on it) so the dust lands exactly on the letters
    const mk = document.createElement("span"); mk.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    title.appendChild(mk); const base = mk.getBoundingClientRect().top - r.top; mk.remove();
    x.fillStyle = "#fff"; x.textBaseline = "alphabetic"; x.fillText(text, PX, base + PY);
    const d = x.getImageData(0, 0, w, h).data;
    let inked = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 128) inked++;
    const g = Math.max(1.5, Math.sqrt(inked / (N * 0.55)));
    const pts = [];
    for (let yy = 0; yy < h; yy += g) for (let xx = 0; xx < w; xx += g) {
      const px2 = Math.min(w - 1, Math.round(xx + (rnd() - 0.5) * g * 0.8)), py2 = Math.min(h - 1, Math.round(yy + (rnd() - 0.5) * g * 0.8));
      if (d[(py2 * w + px2) * 4 + 3] > 140) pts.push(px2 - PX, py2 - PY);
    }
    const TN = Math.min(pts.length / 2, N);
    hasT.fill(0);
    for (let k = 0; k < TN; k++) { const n = perm[k]; tgt[n * 2] = pts[k * 2]; tgt[n * 2 + 1] = pts[k * 2 + 1]; hasT[n] = 1; }
    aTarget.needsUpdate = true; aHasT.needsUpdate = true;
    uni.uTPx.value = Math.max(1.6, g * DPR * 1.3); // dense enough to read as solid letters
  };
  document.fonts.ready.then(() => requestAnimationFrame(sampleTitle));
  addEventListener("resize", () => requestAnimationFrame(sampleTitle));
  if (title) title.style.opacity = "0"; // the real text shows once the dust has landed in it

  // ---------- loop ----------
  const api = (window.__dust = { assemble: () => {} });
  let assembled = false, lastKey = "";
  const frame = () => {
    requestAnimationFrame(frame);
    // the re-form follows the title up the page: it starts as the title enters, and is whole once its top is ~half way up
    let f = 0;
    if (title) {
      const tr = title.getBoundingClientRect();
      uni.uTOff.value.set(tr.left, tr.top);
      // begins while the snap is still blowing (no empty beat) and keeps gathering until the title locks to the top
      const lockTop = title.offsetTop + (title.offsetParent ? title.offsetParent.offsetTop : 0);
      f = Math.min(1, Math.max(0, (H * 1.3 - tr.top) / Math.max(1, H * 1.3 - lockTop)));
      const fade = Math.min(1, Math.max(0, (f - 0.88) / 0.12)); // then the real text takes over
      uni.uForm.value = f; uni.uTFade.value = fade; S.form = f; // the cards come in once it's built (js/cylinder.js)
      title.style.opacity = String(fade);
    }
    const gone = S.p >= 0.999 && (f <= 0 || f >= 1);
    canvas.style.visibility = gone ? "hidden" : "visible";
    // over the poster text while it's there; above the pages below once the snap is under way (the dust flies over them)
    canvas.style.zIndex = S.p > 0.4 || f > 0 ? "4" : "1";
    const key = gone ? "gone" : "";
    if (gone && lastKey === "gone") return; // nothing left on screen: don't draw
    lastKey = key;
    if (!reduced) step();
    uni.uSnap.value = S.p;
    renderer.render(scene, camera);
  };
  api.assemble = (pts) => {
    if (assembled) return; assembled = true;
    // handed the splash's characters (x, y pairs): every grain starts on one of them, a few pixels apart, so each
    // character bursts into a little cluster of dust that then flies into the face
    if (pts && pts.length >= 2) {
      const M = pts.length >> 1;
      for (let n = 0; n < N; n++) { const k = (rand[n * 4 + 2] * M) | 0; from[n * 2] = pts[k * 2] + (rand[n * 4] - 0.5) * 9; from[n * 2 + 1] = pts[k * 2 + 1] + (rand[n * 4 + 1] - 0.5) * 12; }
      aFrom.needsUpdate = true; fromSet = true; uni.uFromVis.value = 1;
    }
    if (reduced) { uni.uAssemble.value = 1; return; }
    const t0 = performance.now(), D = 2600;
    const tick = () => { const k = Math.min(1, (performance.now() - t0) / D); uni.uAssemble.value = k; if (k < 1) requestAnimationFrame(tick); };
    tick();
  };
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  frame();
  ready(true);
}
