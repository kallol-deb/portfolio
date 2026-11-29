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
