/* =========================================================
   §02 Work — the projects as landscape spec-sheet cards laid in one straight line, and that line wrapped round a
   cylinder (a drum seen from the front). Each card is bent to the drum's curve (the bend is done in the vertex
   shader, so the radius can breathe), the ones round the side turn away and darken, and scrolling turns the drum:
   the cards shuffle across, right to left. The faster you scroll, the tighter the drum curls.
   Cards are drawn once onto canvases (same paper / mono / barcode language as the rest of the site) and used as
   textures. Hover lifts a card off the drum; click opens its case study.
   ========================================================= */
import * as THREE from "three";

const C = window.SITE, cv = document.getElementById("cylCv"), track = document.getElementById("cyl");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let renderer = null;
if (cv && track && C) { try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { renderer = null; } }

if (renderer) {
  const WORK = C.work, NP = WORK.length, K = NP * 2; // two laps of the projects round the drum
  track.style.height = `${100 + (NP - 1) * 70}vh`; // the same scroll per card however many projects there are (4 → 310vh)
  const DPR = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR); renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const FOV = 30, camera = new THREE.PerspectiveCamera(FOV, 1, 10, 60000);

  // ---------- the cards, drawn ----------
  const TW = 1600, TH = 1000, TS = 2048 / TW; // drawn in 1600×1000 units onto a 2048×1280 canvas
  const pad = (n, l = 2) => String(n).padStart(l, "0"), up = (s) => String(s).toUpperCase();
  const seeded = (str) => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
  const loadImg = (src) => new Promise((res) => { const im = new Image(); im.decoding = "async"; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  await Promise.all(["700 100px Hatton", "500 100px Hatton", "400 20px 'JetBrains Mono'", "700 20px 'JetBrains Mono'", "400 20px Geist"].map((f) => document.fonts.load(f).catch(() => {})));
  const grain = await loadImg("assets/grain.png");
  const media = await Promise.all(WORK.map((w) => (w.preview.startsWith("vector:")
    ? loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent((window.__menuSVG || "").replace(/preserveAspectRatio="[^"]*"/, 'preserveAspectRatio="xMidYMid slice" width="1200" height="900"')))
    : loadImg(w.preview))));

  const INK = "#111110", PAPER = "#dcdad5", RED = "#e3262c";
  // a pared-back card: the number, the name, the line, the picture — and a few quiet marks (corner targets, a rule, the link)
  const drawCard = (w, i) => {
    const cnv = document.createElement("canvas"); cnv.width = TW * TS; cnv.height = TH * TS;
    const x = cnv.getContext("2d"); x.scale(TS, TS);
    const n = pad(i + 1), ls = (v) => { if ("letterSpacing" in x) x.letterSpacing = v; };
    // a simple paper card with a small corner radius
    x.save(); x.beginPath(); x.roundRect(0, 0, TW, TH, 16); x.clip();
    x.fillStyle = PAPER; x.fillRect(0, 0, TW, TH);
    if (grain) { x.globalAlpha = 0.14; x.globalCompositeOperation = "multiply"; x.fillStyle = x.createPattern(grain, "repeat"); x.fillRect(0, 0, TW, TH); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; }
    x.fillStyle = INK; x.strokeStyle = INK; x.textBaseline = "alphabetic";
    const L = 84, CW = 560; // the text column

    // the number, with a small signal-red mark and the count
    x.font = "700 230px Hatton"; ls("-4px"); x.fillText(n, L - 8, 300); ls("0px");
    const nw = x.measureText(n).width;
    x.fillStyle = RED; x.fillRect(L + nw + 10, 120, 16, 16); x.fillStyle = INK;
    x.font = "400 17px 'JetBrains Mono'"; ls("3px"); x.fillText(`/ ${pad(NP)}`, L + nw + 10, 168); ls("0px");

    // the name, fitted to the column
    let fs = 92; x.font = `700 ${fs}px Hatton`;
    const tw = x.measureText(up(w.title)).width; if (tw > CW) { fs = Math.floor((fs * CW) / tw); x.font = `700 ${fs}px Hatton`; }
    x.fillText(up(w.title), L - 2, 430);
    // a hairline, then the line
    x.fillRect(L, 470, CW, 2);
    x.font = "400 28px Geist"; x.fillStyle = "#2a2927";
    const words = w.line.split(" "); let line = "", ly = 532;
    words.forEach((wd) => { const t = line ? line + " " + wd : wd; if (x.measureText(t).width > CW) { x.fillText(line, L, ly); ly += 41; line = wd; } else line = t; });
    x.fillText(line, L, ly); x.fillStyle = INK;

    // the way in
    x.font = "700 18px 'JetBrains Mono'"; ls("3px"); x.fillText("VIEW CASE STUDY →", L, 892);
    const vw = x.measureText("VIEW CASE STUDY →").width; x.fillRect(L, 904, vw, 2.5); ls("0px");

    // the picture, in a window with the same small radius
    const mx = 700, my = 72, mw = TW - 72 - mx, mh = TH - 72 * 2;
    x.save(); x.beginPath(); x.roundRect(mx, my, mw, mh, 10); x.clip();
    x.fillStyle = "#0b0b0a"; x.fillRect(mx, my, mw, mh);
    const im = media[i];
    if (im) { const k = Math.max(mw / im.width, mh / im.height), iw = im.width * k, ih = im.height * k; x.drawImage(im, mx + (mw - iw) / 2, my + (mh - ih) / 2, iw, ih); }
    x.restore();

    // corner targets
    const cross = (cx, cy) => { x.lineWidth = 1.6; x.beginPath(); x.arc(cx, cy, 8, 0, Math.PI * 2); x.moveTo(cx, cy - 18); x.lineTo(cx, cy - 10); x.moveTo(cx, cy + 10); x.lineTo(cx, cy + 18); x.moveTo(cx - 18, cy); x.lineTo(cx - 10, cy); x.moveTo(cx + 10, cy); x.lineTo(cx + 18, cy); x.stroke(); };
    cross(L + CW - 10, 120); cross(L + CW - 10, 892 - 6);
    x.restore();
    const tex = new THREE.CanvasTexture(cnv);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    return tex;
  };
  const TEX = WORK.map(drawCard);

  // ---------- the drum ----------
  // Each card is a flat panel standing on the drum, turned to face outwards. The one in front faces you dead-on (flat,
  // level, full size); the ones round the side turn away, shrink, and fade into the dark towards the screen edges.
  const SIDE = 0.7; // how small the side cards get
  const shared = { uR: { value: 1000 }, uSize: { value: new THREE.Vector2(800, 500) }, uY: { value: 0 }, uIn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } };
  const geo = new THREE.PlaneGeometry(1, 1, 1, 1);
  const cards = Array.from({ length: K }, (_, i) => {
    const uni = { ...shared, map: { value: TEX[i % NP] }, uA: { value: 0 }, uScale: { value: 1 }, uLift: { value: 0 }, uHover: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: uni, transparent: true, side: THREE.FrontSide, depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uA, uR, uLift, uY, uScale, uIn; uniform vec2 uSize;
        varying vec2 vUv; varying float vFace;
        void main() {
          vUv = uv;
          float th = uA / uR, r = uR + uLift;                       // where round the drum this card stands
          vec3 C = vec3(sin(th) * r, uY - (1.0 - uIn) * uSize.y * 0.16, cos(th) * r - uR);
          vec3 T = vec3(cos(th), 0.0, -sin(th));                     // flat, facing out from the drum
          vec3 p = C + T * (position.x * uSize.x * uScale) + vec3(0.0, position.y * uSize.y * uScale, 0.0);
          vFace = cos(th);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform float uHover, uIn; uniform vec2 uRes;
        varying vec2 vUv; varying float vFace;
        void main() {
          vec4 c = texture2D(map, vUv);
          if (c.a < 0.02) discard;
          float lit = mix(0.25, 1.0, smoothstep(0.0, 0.97, vFace));            // turned away = darker
          float edge = smoothstep(0.32, 1.0, abs(gl_FragCoord.x / uRes.x - 0.5) * 2.0); // towards the screen edges…
          c.rgb *= lit * (1.0 - edge * 0.82) * (1.0 + uHover * 0.05);            // …the side cards sink into the dark
          c.a *= (1.0 - edge * 0.5) * uIn;
          gl_FragColor = c;
        }`,
    });
    const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; scene.add(m);
    return { m, uni, w: WORK[i % NP], p: i % NP };
  });

  // ---------- layout: the centre card takes the stage ----------
  let W = 1, H = 1, cw = 800, ch = 500, pitch = 860, R0 = 1000, D = 1000;
  const buf = new THREE.Vector2();
  const layout = () => {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
    renderer.setSize(W, H, false); renderer.getDrawingBufferSize(buf); shared.uRes.value.copy(buf);
    camera.aspect = W / H; D = (H / 2) / Math.tan((FOV * Math.PI) / 360); camera.position.set(0, 0, D); camera.updateProjectionMatrix();
    cw = Math.min(W > 1700 ? Math.min(W * 0.46, 1180) : W > 860 ? Math.min(W * 0.56, 1360) : W * 0.84, (H * 0.9) / (TH / TW)); ch = cw * (TH / TW); // a touch smaller on very wide screens
    pitch = cw; R0 = (K * pitch) / (Math.PI * 2);
    shared.uSize.value.set(cw, ch); shared.uY.value = 0; shared.uR.value = R0; // centred between the title and the counter
  };
  layout(); addEventListener("resize", layout);
  new ResizeObserver(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) layout(); }).observe(cv);

  // ---------- scroll → turn ----------
  const CIRC = () => K * pitch, wrap = (a) => { const c = CIRC(); return ((((a + c / 2) % c) + c) % c) - c / 2; };
  const progress = () => {
    const r = track.getBoundingClientRect(), t = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height)), t0 = innerHeight / r.height;
    return { turn: ((t - t0) / (1 - t0)) * (NP - 1), bar: Math.min(1, Math.max(0, (t - t0) / (1 - t0))) }; // turns evenly with the scroll; the glide rests it on each card
  };
  let cur = progress().turn, hover = -1, front = -1;
  const idxEl = document.getElementById("cylIdx"), nameEl = document.getElementById("cylName"), barEl = document.getElementById("cylBar");
  const hud = document.querySelector(".cyl__hud");
  document.getElementById("cylTot").textContent = pad(NP);
  const list = document.getElementById("workList");
  if (list) list.innerHTML = WORK.map((w) => `<li><a href="${w.href}">${w.title} — ${w.line}</a></li>`).join("");

  // ---------- pointer: which card is under the cursor (ray against each flat panel) ----------
  const M = { x: -1, y: -1, in: false };
  const curLabel = document.querySelector("#cursor span");
  cv.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); M.x = e.clientX - r.left; M.y = e.clientY - r.top; M.in = true; }, { passive: true });
  cv.addEventListener("pointerleave", () => { M.in = false; });
  const pick = (R) => {
    if (!M.in || shared.uIn.value < 0.5) return -1;
    const dx = M.x - W / 2, dy = H / 2 - M.y, dz = -D;
    let best = -1, bt = Infinity;
    for (let i = 0; i < K; i++) {
      const u = cards[i].uni, th = u.uA.value / R, r = R + u.uLift.value, sc = u.uScale.value, nx = Math.sin(th), nz = Math.cos(th);
      if (nz < 0.1) continue;
      const cx = nx * r, cy = shared.uY.value, cz = nz * r - R, den = dx * nx + dz * nz;
      if (Math.abs(den) < 1e-6) continue;
      const t = (cx * nx + (cz - D) * nz) / den; if (t <= 0 || t >= bt) continue;
      const px = t * dx, py = t * dy, pz = D + t * dz, lx = (px - cx) * nz - (pz - cz) * nx;
      if (Math.abs(lx) < (cw * sc) / 2 && Math.abs(py - cy) < (ch * sc) / 2) { best = i; bt = t; }
    }
    return best;
  };
  cv.addEventListener("click", () => { if (hover >= 0) { const h = cards[hover].w.href; if (h && h !== "#") { window.__leaveTo && window.__leaveTo("work"); location.href = h; } } });

  // ---------- snap: one card per scroll, decisively ----------
  // Inside the pinned stretch the wheel doesn't scroll, it pages: each flick turns the drum exactly one card, with a
  // firm glide, and the tail of that flick is swallowed so it can't skip ahead. Coming in from above it locks the title
  // to the top on card 01; up from card 01 or down from the last card hands the wheel back to the page.
  const stretch = () => { const r = track.getBoundingClientRect(), span = r.height - innerHeight; return { r, span, top: scrollY + r.top }; };
  const stopY = (k, st) => st.top + (k / (NP - 1)) * st.span;
  let paging = false, quiet = false, lastWheel = 0, targetK = 0, pageT = 0;
  const GLIDE = 1.45, ease = (u) => 1 - Math.pow(1 - u, 4); // answers at once, then a long, fluid settle
  const go = (y) => {
    paging = true; quiet = true;
    const L = window.__lenis, done = () => { paging = false; };
    if (L) L.scrollTo(y, { duration: GLIDE, easing: ease, lock: true, force: true, onComplete: done }); else scrollTo({ top: y, behavior: "smooth" });
    clearTimeout(pageT); pageT = setTimeout(done, GLIDE * 1000 + 200);
  };
  addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const dir = Math.sign(e.deltaY); if (!dir) return;
    const st = stretch(), near = innerHeight * 0.45, pos = (-st.r.top / st.span) * (NP - 1);
    const inside = st.r.top <= 2 && st.r.top >= -st.span - 2;
    const fromAbove = dir > 0 && st.r.top > 2 && st.r.top < near;
    const fromBelow = dir < 0 && st.r.top < -st.span - 2 && st.r.top > -st.span - near;
    if (!inside && !fromAbove && !fromBelow) return;
    if (inside && !paging && ((dir < 0 && pos < 0.02) || (dir > 0 && pos > NP - 1.02))) return; // leaving: the page scrolls on
    e.preventDefault(); e.stopImmediatePropagation();
    const now = performance.now(), gap = now - lastWheel; lastWheel = now;
    if ((paging || quiet) && gap < 200) return; // the tail of the same flick
    quiet = false;
    // a fresh flick mid-glide flows on to the next card from where the glide was heading (no waiting)
    const base = paging ? targetK : dir > 0 ? Math.floor(pos + 0.02) : Math.ceil(pos - 0.02);
    const k = fromAbove ? 0 : fromBelow ? NP - 1 : Math.min(NP - 1, Math.max(0, base + dir));
    if (paging && k === targetK) return;
    targetK = k; go(stopY(k, st));
  }, { capture: true, passive: false });
  // touch / keys / scrollbar: when the scroll settles inside the stretch, glide to the nearest card
  let settleT = 0;
  addEventListener("scroll", () => {
    if (paging) return;
    clearTimeout(settleT);
    settleT = setTimeout(() => {
      const st = stretch(); if (paging || st.r.top > 2 || st.r.top < -st.span - 2) return;
      const k = Math.round((-st.r.top / st.span) * (NP - 1)), y = stopY(k, st);
      if (Math.abs(y - scrollY) > 3) { targetK = k; go(y); }
    }, 220);
  }, { passive: true });

  // ---------- loop (only while the section is on screen) ----------
  let visible = false;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { rootMargin: "10% 0px" }).observe(track);
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    // the cards arrive once the dust has built the title (js/dust.js sets __snap.form)
    const form = window.__snap && typeof window.__snap.form === "number" ? window.__snap.form : 1;
    const inT = Math.min(1, Math.max(0, (form - 0.75) / 0.25));
    shared.uIn.value = inT * inT * (3 - 2 * inT); if (hud) hud.style.opacity = String(shared.uIn.value);
    const pr = progress();
    cur = reduced ? pr.turn : cur + (pr.turn - cur) * (1 - Math.exp(-dt * 5.5));
    const vel = pr.turn - cur;
    const R = R0 * (1 - Math.min(0.12, Math.abs(vel) * 0.2)); // a quick turn curls the drum a touch
    shared.uR.value = R;
    const rot = cur * pitch;
    for (let i = 0; i < K; i++) {
      const u = cards[i].uni, a = wrap(i * pitch - rot), c = Math.max(0, 1 - Math.abs(a) / pitch), cs = c * c * (3 - 2 * c);
      u.uA.value = a; u.uScale.value = SIDE + (1 - SIDE) * cs; // the centre card takes the stage
    }
    const h = pick(R);
    if (h !== hover) { hover = h; cv.dataset.cursor = h >= 0 ? "View" : "Scroll"; cv.style.cursor = h >= 0 ? "pointer" : ""; if (curLabel && document.querySelector("#cursor.is-on")) curLabel.textContent = cv.dataset.cursor; if (h >= 0 && window.__sound) window.__sound.tick(); }
    for (let i = 0; i < K; i++) { const u = cards[i].uni, on = i === hover ? 1 : 0; u.uLift.value += (on * cw * 0.04 - u.uLift.value) * (1 - Math.exp(-dt * 10)); u.uHover.value += (on - u.uHover.value) * (1 - Math.exp(-dt * 10)); }
    // the counter: which project faces you
    const fi = ((Math.round(cur) % NP) + NP) % NP;
    if (fi !== front) { front = fi; idxEl.textContent = pad(fi + 1); nameEl.textContent = up(WORK[fi].title); if (window.__sound && performance.now() > 3000) window.__sound.tick(); }
    barEl.style.transform = `scaleX(${pr.bar})`;
    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);
}
