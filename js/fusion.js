/* =========================================================
   §04 Fusion — a human hand and a machine hand, both in dust, reach for each other as you scroll (the gesture of
   the Creation of Adam). The moment the fingertips touch, a soft light blooms and both hands dissolve: every grain
   lifts away on a curve that swirls round the point of contact — the ones at the fingertips first, the forearms last —
   and pours, in one continuous movement, into something new: a machine hand holding a flower in bloom.
   Once it has formed, the project cards spiral in round it on wide, fast orbits, passing in front of and behind
   the hand, and settle into a slowly turning ring — a cylinder of work around the flower. The story fills in either
   side: when a human mind meets AI, magic happens — what I've shipped with AI, and the tools I work with.
   Scroll back and it all reverses into two hands.
   ========================================================= */
import * as THREE from "three";

const cv = document.getElementById("fuseCv"), track = document.getElementById("fuse");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches, coarse = matchMedia("(pointer: coarse)").matches;
const loadImg = (src) => new Promise((res) => { const im = new Image(); im.decoding = "async"; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

const main = async () => {
  if (!cv || !track) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return; }
  const DPR = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR); renderer.setClearColor(0x000000, 0); renderer.autoClear = false;
  const scene = new THREE.Scene();
  let W = cv.clientWidth || innerWidth, H = cv.clientHeight || innerHeight;
  const camera = new THREE.OrthographicCamera(0, W, 0, H, -10, 10);

  const [hImg, rImg, fImg] = await Promise.all([loadImg("assets/hand-human.jpg"), loadImg("assets/hand-robot.jpg"), loadImg("assets/hand-flower.jpg")]);
  if (!hImg || !rImg) return;

  // ---------- sampling helpers ----------
  let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
  const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1, y * 2.1) * 0.3 + vn(x * 4.3, y * 4.3) * 0.15;
  const pixels = (img, GW) => {
    const GH = Math.round((GW * img.height) / img.width), c = document.createElement("canvas"); c.width = GW; c.height = GH;
    const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, GW, GH);
    const d = x.getImageData(0, 0, GW, GH).data, L = new Float32Array(GW * GH);
    for (let k = 0; k < GW * GH; k++) L[k] = (0.2126 * d[k * 4] + 0.7152 * d[k * 4 + 1] + 0.0722 * d[k * 4 + 2]) / 255;
    return { GW, GH, L };
  };
  // a hand: white on black → dust; the forearm frays off the outer edge; find the fingertip
  const sampleHand = (img, side) => {
    const { GW, GH, L } = pixels(img, coarse ? 340 : 600), pts = [];
    let tip = side < 0 ? -1 : GW; const tipYs = [];
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const l = L[j * GW + i];
      if (l > 0.22 && (side < 0 ? i > tip : i < tip)) tip = i;
      const ink = ss(0.05, 0.85, l); if (ink < 0.03) continue;
      const u = i / GW, v = j / GH, n = (fbm(u * 6, v * 6) - 0.5) * 0.3;
      const edge = ss(0, 0.22, (side < 0 ? u : 1 - u) + n) * ss(0, 0.06, v) * ss(0, 0.06, 1 - v);
      if (rnd() > Math.min(1, ink * 1.5) * edge) continue;
      pts.push((i + rnd()) / GW, (j + rnd()) / GH, ink);
    }
    for (let j = 0; j < GH; j++) for (let i = Math.max(0, tip - 3); i <= Math.min(GW - 1, tip + 3); i++) if (L[j * GW + i] > 0.22) tipYs.push(j);
    return { pts, tipU: tip / GW, tipV: tipYs.length ? tipYs.reduce((a, b) => a + b, 0) / tipYs.length / GH : 0.5, aspect: img.width / img.height };
  };
  const HS = sampleHand(hImg, -1), RS = sampleHand(rImg, 1);
  const N = HS.pts.length / 3 + RS.pts.length / 3;
  // the flower: sampled at whatever density gives about as many grains as the two hands have, so every grain has a place
  const FS = (() => {
    if (!fImg) return null;
    const probe = pixels(fImg, 300); let mass = 0;
    for (let k = 0; k < probe.L.length; k++) mass += Math.min(1, ss(0.05, 0.85, probe.L[k]) * 1.5);
    const GW = Math.max(200, Math.min(900, Math.round(300 * Math.sqrt((N * 0.92) / Math.max(1, mass)))));
    const { GH, L } = pixels(fImg, GW), pts = [];
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const ink = ss(0.05, 0.85, L[j * GW + i]); if (ink < 0.03) continue;
      const u = i / GW, v = j / GH, n = (fbm(u * 5, v * 5) - 0.5) * 0.25;
      if (rnd() > Math.min(1, ink * 1.5) * ss(0, 0.16, 1 - v + n) * ss(0, 0.04, v)) continue; // the wrist frays off the bottom
      pts.push((i + rnd()) / GW, (j + rnd()) / GH, ink);
    }
    return { pts, GW, GH, aspect: fImg.width / fImg.height };
  })();

  // ---------- one cloud of dust: two hands now, a flower later ----------
  const aUV = new Float32Array(N * 2), aSide = new Float32Array(N), aTone = new Float32Array(N), aRand = new Float32Array(N * 4);
  const aFlow = new Float32Array(N * 3); // where this grain sits in the flower (u, v) and its tone there; tone < 0 = no place (it fades)
  let n = 0;
  [[HS, -1], [RS, 1]].forEach(([S, side]) => { for (let k = 0; k < S.pts.length; k += 3, n++) { aUV[n * 2] = S.pts[k]; aUV[n * 2 + 1] = S.pts[k + 1]; aTone[n] = S.pts[k + 2]; aSide[n] = side; } });
  for (let k = 0; k < N * 4; k++) aRand[k] = rnd();
  const order = new Uint32Array(N); for (let k = 0; k < N; k++) order[k] = k;
  for (let k = N - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)), t = order[k]; order[k] = order[j]; order[j] = t; }
  const FN = FS ? Math.min(N, FS.pts.length / 3) : 0;
  for (let k = 0; k < N; k++) {
    const g = order[k];
    if (k < FN) { aFlow[g * 3] = FS.pts[k * 3]; aFlow[g * 3 + 1] = FS.pts[k * 3 + 1]; aFlow[g * 3 + 2] = FS.pts[k * 3 + 2]; } else aFlow[g * 3 + 2] = -1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute("aUV", new THREE.BufferAttribute(aUV, 2)); geo.setAttribute("aSide", new THREE.BufferAttribute(aSide, 1));
  geo.setAttribute("aTone", new THREE.BufferAttribute(aTone, 1)); geo.setAttribute("aRand", new THREE.BufferAttribute(aRand, 4));
  geo.setAttribute("aFlow", new THREE.BufferAttribute(aFlow, 3));

  const U = {
    uH: { value: new THREE.Vector4() }, uRb: { value: new THREE.Vector4() }, uF: { value: new THREE.Vector4() }, uApart: { value: 0 }, uTime: { value: 0 },
    uMorph: { value: 0 }, uPx: { value: 2 }, uFPx: { value: 2 }, uGlow: { value: 0 }, uIn: { value: 0 }, uSpread: { value: 800 },
    uC: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(-9999, -9999) },
  };
  const dust = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec2 aUV; attribute float aSide, aTone; attribute vec4 aRand; attribute vec3 aFlow;
      uniform vec4 uH, uRb, uF; uniform float uApart, uTime, uMorph, uPx, uFPx, uGlow, uIn, uSpread; uniform vec2 uC, uMouse;
      varying vec3 vCol; varying float vA;
      void main() {
        // A: where the grain is in its hand
        vec4 L = aSide < 0.0 ? uH : uRb;
        vec2 A = vec2(L.x + aUV.x * L.z, L.y + aUV.y * L.w);
        A.x += aSide * uApart;
        // B: where it belongs in the flower
        float has = step(0.0, aFlow.z);
        vec2 B = vec2(uF.x + aFlow.x * uF.z, uF.y + aFlow.y * uF.w);
        // the transformation, fast, in two beats; each grain a touch out of step with the rest
        float t = clamp((uMorph - aRand.y * 0.16) / 0.84, 0.0, 1.0);
        vec2 p; float m, fly;
        // where it leaves the screen: straight back the way its hand came, spreading out as it goes
        vec2 E = vec2(A.x + aSide * uSpread * (2.3 + aRand.z * 1.2), A.y + (aRand.w - 0.5) * uSpread * 1.1);
        const float K = 0.4;
        if (t < K) {
          // beat 1 — a recoil from the spark with a little bounce, then yanked backwards off-screen: each arm swings away in an
          // arc (pivoting at the fingertips) as it accelerates, dissolving into grains on the way
          float u = t / K;
          float rb = sin(u * 15.0) * exp(-u * 6.5);                        // the bounce: a springy kick back from the touch, a wobble
          // the whip: the forearm leads the yank and the fingertips trail, so each hand stretches into a streak as it tears away
          float lag = 1.0 - clamp(length(A - uC) / (uSpread * 0.9), 0.0, 1.0);
          float Ln = pow(smoothstep(0.16 + lag * 0.2, 1.0, u), 2.6);        // the launch, accelerating hard
          vec2 rel = A - uC; float ang = -aSide * (Ln * 0.95 + sin(Ln * 3.14159) * 0.45); // the swing: up and away, overshooting
          float cs = cos(ang), sn = sin(ang);
          vec2 Ar = uC + vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs);
          p = Ar + vec2(aSide * (rb * 72.0 + Ln * abs(E.x - A.x)), rb * -18.0 - sin(Ln * 1.5708) * (150.0 + aRand.w * 90.0) + (E.y - A.y) * Ln)
                 + (vec2(aRand.x, aRand.z) - 0.5) * Ln * 300.0;              // dissolving as it flies
          m = 0.0; fly = Ln;
        } else {
          // beat 2 — the grains stream back in from that same edge and land in the flower: fast in, soft landing (quart out)
          float u = (t - K) / (1.0 - K), e = 1.0 - pow(1.0 - u, 4.0);
          vec2 Ctrl = vec2(B.x + aSide * uSpread * (0.5 + aRand.x * 0.8), mix(E.y, B.y, 0.4) + (aRand.z - 0.5) * uSpread * 0.9);
          p = (1.0 - e) * (1.0 - e) * E + 2.0 * (1.0 - e) * e * Ctrl + e * e * B;
          m = e; fly = 1.0 - e;
        }
        p += vec2(sin(uTime * 2.3 + aRand.x * 12.0), cos(uTime * 1.9 + aRand.y * 12.0)) * fly * 10.0; // a shimmer while airborne
        p += vec2(sin(uTime * 0.8 + aRand.x * 6.283), cos(uTime * 0.7 + aRand.y * 6.283)) * 0.7;  // breathing
        vec2 dm = p - uMouse; float md = length(dm);                                              // the cursor parts the dust
        if (md < 120.0) { float f = 1.0 - md / 120.0; p += dm / (md + 0.001) * f * f * 40.0; }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
        // size, colour, light
        float handSize = uPx * (0.75 + aTone * 0.55), flowSize = uFPx * (0.75 + max(aFlow.z, 0.0) * 0.55);
        gl_PointSize = mix(handSize, flowSize, m) * (1.0 - fly * 0.3);
        vec3 handCol = (aSide < 0.0 ? vec3(0.93, 0.90, 0.85) : vec3(0.72, 0.79, 0.88)) * (0.4 + aTone * 0.7);
        float bloom = 1.0 - smoothstep(0.37, 0.47, aFlow.y);                                     // petals up top, metal below
        vec3 flowCol = mix(vec3(0.70, 0.77, 0.86), vec3(0.98, 0.95, 0.93), bloom) * (0.38 + max(aFlow.z, 0.0) * 0.72);
        flowCol = mix(flowCol, vec3(0.95, 0.71, 0.72), bloom * 0.18);                            // a breath of pink in the petals
        vec3 col = mix(handCol, flowCol, m);
        col = mix(col, vec3(1.0, 0.72, 0.76), fly * 0.45);                                       // grains glow pink in flight
        col += vec3(1.0, 0.45, 0.5) * uGlow * (1.0 - m) * exp(-length(p - uC) / 46.0) * 0.9;      // the fingertips light up at the touch
        vCol = col;
        vA = mix(0.32 + aTone * 0.68, (0.32 + max(aFlow.z, 0.0) * 0.68) * has, m) * uIn;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCol; varying float vA;
      void main() { vec2 c = gl_PointCoord - 0.5; float a = vA * (1.0 - smoothstep(0.36, 0.5, length(c))); if (a < 0.01) discard; gl_FragColor = vec4(vCol, a); }`,
  }));
  dust.frustumCulled = false; scene.add(dust);

  // a soft light at the point of contact
  const ADD = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };
  const GU = { uC: U.uC, uFlash: { value: 0 }, uSize: { value: 200 } };
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: GU, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, ...ADD, // double-sided: the y-down camera flips its facing
    vertexShader: /* glsl */ `uniform vec2 uC; uniform float uSize; varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(uC + position.xy * uSize, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uFlash; varying vec2 vP;
      void main() { float r = length(vP) * 2.0; float a = uFlash * (exp(-r * r * 30.0) + exp(-r * r * 4.0) * 0.6);
        a = 1.0 - exp(-a * 1.3); gl_FragColor = vec4(vec3(1.0, 0.82, 0.84) * a, a); }`,
  }));
  glow.frustumCulled = false; scene.add(glow);

  // ---------- the ring of project cards (a perspective scene, drawn around the dust) ----------
  const pScene = new THREE.Scene(), pCam = new THREE.PerspectiveCamera(30, 1, 10, 100000);
  // the AI projects (js/content.js → ai.projects); each card opens its case study
  const WORK = (window.SITE && ((window.SITE.ai && window.SITE.ai.projects) || window.SITE.work)) || [];
  await Promise.all(["700 100px Hatton", "500 100px Hatton", "400 20px 'JetBrains Mono'", "300 20px Geist", "400 20px Geist", "500 20px Geist"].map((f) => document.fonts.load(f).catch(() => {})));
  const previews = await Promise.all(WORK.map((w) => (w.preview.startsWith("vector:")
    ? loadImg("data:image/svg+xml;charset=utf-8," + encodeURIComponent((window.__menuSVG || "").replace(/preserveAspectRatio="[^"]*"/, 'preserveAspectRatio="xMidYMid slice" width="1200" height="900"')))
    : loadImg(w.preview))));
  const CW = 900, CH = 560;
  const drawMini = (w, i) => { // the same language as the Selected work cards: the picture full-bleed, frosted dark fade, pink name, a way in
    const c = document.createElement("canvas"); c.width = CW; c.height = CH; const x = c.getContext("2d"), R = 18, im = previews[i];
    const ls = (v) => { if ("letterSpacing" in x) x.letterSpacing = v; };
    const cover = (ctx) => { if (!im) return; const k = Math.max(CW / im.width, CH / im.height); ctx.drawImage(im, (CW - im.width * k) / 2, (CH - im.height * k) / 2, im.width * k, im.height * k); };
    x.save(); x.beginPath(); x.roundRect(0, 0, CW, CH, R); x.clip();
    x.fillStyle = "#1a1a19"; x.fillRect(0, 0, CW, CH); cover(x);
    // the frosted band: a blurred copy of the picture, faded in from the bottom
    const b = document.createElement("canvas"); b.width = CW; b.height = CH; const bx = b.getContext("2d");
    // blurred by shrinking the picture and scaling it back up, twice (canvas "filter" does nothing in Safari, which left these cards without the frost)
    const s1 = document.createElement("canvas"), s2 = document.createElement("canvas");
    s1.width = Math.round(CW / 6); s1.height = Math.round(CH / 6); s2.width = Math.round(CW / 22); s2.height = Math.round(CH / 22);
    const c1 = s1.getContext("2d"), c2 = s2.getContext("2d");
    c1.imageSmoothingQuality = c2.imageSmoothingQuality = bx.imageSmoothingQuality = "high";
    if (im) { const k = Math.max(s1.width / im.width, s1.height / im.height); c1.drawImage(im, (s1.width - im.width * k) / 2, (s1.height - im.height * k) / 2, im.width * k, im.height * k); }
    c2.drawImage(s1, 0, 0, s2.width, s2.height); c1.drawImage(s2, 0, 0, s1.width, s1.height); bx.drawImage(s1, 0, 0, CW, CH);
    bx.globalCompositeOperation = "destination-in";
    const m = bx.createLinearGradient(0, CH, 0, 0); m.addColorStop(0, "#000"); m.addColorStop(0.3, "#000"); m.addColorStop(0.5, "rgba(0,0,0,.5)"); m.addColorStop(0.68, "rgba(0,0,0,0)");
    bx.fillStyle = m; bx.fillRect(0, 0, CW, CH); x.drawImage(b, 0, 0);
    // the dark fade the name sits on
    const g = x.createLinearGradient(0, CH, 0, 0); g.addColorStop(0, "rgba(17,17,17,.94)"); g.addColorStop(0.3, "rgba(17,17,17,.8)"); g.addColorStop(0.52, "rgba(17,17,17,.4)"); g.addColorStop(0.72, "rgba(17,17,17,0)");
    x.fillStyle = g; x.fillRect(0, 0, CW, CH);
    const L = 40; x.textBaseline = "alphabetic";
    // the label, the name, the way in
    x.font = "400 17px 'JetBrains Mono'"; ls("2.5px"); x.fillStyle = "rgba(236,235,228,.62)";
    const lift = w.line ? 34 : 0; // a card with a subtext line stacks a little higher
    x.fillText(`${String(i + 1).padStart(2, "0")} — ${w.type.toUpperCase()} · ${w.status.toUpperCase()}`, L, CH - 204 - lift); ls("0px");
    const name = w.title; // the same face as the section titles (Hatton bold), in normal case
    let fs = 66; x.font = `700 ${fs}px Hatton`; const tw = x.measureText(name).width; if (tw > CW - L * 2) { fs = Math.floor((fs * (CW - L * 2)) / tw); x.font = `700 ${fs}px Hatton`; }
    x.fillStyle = "#ecebe4"; x.fillText(name, L - 2, CH - 124 - lift); // the name in white, with clear room above the button
    if (w.line) { // the one-line subtext under the name, as on the Selected work cards
      let ls2 = 23; x.font = `300 ${ls2}px Geist`; const lw2 = x.measureText(w.line).width; if (lw2 > CW - L * 2) { ls2 = Math.floor((ls2 * (CW - L * 2)) / lw2); x.font = `300 ${ls2}px Geist`; }
      x.fillStyle = "rgba(236,235,228,.84)"; x.fillText(w.line, L, CH - 112);
    }
    if (w.href) {
      x.font = "500 19px Geist"; const lab = "View case study", lw = x.measureText(lab).width, bw = lw + 30 + 26, bh = 46, by = CH - L - bh;
      x.fillStyle = "#f2b5b8"; x.beginPath(); x.roundRect(L, by, bw, bh, 6); x.fill();
      x.fillStyle = "#111110"; x.fillText(lab, L + 16, by + 30);
      const ax = L + 16 + lw + 12, ay = by + bh / 2; x.strokeStyle = "#111110"; x.lineWidth = 1.8; x.beginPath();
      x.moveTo(ax, ay + 6); x.lineTo(ax + 12, ay - 6); x.moveTo(ax + 2, ay - 6); x.lineTo(ax + 12, ay - 6); x.lineTo(ax + 12, ay + 4); x.stroke();
      w.__cs = [L / CW, by / CH, (L + bw) / CW, (by + bh) / CH]; // where the button sits on the card (0…1), for the click test
      if (w.video) { // a card with a film: "Play video" beside the button, and a play disc in the middle (as on the Selected work cards)
        const tri = (cx0, cy0, s) => { x.beginPath(); x.moveTo(cx0 - s * 0.42, cy0 - s * 0.56); x.lineTo(cx0 + s * 0.58, cy0); x.lineTo(cx0 - s * 0.42, cy0 + s * 0.56); x.closePath(); x.fill(); };
        const pl = "Play video", pw = x.measureText(pl).width, px = L + bw + 12, pbw = pw + 16 + 28 + 16;
        x.fillStyle = "rgba(236,235,228,.14)"; x.beginPath(); x.roundRect(px, by, pbw, bh, 6); x.fill();
        x.strokeStyle = "rgba(236,235,228,.5)"; x.lineWidth = 1.5; x.beginPath(); x.roundRect(px + 0.75, by + 0.75, pbw - 1.5, bh - 1.5, 6); x.stroke();
        x.fillStyle = "#ecebe4"; x.lineJoin = "round"; tri(px + 16 + 7, by + bh / 2, 14); x.fillText(pl, px + 16 + 28 - 6, by + 30);
        const dcx = CW / 2, dcy = CH * 0.36, dr = 44;
        x.fillStyle = "rgba(236,235,228,.72)"; x.beginPath(); x.arc(dcx, dcy, dr, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#111110"; tri(dcx, dcy, 30);
      }
    }
    x.restore();
    // a hairline edge, as on the Selected work cards
    x.strokeStyle = "rgba(236,235,228,.18)"; x.lineWidth = 2; x.beginPath(); x.roundRect(1, 1, CW - 2, CH - 2, R - 1); x.stroke();
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); return tex;
  };
  const RING = Math.max(6, WORK.length * 2), cardTex = WORK.map(drawMini);
  const CU = { uW: { value: 300 }, uH: { value: 190 } }; // the card's arc length and height (shared)
  const cardGeo = new THREE.PlaneGeometry(1, 1, 48, 1);
  const cards = WORK.length ? Array.from({ length: RING }, (_, i) => {
    const u = { ...CU, map: { value: cardTex[i % WORK.length] }, uTh: { value: 0 }, uR: { value: 500 }, uY: { value: 0 }, uA: { value: 0 } };
    const m = new THREE.Mesh(cardGeo, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, side: THREE.DoubleSide, depthWrite: false,
      vertexShader: /* glsl */ `
        uniform float uTh, uR, uY, uW, uH; varying vec2 vUv; varying float vFace;
        void main() {
          vUv = uv;
          float a = uTh + position.x * uW / uR;                 // every point of the card sits on the cylinder: it bends with it
          vec3 p = vec3(sin(a) * uR, uY + position.y * uH, cos(a) * uR);
          vFace = cos(a);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform float uA; varying vec2 vUv; varying float vFace;
        void main() {
          if (!gl_FrontFacing) discard;                                          // never the back of a card
          vec4 c = texture2D(map, vUv); if (c.a < 0.02) discard;
          float face = smoothstep(-0.02, 0.42, vFace);                           // turning away round the ring → it fades out (no dark backs)
          vec3 col = c.rgb * mix(0.45, 1.0, smoothstep(0.3, 0.95, vFace));
          gl_FragColor = vec4(col, c.a * uA * face);
        }`,
    }));
    m.frustumCulled = false; pScene.add(m); return { m, u };
  }) : [];

  // ---------- layout ----------
  let cx = 0, cy = 0, travel = 0, ringR = 300, ringY = 0, cardW = 200, D = 1000;
  const layout = () => {
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
    renderer.setSize(W, H, false);
    camera.left = 0; camera.right = W; camera.top = 0; camera.bottom = H; camera.updateProjectionMatrix();
    const wide = W > 860;
    const ih = Math.min(H * (wide ? 0.6 : 0.34), (W * 0.62) / Math.max(HS.aspect, RS.aspect));
    const hw = ih * HS.aspect, rw = ih * RS.aspect;
    cx = W / 2; cy = H * (wide ? 0.47 : 0.45);
    U.uH.value.set(cx - 3 - HS.tipU * hw, cy - HS.tipV * ih, hw, ih);
    U.uRb.value.set(cx + 3 - RS.tipU * rw, cy - RS.tipV * ih, rw, ih);
    U.uC.value.set(cx, cy); U.uSpread.value = W * 0.42;
    U.uPx.value = Math.max(1.6, (ih / (600 / HS.aspect)) * DPR * 1.25);
    if (FS) {
      const fh = H * (wide ? 0.78 : 0.56), fw = fh * FS.aspect;
      U.uF.value.set(cx - fw / 2, H - fh * 0.97 - H * (wide ? 0.22 : 0.13), fw, fh); // raised: the wrist frays out well above the bottom edge (room for the strip)
      U.uFPx.value = Math.max(1.6, (fh / FS.GH) * DPR * 1.3);
    }
    GU.uSize.value = Math.min(W, H) * 0.9;
    travel = W * 0.44;
    // the ring: round the hand, seen a little from above (so it reads as a cylinder)
    pCam.aspect = W / H; D = (H / 2) / Math.tan((30 * Math.PI) / 360);
    ringR = wide ? Math.min(W * 0.36, H * 0.6) : W * 0.6; cardW = ((Math.PI * 2 * ringR) / RING) * 0.9; // bigger cards, close together round the ring
    const ringAt = wide ? 0.62 : 0.6; ringY = H / 2 - H * ringAt; // round the forearm: the hand and the flower stay clear above it
    CU.uW.value = cardW; CU.uH.value = cardW * (CH / CW);
    pCam.position.set(0, ringY, D); pCam.lookAt(0, ringY, 0); // level: no tilt
    pCam.setViewOffset(W, H, 0, -H * (ringAt - 0.5), W, H); // (looking at the ring centres it; shift the view so it sits down round the hand)
  };
  layout(); addEventListener("resize", layout);
  new ResizeObserver(() => { if (cv.clientWidth !== W || cv.clientHeight !== H) layout(); }).observe(cv);

  // ---------- the story either side of the flower (js/content.js → ai) ----------
  const AI = window.SITE && window.SITE.ai, $id = (s) => document.getElementById(s);
  if (AI) {
    const prodList = $id("fuseProducts"); // (optional: the ring of cards shows the projects now)
    $id("fuseLede").textContent = AI.lede;
    if (prodList) prodList.innerHTML = AI.products.map((p, i) => `<li style="--k:${i}"><span class="n">${String(i + 1).padStart(2, "0")}</span><span class="t">${p.name}</span><span class="l">${p.line}</span></li>`).join("");
    const toolList = $id("fuseToolList"); if (toolList) toolList.innerHTML = AI.tools.map(([t, daily], i) => `<li class="${daily ? "is-daily" : ""}" style="--k:${i}">${t}</li>`).join("");
  }
  const reveals = [["fuseLede", 0.03], ["fuseBuilt", 0.1], ["fuseSerial", 0.14], ["fuseTools", 0.18]].map(([id, at]) => [$id(id), at]);
  const bigEl = $id("fuseBig"), bigHTML = bigEl ? bigEl.innerHTML : "", bigText = bigEl ? bigEl.textContent : "";
  const scramble = () => { // the line types itself out of noise
    if (!bigEl) return;
    if (reduced) { bigEl.innerHTML = bigHTML; return; }
    const glyphs = "!<>-_\\/[]{}=+*^?#01", t0 = performance.now(), D2 = 800;
    const run = () => { const k = Math.min(1, (performance.now() - t0) / D2), upto = Math.floor(bigText.length * k);
      bigEl.textContent = bigText.slice(0, upto) + [...bigText.slice(upto)].map((ch) => (ch === " " ? " " : glyphs[(Math.random() * glyphs.length) | 0])).join("");
      if (k < 1) requestAnimationFrame(run); else bigEl.innerHTML = bigHTML; };
    run();
  };

  // ---------- the moment ----------
  const flashEl = track.querySelector(".fuse__flash"), G = window.gsap;
  const TOUCH = 0.42;                      // where in the section the fingertips meet
  const sigEl = $id("fuseSig"), barEl = $id("fuseBar"), statusEl = $id("fuseStatus");
  const stepEl = $id("fuseStep"), stepNameEl = $id("fuseStepName"), progEl = $id("fuseProg"), hintEl = $id("fuseHint");
  let lastStep = -1, baseS = null;
  if ($id("fuseTot")) $id("fuseTot").textContent = String(Math.max(1, WORK.length)).padStart(2, "0");
  // after the touch the section pages through the projects: one scroll, one card. Stop k (0…N−1) sits at section progress stopP(k)
  const NPj = Math.max(1, WORK.length), P0 = TOUCH + 0.03, stopP = (k) => (NPj > 1 ? P0 + (k / (NPj - 1)) * (1 - P0) : 1);
  const kOf = (p) => (NPj > 1 ? Math.min(1, Math.max(0, (p - P0) / (1 - P0))) * (NPj - 1) : 0);
  const fspan = () => { const r = track.getBoundingClientRect(), span = r.height - innerHeight; return { r, span, top: scrollY + r.top, p: -r.top / span }; };
  let fPaging = false, fQuiet = false, fLast = 0, fTarget = 0, fT = 0;
  const FGLIDE = 1.1, fEase = (u) => 1 - Math.pow(1 - u, 4);
  const fGo = (k) => {
    const st = fspan(); fTarget = k; fPaging = true; fQuiet = true;
    const y = st.top + stopP(k) * st.span, L = window.__lenis, done = () => { fPaging = false; };
    if (L) L.scrollTo(y, { duration: FGLIDE, easing: fEase, lock: true, force: true, onComplete: done }); else scrollTo({ top: y, behavior: "smooth" });
    clearTimeout(fT); fT = setTimeout(done, FGLIDE * 1000 + 200);
  };
  // the hold: from the touch until the ring of cards has risen into place, scrolling does nothing (no paging, no leaving)
  let holdY = null, holdGlide = false;
  const hold = () => {
    const st = fspan(); holdY = st.top + stopP(0) * st.span; holdGlide = true; fTarget = 0;
    const L = window.__lenis, done = () => { holdGlide = false; };
    if (L) L.scrollTo(holdY, { duration: 0.7, easing: fEase, lock: true, force: true, onComplete: done }); else { scrollTo(0, holdY); done(); }
    setTimeout(done, 900);
  };
  const release = () => { holdY = null; holdGlide = false; };
  const fGoP = (pp) => { // glide to a point in the section by progress (0 = the top: the hands apart)
    const st = fspan(); fPaging = true; fQuiet = true; fTarget = -1;
    const y = st.top + pp * st.span, L = window.__lenis, done = () => { fPaging = false; };
    if (L) L.scrollTo(y, { duration: FGLIDE, easing: fEase, lock: true, force: true, onComplete: done }); else scrollTo({ top: y, behavior: "smooth" });
    clearTimeout(fT); fT = setTimeout(done, FGLIDE * 1000 + 200);
  };
  // for the touch controller (js/touch.js)
  window.__fuseNav = {
    n: NPj, go: (k) => fGo(Math.min(NPj - 1, Math.max(0, k))), goP: (pp) => fGoP(pp),
    k: () => (fPaging && fTarget >= 0 ? fTarget : Math.round(kOf(fspan().p))),
    top: () => fspan().top, bloom: () => { const st = fspan(); return st.top + stopP(0) * st.span; }, end: () => { const st = fspan(); return st.top + st.span; },
    held: () => holdY !== null,
  };
  addEventListener("wheel", (e) => {
    if (holdY !== null) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX) || document.querySelector(".film-ov.is-on, .resume-ov.is-on")) return;
    const dir = Math.sign(e.deltaY); if (!dir) return;
    if (window.__sect && window.__sect.busy()) return; // the page is gliding between sections: js/sections.js has the wheel
    const st = fspan(), p = st.p, near = 0.18;
    const inside = p >= P0 - 0.01 && p <= 1.002;                       // the paging stretch (pinned, after the touch)
    const fromAbove = dir > 0 && p > -0.005 && p < P0 - 0.01;          // anywhere in the approach: one flick plays it and lands on the bloom
    const upApproach = dir < 0 && p > 0.005 && p < P0 - 0.01;          // back up in the approach: to the hands apart
    if (upApproach) { e.preventDefault(); e.stopImmediatePropagation(); if (window.__flick(e)) fGoP(0); return; }
    const fromBelow = dir < 0 && p > 1.002 && p < 1 + near;            // coming back up into the section: the last card
    const mid = fPaging && fTarget >= 0 && p >= P0 - 0.01; // mid-glide towards a card (not during the hands' approach): the ring keeps the wheel
    if (!inside && !fromAbove && !fromBelow && !mid) return;
    const pos = kOf(p);
    if (inside && !fPaging && dir < 0 && pos < 0.02) { e.preventDefault(); e.stopImmediatePropagation(); if (window.__flick(e)) fGoP(0); return; } // first card, up: back to the hands apart
    if (inside && !fPaging && dir > 0 && pos > NPj - 1.02) return; // last card, down: on down the page (js/sections.js)
    e.preventDefault(); e.stopImmediatePropagation();
    if (!window.__flick(e)) return;                                    // the tail of the same swipe (js/flick.js)
    const base = fPaging ? fTarget : dir > 0 ? Math.floor(pos + 0.02) : Math.ceil(pos - 0.02);
    const k = mid ? Math.min(NPj - 1, Math.max(0, fTarget + dir)) : fromAbove ? 0 : fromBelow ? NPj - 1 : Math.min(NPj - 1, Math.max(0, base + dir));
    if (fPaging && k === fTarget) { // a swipe past the last card while it is still gliding in: move on now
      if (dir > 0 && mid && window.__sect) { fPaging = false; clearTimeout(fT); window.__sect.leave(st.top + stopP(fTarget) * st.span, dir); }
      return;
    }
    fGo(k);
  }, { capture: true, passive: false });
  // touch / keys / scrollbar: when the scroll settles inside the stretch, glide to the nearest card
  let fSettle = 0;
  addEventListener("scroll", () => {
    if (holdY !== null) { // touch, keys, scrollbar during the hold: back to where it holds
      if (!holdGlide && Math.abs(scrollY - holdY) > 3) { const L = window.__lenis; if (L) L.scrollTo(holdY, { immediate: true, force: true }); else scrollTo(0, holdY); }
      return;
    }
    if (fPaging) return;
    clearTimeout(fSettle);
    fSettle = setTimeout(() => {
      const st = fspan(); if (fPaging || st.p > 1.002 || st.p < 0.005) return;
      if (st.p < P0 - 0.01) { st.p < P0 / 2 ? fGoP(0) : fGo(0); return; }
      const k = Math.round(kOf(st.p)); if (Math.abs(st.top + stopP(k) * st.span - scrollY) > 3) fGo(k);
    }, 220);
  }, { passive: true });
  const S = { morph: 0, ring: 0, light: 0 };
  let armed = true, bloomed = false, tl = null, approach = 0;
  const touch = (past) => {
    if (window.__return === "fuse" || past) { // back from a case study, or jumped straight past the touch (a nav link): the flower and the ring are simply there, no replay, no hold
      if (window.__return === "fuse") window.__return = null; track.classList.add("is-touched", "is-instant");
      if (statusEl) statusEl.textContent = "CONNECTED";
      if (tl) tl.kill(); S.morph = FS ? 1 : 0; S.ring = 1; S.light = 0; bloomed = true; approach = 1; if (bigEl) bigEl.innerHTML = bigHTML;
      setTimeout(() => track.classList.remove("is-instant"), 400);
      return;
    }
    track.classList.add("is-touched");
    if (statusEl) statusEl.textContent = "CONNECTED";
    if (flashEl) flashEl.animate([{ opacity: 0 }, { opacity: 0.55, offset: 0.12 }, { opacity: 0 }], { duration: 1600, easing: "ease-out" });
    if (window.__sound && window.__sound.hit) window.__sound.hit();
    if (!G || reduced || !FS) { S.morph = FS ? 1 : 0; S.ring = 1; S.light = 0; bloomed = true; scramble(); return; }
    if (tl) tl.kill();
    hold(); // the page waits for the flower and the ring
    tl = G.timeline()
      .to(S, { light: 1, duration: 0.12, ease: "sine.out" }, 0)          // a flash of light at the touch…
      .to(S, { light: 0, duration: 0.7, ease: "sine.inOut" }, 0.12)      // …gone as the hands leave
      .to(S, { morph: 1, duration: 1.6, ease: "none" }, 0.0)            // out and back in (each grain keeps its own easing)
      .add(scramble, 1.35)
      .to(S, { ring: 1, duration: 1.7, ease: "none" }, 1.45)             // the ring rises up the forearm and settles
      .add(() => { bloomed = true; }, 1.55);
  };
  const part = () => {
    release();
    track.classList.remove("is-touched");
    if (statusEl) statusEl.textContent = "SEARCHING";
    bloomed = false; reveals.forEach(([el]) => el && el.classList.remove("is-on"));
    if (tl) tl.kill();
    if (!G || reduced) { S.morph = 0; S.ring = 0; return; }
    tl = G.timeline().to(S, { ring: 0, duration: 0.6, ease: "power2.in" }, 0).to(S, { morph: 0, duration: 1.2, ease: "none" }, 0.2);
  };

  const M = { x: -9999, y: -9999 };
  addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); M.x = e.clientX - r.left; M.y = e.clientY - r.top; }, { passive: true });

  // ---------- the cards are links: hit-test each card's real, curved outline on screen ----------
  const PV = new THREE.Vector3();
  const inPoly = (px, py, P) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) o = !o; } return o; };
  const hitCard = (mx, my) => {
    if (!bloomed || S.ring < 0.98 || !cards.length) return -1;
    pCam.updateMatrixWorld();
    let best = -1, bestZ = -2;
    cards.forEach(({ u }, i) => {
      const z = Math.cos(u.uTh.value); if (z < 0.15) return;          // only the cards facing you, in front of the hand
      const P = [], N = 10;
      for (let k = 0; k <= N * 2 + 1; k++) {
        const top = k <= N, f = top ? k / N : (N * 2 + 1 - k) / N, a = u.uTh.value + (f - 0.5) * (CU.uW.value / u.uR.value);
        PV.set(Math.sin(a) * u.uR.value, u.uY.value + (top ? 0.5 : -0.5) * CU.uH.value, Math.cos(a) * u.uR.value).project(pCam);
        P.push([((PV.x + 1) / 2) * W, ((1 - PV.y) / 2) * H]);
      }
      if (inPoly(mx, my, P) && z > bestZ) { bestZ = z; best = i; }
    });
    return best;
  };
  let hover = -1, over = false;
  const curLabel = document.querySelector("#cursor span"), curEl = document.getElementById("cursor");
  cv.addEventListener("pointerenter", () => { over = true; });
  cv.addEventListener("pointerleave", () => { over = false; hover = -1; cv.style.cursor = ""; });
  const setHover = (h) => {
    if (h === hover) return; hover = h;
    cv.style.cursor = h >= 0 ? "pointer" : "";
    cv.dataset.cursor = h >= 0 ? "Open" : "Touch";
    if (over && curLabel) { curLabel.textContent = cv.dataset.cursor; curEl && curEl.classList.add("is-on"); }
  };
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect(), i = hitCard(e.clientX - r.left, e.clientY - r.top);
    const w = i >= 0 ? WORK[i % WORK.length] : null;
    if (!w) return;
    if (w.video && window.__film) { // a card with a film: its button opens the case study, anywhere else plays the film
      const u = cards[i].u, c = w.__cs, mx = e.clientX - r.left, my = e.clientY - r.top, P = [], N = 6;
      if (c) for (let k = 0; k <= N * 2 + 1; k++) {
        const top = k <= N, f = c[0] + (c[2] - c[0]) * (top ? k / N : (N * 2 + 1 - k) / N), a = u.uTh.value + (f - 0.5) * (CU.uW.value / u.uR.value);
        PV.set(Math.sin(a) * u.uR.value, u.uY.value + (0.5 - (top ? c[1] : c[3])) * CU.uH.value, Math.cos(a) * u.uR.value).project(pCam);
        P.push([((PV.x + 1) / 2) * W, ((1 - PV.y) / 2) * H]);
      }
      if (!c || !inPoly(mx, my, P)) { window.__film.open({ video: w.video, title: w.title, label: `${String((i % WORK.length) + 1).padStart(2, "0")} — ${w.title}` }); return; }
    }
    if (w.href) { window.__leaveTo && window.__leaveTo("fuse"); location.href = w.href; }
  });
  let visible = false;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { rootMargin: "5% 0px" }).observe(track);
  let glowV = 0, lastSig = -1, spin = 0, last = performance.now();
  const outQ = (t) => 1 - Math.pow(1 - t, 3);
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    const r = track.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight), p = Math.min(1, Math.max(0, -r.top / span));
    U.uIn.value = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.8)));
    // the approach: eased, and slow at the very end (the last millimetres take the longest)
    const a = Math.min(1, p / TOUCH), target = 1 - Math.pow(1 - a, 2.2);
    approach += (target - approach) * (reduced ? 1 : 0.14);
    U.uApart.value = (1 - approach) * travel;
    if (armed && p >= TOUCH) { armed = false; touch(p > P0 + 0.08); }
    if (!armed && p < TOUCH - 0.12) { armed = true; part(); } // a wide margin: a small scroll back doesn't replay the whole moment
    const q = Math.max(0, (p - TOUCH) / (1 - TOUCH));
    if (bloomed) reveals.forEach(([el, at]) => el && el.classList.toggle("is-on", q >= at));
    if (holdY !== null && bloomed && S.ring >= 0.96) release(); // the cards are in: scrolling pages through them now
    U.uMorph.value = S.morph; GU.uFlash.value = S.light * 1.1;
    glowV += ((armed ? 0 : 1) - glowV) * 0.08; U.uGlow.value = glowV * (1 - Math.min(1, S.morph * 3));
    U.uTime.value = reduced ? 0 : now / 1000;
    U.uMouse.value.set(M.x, M.y);
    const sig = Math.round(Math.min(1, a) * 100);
    if (sig !== lastSig) { lastSig = sig; if (sigEl) sigEl.textContent = String(sig).padStart(3, "0"); if (barEl) barEl.style.transform = `scaleX(${sig / 100})`; }
    // the strip along the bottom (as in Selected work): the card in front, how far through, what scrolling does next
    if (progEl) progEl.style.transform = `scaleX(${p.toFixed(4)})`;
    const fk = Math.round(kOf(p)), step = armed ? -1 : fk;
    if (step !== lastStep && stepEl) {
      lastStep = step;
      stepEl.textContent = step < 0 ? "00" : String(step + 1).padStart(2, "0");
      stepNameEl.textContent = step < 0 ? "Reach" : WORK[step] ? WORK[step].title : "";
      hintEl.textContent = step < 0 ? (coarse ? "Swipe up to connect" : "Scroll to connect") : coarse ? "Tap to open · swipe sideways" : "Click to open · " + (step < NPj - 1 ? "scroll to turn" : "scroll on");
    }
    if (flashEl) { flashEl.style.setProperty("--fx", `${(cx / W) * 100}%`); flashEl.style.setProperty("--fy", `${(cy / H) * 100}%`); }

    // the ring: each card spirals in from a wide, fast, tilted orbit and settles into place; then it all turns slowly
    if (over && !coarse) setHover(hitCard(M.x, M.y)); else if (hover !== -1) setHover(-1);
    // the ring turns with the scroll, one card per stop (card k faces you at stop k); smoothed, and it rests exactly on a card
    const ringTo = -(kOf(p) * Math.PI * 2) / RING;
    if (baseS === null || track.classList.contains("is-instant") || reduced) baseS = ringTo; else baseS += (ringTo - baseS) * (1 - Math.exp(-dt * 7));
    const base = baseS;
    const front = [], back = [];
    cards.forEach(({ m, u }, i) => {
      const e = outQ(Math.min(1, Math.max(0, (S.ring - i * 0.025) / 0.82)));
      const th = base + (i / RING) * Math.PI * 2 + (1 - e) * (1 - e) * 4.5;          // spinning as it rises, slowing to a stop
      u.uTh.value = th; u.uR.value = ringR;
      u.uY.value = ringY - (1 - e) * H * 0.75;                                         // up from below the screen
      u.uA.value = 1;
      (Math.cos(th) > 0 ? front : back).push(m);
    });
    // draw: the cards behind the hand, then the dust, then the cards in front of it
    renderer.clear();
    const any = S.ring > 0.001;
    if (any) { cards.forEach(({ m }) => (m.visible = back.includes(m))); renderer.render(pScene, pCam); }
    renderer.render(scene, camera);
    if (any) { cards.forEach(({ m }) => (m.visible = front.includes(m))); renderer.render(pScene, pCam); }
  };
  requestAnimationFrame(frame);
};
main();
