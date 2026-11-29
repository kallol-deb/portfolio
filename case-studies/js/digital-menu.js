/* =========================================================
   Digital Menu · case study interactions
   - the pinned dining table (scroll drives window.__dine, js/dine-table.js renders it)
   - reveals, counters, the walk-in room, JTBD tabs, flip cards, the theme builder,
     the sticky phone walkthrough, drag gallery, launch film and the outcome charts
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, "0");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  // the story starts at the table: always open at the top
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (!location.hash) scrollTo(0, 0);
  let lenis = null;
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && !reduce) {
      lenis = window.__lenis = new Lenis({ lerp: 0.14, smoothWheel: true, wheelMultiplier: 1.15, touchMultiplier: 1.4 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
  }
  // in-page anchors go through lenis
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const t = $(a.getAttribute("href")); if (!t) return; e.preventDefault();
    lenis ? lenis.scrollTo(t) : t.scrollIntoView({ behavior: "smooth" });
  }));

  /* ---------- back links: if you came from the home page, step back in history (it returns exactly as you left it) ---------- */
  const fromHome = (() => { try { const r = new URL(document.referrer); return r.origin === location.origin && (r.pathname.endsWith("/") || r.pathname.endsWith("/index.html")); } catch (e) { return false; } })();
  if (fromHome && history.length > 1) $$('a[href^="../index.html#"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); history.back(); }));

  /* ---------- 00 · the dining table ---------- */
  const D = (window.__dine = { p: 0, flip: 0, clear: 0, active: true, visible: true });
  const slides = $$(".pslide"), dots = $$("#pDots i"), count = $("#pCount");
  const setSlide = (i) => {
    if (count) count.textContent = `${pad(i + 1)} / ${pad(slides.length)}`;
    dots.forEach((d, k) => d.classList.toggle("is-on", k <= i));
  };
  setSlide(0);
  if (hasGsap) {
    // [time each slide comes in, time it leaves]
    const IN = [0.72, 1.62, 2.28, 2.94], OUT = [1.1, 2.1, 2.76];
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      scrollTrigger: {
        trigger: ".dine", start: "top top", end: () => "+=" + Math.round(innerHeight * 3.4), scrub: 0.6, pin: true, anticipatePin: 1,
        onToggle: (self) => { D.active = self.isActive; window.__dineRender && window.__dineRender(); },
      },
      // runs as the scrubbed timeline moves (not just on scroll events), so the counter never lags the text
      onUpdate() {
        window.__dineRender && window.__dineRender();
        const t = this.time();
        let i = 0; IN.forEach((v, k) => { if (t >= v - 0.12) i = k; });
        setSlide(i);
      },
    });
    tl.to(".hero", { autoAlpha: 0, y: -40, duration: 0.3, ease: "power1.in" }, 0.08)
      .fromTo(D, { p: 0 }, { p: 1, duration: 0.62 }, 0.1)
      .fromTo(".problem", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, immediateRender: true }, 0.66);
    slides.forEach((sl, i) => {
      const parts = sl.children;
      tl.fromTo(parts, { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.22, stagger: 0.06, ease: "power2.out", immediateRender: true }, IN[i]);
      if (OUT[i] != null) tl.to(parts, { y: -30, autoAlpha: 0, duration: 0.18, stagger: 0.04, ease: "power2.in" }, OUT[i]);
    });
    // between problem 1 and 2: the cover opens on the printed page, and the room slides away
    tl.fromTo(D, { flip: 0 }, { flip: 1, duration: 0.8, ease: "sine.inOut", immediateRender: false }, 1.1)
      .fromTo(D, { clear: 0 }, { clear: 1, duration: 0.7, ease: "sine.inOut", immediateRender: false }, 1.1)
      .to({}, { duration: 0.5 }, 3.2); // hold on the last problem
    ScrollTrigger.create({ trigger: ".dine", start: "top bottom", end: "bottom top", onToggle: (self) => { D.visible = self.isActive; window.__dineRender && window.__dineRender(); } });
  } else {
    $(".problem").style.visibility = "visible";
  }

  /* ---------- top bar: progress + current chapter ---------- */
  const prog = $("#prog"), chap = $("#chap");
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if (hasGsap) $$("[data-chap]").forEach((s) => ScrollTrigger.create({
    trigger: s, start: "top 50%", end: "bottom 50%",
    onToggle: (self) => { if (self.isActive) chap.textContent = s.dataset.chap; },
  }));

  /* ---------- counters ---------- */
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const runCount = (el) => {
    const to = +el.dataset.count, pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduce || !hasGsap) { el.textContent = pre + fmt(to) + suf; return; }
    const o = { v: 0 };
    gsap.to(o, { v: to, duration: to > 1000 ? 2.2 : 1.6, ease: "power3.out", onUpdate: () => (el.textContent = pre + fmt(o.v) + suf) });
  };

  /* ---------- the room: 60 of 100 diners walk in ---------- */
  const roomGrid = $("#roomGrid");
  if (roomGrid) {
    roomGrid.innerHTML = Array.from({ length: 100 }, () => "<i></i>").join("");
    const seats = $$("i", roomGrid);
    // a fixed shuffle so the same 60 light up every time
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const order = seats.map((_, i) => i).sort(() => rnd() - 0.5).slice(0, 60);
    roomGrid.__run = () => order.forEach((i, k) => setTimeout(() => seats[i].classList.add("is-walk"), reduce ? 0 : 200 + k * 28));
  }

  /* ---------- reveal on scroll (+ triggers for counters, charts, bars) ---------- */
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add("is-in"); io.unobserve(el);
    $$("[data-count]", el).forEach(runCount);
    if (el.matches("[data-count]")) runCount(el);
    if (el.id === "room") roomGrid.__run && roomGrid.__run();
    if (el.__draw) el.__draw();
  }), { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  $$(".rv").forEach((el) => io.observe(el));

  /* ---------- JTBD tabs ---------- */
  const tabs = $$("#jTabs button"), panels = $$(".jtbd__panel");
  tabs.forEach((b) => b.addEventListener("click", () => {
    tabs.forEach((t) => t.setAttribute("aria-selected", t === b ? "true" : "false"));
    panels.forEach((p) => p.classList.toggle("is-on", p.dataset.j === b.dataset.j));
  }));

  /* ---------- flip cards ---------- */
  $$(".flip").forEach((f) => f.addEventListener("click", () => f.classList.toggle("is-flipped")));

  /* ---------- theme builder ---------- */
  const mock = $("#mock"), sws = $$("#swatches .sw");
  const hexToRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgbToHex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const lum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const setTheme = (p, s, t) => { mock.style.setProperty("--p", p); mock.style.setProperty("--s", s); mock.style.setProperty("--t", t); };
  sws.forEach((sw) => {
    if (sw.classList.contains("sw--custom")) return;
    sw.addEventListener("click", () => {
      sws.forEach((x) => x.classList.toggle("is-on", x === sw));
      setTheme(sw.dataset.p, sw.dataset.s, sw.dataset.t);
    });
  });
  const custom = $("#customColor");
  if (custom) custom.addEventListener("input", () => {
    // the system suggests the contrast: primary darkened if too light, secondary = a pale tint of it
    let [r, g, b] = hexToRgb(custom.value);
    const L = lum([r, g, b]); if (L > 0.62) { const k = 0.62 / L; r *= k; g *= k; b *= k; }
    const p = rgbToHex(r, g, b), sec = rgbToHex(r + (255 - r) * 0.9, g + (255 - g) * 0.9, b + (255 - b) * 0.9);
    const cs = custom.closest(".sw"); cs.style.setProperty("--c", p);
    sws.forEach((x) => x.classList.toggle("is-on", x === cs));
    setTheme(p, sec, "#1b1d1f");
  });
  $$("#layoutSeg button").forEach((b, _, all) => b.addEventListener("click", () => {
    all.forEach((x) => x.classList.toggle("is-on", x === b));
    $("#mockDishes").classList.toggle("is-2", b.dataset.l === "2");
  }));

  /* ---------- solution: sticky phone walkthrough ---------- */
  const shots = $$("#walkPhone img"), ticks = $$("#walkTicks i"), steps = $$(".step");
  const setStep = (i) => {
    shots.forEach((im, k) => im.classList.toggle("is-on", k === i));
    ticks.forEach((t, k) => t.classList.toggle("is-on", k <= i));
    steps.forEach((s, k) => s.classList.toggle("is-on", k === i));
  };
  setStep(0);
  if (hasGsap) steps.forEach((s, i) => ScrollTrigger.create({
    trigger: s, start: "top 62%", end: "bottom 62%",
    onToggle: (self) => self.isActive && setStep(i),
  }));
  else steps.forEach((s) => s.classList.add("is-on"));

  /* ---------- drag-to-scroll gallery ---------- */
  const gal = $("#gallery");
  if (gal) {
    let down = false, x0 = 0, s0 = 0, moved = 0;
    gal.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = 0; x0 = e.clientX; s0 = gal.scrollLeft; gal.classList.add("is-drag"); });
    addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - x0; moved = Math.max(moved, Math.abs(dx)); gal.scrollLeft = s0 - dx; });
    addEventListener("pointerup", () => { down = false; gal.classList.remove("is-drag"); });
    gal.addEventListener("dragstart", (e) => e.preventDefault());
  }

  /* ---------- video players (launch film, prototype): poster + bold play button ---------- */
  $$("[data-player]").forEach((p) => {
    const v = $("video", p), btn = $(".player__play", p);
    btn.addEventListener("click", () => {
      $$("[data-player] video").forEach((o) => o !== v && o.pause()); // one video at a time
      v.controls = true; if (p.hasAttribute("data-sound")) v.muted = false;
      v.play().catch(() => {}); p.classList.add("is-playing");
    });
    // pause when it scrolls out of view
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !v.paused) v.pause(); }, { threshold: 0.15 }).observe(p);
  });

  /* ---------- charts (inline SVG, drawn on reveal) ---------- */
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };
  const drawLine = (path, dur = 1.8) => {
    const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    if (reduce || !hasGsap) { path.style.strokeDashoffset = 0; return; }
    gsap.to(path, { strokeDashoffset: 0, duration: dur, ease: "power2.inOut" });
  };
  const fadeIn = (nodes, delay) => nodes.forEach((n, i) => { n.style.opacity = 0; hasGsap && !reduce ? gsap.to(n, { opacity: 1, duration: 0.4, delay: delay + i * 0.12 }) : (n.style.opacity = 1); });

  // monthly users, Aug 2025 → May 2026. Endpoints are exact; months between are read off the internal chart.
  const users = $("#usersChart");
  if (users) {
    const M = ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May"];
    const V = [2.2, 12, 21, 43, 79, 86, 123, 153, 240, 303.366];
    const W = 560, H = 320, L = 40, R = 16, T = 34, B = 28, max = 320;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" }, users);
    const defs = el("defs", {}, svg), g = el("linearGradient", { id: "usersFill", x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: "0", "stop-color": "#e3262c", "stop-opacity": ".22" }, g); el("stop", { offset: "1", "stop-color": "#e3262c", "stop-opacity": "0" }, g);
    el("text", { x: 0, y: 12, class: "c-title" }, svg).textContent = "Monthly users · Aug 2025 – May 2026";
    const x = (i) => L + (i / (V.length - 1)) * (W - L - R), y = (v) => T + (1 - v / max) * (H - T - B);
    [0, 80, 160, 240, 320].forEach((v) => { el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "c-grid" }, svg); el("text", { x: 0, y: y(v) + 4, class: "c-axis" }, svg).textContent = v ? v + "K" : "0"; });
    M.forEach((m, i) => { const t = el("text", { x: x(i), y: H - 6, class: "c-axis", "text-anchor": "middle" }, svg); t.textContent = m; });
    const pts = V.map((v, i) => [x(i), y(v)]);
    const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    const area = el("path", { d: d + ` L${x(V.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z`, class: "c-area" }, svg);
    const line = el("path", { d, class: "c-line" }, svg);
    const dotA = el("circle", { cx: pts[0][0], cy: pts[0][1], r: 4.5, class: "c-dot" }, svg);
    const dotB = el("circle", { cx: pts[9][0], cy: pts[9][1], r: 5.5, class: "c-dot" }, svg);
    const lA = el("text", { x: pts[0][0] + 8, y: pts[0][1] - 10, class: "c-val" }, svg); lA.textContent = "2.2K pilot";
    const lB = el("text", { x: pts[9][0] - 6, y: pts[9][1] - 14, class: "c-val", "text-anchor": "end" }, svg); lB.textContent = "303,366";
    area.style.opacity = 0;
    users.__draw = () => { drawLine(line, 2); hasGsap && !reduce ? gsap.to(area, { opacity: 1, duration: 1.2, delay: 0.8 }) : (area.style.opacity = 1); fadeIn([dotA, lA], 0.1); fadeIn([dotB, lB], 1.8); };
    [area, dotA, dotB, lA, lB].forEach((n) => (n.style.opacity = 0)); line.style.strokeDasharray = 2000; line.style.strokeDashoffset = 2000;
  }

  // weekly order-flow conversion, Apr 6 → Jun 7, 2026 (exact, from the update)
  const conv = $("#convChart");
  if (conv) {
    const Wk = ["Apr 6", "13", "20", "27", "May 4", "11", "18", "25", "Jun 1"];
    const V = [6.8, 7.3, 7.6, 9.5, 8.9, 9.2, 10.3, 10.7, 11.4];
    const W = 560, H = 320, L = 34, R = 18, T = 34, B = 28, max = 20;
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" }, conv);
    el("text", { x: 0, y: 12, class: "c-title" }, svg).textContent = "Order-flow conversion, by week";
    const x = (i) => L + (i / (V.length - 1)) * (W - L - R), y = (v) => T + (1 - v / max) * (H - T - B);
    [0, 5, 10, 15, 20].forEach((v) => { el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "c-grid" }, svg); el("text", { x: 0, y: y(v) + 4, class: "c-axis" }, svg).textContent = v + "%"; });
    el("line", { x1: L, x2: W - R, y1: y(18), y2: y(18), class: "c-goal" }, svg);
    el("text", { x: W - R, y: y(18) - 8, class: "c-goal-l", "text-anchor": "end" }, svg).textContent = "Goal · 18% by Sept";
    Wk.forEach((m, i) => { el("text", { x: x(i), y: H - 6, class: "c-axis", "text-anchor": "middle" }, svg).textContent = m; });
    const pts = V.map((v, i) => [x(i), y(v)]);
    const line = el("path", { d: pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" "), class: "c-line" }, svg);
    const marks = pts.map((p, i) => {
      const gg = el("g", {}, svg);
      el("circle", { cx: p[0], cy: p[1], r: i === V.length - 1 ? 5.5 : 3.5, class: "c-dot" }, gg);
      el("text", { x: p[0], y: p[1] - 12, class: "c-val", "text-anchor": "middle" }, gg).textContent = V[i] + "%";
      gg.style.opacity = 0; return gg;
    });
    line.style.strokeDasharray = 2000; line.style.strokeDashoffset = 2000;
    conv.__draw = () => { drawLine(line, 1.8); fadeIn(marks, 0.2); };
  }

  /* ---------- keep ScrollTrigger honest once images/fonts settle ---------- */
  if (hasGsap) {
    ScrollTrigger.clearScrollMemory("manual");
    addEventListener("load", () => {
      if (!location.hash) { lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0); }
      ScrollTrigger.refresh();
    });
    document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
    // lazy images change the page height as they arrive: re-measure the triggers when it settles
    let lastH = 0, rt = 0;
    new ResizeObserver(() => {
      const h = document.body.scrollHeight; if (Math.abs(h - lastH) < 2) return; lastH = h;
      clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 250);
    }).observe(document.body);
  }
})();
