/* =========================================================
   §02 Work — a deck of project cards. The current project sits front and centre (its mock or video full-bleed,
   the name in pink over a dark fade); the others wait in a stack behind it, peeking out on each side, smaller and
   dimmer (the deck wraps round, so there are cards on both sides). Scrolling turns the deck: the next card swings out from behind and comes to the front, the old one tucks
   in behind on the other side. Each card shows a hero image (hero in js/content.js); a project with a film (video)
   gets a play button that opens it in an overlay, with sound. "View case study" opens the case study; tapping the
   front card plays its film (or opens the case study if it has none); tapping a card behind brings it forward.
   ========================================================= */
(() => {
  const C = window.SITE, track = document.getElementById("cyl"), stage = document.getElementById("stack");
  if (!C || !track || !stage) return;
  const WORK = C.work, NP = WORK.length;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  track.style.height = `${100 + (NP - 1) * 70}vh`; // the same scroll per card however many projects there are
  const pad = (n, l = 2) => String(n).padStart(l, "0"), up = (s) => String(s).toUpperCase();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- the cards ----------
  const heroOf = (w) => {
    if (w.hero) return w.hero;
    if (w.preview && w.preview.startsWith("vector:")) return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(window.__menuSVG || "");
    return w.preview;
  };
  const hasCase = (w) => w.href && w.href !== "#";
  // a rounded play triangle, optically centred: shifted left so the midpoint of its box centre and its centroid sits at 12
  const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="translate(-1.2 0)" d="M8.5 6.3v11.4c0 .8.9 1.3 1.6.9l9.2-5.7c.6-.4.6-1.3 0-1.7l-9.2-5.7c-.7-.4-1.6.1-1.6.8z" fill="currentColor"/></svg>`;
  const ARROW = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9l6-6M4 3h5v5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
  stage.innerHTML = WORK.map((w, i) => `<div class="sc${w.video ? " has-video" : ""}" data-i="${i}" role="group" aria-label="${esc(w.title)}">
      <img class="sc__media" src="${esc(heroOf(w))}" alt="" decoding="async"${i > 1 ? ' loading="lazy"' : ""}${w.heroPos ? ` style="object-position:${esc(w.heroPos)}"` : ""}>
      <span class="sc__blur"></span><span class="sc__shade"></span><span class="sc__veil"></span>
      ${w.video ? `<button class="sc__play" type="button" aria-label="Play the ${esc(w.title)} video">${PLAY}</button>` : ""}
      <div class="sc__body">
        ${w.live ? `<span class="mono sc__kick sc__kick--live"><i aria-hidden="true"></i>${esc(w.live)}</span>` : `<span class="mono sc__kick">${pad(i + 1)} — ${esc(w.org)} · ${esc(w.type)}</span>`}
        <span class="sc__title">${esc(w.title)}</span>
        <span class="sc__line">${esc(w.line)}</span>
        <span class="sc__acts">
          ${hasCase(w) ? `<a class="sc__btn sc__btn--cs" href="${esc(w.href)}">View case study ${ARROW}</a>` : `<span class="sc__btn sc__btn--soon">Case study soon</span>`}
          ${w.video ? `<button class="sc__btn sc__btn--play" type="button">${PLAY}Play video</button>` : ""}
        </span>
      </div>
    </div>`).join("");
  const cards = [...stage.querySelectorAll(".sc")];
  // two plain cards further back, one each side: the deck reads as a deeper stack (they only ever show as a sliver)
  const ghosts = [-1, 1].map((s) => { const g = document.createElement("div"); g.className = "sc-ghost"; g.setAttribute("aria-hidden", "true"); g.dataset.s = s; stage.prepend(g); return g; });

  // ---------- the film overlay: the project's video, big, with sound ----------
  const ov = document.createElement("div");
  ov.className = "film-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.hidden = true;
  ov.innerHTML = `<div class="film-ov__box"><video class="film-ov__v" controls playsinline preload="none"></video></div>
    <button class="film-ov__x" type="button" aria-label="Close the video"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>
    <span class="mono film-ov__t"></span>`;
  document.body.appendChild(ov);
  const ovV = ov.querySelector("video"), ovT = ov.querySelector(".film-ov__t"), ovX = ov.querySelector(".film-ov__x");
  let filmOpen = false, filmFrom = null;
  const openFilm = (i, other) => { // other: a project from elsewhere on the page (the Human × AI ring) → { video, title, label }
    const w = other || WORK[i]; if (!w || !w.video) return;
    filmOpen = true; filmFrom = document.activeElement;
    ovV.src = w.video.src; if (w.video.poster) ovV.poster = w.video.poster; else ovV.removeAttribute("poster");
    ovV.muted = false; ovT.textContent = other ? (other.label || other.title) : `${pad(i + 1)} — ${w.title}`; ov.setAttribute("aria-label", `${w.title} video`);
    ov.hidden = false; requestAnimationFrame(() => ov.classList.add("is-on"));
    window.__lenis && window.__lenis.stop(); window.__sound && window.__sound.duck && window.__sound.duck(true);
    ovV.play().catch(() => {}); ovX.focus({ preventScroll: true });
  };
  const closeFilm = () => {
    if (!filmOpen) return;
    filmOpen = false; ovV.pause(); ov.classList.remove("is-on");
    window.__lenis && window.__lenis.start(); window.__sound && window.__sound.duck && window.__sound.duck(false);
    setTimeout(() => { if (!filmOpen) { ov.hidden = true; ovV.removeAttribute("src"); ovV.load(); } }, 420);
    filmFrom && filmFrom.focus && filmFrom.focus({ preventScroll: true });
  };
  window.__film = { open: (p) => openFilm(-1, p) }; // the ring of AI cards plays its films in the same overlay
  ovX.addEventListener("click", closeFilm);
  ov.addEventListener("click", (e) => { if (!e.target.closest(".film-ov__box")) closeFilm(); });
  addEventListener("keydown", (e) => { if (filmOpen && e.key === "Escape") closeFilm(); });
  ov.addEventListener("wheel", (e) => { e.stopPropagation(); }, { passive: true });
  const list = document.getElementById("workList");
  if (list) list.innerHTML = WORK.map((w) => `<li><a href="${esc(w.href)}">${esc(w.title)} — ${esc(w.line)}</a></li>`).join("");
  document.getElementById("cylTot").textContent = pad(NP);

  // ---------- size: the front card fills the stage (landscape on desktop, portrait on phones) ----------
  let W = 1, cw = 800;
  const layout = () => {
    const r = stage.getBoundingClientRect(); W = r.width; const H = r.height; if (!W || !H) return;
    const portrait = W < 760, ar = portrait ? 0.78 : 1.52; // width / height
    // the share of the width eases down as the screen widens: big on a laptop, roomy on a wide monitor
    const frac = Math.min(0.72, Math.max(0.5, 0.7 - (W - 1000) * 0.0002));
    cw = portrait ? Math.min(W * 0.84, H * 0.96 * ar) : Math.min(W * frac, 1180, H * 0.95 * ar);
    stage.style.setProperty("--cw", `${Math.round(cw)}px`); stage.style.setProperty("--ch", `${Math.round(cw / ar)}px`);
    ghosts.forEach((g) => { g.style.transform = `translate(-50%, -50%) translate3d(${(0.276 * (portrait ? 0.6 : 1) * cw * +g.dataset.s).toFixed(1)}px, 0, 0) scale(${portrait ? 0.82 : 0.8})`; });
  };
  layout(); addEventListener("resize", layout);
  new ResizeObserver(layout).observe(stage);

  // ---------- where each card sits for a given distance d from the front (d = card index − current) ----------
  // 0 → front, ±1 → first card behind, ±2 → second; between 0 and 1 the card swings out to the side so it never
  // passes through the front card (the stacking order flips while they're side by side).
  const pose = (d) => {
    const a = Math.abs(d), s = Math.sign(d) || 1, t = Math.min(a, 1);
    const k = W < 760 ? 0.6 : 1; // a tighter stack on phones
    let x = a <= 1 ? 0.17 * a : a <= 2 ? 0.17 + 0.106 * (a - 1) : 0.276 + 0.05 * (a - 2);
    x = (x * k + 0.32 * Math.sin(Math.PI * t)) * cw * s;
    const sc = (a <= 1 ? 1 - 0.1 * a : a <= 2 ? 0.9 - 0.1 * (a - 1) : 0.8 - 0.05 * (a - 2)) - 0.1 * Math.sin(Math.PI * t);
    const op = Math.min(a <= 2 ? 1 : Math.max(0, 1 - (a - 2) / 0.45), Math.max(0, Math.min(1, (NP / 2 - a) / 0.45))); // fade out before the wrap point
    const veil = Math.min(1, a) * 0.62 + Math.max(0, Math.min(1, a - 1)) * 0.14;
    const body = Math.max(0, 1 - a * 2.4);
    return { x, sc, op, veil, body, z: 100 - Math.round(a * 10) };
  };

  // ---------- scroll → which card is in front ----------
  const progress = () => {
    const r = track.getBoundingClientRect(), t = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height)), t0 = innerHeight / r.height;
    const b = Math.min(1, Math.max(0, (t - t0) / (1 - t0)));
    return { turn: b * (NP - 1), bar: b };
  };

  // ---------- paging: one card per flick, decisively (the wheel inside the pinned stretch pages instead of scrolling) ----------
  const stretch = () => { const r = track.getBoundingClientRect(), span = r.height - innerHeight; return { r, span, top: scrollY + r.top }; };
  const stopY = (k, st) => st.top + (k / (NP - 1)) * st.span;
  let paging = false, quiet = false, lastWheel = 0, targetK = 0, pageT = 0;
  const GLIDE = 1.1, ease = (u) => 1 - Math.pow(1 - u, 4);
  const go = (y) => {
    paging = true; quiet = true;
    const L = window.__lenis, done = () => { paging = false; };
    if (L) L.scrollTo(y, { duration: GLIDE, easing: ease, lock: true, force: true, onComplete: done }); else scrollTo({ top: y, behavior: "smooth" });
    clearTimeout(pageT); pageT = setTimeout(done, GLIDE * 1000 + 200);
  };
  const goTo = (k) => { k = Math.min(NP - 1, Math.max(0, k)); targetK = k; go(stopY(k, stretch())); };
  // for the touch controller (js/touch.js): where the deck starts and ends, which card is in front, and a way to turn it
  window.__stackNav = {
    n: NP, go: goTo,
    k: () => { const st = stretch(); return paging ? targetK : Math.min(NP - 1, Math.max(0, Math.round((-st.r.top / st.span) * (NP - 1)))); },
    top: () => stretch().top, end: () => { const st = stretch(); return st.top + st.span; },
  };
  addEventListener("wheel", (e) => {
    if (filmOpen || document.querySelector(".resume-ov.is-on")) return; // an overlay is up: leave the page alone
    if (window.__sect && window.__sect.busy()) return; // the page is gliding between sections: js/sections.js has the wheel
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const dir = Math.sign(e.deltaY); if (!dir) return;
    const st = stretch(), near = innerHeight * 0.45, pos = (-st.r.top / st.span) * (NP - 1);
    const inside = st.r.top <= 2 && st.r.top >= -st.span - 2;
    const fromAbove = dir > 0 && st.r.top > 2 && st.r.top < near;
    const fromBelow = dir < 0 && st.r.top < -st.span - 2 && st.r.top > -st.span - near;
    if (!inside && !fromAbove && !fromBelow && !paging) return; // (mid-glide towards a card, the deck keeps the wheel wherever the page is)
    if (inside && !paging && ((dir < 0 && pos < 0.02) || (dir > 0 && pos > NP - 1.02))) return; // leaving: the page scrolls on
    e.preventDefault(); e.stopImmediatePropagation();
    if (!window.__flick(e)) return; // the tail of the same swipe (js/flick.js)
    const base = paging ? targetK : dir > 0 ? Math.floor(pos + 0.02) : Math.ceil(pos - 0.02);
    const k = paging ? Math.min(NP - 1, Math.max(0, targetK + dir)) : fromAbove ? 0 : fromBelow ? NP - 1 : Math.min(NP - 1, Math.max(0, base + dir));
    if (paging && k === targetK) { // a swipe past the end while the last card is still gliding in: leave the deck now, don't wait
      if (window.__sect) { paging = false; clearTimeout(pageT); window.__sect.leave(stopY(targetK, st), dir); }
      return;
    }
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

  // ---------- clicks: a card behind comes forward; on the front card, play opens the film, the button opens the case study ----------
  let front = -1;
  const openCase = (i) => { const w = WORK[i]; if (!hasCase(w)) return; window.__leaveTo && window.__leaveTo("work"); location.href = w.href; };
  cards.forEach((el, i) => {
    el.addEventListener("click", (e) => {
      if (i !== front) { e.preventDefault(); goTo(i); return; }
      if (e.target.closest(".sc__btn--cs")) { e.preventDefault(); openCase(i); return; }
      if (e.target.closest(".sc__play, .sc__btn--play")) { openFilm(i); return; }
      if (e.target.closest(".sc__btn--soon")) return;
      WORK[i].video ? openFilm(i) : openCase(i); // anywhere else on the front card: its film, or its case study
    });
    el.addEventListener("focus", () => { if (i !== front && !paging) goTo(i); });
    el.addEventListener("pointerenter", () => { if (i === front && window.__sound) window.__sound.tick(); });
  });

  // ---------- loop (only while the section is on screen) ----------
  let visible = false;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { rootMargin: "10% 0px" }).observe(track);
  const idxEl = document.getElementById("cylIdx"), nameEl = document.getElementById("cylName"), barEl = document.getElementById("cylBar");
  const hud = document.querySelector(".cyl__hud");
  let cur = progress().turn, last = performance.now(), inV = -1;
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    // the deck arrives once the dust has built the title (js/dust.js sets __snap.form)
    const form = window.__snap && typeof window.__snap.form === "number" ? window.__snap.form : 1;
    const t = Math.min(1, Math.max(0, (form - 0.75) / 0.25)), inT = t * t * (3 - 2 * t);
    if (Math.abs(inT - inV) > 0.001) {
      inV = inT; stage.style.opacity = String(inT); stage.style.transform = `translateY(${(1 - inT) * 6}%)`;
      stage.style.pointerEvents = inT > 0.5 ? "" : "none"; if (hud) hud.style.opacity = String(inT);
    }
    const pr = progress();
    cur = reduced ? pr.turn : cur + (pr.turn - cur) * (1 - Math.exp(-dt * 9));
    if (Math.abs(pr.turn - cur) < 0.0005) cur = pr.turn;
    for (let i = 0; i < NP; i++) {
      const d = ((((i - cur + NP / 2) % NP) + NP) % NP) - NP / 2; // the deck wraps round: the last cards wait on the left of the first
      const p = pose(d), el = cards[i], s = el.style;
      s.transform = `translate(-50%, -50%) translate3d(${p.x.toFixed(1)}px, 0, 0) scale(${p.sc.toFixed(4)})`;
      s.opacity = p.op.toFixed(3); s.zIndex = p.z; s.visibility = p.op > 0.01 ? "" : "hidden";
      s.setProperty("--veil", p.veil.toFixed(3)); s.setProperty("--body", p.body.toFixed(3));
    }
    const fi = Math.min(NP - 1, Math.max(0, Math.round(cur)));
    if (fi !== front) {
      if (front >= 0) cards[front].classList.remove("is-front");
      front = fi; cards[fi].classList.add("is-front");
      // keyboard: the front card's buttons are reachable; a card behind is one stop (focusing it brings it forward)
      cards.forEach((c, j) => { c.tabIndex = j === fi ? -1 : 0; c.querySelectorAll("a, button").forEach((b) => (b.tabIndex = j === fi ? 0 : -1)); });
      idxEl.textContent = pad(fi + 1); nameEl.textContent = up(WORK[fi].title);
      if (window.__sound && performance.now() > 3000) window.__sound.tick();
    }
    barEl.style.transform = `scaleX(${pr.bar})`;
  };
  requestAnimationFrame(frame);
})();
