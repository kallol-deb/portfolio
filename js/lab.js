/* =========================================================
   §04 the lab — the tools of the trade as physical objects (matter.js). They drop into the pit when it scrolls
   into view; grab, throw, stack them. Bodies are plain DOM blocks moved with transforms (crisp vector type).
   The simulation only runs while the pit is on screen.
   ========================================================= */
(() => {
  const pit = document.getElementById("labPit");
  if (!pit || !window.Matter) return;
  const { Engine, Bodies, Body, Composite, Mouse, MouseConstraint, Events } = Matter;
  const C = window.SITE;
  const engine = Engine.create({ gravity: { y: 1.1 } });
  const world = engine.world;
  let W = pit.clientWidth, H = pit.clientHeight, walls = [];

  const makeWalls = () => {
    Composite.remove(world, walls);
    const t = 400;
    walls = [
      Bodies.rectangle(W / 2, H + t / 2, W * 3, t, { isStatic: true }),
      Bodies.rectangle(-t / 2, H / 2, t, H * 4, { isStatic: true }),
      Bodies.rectangle(W + t / 2, H / 2, t, H * 4, { isStatic: true }),
    ];
    Composite.add(world, walls);
  };

  // the objects
  const fs = Math.max(16, Math.min(30, W * 0.019));
  const items = C.tools.map(([label, kind], i) => {
    const el = document.createElement("div");
    el.className = `chip chip--${kind}`;
    el.textContent = label;
    el.style.fontSize = fs + "px";
    if (kind === "dot" || kind === "x") { const s = fs * (kind === "dot" ? 3.2 : 2.6); el.style.width = el.style.height = s + "px"; }
    else el.style.height = fs * 2.5 + "px";
    pit.append(el);
    return { el, kind, i };
  });
  let bodies = [];
  const build = () => {
    items.forEach((it) => {
      const w = it.el.offsetWidth, h = it.el.offsetHeight;
      const x = W * 0.12 + Math.random() * W * 0.76, y = -h - Math.random() * H * 1.4 - it.i * 30;
      const opt = { restitution: 0.32, friction: 0.5, frictionAir: 0.012, density: 0.0016, angle: (Math.random() - 0.5) * 1.2 };
      it.body = it.kind === "dot" ? Bodies.circle(x, y, w / 2, opt) : Bodies.rectangle(x, y, w, h, opt);
      it.w = w; it.h = h; it.el.style.visibility = "visible";
    });
    bodies = items.map((it) => it.body);
    Composite.add(world, bodies);
  };

  // grab + throw
  const mouse = Mouse.create(pit);
  mouse.element.removeEventListener("wheel", mouse.mousewheel); // let the page scroll over the pit
  mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
  mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);
  const mc = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.18, damping: 0.1, render: { visible: false } } });
  Composite.add(world, mc);
  // a little kick when something's dropped hard on the floor: the whole pit flinches
  Events.on(engine, "collisionStart", (e) => {
    for (const p of e.pairs) {
      const v = Math.abs(p.bodyA.velocity.y - p.bodyB.velocity.y);
      if (v > 14 && (walls.includes(p.bodyA) || walls.includes(p.bodyB))) { pit.animate([{ transform: "translateY(3px)" }, { transform: "none" }], { duration: 160 }); break; }
    }
  });

  // run only while visible
  let running = false, started = false, last = 0;
  const loop = (t) => {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(32, t - (last || t)); last = t;
    Engine.update(engine, dt || 16.7);
    for (const it of items) {
      const b = it.body;
      it.el.style.transform = `translate3d(${b.position.x - it.w / 2}px, ${b.position.y - it.h / 2}px, 0) rotate(${b.angle}rad)`;
    }
  };
  new IntersectionObserver((en) => {
    const vis = en[0].isIntersecting;
    if (vis && !started) { started = true; makeWalls(); build(); }
    if (vis && !running) { running = true; last = 0; requestAnimationFrame(loop); }
    if (!vis) running = false;
  }, { threshold: 0.15 }).observe(pit);

  addEventListener("resize", () => {
    W = pit.clientWidth; H = pit.clientHeight;
    if (!started) return;
    makeWalls();
    bodies.forEach((b) => { if (b.position.x > W - 20) Body.setPosition(b, { x: W - 60, y: b.position.y }); });
  });
})();
