/* =========================================================
   Digital Menu case study — the dining table in the dark (from the archived portfolio, js/dine.js).
   A walnut table, two upholstered chairs and a pendant lamp throwing a warm pool of light,
   with a paper menu on the table. Scroll (window.__dine.p, 0 → 1, set in main.js) pushes the
   camera in and tilts it from a front view to a top-down view of the menu.
   Renders only when the section is on screen and something changed.
   ========================================================= */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const D = window.__dine;
const C = window.CASE || {};
const canvas = document.getElementById("dineGL");
const BG = 0x0b0b0a;

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
} catch (e) {
  renderer = null;
}

if (renderer && D) {
  renderer.setClearColor(BG, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45; // brighter, warmer room
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 4.5, 11); // the room dissolves into the dark page
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture; // until the HDR arrives
  new RGBELoader().load("assets/digital-menu/pbr/comfy_cafe_1k.hdr", (hdr) => {
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = pmrem.fromEquirectangular(hdr).texture; hdr.dispose(); dirty = true;
  });

  const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 60);

  /* ---------- materials ---------- */
  const tl = new THREE.TextureLoader();
  const pbr = (name, maps, rx = 1, ry = rx) => {
    const o = {};
    for (const [key, file] of Object.entries(maps)) {
      const t = tl.load(`assets/digital-menu/pbr/${name}_${file}.jpg`, () => { dirty = true; });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      if (key === "map") t.colorSpace = THREE.SRGBColorSpace;
      o[key] = t;
    }
    return o;
  };
  const canvasTex = (w, h, draw, srgb = true) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  // walnut: long, slightly wavy grain with darker streaks
  let s = 3;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const grain = (x, w, h, dark) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, dark ? "#24140b" : "#4a2c19"); g.addColorStop(0.5, dark ? "#1f1109" : "#40251480"); g.addColorStop(1, dark ? "#26150b" : "#4b2d1a");
    x.fillStyle = dark ? "#22130a" : "#44281a"; x.fillRect(0, 0, w, h);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // broad figure: soft light/dark clouds so it doesn't read as stripes
    for (let i = 0; i < 40; i++) {
      const cx = rnd() * w, cy = rnd() * h, r = 60 + rnd() * 260, rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, rnd() < 0.5 ? "rgba(110,70,40,0.10)" : "rgba(20,10,4,0.14)"); rg.addColorStop(1, "rgba(0,0,0,0)");
      x.save(); x.translate(cx, cy); x.scale(3.2, 0.35); x.translate(-cx, -cy); x.fillStyle = rg; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore();
    }
    for (let i = 0; i < 260; i++) {
      const y0 = rnd() * h, amp = 3 + rnd() * 14, f = 0.0015 + rnd() * 0.004, ph = rnd() * 10;
      x.strokeStyle = rnd() < 0.6 ? `rgba(22,10,4,${0.05 + rnd() * 0.14})` : `rgba(140,92,56,${0.03 + rnd() * 0.07})`;
      x.lineWidth = 0.5 + rnd() * 1.8;
      x.beginPath();
      for (let px = 0; px <= w; px += 8) { const py = y0 + Math.sin(px * f + ph) * amp + Math.sin(px * f * 3.1 + ph) * amp * 0.25; px ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
    }
  };
  const woodMap = canvasTex(2048, 2048, (x, w, h) => grain(x, w, h, false));
  const woodRough = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = "#8a8a8a"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 300; i++) { x.strokeStyle = `rgba(${rnd() < 0.5 ? "40,40,40" : "200,200,200"},${0.1 + rnd() * 0.2})`; x.lineWidth = 1 + rnd() * 2; const y = rnd() * h; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + (rnd() - 0.5) * 12); x.stroke(); }
  }, false);
  woodMap.repeat.set(1, 0.6);
  const tableTop = new THREE.MeshPhysicalMaterial({ map: woodMap, roughnessMap: woodRough, roughness: 0.72, clearcoat: 0.08, clearcoatRoughness: 0.6, envMapIntensity: 0.2 }); // satin oil finish, no hot-spot glare
  const woodDark = new THREE.MeshPhysicalMaterial({
    color: 0x6a4632, ...pbr("black_walnut_veneer_01", { map: "diff_2k", normalMap: "nor_2k", roughnessMap: "rough_2k" }, 1),
    normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.85, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.45,
  });
  const fabric = new THREE.MeshStandardMaterial({
    color: 0x3c4a3c, roughness: 1, envMapIntensity: 0.2,
    map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = "#c9c9c9"; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? 255 : 0},${rnd() < 0.5 ? 255 : 0},${rnd() < 0.5 ? 255 : 0},0.05)`; x.fillRect(rnd() * w, rnd() * h, 1, 1); } }),
  });
  fabric.map.repeat.set(3, 3);
  const blackMetal = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.7, roughness: 0.38, envMapIntensity: 0.5 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb8894a, metalness: 1, roughness: 0.32, envMapIntensity: 0.8 });

  const smooth = (pts, n = 48) => { // resample a lathe profile along a spline
    const curve = new THREE.CatmullRomCurve3(pts.map(([rr, yy]) => new THREE.Vector3(rr, yy, 0)), false, "centripetal");
    return curve.getPoints(n).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
  };
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };

  /* ---------- floor ---------- */
  // a near-black floor that only exists close to the table and dissolves into the page (no lit disc)
  const floorFade = canvasTex(512, 512, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#fff"); g.addColorStop(0.35, "#bbb"); g.addColorStop(0.75, "#222"); g.addColorStop(1, "#000");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }, false);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 1, envMapIntensity: 0, alphaMap: floorFade, transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* ---------- table: round dark-marble top, bronze edge band, square bronze pedestal (after the reference) ---------- */
  const TOP_Y = 0.75, TR = 0.46;
  const marble = new THREE.MeshPhysicalMaterial({
    ...pbr("marble_dark", { map: "diff", normalMap: "nor", roughnessMap: "rough" }, 1),
    normalScale: new THREE.Vector2(0.5, 0.5), roughness: 1, clearcoat: 0.85, clearcoatRoughness: 0.07, envMapIntensity: 0.7,
  });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x7a5c36, metalness: 1, roughness: 0.34, envMapIntensity: 0.9 });
  const darkBronze = new THREE.MeshStandardMaterial({ color: 0x2b2119, metalness: 0.9, roughness: 0.42, envMapIntensity: 0.75 });
  add(new THREE.CylinderGeometry(TR, TR, 0.03, 192, 1), marble, 0, TOP_Y - 0.015, 0);                         // marble slab
  add(new THREE.CylinderGeometry(TR + 0.004, TR + 0.004, 0.034, 192, 1, true), bronze, 0, TOP_Y - 0.016, 0);   // bronze edge band
  add(new THREE.CylinderGeometry(TR * 0.78, TR * 0.78, 0.04, 128), darkBronze, 0, TOP_Y - 0.05, 0);            // apron
  add(new RoundedBoxGeometry(0.11, TOP_Y - 0.1, 0.11, 4, 0.006), darkBronze, 0, (TOP_Y - 0.1) / 2 + 0.025, 0);  // square column
  add(new RoundedBoxGeometry(0.52, 0.025, 0.52, 4, 0.004), darkBronze, 0, 0.0125, 0);                           // square base plate

  /* ---------- chairs: oxblood leather tub chairs, vertical channel tufting, piped edge ---------- */
  // leather normal maps: pebbled grain (multi-scale noise) + optional puffy vertical channels
  const leatherNormal = (channels) => {
    const w = channels ? 1024 : 512, h = channels ? 256 : 512, CH = 12;
    // grain height field: summed, blurred noise layers
    const noise = (n) => { const a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = Math.random(); // box-blur n passes for pebbles
      for (let pass = 0; pass < n; pass++) { const b = new Float32Array(a.length);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let sum = 0; for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) sum += a[((y + k + h) % h) * w + ((x + j + w) % w)]; b[y * w + x] = sum / 9; }
        a.set(b); } return a; };
    const g1 = noise(1), g2 = noise(3);
    const H = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const ch = channels ? Math.pow(Math.abs(Math.sin((x / w) * CH * Math.PI)), 0.5) * 1.0 : 0;
      H[i] = ch + (g1[i] - 0.5) * 0.06 + (g2[i] - 0.5) * 0.12;
    }
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"), img = x.createImageData(w, h), K = channels ? 22 : 9;
    for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) {
      const i = y * w + px, dx = (H[y * w + ((px + 1) % w)] - H[y * w + ((px - 1 + w) % w)]) * K, dy = (H[((y + 1) % h) * w + px] - H[((y - 1 + h) % h) * w + px]) * K;
      const len = Math.hypot(dx, dy, 1), o = i * 4;
      img.data[o] = (-dx / len * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / len * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / len) * 255; img.data[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  };
  const channelNormal = leatherNormal(true), grainNormal = leatherNormal(false);
  grainNormal.repeat.set(5, 5); channelNormal.repeat.set(1, 1.5);
  const leatherSet = pbr("leather_red_02", { normalMap: "nor_2k", roughnessMap: "rough_2k" }, 2);
  // deep navy velvet: matte base, strong sheen that lights up on the curves, a faint crushed pile
  const velvet = new THREE.MeshPhysicalMaterial({ color: 0x22304a, roughness: 0.9, sheen: 1, sheenRoughness: 0.35, sheenColor: 0x9db3dd, envMapIntensity: 0.35, normalMap: grainNormal, normalScale: new THREE.Vector2(0.22, 0.22), side: THREE.DoubleSide });
  const leatherTufted = velvet, leatherPlain = velvet;
  const piping = new THREE.MeshPhysicalMaterial({ color: 0x1d2940, roughness: 0.9, sheen: 1, sheenRoughness: 0.32, sheenColor: 0x8ea6d2, envMapIntensity: 0.3 });
  const makeChair = () => {
    const g = new THREE.Group();
    const SEAT = 0.48, R = 0.3, HB = 0.47, L = 3.7, Y0 = SEAT - 0.04, DROP = 0.17;
    const shell = (r, mat, uvScale) => { // a curved back that sweeps down into the arms
      const geo = new THREE.CylinderGeometry(r, r * 0.93, HB, 220, 40, true, Math.PI - L / 2, L);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vz = pos.getZ(i), vy = pos.getY(i);
        let a = Math.atan2(vx, vz) - Math.PI; a = Math.atan2(Math.sin(a), Math.cos(a));
        const t = Math.min(1, Math.abs(a) / (L / 2)), top = HB / 2 - DROP * Math.pow(t, 1.7), k = (vy + HB / 2) / HB;
        pos.setY(i, -HB / 2 + k * (top + HB / 2));
      }
      geo.computeVertexNormals();
      if (uvScale) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * uvScale); }
      const m = add(geo, mat, 0, Y0 + HB / 2, 0, g);
      return m;
    };
    shell(R, leatherTufted, 1);
    shell(R + 0.035, leatherPlain, 0);
    // piping along the top edge and down the arm fronts
    const edge = [];
    for (let i = 0; i <= 160; i++) {
      const a = Math.PI - L / 2 + (i / 160) * L, t = Math.abs(a - Math.PI) / (L / 2), rr = R + 0.0175;
      edge.push(new THREE.Vector3(Math.sin(a) * rr, Y0 + HB - DROP * Math.pow(t, 1.7), Math.cos(a) * rr));
    }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 420, 0.02, 20, false), piping, 0, 0, 0, g);
    for (const sgn of [-1, 1]) {
      const a = Math.PI + sgn * L / 2, rr = R * 0.965 + 0.0175, top = Y0 + HB - DROP;
      const pts = [new THREE.Vector3(Math.sin(a) * rr, top, Math.cos(a) * rr), new THREE.Vector3(Math.sin(a) * rr * 0.98, Y0 + 0.02, Math.cos(a) * rr * 0.98)];
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.019, 20, false), piping, 0, 0, 0, g);
    }
    // a plump round seat cushion on a leather base
    const cushion = new THREE.Mesh(new THREE.LatheGeometry(smooth([[0, 0], [0.2, 0], [0.25, 0.002], [0.268, 0.014], [0.277, 0.045], [0.271, 0.076], [0.25, 0.092], [0.18, 0.099], [0, 0.1]], 64), 160), leatherPlain);
    cushion.position.set(0, SEAT - 0.03, 0.02); cushion.castShadow = cushion.receiveShadow = true; g.add(cushion);
    add(new THREE.CylinderGeometry(0.272, 0.262, 0.08, 160, 4), leatherPlain, 0, SEAT - 0.07, 0.01, g);
    // short tapered walnut legs, slightly splayed
    const leg = new THREE.CylinderGeometry(0.018, 0.012, SEAT - 0.1, 40);
    for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
      const m = add(leg, woodDark, Math.sin(a) * 0.19, (SEAT - 0.1) / 2, Math.cos(a) * 0.19, g);
      m.rotation.set(Math.cos(a) * 0.12, 0, -Math.sin(a) * 0.12);
    }
    return g;
  };
  const chairL = makeChair(); chairL.position.set(-0.72, 0, 0.0); chairL.rotation.y = Math.PI / 2; scene.add(chairL);
  const chairR = makeChair(); chairR.position.set(0.72, 0, 0.0); chairR.rotation.y = -Math.PI / 2; scene.add(chairR);

  /* ---------- pendant lamp + its warm pool of light ---------- */
  const LAMP_Y = 1.55; // ~80 cm above the table top
  const shadePts = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2); shadePts.push(new THREE.Vector2(Math.sin(a) * 0.24 + 0.012, Math.cos(a) * 0.15)); }
  const shade = new THREE.Mesh(new THREE.LatheGeometry(shadePts, 64), new THREE.MeshStandardMaterial({ color: 0x0e0e0e, metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide, envMapIntensity: 0.6 }));
  shade.position.y = LAMP_Y; shade.castShadow = true; scene.add(shade);
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 20), brass, 0, LAMP_Y + 0.17, 0);
  add(new THREE.CylinderGeometry(0.0025, 0.0025, 3, 8), blackMetal, 0, LAMP_Y + 1.7, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 6 }));
  bulb.position.y = LAMP_Y - 0.02; scene.add(bulb);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.25, 48), new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.18 }));
  inner.rotation.x = Math.PI / 2; inner.position.y = LAMP_Y - 0.005; scene.add(inner);

  const lampParts = [shade, bulb, inner, ...scene.children.filter((m) => m.isMesh && m.material === brass || (m.isMesh && m.material === blackMetal && m.position.y > LAMP_Y))];
  const spot = new THREE.SpotLight(0xffd6a3, 9, 6, 0.66, 0.95, 1.6);
  spot.position.set(0, LAMP_Y - 0.03, 0); spot.target.position.set(0, 0, 0);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0003; spot.shadow.normalBias = 0.02; spot.shadow.radius = 4; // 2048: 4096 was GPU-heavy alongside the glass scene
  spot.shadow.camera.near = 0.1; spot.shadow.camera.far = 4;
  scene.add(spot, spot.target);
  const rim = new THREE.DirectionalLight(0x8fa3ff, 1.5); rim.position.set(-2, 2.5, -3); scene.add(rim); // cool edge so the chairs read against the dark
  const front = new THREE.DirectionalLight(0xffe6cc, 0.6); front.position.set(0.5, 1.6, 4); scene.add(front); // soft key from the viewer
  scene.add(new THREE.HemisphereLight(0xffe2c4, 0x1a1020, 0.35)); // a warm lift in the shadows

  /* ---------- the paper menu ---------- */
  const MW = 0.3, MH = 0.42;
  const menuCanvas = document.createElement("canvas"); menuCanvas.width = 1200; menuCanvas.height = 1680;
  const menuTex = new THREE.CanvasTexture(menuCanvas);
  menuTex.colorSpace = THREE.SRGBColorSpace; menuTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // heavy ivory cotton card, letterpress ink, gold foil. Each side is painted 3 times: colour, roughness, metalness,
  // so the foil actually reads as metal in the light.
  const mkSide = () => {
    const mk = () => { const c = document.createElement("canvas"); c.width = 2400; c.height = 3360; return c; }; // 2x: crisp type up close
    const color = mk(), rough = mk(), metal = mk();
    const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
    return { color, rough, metal, map: tex(color, true), roughMap: tex(rough), metalMap: tex(metal) };
  };
  const FRONT = mkSide(), BACK = mkSide();
  FRONT.paper = "#0f2a1c"; FRONT.kind = "leather"; // bottle-green leather cover
  BACK.paper = "#ddd2bc"; BACK.kind = "paper";     // cream paper page on the reverse
  const paintCard = (side, drawContent) => {
    for (const mode of ["color", "rough", "metal"]) {
      const c = side[mode], x = c.getContext("2d"), w = 1200, h = 1680, S = c.width / w; // draw in card units, rendered at 2x
      const leather = side.kind === "leather";
      const paper = mode === "color" ? side.paper : mode === "rough" ? (leather ? "#9a9a9a" : "#e0e0e0") : "#000";
      const foilFill = () => {
        if (mode === "rough") return "#707070"; if (mode === "metal") return "#e6e6e6"; // brushed foil, not a mirror
        const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#c9a35c"); g.addColorStop(0.45, "#9c7631"); g.addColorStop(0.7, "#bf9a52"); g.addColorStop(1, "#8a672b"); return g;
      };
      const ink = (col) => (mode === "color" ? col : paper);
      x.setTransform(S, 0, 0, S, 0, 0); x.fillStyle = paper; x.fillRect(0, 0, w, h);
      if (mode === "color") {
        if (leather) { // tonal mottling of hide; the pebble grain itself comes from the normal map
          for (let i = 0; i < 60; i++) { const cx = Math.random() * w, cy = Math.random() * h, r = 60 + Math.random() * 220, g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
            g.addColorStop(0, Math.random() < 0.5 ? "rgba(40,90,62,.18)" : "rgba(8,24,16,.22)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
          // spine: a pressed groove beside the binding screws
          const gx = w * 0.085;
          x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(gx, 0, 14, h);
          x.fillStyle = "rgba(110,170,135,.22)"; x.fillRect(gx + 14, 0, 3, h);
          x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(gx - 3, 0, 3, h);
          // soft wear on the edges
          const e = x.createLinearGradient(0, 0, w, 0); e.addColorStop(0, "rgba(0,0,0,.25)"); e.addColorStop(0.03, "rgba(0,0,0,0)"); e.addColorStop(0.97, "rgba(0,0,0,0)"); e.addColorStop(1, "rgba(0,0,0,.25)");
          x.fillStyle = e; x.fillRect(0, 0, w, h);
        } else {
          for (let i = 0; i < 30000; i++) { x.fillStyle = `rgba(150,130,95,${Math.random() * 0.045})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1); }
        }
      }
      drawContent(x, w, h, { foil: foilFill, ink, mode });
    }
    side.map.needsUpdate = side.roughMap.needsUpdate = side.metalMap.needsUpdate = true; dirty = true;
  };
  const spaced = (t) => t.toUpperCase().split("").join(String.fromCharCode(8202));
  const name = C.dine?.restaurant || "Saffron & Salt";
  // the cover: a gold-foil Art-Deco-ish logotype, stacked, set a little right of centre (the spine takes the left)
  const drawMenu = () => paintCard(FRONT, (x, w, h, k) => {
    const cx = w * 0.545;
    const [l1, l2] = name.includes("&") ? [name.split("&")[0].trim(), "& " + name.split("&")[1].trim()] : [name, ""];
    x.textAlign = "center"; x.fillStyle = k.foil();
    x.font = '600 150px "Josefin Sans", "Futura", sans-serif'; if ("letterSpacing" in x) x.letterSpacing = "6px";
    x.fillText(l1.toUpperCase(), cx, 760);
    if (l2) x.fillText(l2.toUpperCase(), cx, 905);
    if ("letterSpacing" in x) x.letterSpacing = "16px";
    x.font = '400 46px "Josefin Sans", "Futura", sans-serif'; x.fillText("INDIAN KITCHEN", cx, 1005);
    if ("letterSpacing" in x) x.letterSpacing = "8px";
    x.font = '400 24px "Josefin Sans", "Futura", sans-serif'; x.fillText("EST. 2019", cx, 1052);
    if ("letterSpacing" in x) x.letterSpacing = "0px";
  });
  // the reverse: a printed page after a few weeks of service — the problem, made visible
  const drawBack = () => paintCard(BACK, (x, w, h, k) => {
    x.strokeStyle = k.foil(); x.lineWidth = 3; x.strokeRect(70, 70, w - 140, h - 140); x.lineWidth = 1.2; x.strokeRect(86, 86, w - 172, h - 172);
    x.textAlign = "center";
    x.fillStyle = k.ink("#17130f"); x.font = '400 64px "Instrument Serif", Georgia, serif'; x.fillText(spaced("Drinks"), w / 2, 260);
    x.fillStyle = k.foil(); x.fillRect(w / 2 - 22, 300, 44, 1.5);
    const items = [["Kokum cooler", "220", "260"], ["Fresh lime soda", "160", null], ["Masala chai", "120", "140"], ["Cold brew tonic", "240", "SOLD"], ["House red, glass", "650", "720"], ["Single malt, 30 ml", "780", null], ["Filter coffee", "140", "160"]];
    let y = 430;
    for (const [dish, price, fix] of items) {
      x.textAlign = "center"; x.fillStyle = k.ink("#17130f"); x.font = '400 52px "Instrument Serif", Georgia, serif'; x.fillText(dish, w / 2, y);
      x.fillStyle = k.ink("#6f665a"); x.font = 'italic 400 34px "Instrument Serif", Georgia, serif'; x.fillText(price, w / 2, y + 44);
      if (fix && k.mode === "color") {
        x.strokeStyle = "rgba(28,38,118,.85)"; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2 - 34, y + 30); x.lineTo(w / 2 + 34, y + 26); x.stroke();
        x.save(); x.translate(w / 2 + 70, y + 40); x.rotate(-0.07); x.fillStyle = "rgba(28,38,118,.9)"; x.font = '600 52px "Caveat", "Comic Sans MS", cursive'; x.textAlign = "left"; x.fillText(fix === "SOLD" ? "sold out!" : fix, 0, 0); x.restore();
      }
      y += 128;
    }
    if (k.mode === "color") {
      x.save(); x.translate(860, 1330); for (let i = 0; i < 3; i++) { x.strokeStyle = `rgba(110,70,30,${0.16 - i * 0.045})`; x.lineWidth = 10 - i * 3; x.beginPath(); x.ellipse(0, 0, 140 + i * 6, 132 + i * 5, 0.3, 0.2, Math.PI * 1.85); x.stroke(); } x.restore();
      x.save(); x.translate(320, 1400); x.rotate(-0.06); x.fillStyle = "rgba(250,236,140,.95)"; x.fillRect(-170, -62, 340, 124);
      x.fillStyle = "#3a3220"; x.font = '600 46px "Caveat", "Comic Sans MS", cursive'; x.fillText("new prices from Mon", -150, 14); x.restore();
    }
  });
  // A screw-post menu booklet: back board, the printed page, a fixed spine strip held by two brass screws,
  // and the front cover panel hinged at the spine groove. Scrolling opens the cover (D.flip 0 -> 1).
  const BT = 0.003;                       // board thickness
  const GU = 0.098;                       // spine strip width as a fraction of the cover (where the groove is)
  const SW = MW * GU, PW = MW - SW;
  const coverGrain = pbr("leather_red_02", { normalMap: "nor_2k" }, 2.2, 3.1).normalMap; // real pebbled-leather grain
  const edgeGrain = pbr("leather_red_02", { normalMap: "nor_2k" }, 6, 0.2).normalMap;
  const leatherCover = new THREE.MeshPhysicalMaterial({ map: FRONT.map, roughnessMap: FRONT.roughMap, metalnessMap: FRONT.metalMap, roughness: 1, metalness: 1, normalMap: coverGrain, normalScale: new THREE.Vector2(1.6, 1.6), sheen: 0.06, sheenColor: 0x2f6a4c, specularIntensity: 0.35, envMapIntensity: 0.22 });
  const leatherEdge = new THREE.MeshPhysicalMaterial({ color: 0x0e2619, roughness: 0.6, normalMap: edgeGrain, normalScale: new THREE.Vector2(0.8, 0.8), sheen: 0.12, sheenColor: 0x3f7a5c, envMapIntensity: 0.4 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0x8f877a, map: BACK.map, roughnessMap: BACK.roughMap, metalnessMap: BACK.metalMap, roughness: 1, metalness: 1, envMapIntensity: 0.35 }); // toned so it never blows out under the lamp
  // endpaper inside the cover: deep green with a fine gold rule
  const endCanvas = document.createElement("canvas"); endCanvas.width = 1024; endCanvas.height = 1600;
  { const x = endCanvas.getContext("2d"); x.fillStyle = "#123323"; x.fillRect(0, 0, 1024, 1600);
    for (let i = 0; i < 20000; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`; x.fillRect(Math.random() * 1024, Math.random() * 1600, 1.5, 1.5); }
    x.strokeStyle = "#a9853f"; x.lineWidth = 2; x.strokeRect(60, 60, 904, 1480); }
  const endTex = new THREE.CanvasTexture(endCanvas); endTex.colorSpace = THREE.SRGBColorSpace; endTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const endpaper = new THREE.MeshStandardMaterial({ map: endTex, roughness: 0.85, envMapIntensity: 0.3 });
  const uvPlane = (w, h, u0, u1) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0)); return g; };
  const shadowy = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };

  const menuRoot = new THREE.Group(); menuRoot.position.set(0, TOP_Y + 0.0003, 0.04); menuRoot.rotation.y = THREE.MathUtils.degToRad(-3); scene.add(menuRoot);
  const flipper = menuRoot; // (kept for older references)
  // back board
  const backBoard = shadowy(new THREE.Mesh(new RoundedBoxGeometry(MW, BT, MH, 3, 0.0012), leatherEdge)); backBoard.position.y = BT / 2; menuRoot.add(backBoard);
  // the printed page on top of it
  const page = shadowy(new THREE.Mesh(new THREE.PlaneGeometry(MW - 0.008, MH - 0.008), pageMat)); page.rotation.x = -Math.PI / 2; page.position.set(0.002, BT + 0.0004, 0); menuRoot.add(page);
  const Y2 = BT + 0.0008 + BT / 2;        // centre height of the front cover boards
  // fixed spine strip with the binding screws
  const spine = shadowy(new THREE.Mesh(new RoundedBoxGeometry(SW, BT, MH, 3, 0.0012), leatherEdge)); spine.position.set(-MW / 2 + SW / 2, Y2, 0); menuRoot.add(spine);
  const spineTop = shadowy(new THREE.Mesh(uvPlane(SW, MH, 0, GU), leatherCover)); spineTop.rotation.x = -Math.PI / 2; spineTop.position.set(-MW / 2 + SW / 2, Y2 + BT / 2 + 0.0001, 0); menuRoot.add(spineTop);
  for (const sz of [-MH * 0.28, MH * 0.28]) {
    const screw = new THREE.Group(); screw.position.set(-MW / 2 + MW * 0.045, Y2 + BT / 2 + 0.0009, sz); menuRoot.add(screw);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.009, 0.0016, 48), brass); head.castShadow = true; screw.add(head);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.22), brass); dome.position.y = -0.0058; dome.scale.y = 0.9; screw.add(dome);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.0009, 0.0011), new THREE.MeshStandardMaterial({ color: 0x3a2a12, metalness: 0.8, roughness: 0.5 }));
    slot.position.y = 0.0024; slot.rotation.y = 0.35; screw.add(slot);
  }
  // the cover panel, hinged along the groove
  const hinge = new THREE.Group(); hinge.position.set(-MW / 2 + SW, Y2, 0); menuRoot.add(hinge);
  const panel = shadowy(new THREE.Mesh(new RoundedBoxGeometry(PW - 0.0015, BT, MH, 3, 0.0012), leatherEdge)); panel.position.x = PW / 2 + 0.00075; hinge.add(panel);
  const panelTop = shadowy(new THREE.Mesh(uvPlane(PW, MH, GU, 1), leatherCover)); panelTop.rotation.x = -Math.PI / 2; panelTop.position.set(PW / 2, BT / 2 + 0.0001, 0); hinge.add(panelTop);
  const panelIn = shadowy(new THREE.Mesh(new THREE.PlaneGeometry(PW - 0.004, MH - 0.004), endpaper)); panelIn.rotation.x = Math.PI / 2; panelIn.position.set(PW / 2, -BT / 2 - 0.0001, 0); hinge.add(panelIn);
  // f: 0 = closed, 1 = cover fully open (lying flat to the left, endpaper up)
  const setFlip = (f) => {
    const e = THREE.MathUtils.clamp(f, 0, 1); // easing comes from the (sine) scroll tween — no double easing
    hinge.rotation.z = e * Math.PI * 0.99;
    hinge.position.y = Y2 + Math.sin(e * Math.PI) * 0.012; // the board lifts gently off the page as it swings
  };

  /* ---------- the setting, after the reference: folded linen, crystal, an amber votive, salt & pepper ---------- */
  const linenSet = pbr("rough_linen", { normalMap: "nor_2k", roughnessMap: "rough_2k" }, 0.6);
  const porcelain = new THREE.MeshPhysicalMaterial({ color: 0xc9c5bd, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.8 });
  const linen = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 1, envMapIntensity: 0.3, ...linenSet, normalScale: new THREE.Vector2(0.9, 0.9) });
  const silver = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, metalness: 1, roughness: 0.16, envMapIntensity: 1 });
  const crystal = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.004, ior: 1.5, envMapIntensity: 1.2, transparent: true });
  const lathe = (pts, mat) => { const m = new THREE.Mesh(new THREE.LatheGeometry(smooth(pts, 64), 128), mat); m.castShadow = m.receiveShadow = true; return m; };
  const setting = (side) => { // side -1: left diner (faces +x), +1: right diner (faces -x)
    const g = new THREE.Group(); g.position.set(side * 0.29, TOP_Y, 0.03); g.rotation.y = side < 0 ? 0 : Math.PI; scene.add(g);
    // a round white porcelain plate: foot, well, gently raised rim
    const plate = lathe([[0, 0.003], [0.06, 0.003], [0.066, 0.001], [0.072, 0.004], [0.082, 0.008], [0.1, 0.016], [0.109, 0.02], [0.111, 0.0225], [0.106, 0.0235], [0.097, 0.0205], [0.08, 0.012], [0.04, 0.01], [0, 0.0098]], porcelain);
    plate.position.set(0.0, 0, 0); g.add(plate);
    // fork to the diner's left: handle, neck, head, four tines
    const fork = new THREE.Group(); fork.position.set(0, 0.0035, -0.145); g.add(fork);
    add(new RoundedBoxGeometry(0.11, 0.0045, 0.013, 3, 0.002), silver, -0.035, 0, 0, fork);
    add(new RoundedBoxGeometry(0.03, 0.0035, 0.007, 2, 0.0015), silver, 0.032, 0.0006, 0, fork);
    add(new RoundedBoxGeometry(0.026, 0.0032, 0.022, 3, 0.0015), silver, 0.058, 0.0012, 0, fork);
    for (const tz of [-0.0085, -0.0028, 0.0028, 0.0085]) add(new RoundedBoxGeometry(0.036, 0.0026, 0.0032, 2, 0.0012), silver, 0.088, 0.0016, tz, fork);
  };
  setting(-1); setting(1);
  /* ---------- centerpiece, after the reference ---------- */
  // amber glass votive
  const votive = lathe([[0, 0], [0.032, 0], [0.034, 0.065], [0.031, 0.065], [0.029, 0.004], [0, 0.004]], new THREE.MeshPhysicalMaterial({ color: 0xc26a1e, roughness: 0.12, transmission: 0.55, thickness: 0.01, transparent: true, opacity: 0.95, emissive: 0x8a3a08, emissiveIntensity: 0.6 }));
  votive.position.set(0.0, TOP_Y, -0.235); scene.add(votive);
  add(new THREE.CylinderGeometry(0.026, 0.026, 0.035, 64), new THREE.MeshStandardMaterial({ color: 0xf2e8d5, roughness: 0.6 }), 0.0, TOP_Y + 0.02, -0.235);
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffb45a, emissiveIntensity: 8 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.02, 12), flameMat); flame.position.set(0.0, TOP_Y + 0.05, -0.235); scene.add(flame);
  const candle = new THREE.PointLight(0xffa64d, 0.4, 0.9, 2); candle.position.set(0.0, TOP_Y + 0.07, -0.235); scene.add(candle);
  // crystal tumbler
  const tumbler = lathe([[0, 0], [0.032, 0], [0.036, 0.085], [0.033, 0.085], [0.029, 0.007], [0, 0.007]], crystal);
  tumbler.position.set(0.19, TOP_Y, -0.18); scene.add(tumbler);
  // two brass candlesticks with tall blush tapers
  const taper = new THREE.MeshStandardMaterial({ color: 0xe8cfc0, roughness: 0.55, envMapIntensity: 0.3 });
  const candlestick = (x, z, h) => {
    const cs = lathe([[0, 0], [0.04, 0], [0.042, 0.006], [0.03, 0.013], [0.013, 0.022], [0.009, h * 0.45], [0.015, h * 0.5], [0.009, h * 0.56], [0.008, h - 0.022], [0.02, h - 0.01], [0.023, h], [0.012, h + 0.004], [0, h + 0.004]], brass);
    cs.position.set(x, TOP_Y, z); scene.add(cs);
    add(new THREE.CylinderGeometry(0.0105, 0.011, 0.2, 48), taper, x, TOP_Y + h + 0.1, z);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.022, 12), flameMat); f.position.set(x, TOP_Y + h + 0.212, z); scene.add(f);
  };
  candlestick(0.07, -0.33, 0.12); candlestick(0.135, -0.285, 0.18);
  const tapers = new THREE.PointLight(0xffa64d, 0.35, 1.2, 2); tapers.position.set(0.1, TOP_Y + 0.38, -0.31); scene.add(tapers);
  // a low bouquet of burgundy + amber roses in a glass vase
  { const VX = -0.1, VZ = -0.3;
    const vase = lathe([[0, 0], [0.044, 0], [0.05, 0.02], [0.048, 0.1], [0.042, 0.125], [0.045, 0.13], [0, 0.13]], new THREE.MeshPhysicalMaterial({ color: 0xe8f0ea, roughness: 0.04, transmission: 1, thickness: 0.01, ior: 1.5, transparent: true, envMapIntensity: 1 }));
    vase.position.set(VX, TOP_Y, VZ); scene.add(vase);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3a4a2a, roughness: 0.8 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2c3a20, roughness: 0.7, side: THREE.DoubleSide });
    const roseCols = [0x5c0f1f, 0x400a17, 0x6e1525, 0xd98a2b, 0xc46a1c, 0xe0a03a];
    const roseGeo = (() => { // a rose head: an icosphere ruffled into petal folds
      const g = new THREE.IcosahedronGeometry(1, 4), pos = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const ang = Math.atan2(v.z, v.x), up = (v.y + 1) / 2;
        const fold = 1 + 0.14 * Math.sin(ang * 5 + v.y * 9) * up + 0.06 * Math.sin(ang * 11 - v.y * 17);
        v.multiplyScalar(fold); v.y *= 0.82; if (v.y > 0.55) v.y = 0.55 + (v.y - 0.55) * 0.4; // flattened, cupped top
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals(); return g;
    })();
    for (let i = 0; i < 15; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.075, y = 0.16 + (0.075 - rr) * 0.9 + rnd() * 0.02;
      const x = VX + Math.cos(a) * rr, z = VZ + Math.sin(a) * rr, size = 0.022 + rnd() * 0.01;
      const col = roseCols[Math.floor(rnd() * roseCols.length)];
      const head = add(roseGeo, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.6, sheen: 0.35, sheenColor: col, sheenRoughness: 0.5, envMapIntensity: 0.15 }), x, TOP_Y + y, z);
      head.scale.setScalar(size); head.rotation.set((rnd() - 0.5) * 0.6, rnd() * 6.28, (rnd() - 0.5) * 0.6);
      const st = add(new THREE.CylinderGeometry(0.0025, 0.0025, y, 6), stemMat, (x + VX) / 2, TOP_Y + y / 2, (z + VZ) / 2);
      st.lookAt(x, TOP_Y + y, z); st.rotateX(Math.PI / 2);
    }
    for (let i = 0; i < 11; i++) { // leaves fanning out under the blooms
      const a = (i / 11) * Math.PI * 2 + rnd() * 0.4, leaf = add(new THREE.CircleGeometry(1, 16), leafMat, VX + Math.cos(a) * 0.08, TOP_Y + 0.15 + rnd() * 0.03, VZ + Math.sin(a) * 0.08);
      leaf.scale.set(0.032, 0.014, 1); leaf.rotation.set(-0.9 - rnd() * 0.4, -a + Math.PI / 2, 0, "YXZ");
    }
    for (let i = 0; i < 14; i++) { // dark berries / filler
      const a = rnd() * 6.28, rr = 0.06 + rnd() * 0.05;
      add(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshStandardMaterial({ color: 0x2a0710, roughness: 0.4 }), VX + Math.cos(a) * rr, TOP_Y + 0.17 + rnd() * 0.06, VZ + Math.sin(a) * rr);
    }
  }

  /* ---------- the room slides away for problem 2, leaving only the menu ---------- */
  const world = new THREE.Group(); scene.add(world);
  for (const o of [...scene.children]) if (o !== world && o !== menuRoot && o !== spot && o !== spot.target && o !== rim && o !== front && !o.isHemisphereLight && !o.isCamera) world.attach(o);
  // each piece slides outward, away from the menu (so nothing sweeps across it); what sits under it slides down-frame
  const box = new THREE.Box3(), ctr = new THREE.Vector3(), mc = new THREE.Vector3(0, 0, 0.04);
  for (const o of world.children) {
    box.setFromObject(o); if (box.isEmpty()) ctr.copy(o.position); else box.getCenter(ctr);
    const dx = ctr.x - mc.x, dz = ctr.z - mc.z, d = Math.hypot(dx, dz);
    o.userData.p0 = o.position.clone();
    o.userData.dir = d < 0.12 || !isFinite(d) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(dx / d, 0, dz / d);
  }
  const setClear = (c) => {
    const e = c * c * (3 - 2 * c);
    for (const o of world.children) o.position.copy(o.userData.p0).addScaledVector(o.userData.dir, e * 2.6);
    world.visible = c < 0.999;
  };

  /* ---------- camera path ---------- */
  const lerp = THREE.MathUtils.lerp;
  const T0 = new THREE.Vector3(0, 0.6, 0), T1 = new THREE.Vector3(0, TOP_Y, 0.04), target = new THREE.Vector3();
  let W = 1, H = 1;
  const fitDist = (halfW, halfH) => {
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(halfH / tv, halfW / (tv * camera.aspect));
  };
  const bv = new THREE.Vector3();
  function place(p) {
    const e = p; // easing is on the scroll tween
    // top view leaves room for the problem text: menu in the right half (wide) or the top part (phone)
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), wide = camera.aspect >= 1;
    // on narrow screens, frame the whole open spread once the cover swings open
    const op = THREE.MathUtils.clamp(D.flip || 0, 0, 1), oe = op * op * (3 - 2 * op);
    const spreadHalf = (MW + PW) / 2, spreadShift = -(PW) / 2;
    // frame the whole open spread on every screen, so the cover never swings over the text panel
    const mh = (MH / 2) * 1.06, mw = THREE.MathUtils.lerp(MW / 2, spreadHalf, oe) * 1.06;
    const r0 = fitDist(1.3, 1.45);
    const r1 = wide ? Math.max(mh / (tv * 0.86), mw / (tv * camera.aspect * 0.5)) : Math.max(mh / (tv * 0.34), mw / (tv * camera.aspect * 0.88));
    const s2 = THREE.MathUtils.smoothstep(e, 0.55, 1); // stay centred until the tilt is nearly done
    const phi = lerp(THREE.MathUtils.degToRad(80), THREE.MathUtils.degToRad(0.05), e); // from the horizon to straight down
    const r = lerp(r0, r1, e);
    target.lerpVectors(T0, T1, e);
    target.x += spreadShift * oe * e;
    scene.fog.near = r + 1.2; scene.fog.far = r + 7; // darkness starts behind the table at any distance
    camera.position.set(target.x, target.y + r * Math.cos(phi), target.z + r * Math.sin(phi));
    camera.lookAt(target);
    // opening frame: shift the view so the lamp bulb sits exactly where the intro's orb is waiting, then ease back
    let ox = 0, oy = 0;
    const A = window.__dineAnchor, k = 1 - THREE.MathUtils.smoothstep(e, 0, 0.45);
    if (A && k > 0) {
      camera.clearViewOffset(); camera.updateMatrixWorld();
      bv.set(0, LAMP_Y - 0.02, 0).project(camera);
      ox = (((bv.x + 1) / 2) * W - A.x) * k; oy = (((1 - bv.y) / 2) * H - A.y) * k;
    }
    camera.setViewOffset(W, H, ox + (wide ? -W * 0.25 * s2 : 0), oy + (wide ? 0 : H * 0.24 * s2), W, H);
    // the lamp's body steps out of shot as the camera rises past it (its light stays on)
    const near = Math.hypot(camera.position.x, camera.position.z) < 1.1; // only when the camera is right by it
    const clear = !(near && camera.position.y > LAMP_Y - 0.35);
    lampParts.forEach((m) => (m.visible = clear));
  }

  /* ---------- post-processing: AO + bloom ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, 1, 1);
  gtao.updateGtaoMaterial({ radius: 0.18, distanceExponent: 1.4, thickness: 1, scale: 1.1, samples: 16 });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
  composer.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.7, 0.92) // dreamy glow on candles, foil, highlights;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- render on demand ---------- */
  let dirty = true, lastP = -1, lastF = -1, lastC = -1, lastA = -1, lost = false;
  // GPU budget: a fixed, moderate resolution (the effects passes allocate several full-size buffers), and the
  // whole drawing buffer is released while the section is off screen. Reallocating on every scroll start/stop
  // (the old adaptive trick) churned GPU memory until the browser dropped the context.
  // ...and a cap on total pixels, so a big window or monitor can't exhaust the GPU (each effects buffer is full-size)
  const MAX_PX = 2.4e6;
  let pr = 1;
  let parked = false;
  const park = () => { if (parked) return; parked = true; renderer.setSize(2, 2, false); composer.setSize(2, 2); };
  const resize = () => {
    parked = false;
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    pr = Math.min(devicePixelRatio || 1, 1.35, Math.sqrt(MAX_PX / (W * H)));
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(pr); composer.setSize(W, H);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    dirty = true;
  };
  resize(); park();
  addEventListener("resize", () => { if (!parked) { resize(); render(); } });
  function render() {
    if (lost) return;
    if (!(D.visible || D.active)) { park(); return; }
    if (parked || canvas.clientWidth !== W || canvas.clientHeight !== H) resize(); // window resizes aren't always signalled
    const f = D.flip || 0, cl = D.clear || 0;
    const A = window.__dineAnchor, ak = A ? A.x * 10000 + A.y : 0;
    if (D.p === lastP && f === lastF && cl === lastC && ak === lastA && !dirty) return;
    lastP = D.p; lastF = f; lastC = cl; lastA = ak; dirty = false;
    place(D.p); setFlip(f); setClear(cl);
    composer.render();
  }
  window.__dineRender = render;
  gsap.ticker.add(render);

  drawMenu(); drawBack();
  document.fonts && document.fonts.ready.then(() => { drawMenu(); drawBack(); }); // redraw once the serif + sans have loaded

  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); lost = true; canvas.style.visibility = "hidden"; }, false);
  canvas.addEventListener("webglcontextrestored", () => {
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(renderer), 0.04).texture;
    lost = false; canvas.style.visibility = ""; parked = true; dirty = true; render();
  }, false);
}

// no WebGL: the page shows a still instead (see .no-gl in digital-menu.css)
if (!renderer) document.documentElement.classList.add("no-gl");
