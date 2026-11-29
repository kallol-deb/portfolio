/* =========================================================
   Section snapping, below the work deck: one scroll, one screen. The stops are the last work card, About, the top
   of Human × AI (hands apart), its last card, What I do (first line, last line) and Contact. The plain sections are
   exactly one screen tall (css: .about / .contact), so a stop always shows a whole section — nothing cut in half.
   The pinned sections page themselves (js/stack.js, js/fusion.js) and stop the wheel before it gets here; this only
   handles what they let through. It listens on document (capture), which runs after their window listeners.
   The hero (the snap into dust) above the work deck scrolls freely, as before.
   ========================================================= */
(() => {
  const $ = (s) => document.querySelector(s);
  const work = $("#cyl"), about = $("#about"), fuse = $("#fuse"), craft = $("#craftTrack"), contact = $("#contact");
  if (!work || !about || !fuse || !craft || !contact) return;
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  const stops = () => {
    const ih = innerHeight, end = document.documentElement.scrollHeight - ih;
    return [
      top(work) + work.offsetHeight - ih,      // the last work card
      top(about),
      top(fuse),                               // hands apart
      top(fuse) + fuse.offsetHeight - ih,      // the last AI card
      top(craft),                              // What I do: the first line lit
      top(craft) + craft.offsetHeight - ih,    // …the last line lit
      Math.min(top(contact), end),
    ].map(Math.round);
  };
  // the stretches that page themselves: inside them this stays out of the way
  const pinned = (y, S) => (y > S[2] + 2 && y < S[3] - 2) || (y > S[4] + 2 && y < S[5] - 2) || y < S[0] - 2;

  let paging = false, quiet = false, last = 0, target = null, t = 0;
  const GLIDE = 1.1, ease = (u) => 1 - Math.pow(1 - u, 4);
  const go = (y) => {
    paging = true; quiet = true; target = y;
    const L = window.__lenis, done = () => { paging = false; };
    if (L) L.scrollTo(y, { duration: GLIDE, easing: ease, lock: true, force: true, onComplete: done }); else scrollTo({ top: y, behavior: "smooth" });
    clearTimeout(t); t = setTimeout(done, GLIDE * 1000 + 200);
  };

  // ---------- the landing ↔ Selected work: one scroll each way ----------
  // The hero is a tall stretch (the face breaks into dust as it scrolls). One flick down glides all the way to the
  // first work card; one flick up from that card glides back to the top. The dust plays out during the glide.
  const HGLIDE = 1.5;
  let hPaging = false, hQuiet = false, hLast = 0, hT = 0;
  const hGo = (y) => {
    hPaging = true; hQuiet = true;
    const L = window.__lenis, done = () => { hPaging = false; };
    if (L) L.scrollTo(y, { duration: HGLIDE, easing: (u) => 1 - Math.pow(1 - u, 3), lock: true, force: true, onComplete: done }); else scrollTo({ top: y, behavior: "smooth" });
    clearTimeout(hT); hT = setTimeout(done, HGLIDE * 1000 + 200);
  };
  addEventListener("wheel", (e) => {
    if (document.body.classList.contains("is-loading") || document.querySelector(".film-ov.is-on, .resume-ov.is-on")) return;
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
    const dir = Math.sign(e.deltaY); if (!dir) return;
    const y1 = Math.round(top(work)), y = scrollY;
    if (!hPaging && (y > y1 + 2 || (dir > 0 && y >= y1 - 2) || (dir < 0 && y <= 2))) return; // not ours: the deck, or the very top
    e.preventDefault(); e.stopImmediatePropagation();
    const now = performance.now(), gap = now - hLast; hLast = now;
    if ((hPaging || hQuiet) && gap < 200) return; // the tail of the same flick
    hQuiet = false;
    hGo(dir > 0 ? y1 : 0);
  }, { capture: true, passive: false });
  // touch / keys / scrollbar: come to rest part-way through the hero → settle on the nearer end
  let hSettle = 0;
  addEventListener("scroll", () => {
    if (hPaging) return;
    clearTimeout(hSettle);
    hSettle = setTimeout(() => {
      const y1 = Math.round(top(work)), y = scrollY;
      if (hPaging || document.body.classList.contains("is-loading") || y <= 2 || y >= y1 - 2) return;
      hGo(y > y1 * 0.3 ? y1 : 0);
    }, 260);
  }, { passive: true });

  document.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX) || document.querySelector(".film-ov.is-on, .resume-ov.is-on")) return;
    const dir = Math.sign(e.deltaY); if (!dir) return;
    const S = stops(), y = paging && target !== null ? target : scrollY;
    if (pinned(scrollY, S) && !paging) return;
    if (dir < 0 && y <= S[0] + 2) return;                  // above the last work card: the deck takes it from here
    e.preventDefault(); e.stopPropagation();
    const now = performance.now(), gap = now - last; last = now;
    if ((paging || quiet) && gap < 200) return;            // the tail of the same flick
    quiet = false;
    const next = dir > 0 ? S.find((s) => s > y + 2) : [...S].reverse().find((s) => s < y - 2);
    if (next === undefined || next === target && paging) return;
    go(next);
  }, { capture: true, passive: false });

  // touch / keys / scrollbar: when the scroll comes to rest between two stops, settle on the nearer one
  let settle = 0;
  addEventListener("scroll", () => {
    if (paging) return;
    clearTimeout(settle);
    settle = setTimeout(() => {
      const S = stops(), y = scrollY;
      if (paging || pinned(y, S) || y <= S[0] + 2) return;
      const near = S.reduce((a, s) => (Math.abs(s - y) < Math.abs(a - y) ? s : a), S[0]);
      if (Math.abs(near - y) > 3) go(near);
    }, 240);
  }, { passive: true });
})();
