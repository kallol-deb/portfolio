/* =========================================================
   Touch (phones, tablets): the page is browsed in whole steps, never by free scrolling.
     · swipe up / down   → the next / previous section, one section per swipe (the same stops as the wheel on desktop)
     · swipe left / right on the work deck or the AI ring → the next / previous card (the progress bar follows)
   Native page scrolling is switched off while this runs, so nothing drifts or half-snaps under a finger. Overlays
   (the film, the resume) keep their own scrolling. Taps still reach buttons and links.
   ========================================================= */
(() => {
  if (!matchMedia("(pointer: coarse)").matches) return;
  const $ = (s) => document.querySelector(s);
  const work = $("#cyl"), about = $("#about"), fuse = $("#fuse"), craft = $("#craftTrack"), contact = $("#contact");
  if (!work || !about || !fuse || !craft || !contact) return;
  document.documentElement.classList.add("is-touchnav");
  const top = (el) => Math.round(el.getBoundingClientRect().top + scrollY);
  const hintW = document.querySelector("#cyl .cyl__hint"); if (hintW) hintW.textContent = "Swipe sideways";

  const zones = () => {
    const ih = innerHeight, end = document.documentElement.scrollHeight - ih;
    const F = window.__fuseNav, fTop = top(fuse), fEnd = fTop + fuse.offsetHeight - ih;
    const bloom = Math.round(F ? F.bloom() : fTop + (fEnd - fTop) * 0.45);
    return { wTop: top(work), wEnd: top(work) + work.offsetHeight - ih, about: top(about), fTop, bloom, fEnd, craft: top(craft), contact: Math.min(top(contact), end) };
  };

  let busy = false, busyT = 0;
  const glide = (y, dur) => {
    busy = true;
    const L = window.__lenis, done = () => { busy = false; };
    if (L) L.scrollTo(y, { duration: dur, easing: (u) => 1 - Math.pow(1 - u, 3.4), lock: true, force: true, onComplete: done }); else scrollTo({ top: y, behavior: "smooth" });
    clearTimeout(busyT); busyT = setTimeout(done, dur * 1000 + 250);
  };

  // one section up or down
  const vertical = (dir) => {
    const Z = zones(), y = scrollY, F = window.__fuseNav;
    if (F && F.held()) return; // the hands have just met: wait for the flower
    const stops = [0, Z.wTop, Z.about, Z.fTop, Z.bloom, Z.craft, Z.contact];
    let from = y;
    if (dir < 0) { // going up from inside a deck leaves the deck (it doesn't flip back through the cards)
      if (y > Z.wTop + 2 && y <= Z.wEnd + 2) from = Z.wTop;
      else if (y > Z.bloom + 2 && y <= Z.fEnd + 2) from = Z.bloom;
    }
    const next = dir > 0 ? stops.find((s) => s > y + 2) : [...stops].reverse().find((s) => s < from - 2);
    if (next === undefined) return;
    const far = Math.abs(next - y) / innerHeight;
    glide(next, Math.min(1.5, Math.max(0.75, 0.55 + far * 0.38)));
  };

  // the next / previous card, when a deck is on screen
  const horizontal = (dir) => {
    const Z = zones(), y = scrollY, W = window.__stackNav, F = window.__fuseNav;
    if (W && y >= Z.wTop - 2 && y <= Z.wEnd + 2) { const k = W.k() + dir; if (k >= 0 && k < W.n) W.go(k); return; }
    if (F && !F.held() && y >= Z.bloom - 2 && y <= Z.fEnd + 2) { const k = F.k() + dir; if (k >= 0 && k < F.n) F.go(k); }
  };

  const blocked = (t) => document.body.classList.contains("is-loading") || !!(t && t.closest && t.closest(".film-ov, .resume-ov")) || !!document.querySelector(".film-ov.is-on, .resume-ov.is-on");
  let sx = 0, sy = 0, st = 0, tracking = false;
  addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || blocked(e.target)) { tracking = false; return; }
    tracking = true; sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = performance.now();
  }, { passive: true });
  // the page itself never scrolls under a finger
  addEventListener("touchmove", (e) => { if (!blocked(e.target) && e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener("touchend", (e) => {
    if (!tracking) return; tracking = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, ax = Math.abs(dx), ay = Math.abs(dy);
    const quick = performance.now() - st < 320, min = quick ? 22 : 44;
    if (Math.max(ax, ay) < min) return; // a tap: leave it to the button or link under it
    if (busy) return;
    if (ax > ay * 1.15) horizontal(dx < 0 ? 1 : -1); else if (ay > ax * 1.15) vertical(dy < 0 ? 1 : -1);
  }, { passive: true });
  addEventListener("touchcancel", () => { tracking = false; }, { passive: true });
})();
