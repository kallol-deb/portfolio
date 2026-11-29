/* The splash field, drawn off the main thread (an OffscreenCanvas in a worker), so it keeps flowing smoothly while
   the page does its heavy start-up work (the portrait's sampling, WebGL setup). Messages: init, size, p (progress),
   out (hand-over → replies with the lit cells), stop. Draws with js/loader-field.js. */
importScripts("loader-field.js");
let F = null, run = true;
const raf = self.requestAnimationFrame ? (f) => self.requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 16);
const loop = (now) => {
  if (!run || !F) return;
  raf(loop);
  if (F.draw(now || performance.now()) > 1.02) { run = false; postMessage({ type: "done" }); }
};
onmessage = (e) => {
  const d = e.data;
  if (d.type === "init") {
    F = self.LoaderField(d.canvas); F.size(d.w, d.h, d.dpr); raf(loop);
    // the number in the display face, once it has loaded here (the worker has its own font set)
    try {
      const ff = new FontFace("Hatton", "url(../assets/fonts/pp-hatton-bold-700.otf)", { weight: "700" });
      ff.load().then((f) => { self.fonts.add(f); F.setFont("Hatton, Georgia, serif"); }).catch(() => {});
    } catch (err) {}
  } else if (d.type === "size" && F) F.size(d.w, d.h, d.dpr);
  else if (d.type === "p" && F) F.setTarget(d.v);
  else if (d.type === "out" && F) F.requestOut(d.seconds, (pts) => postMessage({ type: "pts", pts }, [pts.buffer]));
  else if (d.type === "stop") run = false;
};
