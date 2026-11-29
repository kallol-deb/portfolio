/* =========================================================
   CASE STUDIES — shared behaviour. Smooth scroll (Lenis, same feel as the home page), reveals,
   the HUD's chapter + progress, the crosshair cursor, the sticky solution walkthrough, players, lightbox.
   ========================================================= */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.body.classList.add("cs");

  // ---------- smooth scroll ----------
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ lerp: 0.14, smoothWheel: true, wheelMultiplier: 1.15, touchMultiplier: 1.4 }); // same feel as the home page
    window.__lenis = lenis;
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // in-page anchors glide too
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const el = $(a.getAttribute("href")); if (!el) return; e.preventDefault(); lenis.scrollTo(el, { offset: -40 });
    }));
  }

  // ---------- back links: if you came from the home page, step back in history (it returns exactly as you left it) ----------
  const fromHome = (() => {
    try { const r = new URL(document.referrer); return r.origin === location.origin && (r.pathname.endsWith("/") || r.pathname.endsWith("/index.html")); }
    catch (e) { return false; }
  })();
  if (fromHome && history.length > 1) $$('a[href^="../index.html#"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); history.back(); }));

  // ---------- reveals ----------
  const io = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$(".rv").forEach((el) => io.observe(el));

  // ---------- HUD: chapter name + reading progress ----------
  const chapEl = $("#chap"), progEl = $("#prog");
  const chaps = $$("[data-chap]");
  let lastChap = "";
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progEl) progEl.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
    let cur = chaps[0];
    for (const c of chaps) if (c.getBoundingClientRect().top < innerHeight * 0.45) cur = c;
    const name = cur ? cur.dataset.chap : "";
    if (chapEl && name !== lastChap) { lastChap = name; chapEl.textContent = name; }
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---------- the solution walkthrough: the step in view drives the sticky stage ----------
  $$(".flow").forEach((flow) => {
    const steps = $$(".step", flow), screens = $$(".flow__screens > *", flow);
    const set = (i) => { steps.forEach((s, k) => s.classList.toggle("is-on", k === i)); screens.forEach((s, k) => {
      s.classList.toggle("is-on", k === i);
      const v = s.matches("video") ? s : $("video", s); if (v) { if (k === i) v.play().catch(() => {}); else v.pause(); }
    }); };
    const sio = new IntersectionObserver((en) => en.forEach((e) => { if (e.isIntersecting) set(steps.indexOf(e.target)); }), { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach((s) => sio.observe(s)); set(0);
  });

  // ---------- autoplay muted loops only while on screen ----------
  const vio = new IntersectionObserver((en) => en.forEach((e) => { const v = e.target; if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }), { threshold: 0.2 });
  $$("video[data-auto]").forEach((v) => { v.muted = true; v.loop = true; v.playsInline = true; vio.observe(v); });

  // ---------- players: poster + play button; first click plays with sound ----------
  $$("[data-player]").forEach((p) => {
    const v = $("video", p), b = $(".player__play", p); if (!v || !b) return;
    const play = () => { v.muted = false; v.play().catch(() => { v.muted = true; v.play(); }); p.classList.add("is-playing"); };
    b.addEventListener("click", play);
    v.addEventListener("click", () => { if (v.paused) play(); else { v.pause(); p.classList.remove("is-playing"); } });
    v.addEventListener("ended", () => p.classList.remove("is-playing"));
  });

  // ---------- counters: numbers count up the first time they show ----------
  const cio = new IntersectionObserver((en) => en.forEach((e) => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.count), dec = (el.dataset.count.split(".")[1] || "").length, pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduced) return;
    const t0 = performance.now(), D = 1400;
    const tick = (now) => { const k = Math.min(1, (now - t0) / D), v = to * (1 - Math.pow(1 - k, 4));
      el.innerHTML = pre + v.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  $$("[data-count]").forEach((el) => cio.observe(el));

  // ---------- lightbox ----------
  const lb = document.createElement("div"); lb.className = "lb"; lb.innerHTML = "<img alt=\"\" />"; document.body.appendChild(lb);
  const lbImg = $("img", lb);
  const close = () => { lb.classList.remove("is-on"); lenis && lenis.start(); };
  $$("[data-zoom]").forEach((f) => f.addEventListener("click", () => {
    const img = $("img", f); if (!img) return; lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt; lb.classList.add("is-on"); lenis && lenis.stop();
  }));
  lb.addEventListener("click", close); addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
})();
