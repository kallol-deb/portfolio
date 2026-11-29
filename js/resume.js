/* The Resume links (the nav's, and the one in Contact — anything with [data-resume]) open the resume in an overlay
   (assets/resume.png, rendered from Resume.pdf) with a button to download the PDF. Close with ×, Esc, or a click
   outside the page. While it's open the page doesn't scroll, and the section paging leaves the wheel alone (they
   check for .resume-ov.is-on). */
(() => {
  const ov = document.getElementById("resumeOv"), btns = document.querySelectorAll("#resumeBtn, [data-resume]");
  if (!btns.length || !ov) return;
  const x = ov.querySelector(".resume-ov__x"), scroller = ov.querySelector(".resume-ov__scroll");
  let from = null;
  const open = (e) => {
    if (e) e.preventDefault();
    from = document.activeElement;
    ov.hidden = false; scroller.scrollTop = 0;
    requestAnimationFrame(() => ov.classList.add("is-on"));
    window.__lenis && window.__lenis.stop();
    document.documentElement.classList.add("is-modal");
    x.focus({ preventScroll: true });
  };
  const close = () => {
    if (!ov.classList.contains("is-on")) return;
    ov.classList.remove("is-on");
    window.__lenis && window.__lenis.start();
    document.documentElement.classList.remove("is-modal");
    setTimeout(() => { if (!ov.classList.contains("is-on")) ov.hidden = true; }, 420);
    from && from.focus && from.focus({ preventScroll: true });
  };
  btns.forEach((b) => b.addEventListener("click", open));
  x.addEventListener("click", close);
  ov.addEventListener("click", (e) => { if (e.target === ov || e.target === scroller) close(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
})();
