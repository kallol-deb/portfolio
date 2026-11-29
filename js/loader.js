/* =========================================================
   The splash: a flowing field of monospace characters with the loading percentage built out of them in the middle
   (js/loader-field.js). It's drawn in a worker on an OffscreenCanvas (js/loader-worker.js) so it stays smooth while
   the page starts up; browsers without that draw it here instead.
   At 100 it hands over: the field freezes, every lit character becomes a starting point for the portrait's dust
   (js/dust.js), which bursts off the characters and flies in to settle into the face; the characters shrink away.
   window.__loaderOut(seconds): play the hand-over.  window.__loaderKill(): remove it at once (back from a case study).
   ========================================================= */
(() => {
  const el = document.getElementById("loader"), cv = document.getElementById("loaderCv"), nEl = document.getElementById("loaderN");
  if (!el || !cv) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  const hide = () => { el.style.display = "none"; };
  const progress = () => parseInt(nEl && nEl.textContent, 10) || 0;
  let api = null;

  if (!reduced && cv.transferControlToOffscreen && window.Worker) {
    // ---------- off the main thread ----------
    try {
      const off = cv.transferControlToOffscreen(), w = new Worker("js/loader-worker.js");
      w.postMessage({ type: "init", canvas: off, w: innerWidth, h: innerHeight, dpr: dpr() }, [off]);
      addEventListener("resize", () => w.postMessage({ type: "size", w: innerWidth, h: innerHeight, dpr: dpr() }));
      let onPts = null;
      w.onmessage = (e) => { if (e.data.type === "pts" && onPts) onPts(e.data.pts); else if (e.data.type === "done") { hide(); w.terminate(); } };
      api = { p: (v) => w.postMessage({ type: "p", v }), out: (s, cb) => { onPts = cb; w.postMessage({ type: "out", seconds: s }); }, stop: () => { w.postMessage({ type: "stop" }); w.terminate(); } };
    } catch (err) { api = null; }
  }
  if (!api && self.LoaderField) {
    // ---------- fallback: the same field, drawn here ----------
    const F = self.LoaderField(cv); let run = true;
    F.size(innerWidth, innerHeight, dpr()); addEventListener("resize", () => F.size(innerWidth, innerHeight, dpr()));
    if (document.fonts) document.fonts.load("700 100px Hatton").then(() => F.setFont("Hatton, Georgia, serif")).catch(() => {});
    const loop = (now) => { if (!run) return; requestAnimationFrame(loop); if (F.draw(now) > 1.02) { run = false; hide(); } };
    if (reduced) { F.setTarget(100); F.draw(performance.now() + 5000); } else requestAnimationFrame(loop);
    api = { p: (v) => F.setTarget(v), out: (s, cb) => (reduced ? cb(F.handOver(s)) : F.requestOut(s, cb)), stop: () => { run = false; } };
  }
  if (!api) return;

  // the real progress comes from the counter js/main.js runs (#loaderN); pass it on as it changes
  api.p(progress());
  if (nEl) new MutationObserver(() => api.p(progress())).observe(nEl, { childList: true, characterData: true, subtree: true });

  window.__loaderOut = (seconds = 0.9) => {
    api.p(100);
    // the backing goes at the very moment the dust starts from the characters, so there's no frame of nothing in between
    let handed = false;
    api.out(seconds, (pts) => { handed = true; el.classList.add("is-out"); if (window.__dust && window.__dust.assemble) window.__dust.assemble(pts); });
    // safety net: if the hand-over never reports back, the portrait still assembles and the splash still goes
    setTimeout(() => { if (handed) return; el.classList.add("is-out"); if (window.__dust) window.__dust.assemble(); setTimeout(hide, 600); }, 2000);
    if (reduced) { el.style.transition = "opacity .4s"; el.style.opacity = "0"; setTimeout(hide, 450); }
  };
  window.__loaderKill = () => { api.stop(); hide(); };
})();
