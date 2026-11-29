// Raquel & Flávio — opening sequence.
//
// Phases (hero[data-phase]):
//   loading  → waiting for the main photograph (and fonts, briefly)
//   intro    → colour photograph, slow push-in, desaturation, titles
//   settled  → the cover: black & white, hold for colour, "Ver o vídeo" / "Rever"
//   film     → the save-the-date film plays over the cover, then dissolves back:
//              the short cut the first time, the full film on "Rever"
//
// hero[data-reel] carries the film's own transition: wait (asked to play, the
// cover still showing) → on (picture up) → off (dissolving back to the cover).
//
// Every animation of a run lives in `running`; any interruption (tap, scroll
// away, tab hidden) calls settle(), which freezes the current frame, cancels
// everything and lets CSS transitions carry the page to the settled state.
(() => {
  'use strict';

  const hero = document.querySelector('.hero');
  if (!hero || !('animate' in Element.prototype)) {
    if (hero) {
      hero.dataset.phase = 'settled';
      hero.dataset.colour = 'off';
      hero.dataset.watched = 'yes';
      document.documentElement.classList.remove('is-gated');
      hero.querySelector('.replay').hidden = true;
    }
    return;
  }

  const stage = hero.querySelector('.stage');
  const plate = hero.querySelector('.plate');
  const colourShot = hero.querySelector('.shot--colour');
  const monoShot = hero.querySelector('.shot--mono');
  const titles = hero.querySelector('.titles');
  const lines = [...hero.querySelectorAll('.line > span')];
  const date = hero.querySelector('.date');
  const hit = hero.querySelector('.hit');
  const replayBtn = hero.querySelector('.replay');
  const pull = hero.querySelector('.pull');
  const reel = hero.querySelector('.reel');
  const skipBtn = hero.querySelector('.skip');
  const soundBtn = hero.querySelector('.sound');
  const depth = hero.querySelector('.depth');
  const motionBtn = hero.querySelector('.motion');
  const cta = hero.querySelector('.film-cta');

  const reduceMq = matchMedia('(prefers-reduced-motion: reduce)');
  const framedMq = matchMedia('(min-aspect-ratio: 4/5)');
  const coarseMq = matchMedia('(hover: none) and (pointer: coarse)');

  const PULL_TOUCH = 130; // px of downward drag at the very top
  const PULL_WHEEL = 340; // accumulated upward wheel delta at the very top
  const TOP_DWELL = 450; // ms the page must already rest at the top (a finger's pull)
  // A wheel or trackpad pull needs a real pause: a fast return to the top with a few strokes
  // (and a trackpad's momentum, still arriving after the page has stopped at the top) would
  // otherwise count its last stroke as a pull and play the film with sound (QA v4, B5). So a
  // pull counts only after two seconds with no scrolling at all, at the top. One second was
  // not enough: real trackpad flicks about a second apart, still going up past the top, played
  // the film (visible Chrome, real macOS input). A deliberate pull comes from a page at rest.
  const WHEEL_DWELL = 2000;
  const COOLDOWN = 1200; // ms after a run before a replay can be triggered

  const REEL_LEAD = 1.1; // s before the end the film dissolves into the cover (its music has faded by then)
  const REEL_STALL = 12000; // ms: a film that never starts gives way to the cover
  const REEL_OUT = 1700; // ms the dissolve back to the cover takes (matches the CSS)

  const state = {
    phase: 'loading',
    coloured: false,
    interacted: false,
    run: 0,
    endedAt: 0,
    plays: 0, // the first play is the short cut, every replay the full film
    watched: false,
    unlocked: false, // the film has played with sound once: replays need no fresh gesture
  };
  // Gyroscope depth: target (tx, ty) from the sensor, eased (x, y, s) on screen.
  const motion = { on: false, base: null, tx: 0, ty: 0, x: 0, y: 0, s: 1, raf: 0, visible: true };
  let running = [];
  let timers = [];

  // ───────── helpers ─────────

  const now = () => performance.now();

  // iPhone Safari: how far down the page rests at its top (styles.css --run), so the
  // photograph runs on behind the status bar. Zero everywhere else.
  const runway = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--run')) || 0;
  function toRunway(smooth) {
    const r = runway();
    if (Math.abs(scrollY - r) > 1) scrollTo({ top: r, left: 0, behavior: smooth ? 'smooth' : 'instant' });
  }

  function setPhase(phase) {
    state.phase = phase;
    hero.dataset.phase = phase;
    kickMotion(); // ease back to centre during a run, resume once settled
  }

  function setColour(on) {
    state.coloured = on;
    hero.dataset.colour = on ? 'on' : 'off';
  }

  function anim(el, keyframes, options) {
    const a = el.animate(keyframes, { fill: 'both', ...options });
    running.push(a);
    return a;
  }

  function wait(ms, run) {
    return new Promise((resolve, reject) => {
      const id = setTimeout(() => {
        timers = timers.filter((t) => t !== id);
        run === state.run ? resolve() : reject(new Error('stale'));
      }, ms);
      timers.push(id);
    });
  }

  function decoded(img) {
    if (img.complete && img.naturalWidth) return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
    return new Promise((resolve) => {
      img.addEventListener('load', () => resolve(img.decode ? img.decode().catch(() => {}) : undefined), { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }

  // Stops the current run on the frame that is on screen; `next` sets the new
  // CSS state, and removing the frozen inline values lets transitions carry it.
  function freeze(next) {
    state.run++;
    timers.forEach(clearTimeout);
    timers = [];

    const touched = new Set();
    for (const a of running) {
      try { a.commitStyles(); } catch (_) { /* element not rendered */ }
      touched.add(a.effect.target);
      a.cancel();
    }
    running = [];

    hero.offsetWidth; // flush: committed values become the transition start
    next();
    touched.forEach((el) => {
      el.style.removeProperty('opacity');
      el.style.removeProperty('transform');
    });
  }

  function settle() {
    if (state.phase === 'settled') return;
    const wasFilm = state.phase === 'film';
    freeze(() => setPhase('settled'));
    state.endedAt = now();
    hero.dataset.cta = 'on';
    if (wasFilm) {
      stopReel();
      state.watched = true;
      hero.dataset.watched = 'yes';
      // The film has been seen (or skipped): scrolling may now take the visitor on.
      openGate();
    }
    if (state.watched && !state.interacted) hero.dataset.hint = 'show';
  }

  // ───────── intro ─────────

  async function intro() {
    const run = state.run;
    setPhase('intro');
    setColour(false); // CSS target; the animation below holds colour until it fades

    if (reduceMq.matches) {
      // No camera move, no cuts: a still crossfade from colour to black & white.
      anim(plate, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'linear' });
      anim(colourShot, [{ opacity: 1 }, { opacity: 0 }], { delay: 500, duration: 1700, easing: 'ease-in-out' });
      lines.forEach((el, i) => anim(el, [{ opacity: 0 }, { opacity: 1 }], { delay: 400 + i * 250, duration: 1200 }));
      anim(date, [{ opacity: 0 }, { opacity: 1 }], { delay: 1000, duration: 1200 });
      wait(CTA_AT, run).then(() => { hero.dataset.cta = 'on'; }).catch(() => {});
      await Promise.all(running.map((a) => a.finished));
      if (run === state.run) settle();
      return;
    }

    // A short opening (~2.6 s), unhurried but never far from the film: the
    // photograph is there at once, in colour, and turns black & white while the
    // names rise in and the date follows. Then the invitation to the film.
    anim(plate, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'linear' });
    anim(plate, [{ transform: 'scale(1.04)' }, { transform: 'scale(1)' }], {
      duration: 2100, easing: 'cubic-bezier(.22,.61,.36,1)',
    });
    const desaturate = anim(colourShot, [{ opacity: 1 }, { opacity: 0 }], {
      delay: 500, duration: 1600, easing: 'cubic-bezier(.45,0,.25,1)',
    });
    lines.forEach((el, i) => anim(el, [{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], {
      delay: 350 + i * 200, duration: 1300, easing: 'cubic-bezier(.16,1,.3,1)',
    }));
    const dated = anim(date, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], {
      delay: 950, duration: 1100, easing: 'cubic-bezier(.16,1,.3,1)',
    });
    wait(CTA_AT, run).then(() => { hero.dataset.cta = 'on'; }).catch(() => {});

    // Chain on the animations themselves, not the wall clock, so a slow device
    // never cuts the opening short. Rejects (and stops here) if the run is frozen.
    // The film itself waits for the visitor's first scroll or tap (see the gate below).
    await Promise.all([desaturate.finished, dated.finished, ...running.map((a) => a.finished)]);
    if (run === state.run) settle();
  }

  // The invitation to the film arrives while the date is still settling, so the
  // screen never rests empty; from then on a tap plays the film.
  const CTA_AT = 1500; // ms into the opening
  const ctaShown = () => hero.dataset.cta === 'on';
  const tappable = () => state.phase === 'settled' || (state.phase === 'intro' && ctaShown());

  // ───────── film ─────────
  //
  // The film always starts with sound; only the sound button turns it off.
  // play() is called synchronously inside the gesture that asked for the film,
  // the only way a browser lets it start audibly. Gestures that do not count —
  // a mouse wheel, or a swipe on iOS (Safari only accepts a clean tap) — never
  // start it muted: they point at "Ver o vídeo" and the next tap plays it.

  const canFade = (() => {
    // iOS keeps volume read-only at 1: there, sound can only be cut, not faded.
    try { reel.volume = 0.5; const ok = reel.volume === 0.5; reel.volume = 1; return ok; } catch (_) { return false; }
  })();
  let fadeRaf = 0;
  let reelToken = 0; // invalidates a pending pause when the film is asked for again
  let selfPause = false;

  function pauseReel() {
    selfPause = true;
    reel.pause();
    selfPause = false;
  }

  function fadeVolume(to, ms) {
    cancelAnimationFrame(fadeRaf);
    if (!canFade) return;
    const from = reel.volume;
    const t0 = now();
    const step = () => {
      const p = Math.min(1, (now() - t0) / ms);
      reel.volume = from + (to - from) * p;
      if (p < 1) fadeRaf = requestAnimationFrame(step);
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function setSound(on) {
    reel.muted = !on;
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.setAttribute('aria-label', on ? 'Desligar o som' : 'Ligar o som');
  }

  // Whether play() may start with sound right now: inside a gesture the browser
  // accepts, or once the film has already played audibly (WebKit then lifts the
  // element's restriction; Chrome remembers that the visitor has interacted).
  // Browsers without the User Activation API just try: a refusal lands in abortFilm().
  function soundAllowed() {
    const ua = navigator.userActivation;
    return state.unlocked || !ua || ua.isActive;
  }

  function nudge(el, cls = 'is-nudged') {
    el.classList.remove(cls);
    el.offsetWidth; // restart the animation
    el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  }

  // A gesture that cannot start the film with sound (a swipe on iPhone, a wheel):
  // the invitation to the film answers instead — on a first visit — or "Ver o vídeo".
  let calledAt = -Infinity;
  function askForTap() {
    if (!tappable()) return; // the opening plays out first
    if (now() - calledAt < 1600) return;
    calledAt = now();
    nudge(filmFirst() ? cta : replayBtn, 'is-calling');
  }

  function playFilm() {
    const src = state.plays === 0 ? reel.dataset.short : reel.dataset.long;
    press = null;
    freeze(() => { setColour(false); setPhase('film'); });
    armReveals(); // the film starts the visit over: the screens below will arrive again
    const run = state.run;
    const token = ++reelToken;
    state.plays++;
    hero.dataset.reel = 'wait';

    reel.preload = 'auto';
    cancelAnimationFrame(fadeRaf); // a fade-out from the last run may still be going
    // Still running from the last dissolve: stop it, so "playing" fires again on restart.
    if (!reel.paused) pauseReel();
    if (reel.getAttribute('src') !== src) reel.src = src;
    try { reel.currentTime = 0; } catch (_) { /* no metadata yet: it starts at 0 anyway */ }
    // The sound eases in only after a real gesture. Without one (a mouse wheel), it
    // asks at full volume so the browser decides at once: Chrome lets a silent
    // video start and then pauses it the moment it becomes audible.
    const activated = !navigator.userActivation || navigator.userActivation.isActive;
    if (canFade) reel.volume = activated ? 0 : 1;
    setSound(true); // every film starts with sound

    const started = reel.play();
    if (started && started.catch) {
      started.catch((err) => {
        if (token !== reelToken || state.phase !== 'film') return;
        if (err && err.name === 'AbortError') return;
        // Sound refused after all: back to the cover, never a muted film.
        if (err && err.name === 'NotAllowedError') abortFilm();
        else settle();
      });
    }

    // Slow network or a film that cannot play: the cover takes over again.
    wait(REEL_STALL, run).then(() => { if (hero.dataset.reel === 'wait') settle(); }).catch(() => {});
  }

  function stopReel() {
    hero.dataset.reel = 'off';
    const token = reelToken;
    if (canFade) fadeVolume(0, REEL_OUT * 0.8);
    else if (reel.currentTime < reel.duration - REEL_LEAD - 0.2) reel.muted = true; // skipped: cut the sound
    setTimeout(() => {
      if (token !== reelToken) return;
      pauseReel();
      // Get the full film ready for "Rever" without downloading all of it yet.
      if (reel.getAttribute('src') !== reel.dataset.long) {
        reel.preload = 'metadata';
        reel.src = reel.dataset.long;
      }
    }, REEL_OUT);
  }

  // The film was asked for but the browser would not let it start with sound:
  // quietly back to the cover, as if it had not been asked for, and ask for a tap.
  function abortFilm() {
    reelToken++;
    cancelAnimationFrame(fadeRaf);
    freeze(() => setPhase('settled'));
    delete hero.dataset.reel;
    pauseReel();
    state.plays = Math.max(0, state.plays - 1); // the short cut is still to come
    state.endedAt = 0;
    gate.triggered = false;
    askForTap();
  }

  // The picture comes up only once frames are really moving, so a slow start
  // just holds the cover a little longer instead of showing a black frame.
  reel.addEventListener('playing', () => {
    if (state.phase !== 'film' || hero.dataset.reel !== 'wait') return;
    hero.dataset.reel = 'on';
    if (!reel.muted) state.unlocked = true;
    if (!reel.muted && reel.volume < 1) fadeVolume(1, 700);
    watchEnd(reelToken);
  });

  // Paused by the browser (sound not allowed after all) or by the system
  // (Control Center, a call, headphones out): before the picture is up it is
  // a refusal; once the film is running, the cover takes over.
  reel.addEventListener('pause', () => {
    if (selfPause || reel.ended || document.hidden || state.phase !== 'film') return;
    if (hero.dataset.reel === 'wait') abortFilm();
    else settle();
  });

  // Dissolve slightly before the last frame: the film closes on "28.08.2027"
  // over black, which melts into the cover and its own date.
  function watchEnd(token) {
    if (token !== reelToken || state.phase !== 'film') return;
    if (reel.duration && reel.currentTime >= reel.duration - REEL_LEAD) { settle(); return; }
    requestAnimationFrame(() => watchEnd(token));
  }
  reel.addEventListener('ended', () => { if (state.phase === 'film') settle(); });
  reel.addEventListener('error', () => { if (state.phase === 'film') settle(); });

  soundBtn.addEventListener('click', () => {
    const on = reel.muted;
    setSound(on);
    if (on && canFade) reel.volume = 1;
  });
  skipBtn.addEventListener('click', () => { if (state.phase === 'film') settle(); });

  // ───────── interaction ─────────

  function replay() {
    if (state.phase !== 'settled' || now() - state.endedAt < COOLDOWN) return;
    if (!soundAllowed()) { askForTap(); return; } // a pull or a wheel: ask for a tap
    gate.triggered = true; // asked for directly: the first scroll no longer needs to
    playFilm();
  }

  // On a first visit, before the film, the photograph is one big "play" button:
  // a tap is the one gesture every browser accepts for sound.
  const filmFirst = () => gate.closed && !gate.triggered && !state.watched;

  // Colour is shown only while the photograph is held (finger, mouse or key).
  const PRESS_SLOP = 14; // px of movement that turns a press into a gesture
  let press = null;

  function holdColour(id, x, y) {
    if (state.phase !== 'settled' || filmFirst()) return;
    press = { id, x, y };
    setColour(true);
    if (!state.interacted) {
      state.interacted = true;
      hero.dataset.hint = 'done';
    }
  }

  function releaseColour(id) {
    if (!press || (id !== undefined && id !== press.id)) return;
    press = null;
    setColour(false);
  }

  hit.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    holdColour(e.pointerId, e.clientX, e.clientY);
  });
  hit.addEventListener('pointermove', (e) => {
    // Scrolling or pulling to replay is not a press.
    if (press && e.pointerId === press.id
      && Math.hypot(e.clientX - press.x, e.clientY - press.y) > PRESS_SLOP) releaseColour(e.pointerId);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => {
    hit.addEventListener(type, (e) => releaseColour(e.pointerId));
  });
  hit.addEventListener('contextmenu', (e) => { if (press) e.preventDefault(); });

  hit.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) holdColour('key', 0, 0);
  });
  hit.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') releaseColour('key');
  });
  hit.addEventListener('blur', () => releaseColour());

  // The opening always plays out: taps count only once the cover has landed.
  // First visit: a tap on the cover plays the film. During the film a tap only
  // points at the controls: a stray tap must not cut it short.
  hit.addEventListener('click', () => {
    if (tappable() && filmFirst()) startFilm();
    else if (state.phase === 'film') nudge(skipBtn);
  });

  replayBtn.addEventListener('click', () => {
    if (state.phase === 'settled') { state.endedAt = 0; replay(); }
  });

  // Deliberate pull at the top of the page. Normal scrolling is never captured:
  // listeners are passive and only gestures that *start* while the page has
  // been resting at the top count — momentum from scrolling back up does not.
  // "At the top": resting on the runway (or above it), allowing for a stray fraction
  // of a pixel (Chrome on Android leaves one).
  const atTop = () => scrollY < runway() + 2;
  let topSince = atTop() ? now() : Infinity;
  addEventListener('scroll', () => {
    if (atTop()) { if (topSince === Infinity) topSince = now(); }
    else topSince = Infinity;
  }, { passive: true });

  const canArm = (dwell = TOP_DWELL) => state.phase === 'settled' && atTop()
    && now() - topSince > dwell && now() - state.endedAt > COOLDOWN;

  function showPull(p) {
    if (p > 0.06) {
      hero.classList.add('is-pulling');
      pull.style.transform = `scaleX(${Math.min(p, 1)})`;
    } else {
      hero.classList.remove('is-pulling');
      pull.style.transform = '';
    }
  }

  // Scrolled up into the runway (a pull at the top, say): once the finger is off and
  // the page has come to rest, ease back so the photograph sits where it belongs.
  let fingers = 0;
  let snapIdle = 0;
  const countFingers = (e) => { fingers = e.touches.length; };
  ['touchstart', 'touchend', 'touchcancel'].forEach((type) => addEventListener(type, countFingers, { passive: true, capture: true }));
  addEventListener('scroll', () => {
    clearTimeout(snapIdle);
    snapIdle = setTimeout(() => { if (!fingers && scrollY < runway() - 1) toRunway(true); }, 220);
  }, { passive: true });

  // iPhone: above the runway Safari has nothing to show behind the status bar but black. So a
  // finger pulling down at the top never drags the page into it — the pull to replay reads the
  // finger, not the page, and the page holds — and momentum carrying the page up past the
  // runway stops on it at once, before a strip of black shows (QA v4, B8). Only where there is
  // a runway, and the non-passive listener only while the page rests at the top.
  const pin = { on: false, y: null };
  const onPinMove = (e) => {
    if (pin.y == null || !e.cancelable || e.touches.length !== 1) return;
    if (e.touches[0].clientY > pin.y) e.preventDefault();
  };
  function pinTop() {
    const want = runway() > 0 && atTop();
    if (want === pin.on) return;
    pin.on = want;
    if (want) addEventListener('touchmove', onPinMove, { passive: false });
    else removeEventListener('touchmove', onPinMove, { passive: false });
  }
  addEventListener('touchstart', (e) => { pin.y = pin.on && e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('scroll', () => {
    pinTop();
    if (!fingers && runway() > 0 && scrollY < runway() - 1 && state.phase !== 'loading') toRunway(false);
  }, { passive: true });
  pinTop();

  let touch = null;
  addEventListener('touchstart', (e) => {
    touch = e.touches.length === 1 && canArm()
      ? { x: e.touches[0].clientX, y: e.touches[0].clientY, dy: 0 }
      : null;
  }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!touch) return;
    const dx = e.touches[0].clientX - touch.x;
    touch.dy = e.touches[0].clientY - touch.y;
    if (touch.dy < -10 || Math.abs(dx) > Math.abs(touch.dy) + 12 || !atTop()) {
      touch = null; showPull(0); return;
    }
    showPull(touch.dy / PULL_TOUCH);
  }, { passive: true });
  const endTouch = () => {
    if (touch && touch.dy >= PULL_TOUCH) replay();
    touch = null;
    showPull(0);
  };
  addEventListener('touchend', endTouch, { passive: true });
  addEventListener('touchcancel', () => { touch = null; showPull(0); }, { passive: true });

  let wheel = { acc: 0, last: 0, armed: false, idle: 0 };
  addEventListener('wheel', (e) => {
    const t = now();
    if (t - wheel.last > 240) wheel = { acc: 0, last: t, armed: canArm(WHEEL_DWELL) && t - wheel.last > WHEEL_DWELL, idle: 0 };
    wheel.last = t;
    clearTimeout(wheel.idle);
    if (!wheel.armed) return;
    if (e.deltaY > 0) { wheel.armed = false; showPull(0); return; }
    wheel.acc -= e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    if (wheel.acc >= PULL_WHEEL) {
      wheel.armed = false;
      showPull(0);
      replay();
      return;
    }
    showPull(wheel.acc / PULL_WHEEL);
    wheel.idle = setTimeout(() => showPull(0), 260);
  }, { passive: true });

  // ───────── first-scroll gate ─────────
  //
  // On the first visit the page is held at the top: the first scroll gesture
  // plays the film instead of moving the page, and only once it has ended
  // (or been skipped) does scrolling take the visitor on. Non-passive listeners
  // exist only while the gate is closed, plus a short drain afterwards so the
  // tail of a gesture already in flight does not carry the page down by itself.

  const GATE_SWIPE = 24; // px of upward finger travel that counts as a scroll
  const DRAIN_IDLE = 280; // ms without wheel events before scrolling is handed back
  const gate = { closed: false, triggered: false, draining: false, touchY: null, touching: false, swiped: false, idle: 0, nudged: 0 };
  const root = document.documentElement;
  const nonPassive = { passive: false };
  const forwardKeys = new Set(['ArrowDown', 'PageDown', 'End', ' ', 'Spacebar']);

  const HIT_LABEL = hit.getAttribute('aria-label');
  // While the page is held for the film, what lies below the cover can be neither scrolled to
  // nor reached with Tab: otherwise the keyboard jumped to "Rever o vídeo" at the very end,
  // carrying the page past the gate (QA v4, B4).
  const below = document.querySelector('main');

  function closeGate() {
    gate.closed = true;
    root.classList.add('is-gated');
    if (below) below.inert = true;
    hit.setAttribute('aria-label', 'Ver o nosso vídeo');
    addEventListener('wheel', onGateWheel, nonPassive);
    addEventListener('touchstart', onGateTouchStart, { passive: true });
    addEventListener('touchmove', onGateTouchMove, nonPassive);
    addEventListener('touchend', onGateTouchEnd, { passive: true });
    addEventListener('touchcancel', onGateTouchEnd, { passive: true });
    addEventListener('keydown', onGateKey);
  }

  function openGate() {
    if (!gate.closed) return;
    gate.closed = false;
    gate.draining = true;
    root.classList.remove('is-gated');
    if (below) below.inert = false;
    hit.setAttribute('aria-label', HIT_LABEL);
    drainLater();
  }

  function removeGate() {
    gate.draining = false;
    clearTimeout(gate.idle);
    removeEventListener('wheel', onGateWheel, nonPassive);
    removeEventListener('touchstart', onGateTouchStart);
    removeEventListener('touchmove', onGateTouchMove, nonPassive);
    removeEventListener('touchend', onGateTouchEnd);
    removeEventListener('touchcancel', onGateTouchEnd);
    removeEventListener('keydown', onGateKey);
  }

  function drainLater() {
    clearTimeout(gate.idle);
    gate.idle = setTimeout(() => { if (!gate.touching) removeGate(); }, DRAIN_IDLE);
  }

  function startFilm() {
    if (gate.triggered || !tappable()) return; // not before the invitation to the film is up
    // Only from a gesture that allows sound; anything else asks for a tap instead.
    if (!soundAllowed()) { askForTap(); return; }
    gate.triggered = true;
    playFilm(); // inside the gesture
  }

  // Scrolling while the film plays does nothing but point at "Saltar".
  function nudgeSkip() {
    if (state.phase !== 'film' || now() - gate.nudged < 1200) return;
    gate.nudged = now();
    nudge(skipBtn);
  }

  function onGateWheel(e) {
    e.preventDefault();
    if (gate.closed) {
      if (e.deltaY > 2) { if (gate.triggered) nudgeSkip(); else startFilm(); }
      return;
    }
    drainLater(); // still the same gesture: keep swallowing until it pauses
  }
  function onGateTouchStart(e) {
    gate.touching = true;
    gate.swiped = false;
    gate.touchY = e.touches[0] ? e.touches[0].clientY : null;
  }
  function onGateTouchMove(e) {
    if (e.touches.length > 1) return; // never block pinch-zoom
    e.preventDefault();
    if (gate.closed && gate.touchY != null && e.touches[0]
      && gate.touchY - e.touches[0].clientY > GATE_SWIPE) gate.swiped = true;
  }
  // The film starts as the finger lifts: touchend is a gesture that allows sound.
  function onGateTouchEnd() {
    gate.touching = false;
    gate.touchY = null;
    if (gate.closed && gate.swiped) { if (gate.triggered) nudgeSkip(); else startFilm(); }
    gate.swiped = false;
    if (gate.draining) drainLater();
  }
  function onGateKey(e) {
    if (!gate.closed || !forwardKeys.has(e.key)) return;
    if (e.target.closest && e.target.closest('button, a, input, textarea, select')) return;
    e.preventDefault();
    if (gate.triggered) nudgeSkip(); else startFilm();
  }

  // "Desliza" takes the visitor on to the next screen, the prologue, gliding down without
  // writing a #hash into the address — with one, a reload would open halfway down and
  // skip the opening for good. (Its href, #convite, is only for a page without script.)
  hero.querySelector('.cue').addEventListener('click', (e) => {
    e.preventDefault();
    if (state.phase === 'intro' || state.phase === 'film') settle();
    openGate();
    removeGate();
    document.getElementById('memorias').scrollIntoView({ behavior: reduceMq.matches ? 'auto' : 'smooth', block: 'start' });
  });

  // "Rever o vídeo", in the glass at the end: a cut back to the cover, and the full film
  // starts inside this same tap — the only way a browser lets it start with sound.
  const finaleReplay = document.querySelector('.finale__replay');
  if (finaleReplay) {
    finaleReplay.hidden = false;
    finaleReplay.addEventListener('click', () => {
      scrollTo({ top: runway(), left: 0, behavior: 'instant' });
      if (state.phase !== 'settled') settle();
      state.endedAt = 0;
      replay();
    });
  }

  // Android Chrome's bars are opaque: they follow the screen under them — the dark of the
  // cover, the prologue and the end, the linen of the save the date. (Safari 26 tints from
  // the page itself and ignores this; older iOS Safari tints its status bar with it.)
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const sheet = document.querySelector('.invite');
  let themeRaf = 0;
  const followTheme = () => {
    themeRaf = 0;
    const r = sheet.getBoundingClientRect();
    const want = r.top <= 1 && r.bottom > 1 ? '#f2ede4' : '#141210';
    if (themeMeta.content !== want) themeMeta.content = want;
  };
  if (themeMeta && sheet) {
    addEventListener('scroll', () => { if (!themeRaf) themeRaf = requestAnimationFrame(followTheme); }, { passive: true });
  }

  // Leaving the hero, hiding the tab or switching to reduced motion mid-run
  // resolves the sequence instead of letting it play unseen.
  const heroIo = new IntersectionObserver(([entry]) => {
    motion.visible = entry.intersectionRatio >= 0.35;
    kickMotion();
    if (!motion.visible && state.phase !== 'loading') settle();
  }, { threshold: [0.35] });
  heroIo.observe(hero);

  // The film pauses with the tab and carries on when the visitor is back.
  let pausedHidden = false;
  document.addEventListener('visibilitychange', () => {
    if (state.phase === 'film') {
      if (document.hidden) {
        pausedHidden = !reel.paused;
        pauseReel();
      } else if (pausedHidden) {
        pausedHidden = false;
        reel.play().catch(() => settle());
      }
      return;
    }
    if (!document.hidden) return;
    releaseColour();
    if (state.phase !== 'loading') settle();
  });
  reduceMq.addEventListener?.('change', () => { if (state.phase !== 'film') settle(); });

  // ───────── motion (gyroscope depth, mobile only, opt-in) ─────────
  //
  // Offered through a discreet button; iOS shows its permission prompt only
  // when it is tapped. Sensor events just set a target; one rAF loop eases
  // towards it and stops itself once the picture is still.

  const TILT = 2.6; // max rotation, degrees
  const SHIFT = 7; // max photo translation, px
  const DRIFT = 8; // max title translation, px
  const ZOOM = 1.09; // cover the edges the tilt would reveal
  const RANGE = 18; // degrees of device tilt for full effect

  const clamp = (v) => Math.max(-1, Math.min(1, v));

  if ('DeviceOrientationEvent' in window && window.isSecureContext && coarseMq.matches && !reduceMq.matches) {
    motionBtn.hidden = false;
  }

  motionBtn.addEventListener('click', async () => {
    motionBtn.hidden = true;
    const ask = window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission;
    try {
      // Must be called synchronously inside the tap (iOS 13+).
      if (typeof ask === 'function' && (await ask.call(DeviceOrientationEvent)) !== 'granted') return;
    } catch (_) {
      return;
    }
    addEventListener('deviceorientation', onOrientation, { passive: true });
    // No sensor readings after a moment (e.g. a device without a gyroscope): give up quietly.
    setTimeout(() => {
      if (!motion.base) removeEventListener('deviceorientation', onOrientation);
    }, 1500);
  });

  function onOrientation(e) {
    if (e.beta == null || e.gamma == null) return;
    if (!motion.base) {
      motion.base = { b: e.beta, g: e.gamma };
      motion.on = true;
    }
    // The neutral pose slowly follows how the phone is being held.
    motion.base.b += (e.beta - motion.base.b) * 0.006;
    motion.base.g += (e.gamma - motion.base.g) * 0.006;
    motion.tx = clamp((e.gamma - motion.base.g) / RANGE);
    motion.ty = clamp((e.beta - motion.base.b) / RANGE);
    kickMotion();
  }

  function kickMotion() {
    if (motion.on && !motion.raf) motion.raf = requestAnimationFrame(stepMotion);
  }

  function stepMotion() {
    motion.raf = 0;
    const live = motion.visible && !framedMq.matches && !reduceMq.matches;
    const follow = live && state.phase === 'settled';
    const tx = follow ? motion.tx : 0;
    const ty = follow ? motion.ty : 0;
    const ts = live && state.phase !== 'film' ? ZOOM : 1; // the film is never cropped further

    motion.x += (tx - motion.x) * 0.075;
    motion.y += (ty - motion.y) * 0.075;
    motion.s += (ts - motion.s) * 0.06;

    // Tilt never outpaces the zoom that hides the photo's edges.
    const p = Math.max(0, Math.min(1, (motion.s - 1) / (ZOOM - 1)));
    const x = motion.x * p;
    const y = motion.y * p;
    const s = motion.s;
    depth.style.transform = `perspective(1100px) translate3d(${(-x * SHIFT).toFixed(2)}px, ${(-y * SHIFT).toFixed(2)}px, 0) `
      + `rotateX(${(y * TILT).toFixed(3)}deg) rotateY(${(-x * TILT).toFixed(3)}deg) scale(${s.toFixed(4)})`;
    titles.style.transform = `translate3d(${(x * DRIFT).toFixed(2)}px, ${(y * DRIFT * 0.75).toFixed(2)}px, 0)`;

    const moving = Math.abs(tx - motion.x) + Math.abs(ty - motion.y) + Math.abs(ts - motion.s) > 0.0008;
    if (moving) kickMotion();
  }

  // ───────── reveal on scroll ─────────
  //
  // Each block plays its entrance once per pass: scrolling up and down does not replay it.
  // Watching the film again ("Rever", a pull at the top) starts the visit over, so on the way
  // down the screens arrive again as they did the first time (armReveals, from playFilm; the
  // page is at the top then, the blocks out of sight while they reset).

  const reveals = [...document.querySelectorAll('[data-reveal]')];
  const revealIo = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-in');
      revealIo.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -4% 0px' }); // as soon as a block shows: no empty frames while it arrives
  function armReveals(all) {
    reveals.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!all && r.bottom > 0 && r.top < innerHeight) return; // in sight: never undone before the eye
      el.classList.remove('is-in');
      revealIo.observe(el);
    });
  }
  armReveals(true);

  // ───────── start ─────────

  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  const timeout = (ms) => new Promise((r) => setTimeout(r, ms));

  Promise.all([
    decoded(colourShot),
    decoded(monoShot),
    Promise.race([fontsReady, timeout(1500)]),
  ]).then(() => {
    if (state.phase !== 'loading') return;
    // A visitor who already scrolled away skips the film entirely.
    if (scrollY > innerHeight * 0.5 || document.hidden) { setPhase('intro'); setColour(false); settle(); return; }
    // Start buffering the film while the opening plays, unless data is being saved.
    if (!(navigator.connection && navigator.connection.saveData)) reel.preload = 'auto';
    intro().catch(() => {});
  });

  // iPhone Safari: settle on the runway before anything else looks at the scroll position.
  if (!location.hash) {
    toRunway();
    // (also when index.html dropped an old #convite, should the browser have jumped there)
    addEventListener('load', () => { if (scrollY < runway() || window.__hashDropped) toRunway(); });
  }
  framedMq.addEventListener?.('change', () => { if (scrollY < innerHeight * 0.5) toRunway(); });

  // Hold the page only on a fresh arrival at the top, never for reduced motion.
  // (index.html already set is-gated before the first paint; lift it otherwise,
  // e.g. a reload that Safari restores halfway down the page.)
  if (atTop() && !location.hash && !reduceMq.matches) closeGate();
  else root.classList.remove('is-gated');

  // Never stay on a black screen if the photograph is slow or fails.
  setTimeout(() => {
    if (state.phase === 'loading') { setPhase('intro'); setColour(false); settle(); }
  }, 8000);
})();
