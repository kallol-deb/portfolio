/* =========================================================
   Choreography + micro-interactions. Smooth scroll (Lenis) drives GSAP ScrollTrigger.
   Everything animates transform / opacity only.
   ========================================================= */
(() => {
  const C = window.SITE;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const S = (window.__snap = window.__snap || { p: 0 });
  // coming back from a case study (the Back link's #fuse / #work, or the browser's back button after opening a card)?
  const RET = (() => {
    const h = location.hash; let r = h === "#fuse" || h === "#work" ? h.slice(1) : null;
    try {
      const nav = performance.getEntriesByType("navigation")[0], saved = sessionStorage.getItem("kd-return");
      if (!r && saved && nav && nav.type === "back_forward") { r = saved; const y = Number(sessionStorage.getItem("kd-return-y")); if ((saved === "work" || saved === "fuse") && y > 0) window.__returnY = y; } // back to the card you opened
      sessionStorage.removeItem("kd-return"); sessionStorage.removeItem("kd-return-y");
    } catch (e) {}
    return r;
  })();
  window.__return = RET;
  gsap.registerPlugin(ScrollTrigger);
  history.scrollRestoration = "manual";
  scrollTo(0, 0);
  addEventListener("beforeunload", () => { if (!window.__leaving) scrollTo(0, 0); }); // a reload always starts with the portrait whole
  // opening a case study from a card: remember where you were, and don't reset the scroll on the way out
  window.__leaveTo = (where) => { window.__leaving = true; try { sessionStorage.setItem("kd-return", where); sessionStorage.setItem("kd-return-y", String(Math.round(scrollY))); } catch (e) {} };
  // the browser's back button usually restores this page from its cache, exactly as it was: just make sure the scroll is where you left it
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    window.__leaving = false;
    let y = null;
    try { if (sessionStorage.getItem("kd-return")) y = Number(sessionStorage.getItem("kd-return-y")); sessionStorage.removeItem("kd-return"); sessionStorage.removeItem("kd-return-y"); } catch (err) {}
    if (y == null || isNaN(y)) return;
    const land = () => { if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true }); if (Math.abs(scrollY - y) > 2) scrollTo(0, y); };
    land(); requestAnimationFrame(land); setTimeout(land, 120);
  });
  const pad = (n, l = 2) => String(n).padStart(l, "0");

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduced) {
    // a time-based glide: each scroll eases out over ~1.3s on an exponential curve (feels buttery, never stiff)
    lenis = new Lenis({ lerp: 0.14, smoothWheel: true, wheelMultiplier: 1.15, touchMultiplier: 1.5 }); // responsive: follows the wheel at once, settles fast
    lenis.on("scroll", ScrollTrigger.update);
    window.__lenis = lenis; // the work drum snaps through it (js/cylinder.js)
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href"); if (id.length < 2) return;
    e.preventDefault();
    const t = id === "#top" ? 0 : $(id);
    lenis ? lenis.scrollTo(t, { duration: 2.2 }) : (t === 0 ? scrollTo(0, 0) : t.scrollIntoView());
  }));

  /* ---------- text scramble (nav, links, work titles) ---------- */
  const GLYPHS = "▓▒░█/\\[]{}<>#%&$@01X+=";
  const scramble = (el, dur = 0.55) => {
    const final = el.dataset.text || (el.dataset.text = el.textContent);
    let f = 0; const total = Math.round(dur * 60);
    cancelAnimationFrame(el._sr);
    const run = () => {
      const k = f / total;
      el.textContent = [...final].map((c, i) => (c === " " ? " " : i / final.length < k ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
      if (++f <= total) el._sr = requestAnimationFrame(run); else el.textContent = final;
    };
    run();
  };
  // (links no longer scramble on hover: a quiet highlight in css instead — .hud__nav a, [data-scramble])

  /* ---------- split into characters ---------- */
  const chars = (el) => { const t = el.textContent; el.textContent = ""; return [...t].map((c) => { const s = document.createElement("span"); s.className = "ch"; s.textContent = c === " " ? " " : c; el.append(s); return s; }); };


  /* ---------- spec-sheet bits: crosshair targets, wireframe globes, barcodes, sparks (all SVG) ---------- */
  const hashStr = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const ICON = {
    cross: () => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="10" cy="10" r="5.5"/><path d="M10 0v6M10 14v6M0 10h6M14 10h6"/></svg>`,
    globe: () => `<svg viewBox="0 0 52 28" fill="none" stroke="currentColor" stroke-width="1"><ellipse cx="26" cy="14" rx="25" ry="13"/><ellipse cx="26" cy="14" rx="13" ry="13"/><ellipse cx="26" cy="14" rx="4.5" ry="13"/><path d="M1 14h50M5 7h42M5 21h42"/></svg>`,
    spark: () => `<svg viewBox="0 0 14 14" fill="currentColor"><path d="M7 0l1.3 5.7L14 7l-5.7 1.3L7 14l-1.3-5.7L0 7l5.7-1.3z"/></svg>`,
    barcode: (el) => {
      let s = hashStr(el.dataset.seed || "KD"), x = 0, bars = "";
      const vertical = el.dataset.v === "1", L = 100;
      while (x < L) { s = (s * 1664525 + 1013904223) >>> 0; const w = 1 + (s % 4) * 0.7, gap = 0.8 + ((s >> 8) % 3) * 0.8; if (x + w > L) break; bars += vertical ? `<rect x="0" y="${x.toFixed(1)}" width="20" height="${w.toFixed(1)}"/>` : `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="20"/>`; x += w + gap; }
      return `<svg viewBox="0 0 ${vertical ? "20 100" : "100 20"}" preserveAspectRatio="none" fill="currentColor">${bars}</svg>`;
    },
  };
  const paintIcons = (root = document) => $$("[data-x]", root).forEach((el) => { if (!el.firstChild && ICON[el.dataset.x]) el.innerHTML = ICON[el.dataset.x](el); });

  /* ---------- §02 work: the cards live on a cylinder (js/cylinder.js, WebGL); this just counts them + lends the menu drawing ---------- */
  const wc = $("#workCount"); if (wc) wc.textContent = pad(C.work.length); // (the count's tag line was taken out; kept safe in case it returns)
  const menuSVG = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#141413"/>
    <g fill="none" stroke="#ecebe4" stroke-width="1" opacity=".18">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 32} 0v300"/>`).join("")}${Array.from({ length: 10 }, (_, i) => `<path d="M0 ${i * 32}h400"/>`).join("")}</g>
    <rect x="132" y="28" width="136" height="244" fill="#0b0b0a" stroke="#ecebe4" stroke-width="2"/>
    <rect x="146" y="46" width="108" height="30" fill="#e3262c"/><text x="154" y="68" font-family="Hatton, Georgia, serif" font-weight="700" font-size="17" fill="#ecebe4">MENU</text>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="146" y="${92 + i * 32}" width="22" height="22" fill="#ecebe4"/><rect x="176" y="${95 + i * 32}" width="${54 + ((i * 17) % 24)}" height="6" fill="#ecebe4"/><rect x="176" y="${106 + i * 32}" width="38" height="4" fill="#8b8a84"/><rect x="236" y="${95 + i * 32}" width="14" height="6" fill="#f2b5b8"/>`).join("")}
    <rect x="146" y="252" width="108" height="10" fill="#e3262c"/></svg>`;
  window.__menuSVG = menuSVG;
  paintIcons(); // the crosshairs, globes, barcodes and sparks across the page

  // typing status lines (MODE: SEARCHING... → LOADING... → FOUND)
  $$("[data-typing]").forEach((el) => {
    const words = el.dataset.typing.split("|"); let w = 0, k = 0, dir = 1;
    setInterval(() => {
      const t = words[w]; k += dir; el.textContent = t.slice(0, k) + (k < t.length ? "_" : "");
      if (k >= t.length + 6) { dir = -1; } else if (k <= 0 && dir < 0) { dir = 1; w = (w + 1) % words.length; }
    }, 90);
  });

  // the side rails: on once past the landing; they read the current section and today's date
  const rd = new Date(); $("#railDay").textContent = rd.toLocaleDateString("en-GB", { weekday: "long", timeZone: "Asia/Kolkata" }) + " " + rd.getDate();
  ScrollTrigger.create({ trigger: "#work", start: "top 70%", onToggle: () => {}, onUpdate: () => {}, onEnter: () => document.body.classList.add("past-hero"), onLeaveBack: () => document.body.classList.remove("past-hero") });
  $$("[data-rail]").forEach((s) => ScrollTrigger.create({ trigger: s, start: "top 50%", end: "bottom 50%", onToggle: (st) => st.isActive && ($("#railSection").textContent = s.dataset.rail) }));
  // one-line display titles shrink to fit their box (never wrap: the echo sits under a single line)
  const fit = () => $$(".phead__title, .card__title, .contact__big").forEach((el) => {
    el.style.fontSize = "";
    const box = el.parentElement.clientWidth * (el.classList.contains("card__title") ? 0.94 : 0.96);
    if (el.scrollWidth > box) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * box) / el.scrollWidth + "px";
  });
  document.fonts.ready.then(fit); addEventListener("resize", fit);
  // page heads arrive: the title rises with its echo, the strip draws in
  $$(".phead").forEach((h) => {
    const title = h.closest("#work") ? null : $(".phead__title", h), tag = $(".phead__tag", h); // "Selected work" is built by the dust instead (js/dust.js)
    if (!title && !tag) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: h, start: "top 75%" } });
    if (title) tl.from(title, { yPercent: 40, opacity: 0, duration: 1.2, ease: "expo.out" });
    if (tag) tl.from(tag, { clipPath: "inset(0 100% 0 0)", duration: 0.9, ease: "expo.inOut" }, title ? "-=0.8" : 0); // (only some heads still have a tag strip)
  });

  /* ---------- §03 about: the words stand up out of the floor ---------- */
  const big = $("#aboutBig");
  big.innerHTML = big.textContent.split(" ").map((w) => `<span class="w${/beautiful|complex/i.test(w) ? " w--hl" : ""}">${w}</span>`).join(" ");
  gsap.fromTo(".about__big .w", { rotateX: -95, y: 40, opacity: 0 }, { rotateX: 0, y: 0, opacity: 1, ease: "power3.out", stagger: 0.12,
    scrollTrigger: { trigger: big, start: "top 80%", end: "bottom 55%", scrub: 1 } });

  /* ---------- §05 contact: magnetic letters + copy email ---------- */
  const hello = $("#sayHello"), helloCh = chars(hello);
  hello.href = "mailto:" + C.email; $("#mail").textContent = C.email;
  let near = false;
  addEventListener("pointermove", (e) => {
    const r = hello.getBoundingClientRect();
    near = e.clientY > r.top - 80 && e.clientY < r.bottom + 80;
    if (!near) return;
    helloCh.forEach((c) => {
      const b = c.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 260);
      gsap.to(c, { x: dx * f * 0.32, y: dy * f * 0.32, rotate: dx * f * 0.05, duration: 0.6, ease: "power3.out", overwrite: true });
    });
  }, { passive: true });
  hello.addEventListener("mouseleave", () => gsap.to(helloCh, { x: 0, y: 0, rotate: 0, duration: 1.1, ease: "elastic.out(1, .35)", overwrite: true }));
  hello.addEventListener("click", (e) => {
    if (!navigator.clipboard) return;
    e.preventDefault();
    navigator.clipboard.writeText(C.email).then(() => {
      const t = $("#toast"); t.textContent = `${C.email} — copied`;
      gsap.fromTo(t, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4 });
      gsap.to(t, { opacity: 0, delay: 2.4, duration: 0.4 });
    }, () => (location.href = "mailto:" + C.email));
  });

  /* ---------- HUD: coordinates, section, particles (the IST clock was taken out of the nav) ---------- */
  const coords = $("#coords"), secName = $("#sectionName"), pcount = $("#pcount");
  addEventListener("pointermove", (e) => { coords.textContent = `X ${pad(Math.round(e.clientX), 4)} / Y ${pad(Math.round(e.clientY), 4)}`; }, { passive: true });
  $$("[data-section]").forEach((s) => ScrollTrigger.create({ trigger: s, start: "top 50%", end: "bottom 50%", onToggle: (st) => st.isActive && (secName.textContent = s.dataset.section) }));
  const showCount = () => { pcount.textContent = S.count ? `${Math.round(S.count * (1 - S.p)).toLocaleString("en-US")} particles` : "— particles"; };

  /* ---------- §01 the snap ---------- */
  // headline split into words (so it wraps) of characters (so each can blow away as ash)
  const name = $("#heroName"), sup = $("sup", name);
  // ("|" in the text marks a line break; the ® is kept as it is)
  const word = (w) => `<span class="wd">${[...w].map((c) => `<span class="ch">${c}</span>`).join("")}</span>`;
  const txt = [...name.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
  name.innerHTML = txt.split("|").map((line) => line.trim().split(/\s+/).map(word).join(" ")).join("<br />");
  if (sup) name.append(sup);
  const nameCh = $$(".ch", name);
  const heroTl = gsap.timeline({
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom bottom", scrub: 0.5, onUpdate: showCount }, // a short catch-up: the snap floats
  });
  heroTl
    .to(S, { p: 1, duration: 1, ease: "none" }, 0)
    // the name goes with it: letter by letter, left to right, up and away as ash
    .to(nameCh, { x: () => innerWidth * 0.35, y: () => -innerHeight * 0.25, rotate: 18, opacity: 0, duration: 0.45, ease: "power2.in", stagger: { each: 0.022 } }, 0.05)
    .to("#heroSub", { x: () => innerWidth * 0.12, y: () => -innerHeight * 0.08, opacity: 0, duration: 0.35, ease: "power2.in" }, 0.02)
    .to(".lhud, .lhud__strip, .poster__br, .hero__scroll", { opacity: 0, y: -20, duration: 0.2 }, 0);
  addEventListener("dust:shock", () => {
    // the shockwave also kicks the name
    gsap.fromTo(nameCh, { y: 0 }, { y: () => gsap.utils.random(-30, -8), duration: 0.18, yoyo: true, repeat: 1, ease: "power2.out", stagger: 0.015 });
  });

  /* ---------- loader → assemble ---------- */
  const n = { v: 0 }, ln = $("#loaderN");
  const counter = gsap.to(n, { v: 86, duration: 1.6, ease: "power2.out", onUpdate: () => (ln.textContent = pad(Math.round(n.v), 3)) });
  const go = () => {
    counter.kill();
    if (RET) { // back from a case study: no intro, straight to where you were (fusion.js shows the flower and ring already formed)
      const el = $("#" + RET);
      gsap.set("#loader", { yPercent: -100 }); window.__loaderKill && window.__loaderKill();
      // the portrait may still be loading: assemble it when it's ready, so it's whole if you scroll back up
      if (window.__dust) window.__dust.assemble();
      else addEventListener("dust:ready", () => window.__dust && window.__dust.assemble(), { once: true });
      document.body.classList.remove("is-loading");
      const target = () => window.__returnY || (RET === "fuse" ? el.offsetTop + (el.offsetHeight - innerHeight) * 0.45 : el.offsetTop); // 0.45: the first card of the ring (fusion.js)
      const land = () => { const y = target(); if (lenis) { lenis.start(); lenis.scrollTo(y, { immediate: true, force: true }); } if (Math.abs(scrollY - y) > 2) scrollTo(0, y); };
      land();
      // the browser's back button restores its own saved scroll (the top) a moment later: hold our place until it has
      const t0 = performance.now();
      const hold = () => { const y = target(); if (Math.abs(scrollY - y) > 2) land(); if (performance.now() - t0 < 1500) requestAnimationFrame(hold); };
      requestAnimationFrame(hold);
      addEventListener("load", land, { once: true });
      showCount(); ScrollTrigger.refresh();
      if (location.hash) history.replaceState(null, "", location.pathname);
      return;
    }
    gsap.timeline()
      .to(n, { v: 100, duration: 0.35, ease: "none", onUpdate: () => (ln.textContent = pad(Math.round(n.v), 3)) })
      // the splash dissolves in a diagonal sweep of characters (js/loader.js); without it, it slides away as before
      .add(() => { if (window.__loaderOut) window.__loaderOut(0.9); else gsap.to("#loader", { yPercent: -100, duration: 0.9, ease: "expo.inOut" }); }, "+=0.1") // the characters turn into the dust of the face (js/loader.js → js/dust.js)
      .to(".loader__n, .loader__l", { opacity: 0, duration: 0.35, ease: "power2.in" }, "<")
      .to({}, { duration: 1.7 }) // the number turns to dust and flies in; the name arrives as the face forms
      .add(() => { if (!window.__loaderOut) window.__dust && window.__dust.assemble(); }, "-=1.35") // (with the splash, js/loader.js starts it from the number's characters)
      .from(nameCh, { yPercent: 110, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.025 }, "-=0.2")
      .from("#heroSub", { y: 18, opacity: 0, duration: 1, ease: "expo.out" }, "-=0.7")
      .from(".hud, .lhud, .lhud__strip, .poster__br, .hero__scroll", { opacity: 0, duration: 0.8 }, "<0.3")
      .add(() => { scrollTo(0, 0); document.body.classList.remove("is-loading"); if (lenis) { lenis.scrollTo(0, { immediate: true, force: true }); lenis.start(); } showCount(); ScrollTrigger.refresh(); });
  };
  let started = false;
  const start = () => { if (!started) { started = true; document.fonts.ready.then(go); } };
  addEventListener("dust:ready", start);
  if (RET) start(); // coming back: don't wait for the portrait to assemble
  setTimeout(start, 6000); // never hang on the loader
  addEventListener("load", () => ScrollTrigger.refresh());

  console.log("%cKALLOL DEB — built by hand. Click the face.", "background:#ff5b14;color:#0b0b0a;padding:6px 10px;font-weight:800");
})();
