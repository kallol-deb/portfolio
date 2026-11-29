/* =========================================================
   Background score — an original cinematic cue in the big-screen "epic" style, synthesized live with Web Audio
   (no files to load, nothing licensed). D minor, 66 BPM, Dm · B♭ · F · C, two bars each.
   Layers, and how they build as you go down the page:
     · a pipe-organ pad that swells on every chord (always)
     · a soft clock tick on the beat, accented on the bar (always)
     · a low boom under each chord change (from the work section on)
     · a driving string ostinato that climbs at the end of each phrase (grows with the scroll)
     · deep brass "braams" on the chord changes (the lower half of the site), and one big braam when your face snaps
   It also listens to the site: the snap blows a soft whoosh of dust; hovering a card ticks.
   Browsers only allow audio after a click / key press, so it fades in on the first one. The toggle (#soundBtn)
   switches it off for the visit; every launch starts with sound on.
   ========================================================= */
(() => {
  const btn = document.getElementById("soundBtn");
  const S = (window.__snap = window.__snap || { p: 0 });
  const KEY = "kd-sound";
  let wanted = true; // every visit launches with sound on (switching it off lasts for that visit only)
  try { localStorage.removeItem(KEY); } catch (e) {} // forget any "off" saved by an earlier version
  let ctx = null, master = null, mus = null, timer = null, on = false, dustGain = null, dustFilt = null;
  const LEVEL = 0.7;
  let I = 0.15; // intensity 0..1: how far into the story you are (set from the scroll in drive())

  const noiseBuf = (c, dur) => {
    const r = c.sampleRate, b = c.createBuffer(1, Math.max(1, Math.round(dur * r)), r), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  };
  const hall = (c, len, decay) => { // a long, dark hall
    const r = c.sampleRate, b = c.createBuffer(2, Math.round(len * r), r);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / r / decay) * (i < 200 ? i / 200 : 1); }
    const cv = c.createConvolver(); cv.buffer = b; return cv;
  };

  /* ---------- the cue ---------- */
  const BPM = 66, STEP = 60 / BPM / 4; // sixteenths
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const CHORDS = [[50, 53, 57, 62], [46, 50, 53, 58], [48, 53, 57, 60], [48, 52, 55, 60]]; // Dm · B♭ · F · C (voiced close)
  const ROOTS = [38, 34, 41, 36];
  const voice = {
    // pipe organ: an additive tone (fundamental + soft upper partials), two slightly detuned ranks, a slow swell
    organ(t, notes, dur) {
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = "lowpass"; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2600, t + dur * 0.5); f.frequency.linearRampToValueAtTime(1100, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.055, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.035, t + dur * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.2);
      f.connect(g); g.connect(mus.bus); g.connect(mus.verb);
      notes.forEach((m, i) => [-5, 5].forEach((cents) => {
        const o = ctx.createOscillator(), p = ctx.createStereoPanner();
        o.setPeriodicWave(mus.organWave); o.frequency.value = hz(m - 12); o.detune.value = cents;
        p.pan.value = (cents < 0 ? -1 : 1) * (0.15 + i * 0.1);
        o.connect(p).connect(f); o.start(t); o.stop(t + dur + 1.3);
      }));
    },
    // the clock
    tick(t, accent) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = mus.hiss; f.type = "bandpass"; f.frequency.value = accent ? 2400 : 3400; f.Q.value = 6;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(accent ? 0.16 : 0.09, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      s.connect(f).connect(g); g.connect(mus.bus); g.connect(mus.verb); s.start(t); s.stop(t + 0.06);
    },
    // a low boom: a falling sine with a thud of filtered noise
    boom(t, v) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.8);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      o.connect(g); g.connect(mus.bus); g.connect(mus.verb); o.start(t); o.stop(t + 2.7);
      const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
      n.buffer = mus.hiss; nf.type = "lowpass"; nf.frequency.value = 180;
      ng.gain.setValueAtTime(v * 0.9, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      n.connect(nf).connect(ng); ng.connect(mus.bus); n.start(t); n.stop(t + 0.45);
    },
    // a bowed-string ostinato note: two detuned saws, a short bite, panned
    string(t, m, v, pan) {
      const f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
      f.type = "lowpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(900, t + STEP * 1.6);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + STEP * 1.7);
      p.pan.value = pan; f.connect(g).connect(p); p.connect(mus.bus); p.connect(mus.verb);
      [-7, 7].forEach((c) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(m); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + STEP * 1.8); });
    },
    // the braam: a wall of low brass — detuned saws an octave and a fifth apart, driven, the filter opening slowly
    braam(t, root, v) {
      const f = ctx.createBiquadFilter(), sh = ctx.createWaveShaper(), g = ctx.createGain();
      f.type = "lowpass"; f.Q.value = 3; f.frequency.setValueAtTime(110, t); f.frequency.exponentialRampToValueAtTime(950, t + 0.9); f.frequency.exponentialRampToValueAtTime(160, t + 3.6);
      sh.curve = mus.drive; sh.oversample = "2x";
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.35); g.gain.setValueAtTime(v, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
      f.connect(sh).connect(g); g.connect(mus.bus); g.connect(mus.verb);
      [[root - 12, -9], [root - 12, 9], [root, -6], [root, 6], [root + 7, 0]].forEach(([m, c]) => {
        const o = ctx.createOscillator(); o.type = m === root + 7 ? "square" : "sawtooth"; o.frequency.value = hz(m); o.detune.value = c;
        o.frequency.setValueAtTime(hz(m) * 1.012, t); o.frequency.exponentialRampToValueAtTime(hz(m), t + 0.5); // a slight lip into the note
        o.connect(f); o.start(t); o.stop(t + 4.3);
      });
    },
  };
  const OST = [0, 1, 2, 1, 0, 1, 2, 3]; // the ostinato's figure over the chord tones
  const schedule = (n, t) => {
    const s = n % 16, bar = Math.floor(n / 16), ci = Math.floor(bar / 2) % 4, ch = CHORDS[ci], change = s === 0 && bar % 2 === 0;
    if (change) {
      voice.organ(t, ch, STEP * 32);
      if (I > 0.35) voice.boom(t, 0.18 + I * 0.18);
      if (I > 0.62 && ci % 2 === 0) voice.braam(t, ROOTS[ci], 0.05 + (I - 0.62) * 0.12);
    }
    if (s % 4 === 0) voice.tick(t, s === 0);
    if (I > 0.28) {
      // the strings: quiet at first, fuller as you go; the last beat of each phrase climbs an octave
      const climb = bar % 2 === 1 && s >= 12 ? 12 : 0, v = 0.006 + (I - 0.28) * 0.034;
      voice.string(t, ch[OST[s % 8]] + 12 + climb, s % 4 === 0 ? v * 1.3 : v, s % 2 ? 0.3 : -0.3);
    }
  };
  const tick = () => { while (mus.next < ctx.currentTime + 0.15) { schedule(mus.step, mus.next); mus.next += STEP; mus.step++; } };

  const build = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.3;
    comp.connect(master); master.connect(ctx.destination);
    const bus = ctx.createGain(); bus.gain.value = 0.55;
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 9000; filt.Q.value = 0.7;
    bus.connect(filt).connect(comp);
    const verb = hall(ctx, 5, 1.6), vg = ctx.createGain(); vg.gain.value = 0.42; verb.connect(vg).connect(bus);
    // organ partials: fundamental, octave, twelfth, fifteenth… softly
    const real = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0]), imag = new Float32Array([0, 1, 0.55, 0.32, 0.24, 0.06, 0.12, 0, 0.07]);
    const organWave = ctx.createPeriodicWave(real, imag);
    const drive = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; drive[i] = Math.tanh(x * 2.2); }
    mus = { bus, filt, verb, organWave, drive, step: 0, next: 0, hiss: noiseBuf(ctx, 0.5) };
    // dust: a noise swell that follows the snap (silent at rest)
    const dust = ctx.createBufferSource(); dust.buffer = noiseBuf(ctx, 3); dust.loop = true;
    dustFilt = ctx.createBiquadFilter(); dustFilt.type = "highpass"; dustFilt.frequency.value = 1800;
    dustGain = ctx.createGain(); dustGain.gain.value = 0;
    dust.connect(dustFilt).connect(dustGain).connect(master); dust.start();
  };
  const play = () => { if (timer) return; mus.next = ctx.currentTime + 0.08; mus.step = 0; timer = setInterval(tick, 40); tick(); };
  const stopSoon = () => setTimeout(() => { if (!on && timer) { clearInterval(timer); timer = null; } }, 1500);

  // a tiny tick (card hover)
  const blip = (freq, vol, len) => {
    if (!on || !ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.05);
  };
  // the touch (§04 fusion): one huge braam, a boom, a ringing shimmer of high tones and a sweep of air
  const hit = () => {
    if (!on || !ctx) return;
    const t = ctx.currentTime + 0.01;
    voice.braam(t, ROOTS[2], 0.14); voice.boom(t, 0.42);
    [74, 81, 86, 93, 98].forEach((m, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = hz(m);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045 - i * 0.006, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      o.connect(g); g.connect(mus.bus); g.connect(mus.verb); o.start(t); o.stop(t + 2.7);
    });
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = mus.hiss; f.type = "bandpass"; f.Q.value = 1.4; f.frequency.setValueAtTime(7000, t); f.frequency.exponentialRampToValueAtTime(600, t + 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    s.connect(f).connect(g); g.connect(mus.bus); g.connect(mus.verb); s.start(t); s.stop(t + 0.5);
  };
  window.__sound = { tick: () => blip(2600, 0.03, 0.035), hit,
    // a film is playing with its own sound: hush the site's music while it runs (the Sound on/off setting is untouched)
    duck: (d) => { if (!ctx || !master) return; master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(d ? 0 : on ? LEVEL : 0, ctx.currentTime, d ? 0.2 : 1.2); }, state: () => (ctx ? ctx.state : "idle") + (on ? " / on" : " / off") + (timer ? " / playing" : "") + ` / intensity ${I.toFixed(2)}` };

  // the page drives it: deeper into the site = fuller score; the snap swells the dust and lands one big braam
  let lastP = 0, lastBraam = -10;
  const drive = () => {
    requestAnimationFrame(drive);
    if (!on || !ctx) return;
    const t = ctx.currentTime, dp = Math.abs(S.p - lastP);
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), pg = Math.min(1, scrollY / max);
    const target = 0.15 + 0.85 * Math.min(1, Math.max(0, (pg - 0.04) / 0.7));
    I += (target - I) * 0.02; // drifts, never jumps
    if (lastP < 0.18 && S.p >= 0.18 && t - lastBraam > 8) { lastBraam = t; voice.braam(t + 0.02, ROOTS[0], 0.11); voice.boom(t + 0.02, 0.32); }
    lastP = S.p;
    dustGain.gain.setTargetAtTime(Math.min(0.07, dp * 8) * (S.p > 0 && S.p < 1 ? 1 : 0), t, 0.12);
    dustFilt.frequency.setTargetAtTime(1200 + S.p * 3000, t, 0.3);
  };

  // the toggle and the prompt tell the truth: "Sound on" only while music is really playing; while the browser is
  // still holding audio back, the toggle reads off and a prompt asks for the one click that starts it
  let cta = null, ctaGone = false;
  const label = () => {
    const live = on && !!ctx && ctx.state === "running";
    if (btn) { btn.classList.toggle("is-on", live); btn.setAttribute("aria-pressed", String(live)); btn.querySelector("span").textContent = live ? "Sound on" : "Sound off"; }
    if (cta) cta.classList.toggle("is-on", wanted && !live && !ctaGone);
  };
  const setOn = (v) => {
    on = v;
    label();
    if (!ctx) return;
    if (v && ctx.state === "suspended") ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(v ? LEVEL : 0, ctx.currentTime, v ? 1.4 : 0.3);
    v ? play() : stopSoon();
  };
  let driving = false;
  // (re)start the score from the top of the cue, at full level: used once the audio engine is really running
  const kick = () => {
    if (!ctx || !on) return;
    if (timer) { clearInterval(timer); timer = null; }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(LEVEL, ctx.currentTime, 1.4);
    play();
  };
  // start: builds the audio engine if needed and asks the browser to run it. Whenever the engine goes from
  // not-running to running (now, or later on the visitor's first click / tap / key), the score is kicked off from the top.
  let wasRunning = false;
  const onState = () => { const r = ctx.state === "running"; if (r && !wasRunning) kick(); wasRunning = r; if (r) unlisten(); label(); };
  const start = () => {
    if (!ctx) { build(); ctx.addEventListener("statechange", onState); if (!driving) { driving = true; drive(); } }
    setOn(true);
    if (ctx.state !== "running") {
      // Safari: besides resume(), a sound has to be started inside the click / tap itself to unlock audio, so play one silent sample
      try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) {}
      const p = ctx.resume(); if (p && p.then) p.then(onState).catch(() => {});
    } else onState();
  };

  // Sound is on at every launch. We ask for audio the moment the page loads: browsers that allow it (a reload, a site
  // you've used before, or one you've allowed sound on) play at once. Where the browser holds audio back until the
  // visitor interacts, every click / tap / key / touch asks again, and the music starts on the first one it accepts.
  const running = () => ctx && ctx.state === "running";
  const GESTURES = ["pointerdown", "mousedown", "pointerup", "mouseup", "touchstart", "touchend", "click", "keydown", "keyup"];
  function unlisten() { GESTURES.forEach((g) => removeEventListener(g, first, true)); }
  function first(e) {
    if (e.target && e.target.closest && e.target.closest("#soundBtn, .sound-cta")) return; // the toggle and the prompt handle themselves
    if (!wanted) { unlisten(); return; }
    try { start(); } catch (err) {}
  }
  GESTURES.forEach((g) => addEventListener(g, first, true));
  if (btn) {
    btn.addEventListener("click", () => {
      // not actually playing yet (the browser was waiting for a click): this click starts it rather than switching it off
      if (wanted && !running()) { start(); return; }
      wanted = !on;
      wanted ? start() : setOn(false);
      label();
    });
  }
  // the prompt: shown once the site has loaded, for as long as the browser is holding the music back
  cta = document.createElement("div"); cta.className = "sound-cta";
  cta.innerHTML = `<button class="sound-cta__go" type="button"><span class="sound-cta__bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Turn on sound for a better experience</button><button class="sound-cta__x" type="button" aria-label="Dismiss">\u00d7</button>`;
  document.body.appendChild(cta);
  cta.querySelector(".sound-cta__go").addEventListener("click", () => { wanted = true; try { start(); } catch (e) {} });
  cta.querySelector(".sound-cta__x").addEventListener("click", (e) => { e.stopPropagation(); ctaGone = true; wanted = false; unlisten(); label(); });
  setOn(true);
  try { start(); } catch (e) {} // ask straight away; if the browser says not yet, the prompt (or any click) starts it
  label();
  document.addEventListener("visibilitychange", () => { if (!ctx) return; document.hidden ? ctx.suspend() : on && ctx.resume(); });
  // Safari restores pages from its back/forward cache with the audio engine paused: ask again when the page is shown
  addEventListener("pageshow", (e) => { if (e.persisted && wanted) { GESTURES.forEach((g) => addEventListener(g, first, true)); try { start(); } catch (err) {} } });
})();
