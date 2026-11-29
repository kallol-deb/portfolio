/* the home page's crosshair cursor, shared by every case study (labels from data-cursor, links, buttons, zoomable frames) */
(() => {
  // ---------- cursor (the home page's crosshair) ----------
  const $ = (s, r = document) => r.querySelector(s);
  const cur = $(".cursor");
  if (cur && matchMedia("(pointer: fine)").matches) {
    const label = $("span", cur);
    // exactly on the pointer, every move (no easing: targets stay easy to hit)
    addEventListener("pointermove", (e) => { cur.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`; }, { passive: true });
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor], a, button, [data-zoom]");
      if (!t) { cur.classList.remove("is-on"); return; }
      const txt = t.dataset.cursor || (t.matches("[data-zoom]") ? "Zoom" : t.matches("a") ? "Open" : "");
      cur.classList.toggle("is-on", !!txt); if (label) label.textContent = txt;
    });
  }

})();
