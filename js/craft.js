/* =========================================================
   §05 What I do — the disciplines stacked in one column of big type (js/content.js → craft). The section pins;
   each scroll lights up the next line (solid white, the rest faded back) and the note on the right changes with it.
   One scroll, one line — the same paging as the work deck; up from the first line or down from the last hands the
   wheel back to the page (js/sections.js).
   ========================================================= */
(() => {
  const C = window.SITE, track = document.getElementById("craftTrack"), list = document.getElementById("craftList");
  if (!C || !C.craft || !track || !list) return;
  const ITEMS = C.craft, N = ITEMS.length;
  const pad = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const TOUCH = matchMedia("(pointer: coarse)").matches; // phones and tablets: a clean static list, one screen tall
  track.style.height = TOUCH ? "" : `${100 + (N - 1) * 55}vh`; // a little over half a screen of scroll per line
  list.innerHTML = ITEMS.map((it, i) => `<li class="craft__it" data-i="${i}"><span class="craft__w">${esc(it.name)}</span><span class="mono craft__i">${pad(i + 1)}</span></li>`).join("");
  const rows = [...list.children];
  if (TOUCH) { track.classList.add("is-static"); return; }
  const nEl = document.getElementById("craftN"), lineEl = document.getElementById("craftLine"), tagsEl = document.getElementById("craftTags"), side = document.querySelector(".craft__side");
  document.getElementById("craftTot").textContent = pad(N);

  // which line is lit: from how far through the pinned stretch you are
  const stretch = () => { const r = track.getBoundingClientRect(), span = r.height - innerHeight; return { r, span, top: scrollY + r.top, p: -r.top / span }; };
  let cur = -1;
  const show = (k) => {
    if (k === cur) return;
    const dir = k > cur ? 1 : -1; cur = k;
    rows.forEach((r, i) => { r.classList.toggle("is-on", i === k); r.classList.toggle("is-past", i < k); });
    nEl.textContent = pad(k + 1);
    // the note swaps with a short lift
    side.classList.remove("is-in"); side.style.setProperty("--dir", dir); void side.offsetWidth;
    lineEl.textContent = ITEMS[k].line;
    tagsEl.innerHTML = (ITEMS[k].tags || []).map((t) => `<li>${esc(t)}</li>`).join("");
    side.classList.add("is-in");
  };
  const update = () => { const st = stretch(); if (!(st.span > 0) || !isFinite(st.p)) return; show(Math.min(N - 1, Math.max(0, Math.round(Math.min(1, Math.max(0, st.p)) * (N - 1))))); };
  addEventListener("scroll", update, { passive: true }); addEventListener("resize", update); update();

  // the type is as big as it can be while the longest line still fits the width (and a little room for the shift)
  const fit = () => {
    list.style.removeProperty("--craft-fs");
    const fs = parseFloat(getComputedStyle(rows[0]).fontSize), avail = list.clientWidth;
    const widest = Math.max(...rows.map((r) => r.querySelector(".craft__w").getBoundingClientRect().width));
    const room = avail - Math.min(70, avail * 0.12); // the lit line moves right a touch and shows its number
    if (widest > room) list.style.setProperty("--craft-fs", `${Math.floor((fs * room) / widest)}px`);
  };
  fit(); addEventListener("resize", fit); document.fonts && document.fonts.ready.then(fit);

  // ---------- paging: one line per scroll ----------
  const stopY = (k, st) => st.top + (k / (N - 1)) * st.span;
  let paging = false, quiet = false, last = 0, target = 0, t = 0;
  const GLIDE = 0.9, ease = (u) => 1 - Math.pow(1 - u, 4);
  const go = (k) => {
    const st = stretch(); target = k; paging = true; quiet = true;
    const y = stopY(k, st), L = window.__lenis, done = () => { paging = false; };
    if (L) L.scrollTo(y, { duration: GLIDE, easing: ease, lock: true, force: true, onComplete: done }); else scrollTo({ top: y, behavior: "smooth" });
    clearTimeout(t); t = setTimeout(done, GLIDE * 1000 + 200);
  };
  addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX) || document.querySelector(".film-ov.is-on, .resume-ov.is-on")) return;
    const dir = Math.sign(e.deltaY); if (!dir) return;
    if (window.__sect && window.__sect.busy()) return; // the page is gliding between sections: js/sections.js has the wheel
    const st = stretch(), pos = st.p * (N - 1);
    const inside = st.r.top <= 2 && st.r.top >= -st.span - 2;
    if (!inside) return;
    if (!paging && ((dir < 0 && pos < 0.02) || (dir > 0 && pos > N - 1.02))) return; // first line up / last line down: the page moves on
    e.preventDefault(); e.stopImmediatePropagation();
    if (!window.__flick(e)) return; // the tail of the same swipe (js/flick.js)
    const base = paging ? target : dir > 0 ? Math.floor(pos + 0.02) : Math.ceil(pos - 0.02);
    const k = Math.min(N - 1, Math.max(0, base + dir));
    if (paging && k === target) { // a swipe past the end while the line is still gliding in: move on now
      if (window.__sect) { paging = false; clearTimeout(t); window.__sect.leave(stopY(target, st), dir); }
      return;
    }
    go(k);
  }, { capture: true, passive: false });
  // touch / keys / scrollbar: settle on the nearest line
  let settle = 0;
  addEventListener("scroll", () => {
    if (paging) return;
    clearTimeout(settle);
    settle = setTimeout(() => {
      const st = stretch(); if (paging || st.r.top > 2 || st.r.top < -st.span - 2) return;
      const k = Math.round(st.p * (N - 1)); if (Math.abs(stopY(k, st) - scrollY) > 3) go(k);
    }, 220);
  }, { passive: true });
  // click a line to light it
  rows.forEach((r, i) => r.addEventListener("click", () => go(i)));
})();
