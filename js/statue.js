/* =========================================================
   The philosopher, in dust. assets/statue.webp (a blue line engraving on white, gold sunglasses) is sampled
   into fine particles: the engraved lines become pale dust on the black page, the gold stays gold.
   He assembles from scattered dust when he scrolls into view, the cursor shoves the particles (springs, like
   the portrait), and at rest he breathes a little. Renders only while on screen.
   ========================================================= */
import * as THREE from "three";

const canvas = document.getElementById("statueCv");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" }); } catch (e) { renderer = null; }
  if (renderer) {
    const DPR = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(DPR); renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    let W = canvas.clientWidth || 400, H = canvas.clientHeight || 700;
    const camera = new THREE.OrthographicCamera(0, W, 0, H, -10, 10);

    // ---------- sample the engraving ----------
    const img = new Image(); img.src = "assets/statue.webp"; await img.decode();
    const GW = matchMedia("(pointer: coarse)").matches ? 260 : 480, GH = Math.round((GW * img.height) / img.width);
    const sc = document.createElement("canvas"); sc.width = GW; sc.height = GH;
    const sx = sc.getContext("2d", { willReadFrequently: true }); sx.imageSmoothingQuality = "high"; sx.drawImage(img, 0, 0, GW, GH);
    const px = sx.getImageData(0, 0, GW, GH).data;
    const U = [], V = [], COL = [], TONE = [];
    let seed = 13; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    // the engraving runs off the right + bottom of the picture: fray those edges into dust (noise-eroded), no straight cut
    const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
      const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
    const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1, y * 2.1) * 0.3 + vn(x * 4.3, y * 4.3) * 0.15;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const k = (j * GW + i) * 4, r = px[k] / 255, g = px[k + 1] / 255, b = px[k + 2] / 255;
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b, ink = 1 - l; // how much engraving is here
      const gold = r > 0.5 && g > 0.4 && b < 0.42 && r - b > 0.25; // the sunglasses + straw
      const u = i / GW, v = j / GH, n = (fbm(u * 6, v * 6) - 0.5) * 0.34;
      const edge = ss(0, 0.26, 1 - u + n) * ss(0, 0.3, 1 - v + n) * ss(0, 0.03, u) * ss(0, 0.02, v);
      if (!gold && (ink < 0.12 || rnd() > Math.min(1, ink * 1.35) * edge)) continue;
      U.push((i + rnd()) / GW); V.push((j + rnd()) / GH);
      if (gold) COL.push(0.95, 0.77, 0.26); else { const c = 0.55 + ink * 0.4; COL.push(c * 0.96, c * 0.95, c * 0.92); } // pale dust, a warm paper tint
      TONE.push(gold ? 1 : 0.35 + Math.min(1, ink * 1.2) * 0.65);
    }
    const N = U.length;

    const home = new Float32Array(N * 3), off = new Float32Array(N * 3), rand = new Float32Array(N * 4);
    for (let n = 0; n < N * 4; n++) rand[n] = rnd();
    const geo = new THREE.BufferGeometry();
    const aHome = new THREE.BufferAttribute(home, 3), aOff = new THREE.BufferAttribute(off, 3);
    aOff.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", aHome); geo.setAttribute("aOff", aOff);
    geo.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(COL), 3));
    geo.setAttribute("aTone", new THREE.BufferAttribute(new Float32Array(TONE), 1));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
    const uni = { uPx: { value: 2 }, uAssemble: { value: 0 }, uTime: { value: 0 }, uW: { value: W }, uH: { value: H } };
    const mat = new THREE.ShaderMaterial({
      uniforms: uni, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec3 aOff; attribute vec3 aColor; attribute float aTone; attribute vec4 aRand;
        uniform float uPx, uAssemble, uTime, uW, uH;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          vec2 p = position.xy + aOff.xy;
          // breathing: a slow, tiny drift per particle
          p += vec2(sin(uTime * 0.7 + aRand.x * 6.283), cos(uTime * 0.6 + aRand.y * 6.283)) * 0.6;
          // arrival: from scattered dust drifting in from below-right
          float ad = clamp(uAssemble * 1.6 - aRand.w * 0.6, 0.0, 1.0); ad = 1.0 - pow(1.0 - ad, 3.0);
          vec2 from = p + vec2((aRand.x - 0.3) * uW * 1.2, (aRand.y * 0.6 + 0.4) * uH * 0.9);
          p = mix(from, p, ad);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
          gl_PointSize = uPx * (1.0 + aOff.z) * mix(0.5, 1.0, ad);
          vColor = mix(aColor, vec3(0.89, 0.15, 0.17), smoothstep(0.25, 0.55, aOff.z) * 0.6); // shoved far → a touch of signal red
          vAlpha = aTone * ad;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor; varying float vAlpha;
        void main() { vec2 c = gl_PointCoord - 0.5; float a = vAlpha * (1.0 - smoothstep(0.38, 0.5, length(c))); if (a < 0.01) discard; gl_FragColor = vec4(vColor, a); }`,
    });
    scene.add(new THREE.Points(geo, mat));

    const layout = () => {
      W = canvas.clientWidth; H = canvas.clientHeight;
      if (!W || !H) return;
      renderer.setSize(W, H, false);
      camera.right = W; camera.bottom = H; camera.updateProjectionMatrix();
      for (let n = 0; n < N; n++) { home[n * 3] = U[n] * W; home[n * 3 + 1] = V[n] * H; }
      aHome.needsUpdate = true;
      uni.uPx.value = Math.max(1.6, (W / GW) * DPR * 1.5); uni.uW.value = W; uni.uH.value = H;
    };
    layout();
    addEventListener("resize", layout);

    // ---------- physics: springs, shoved by the cursor ----------
    const vel = new Float32Array(N * 2);
    const M = { x: -9999, y: -9999, px: -9999, py: -9999, t: 0 };
    addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); M.x = e.clientX - r.left; M.y = e.clientY - r.top; M.t = performance.now(); }, { passive: true });
    let resting = false;
    const step = () => {
      const now = performance.now(), mvx = M.x - M.px, mvy = M.y - M.py; M.px = M.x; M.py = M.y;
      const live = now - M.t < 120 && M.x > -40 && M.y > -40 && M.x < W + 40 && M.y < H + 40;
      if (resting && !live) return;
      const R = Math.max(50, W * 0.12), R2 = R * R;
      let energy = 0;
      for (let n = 0; n < N; n++) {
        const i3 = n * 3, i2 = n * 2;
        let ox = off[i3], oy = off[i3 + 1], vx = vel[i2], vy = vel[i2 + 1], fx = -ox * 0.05, fy = -oy * 0.05;
        if (live) {
          const dx = home[i3] + ox - M.x, dy = home[i3 + 1] + oy - M.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) { const d = Math.sqrt(d2) + 0.001, f = 1 - d / R, ff = f * f; fx += (dx / d) * ff * 1.9 + mvx * ff * 0.16; fy += (dy / d) * ff * 1.9 + mvy * ff * 0.16; }
        }
        vx = (vx + fx) * 0.87; vy = (vy + fy) * 0.87; ox += vx; oy += vy;
        off[i3] = ox; off[i3 + 1] = oy; off[i3 + 2] = Math.min(0.55, Math.sqrt(ox * ox + oy * oy) / 70);
        vel[i2] = vx; vel[i2 + 1] = vy; energy += vx * vx + vy * vy + ox * ox * 0.001;
      }
      aOff.needsUpdate = true;
      resting = energy / N < 0.0004;
    };

    // ---------- loop: only while on screen; assembles the first time he's seen ----------
    let visible = false, assembled = false, t0 = 0;
    new IntersectionObserver((en) => {
      visible = en[0].isIntersecting;
      if (visible && !assembled) { assembled = true; t0 = performance.now(); if (W !== canvas.clientWidth) layout(); }
    }, { threshold: 0.15 }).observe(canvas);
    const frame = (t) => {
      requestAnimationFrame(frame);
      if (!visible) return;
      if (assembled) uni.uAssemble.value = reduced ? 1 : Math.min(1, (performance.now() - t0) / 2600);
      uni.uTime.value = reduced ? 0 : t / 1000;
      if (!reduced) step();
      renderer.render(scene, camera);
    };
    requestAnimationFrame(frame);
  }
}
