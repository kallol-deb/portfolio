/* =========================================================
   One swipe, one step. A trackpad keeps sending wheel events for a second or more after the fingers lift (the
   glide-out), so "has the wheel gone quiet?" can't tell a second swipe from the tail of the first — quick swipes
   were being dropped. This reads the shape of the stream instead: the tail only ever fades, so a fresh swipe shows as
   a pause, a change of direction, or the strength climbing again. Every paged section asks window.__flick(e) whether
   this wheel event starts a new swipe (js/stack.js, js/fusion.js, js/craft.js, js/sections.js); the answer is worked
   out once per event and shared, so the sections can never disagree about it.
   ========================================================= */
(() => {
  let ev = null, res = false, lastT = 0, lastDir = 0, startT = 0, hits = 0;
  const recent = []; // the last few strengths of the stream (the tail's own level)
  const judge = (e) => {
    const now = e.timeStamp || performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 16 : 1), dir = Math.sign(e.deltaY), gap = now - lastT;
    let fresh = false;
    if (gap > 160) fresh = true;                                   // a pause: the fingers came down again (or a mouse-wheel notch)
    else if (dir !== lastDir) { if (d < 2) return false; fresh = true; } // turned round (a stray 1px the other way doesn't count)
    else if (now - startT > 260 && recent.length) {                // the strength climbs again while the last swipe is still fading
      const floor = Math.min(...recent);
      if (d > floor * 1.8 + 8) { if (++hits >= 2) fresh = true; } else hits = 0;
    }
    if (fresh) { startT = now; hits = 0; recent.length = 0; }
    if (!hits) { recent.push(d); if (recent.length > 6) recent.shift(); }
    lastT = now; lastDir = dir;
    return fresh;
  };
  window.__flick = (e) => {
    if (e !== ev) { ev = e; res = Math.abs(e.deltaY) < Math.abs(e.deltaX) || !e.deltaY ? false : judge(e); }
    return res;
  };
  // every wheel event goes through here first, whether or not a section claims it, so the stream is never read with holes in it
  addEventListener("wheel", (e) => { window.__flick(e); }, { capture: true, passive: true });
})();
