// The invitation as scenes: the cover, the prologue, the save the date, the end. Four screens,
// three scenes between them; one gesture, one scene, played by its own clock. The page itself
// never scrolls.
//
// The rules that keep it from skipping or rushing (QA v5):
//  · a gesture onwards while a scene plays onwards is not answered, unless it comes as the scene
//    is ending (LATE): then it is the next one's, and it is answered as this one lets go;
//  · the way back is the way there, mirrored: the same moves, the last first, a little shorter;
//  · turning round in the middle is answered at once, from where everything is: each part sets
//    out from the point it has reached, and what had not begun stays put. Nothing is cut, sped
//    up or played backwards;
//  · a scene is played whole: it starts once its photograph is decoded and its layers are made
//    (styles.css, will-change), and it waits while the tab is hidden.
//
// How it is kept: a channel is one property of one element, and belongs to one scene. It is
// somewhere between that scene's first frame (0) and its last (1), and always has one animation
// on it, moving or ended. A move takes every channel of a scene from where it is to 0 or 1.
(() => {
  'use strict';

  // The score, in ms.
  const FREE = [0, 1750, 1800, 1400]; // from here a scene onwards has been seen: the next gesture counts
  const LATE = 800; // the last of it, its words already up: a gesture here is kept for when it lets go

  const OUT = 'cubic-bezier(.16,1,.3,1)'; // a line coming up from its edge
  const IN = 'cubic-bezier(.5,0,.75,.3)'; // …and going back behind it
  const SOFT = 'cubic-bezier(.45,0,.25,1)'; // light
  const CARD = 'cubic-bezier(.32,0,.12,1)'; // a sheet going up
  const DRAW = 'cubic-bezier(.5,0,.15,1)'; // the photograph drawing back
  const DOWN = 'cubic-bezier(.36,0,.16,1)'; // a sheet coming down again

  function create({ hero, passage, finale, frame, ready, onLeave, onArrive }) {
    const all = (root, sel) => [...root.querySelectorAll(sel)];
    const one = (sel) => passage.querySelector(sel);
    const end = (sel) => finale.querySelector(sel);

    // A channel: its scene, the two values (of the same form: they are mixed number by number),
    // and its part in the scene and in the way back: [starts at, lasts, easing, from, to]. The
    // last two are the stretch of a sheet's own way in which it happens, as scroll-linked.
    const channels = [];
    const ch = (scene, el, prop, v0, v1, there, back) => { if (el) channels.push({ scene, el, prop, v0, v1, there, back, f0: 0, f1: 0, a: 0, b: 1, anim: null }); };
    const rises = (scene, els, at, step, ms, backAt, backStep, backMs) => els.forEach((el, i) => ch(scene, el, 'transform', 'translateY(140%)', 'translateY(0%)',
      [at + i * step, ms, OUT], [backAt + (els.length - 1 - i) * backStep, backMs, IN]));

    // ── 1 · the cover goes up as a card, darkening, its photograph a little behind it and its
    // letters ahead; the phrases come up with the dark under it. Back: the phrases go, the last
    // first, and the card comes down, in sight from its first edge, lit again ──
    const up = (a = 0, b = 1) => [0, 1500, CARD, a, b], dn = (a = 0, b = 1) => [120, 1250, DOWN, a, b];
    ch(1, hero, 'transform', 'translateY(0%)', 'translateY(-100%)', up(), dn());
    ch(1, hero.querySelector('.veil'), 'opacity', '0', '1', up(.05, .85), dn(0, .7));
    ch(1, hero.querySelector('.stage'), 'transform', 'translateY(0%)', 'translateY(30%)', up(), dn());
    ch(1, hero.querySelector('.titles'), 'opacity', '1', '0', up(0, .55), dn(.35, 1));
    ch(1, hero.querySelector('.titles'), 'translate', '0px 0px', '0px -56px', up(0, .55), dn(.35, 1));
    all(hero, '.bar, .cover-extras').forEach((el) => ch(1, el, 'opacity', '1', '0', up(0, .3), dn(.6, 1)));
    ch(1, one('.intertitle'), 'translate', '0px 60%', '0px 0%', up(), dn());
    rises(1, all(passage, '.intertitle .rise > span'), 650, 320, 1150, 0, 90, 420);
    ch(1, one('.shade--a'), 'opacity', '1', '0', [800, 1200, SOFT], [0, 560, SOFT]);

    // ── 2 · the phrases go; the photograph takes the light and draws back to its frame, and the
    // words come in around it as it lands. Back: the words go, it grows to the whole screen and
    // dims, the phrases return ──
    ch(2, one('.intertitle'), 'opacity', '1', '0', [0, 450, SOFT], [1000, 520, SOFT]);
    ch(2, one('.intertitle'), 'transform', 'translateY(0px)', 'translateY(-26px)', [0, 550, SOFT], [1000, 600, OUT]);
    ch(2, one('.shade--b'), 'opacity', '.76', '0', [50, 750, SOFT], [860, 640, SOFT]);
    const drawn = [[650, 1000, DRAW], [220, 900, DRAW]];
    ch(2, one('.shot156 img'), 'transform', (f) => `translate(${f.x1}px, ${f.y1}px) scale(1)`, (f) => `translate(${f.x2}px, ${f.y2}px) scale(${f.k})`, ...drawn);
    ch(2, one('.slab--t'), 'transform', 'translateY(-101%)', 'translateY(0%)', ...drawn);
    ch(2, one('.slab--b'), 'transform', 'translateY(101%)', 'translateY(0%)', ...drawn);
    ch(2, one('.slab--l'), 'transform', 'translateX(-101%)', 'translateX(0%)', ...drawn);
    ch(2, one('.slab--r'), 'transform', 'translateX(101%)', 'translateX(0%)', ...drawn);
    ch(2, one('.eyebrow'), 'opacity', '0', '1', [1150, 650, SOFT], [180, 300, SOFT]);
    rises(2, all(passage, '.invite__lead .rise > span'), 1200, 90, 950, 60, 50, 380);
    rises(2, all(passage, '.invite__names .rise > *'), 1400, 90, 950, 0, 50, 380);
    ch(2, one('.invite__date'), 'opacity', '0', '1', [1650, 650, SOFT], [0, 260, SOFT]);

    // ── 3 · the save the date lifts away, shadow and all, off the last photograph, which is there
    // and still; the words come in. Back: the words go and the sheet comes down ──
    ch(3, passage, 'transform', 'translateY(0%)', 'translateY(-106%)', [0, 1300, CARD], [150, 1150, DOWN]);
    rises(3, all(finale, '.finale__mark .rise > span'), 650, 0, 1100, 40, 0, 400);
    ch(3, end('.finale__date'), 'opacity', '0', '1', [950, 800, SOFT], [0, 280, SOFT]);
    ch(3, end('.finale__note'), 'opacity', '0', '1', [1150, 800, SOFT], [0, 280, SOFT]);
    ch(3, end('.finale__foot'), 'opacity', '0', '1', [1250, 800, SOFT], [0, 280, SOFT]);
    ch(3, end('.finale__foot'), 'transform', 'translateY(10px)', 'translateY(0px)', [1250, 800, OUT], [0, 280, SOFT]);
    const LAST = 3;

    // ───────── channels ─────────
    const NUM = /-?\d*\.?\d+(?:e-?\d+)?/g;
    let f = frame();
    const value = (c, p) => { // the channel's value at p of its way
      const [a, b] = [c.v0, c.v1].map((v) => (typeof v === 'function' ? v(f) : v));
      if (p <= 0) return a;
      if (p >= 1) return b;
      const to = b.match(NUM).map(Number);
      let i = 0;
      return a.replace(NUM, (n) => { const t = to[i++]; return String(+(+n + (t - +n) * p).toFixed(4)); });
    };
    const part = (c) => { // where it is, 0 to 1
      if (!c.anim) return c.f1;
      const q = c.anim.effect.getComputedTiming().progress;
      const way = Math.min(1, Math.max(0, ((q === null ? 1 : q) - c.a) / (c.b - c.a)));
      return c.f0 + (c.f1 - c.f0) * way;
    };
    const running = (c) => !!c.anim && (c.anim.playState === 'running' || c.anim.playState === 'paused');
    function put(c, f0, f1, delay, ms, easing, a = 0, b = 1) { // a new animation; the old one is taken from under it
      const old = c.anim, from = value(c, f0), to = value(c, f1), P = c.prop;
      const frames = a > 0 || b < 1 ? [{ [P]: from }, { [P]: from, offset: a }, { [P]: to, offset: b }, { [P]: to }] : [{ [P]: from }, { [P]: to }];
      c.anim = c.el.animate(frames, { delay, duration: ms, easing, fill: 'both' });
      c.anim.persist?.(); // (a finished one that another covers would be taken away by the browser)
      Object.assign(c, { f0, f1, a, b, delay, ms, easing });
      if (old) old.cancel();
    }
    function hold(c, p) { // still, there
      put(c, p, p, 0, 1, 'linear');
      c.anim.finish();
    }
    const mine = (c) => hero.contains(c.el);
    function rest(i) { // the still picture of a screen. On the cover, nothing is on the cover.
      channels.forEach((c) => {
        const p = c.scene <= i ? 1 : 0;
        if (i === 0 && mine(c)) { if (c.anim) c.anim.cancel(); c.anim = null; c.f0 = c.f1 = 0; } else hold(c, p);
      });
      hide(i);
    }
    function hide(i) { // what has left the screen altogether
      hero.style.visibility = i > 0 ? 'hidden' : '';
      passage.style.visibility = i > 2 ? 'hidden' : '';
    }

    // ───────── moves ─────────
    let stop = 0; // the screen it is on, or going to
    let dir = 0; // which way it is moving (0: it has let go)
    let want = 0; // the gesture kept for when it lets go
    let run = 0; // a newer move makes an older one's frames stale
    let clock = null; // the move's own time
    let length = 0, letGo = 0;

    function play(scene, d) {
      const to = d > 0 ? 1 : 0;
      const list = channels.filter((c) => c.scene === scene).map((c) => ({ c, at: part(c), busy: running(c) }));
      const midway = list.some(({ at }) => at > .001 && at < .999);
      const score = (c) => (d > 0 ? c.there : c.back);
      // turning round: what has yet to leave its place is waited for no more
      const skip = midway ? Math.min(...list.filter(({ at }) => Math.abs(to - at) > .3).map(({ c }) => score(c)[0]), 1e4) : 0;
      length = 0;
      for (const { c, at, busy } of list) {
        const way = Math.abs(to - at);
        if (way < .001) { if (busy || midway) hold(c, to); continue; }
        const [t, ms, easing, a = 0, b = 1] = score(c);
        const whole = way > .98;
        const delay = midway ? Math.max(0, t - (skip === 1e4 ? 0 : skip)) : t;
        const lasts = whole ? ms : ms * (.45 + .55 * way);
        put(c, at, to, delay, lasts, midway && easing === IN ? SOFT : easing, whole ? a : 0, whole ? b : 1);
        length = Math.max(length, delay + lasts);
      }
      if (scene === 1) hero.style.visibility = '';
      if (scene === 3) passage.style.visibility = '';
    }

    async function move(d) {
      const from = stop, me = ++run;
      const scene = d > 0 ? stop + 1 : stop;
      const turning = dir === -d;
      stop += d;
      dir = d;
      want = 0;
      if (clock) clock.cancel();
      clock = null;
      onLeave(from, stop);
      if (d > 0 && !turning) {
        await ready(stop); // (its photograph decoded: at once, as a rule)
        if (me !== run) return;
      }
      play(scene, d);
      letGo = d > 0 ? Math.min(FREE[stop], length) : length * .85;
      clock = new Animation(new KeyframeEffect(null, null, { duration: Math.max(1, length), fill: 'both' }));
      clock.play();
      if (document.hidden) sleep(true);
      const look = () => {
        if (me !== run) return;
        const t = +clock.currentTime || 0;
        if (dir && t >= letGo) {
          dir = 0;
          if (want) { const w = want; want = 0; if (go(w)) return; }
        }
        if (t < length) { requestAnimationFrame(look); return; }
        if (stop === 0) rest(0); else hide(stop);
        onArrive(stop);
      };
      if (length < 1) look(); else requestAnimationFrame(look);
    }
    function sleep(yes) {
      [clock, ...channels.map((c) => c.anim)].forEach((a) => {
        if (!a) return;
        if (yes) { if (a.playState === 'running') a.pause(); } else if (a.playState === 'paused') a.play();
      });
    }
    document.addEventListener('visibilitychange', () => sleep(document.hidden));

    const left = () => (clock ? letGo - (+clock.currentTime || 0) : Infinity); // ms until it lets go
    // A gesture: 1 onwards, −1 back. True if it was answered.
    function go(d) {
      if (fade) covered();
      if (dir === d) { // already on that way
        if (d > 0 ? stop < LAST && left() < LATE : stop > 0 && left() < LATE / 2) want = d;
        return false;
      }
      if (d > 0 ? stop >= LAST : stop <= 0) return false;
      move(d);
      return true;
    }
    function jump(i) { // a cut
      if (fade) covered();
      run++;
      want = 0;
      if (clock) clock.cancel();
      clock = null;
      const from = stop;
      stop = i;
      dir = 0;
      rest(i);
      onLeave(from, i);
      onArrive(i);
    }
    // To the cover as a dissolve: it comes up over the screen that is there, which stays as it was
    // until it is covered ("Rever o vídeo", at the end: the film is what comes up).
    let fade = null;
    function dissolve(ms) {
      run++;
      want = 0;
      if (clock) clock.cancel();
      clock = null;
      const from = stop;
      channels.filter(mine).forEach((c) => { if (c.anim) c.anim.cancel(); c.anim = null; c.f0 = c.f1 = 0; });
      hero.style.visibility = '';
      stop = 0;
      dir = 0;
      onLeave(from, 0);
      const a = fade = hero.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: SOFT, fill: 'both' });
      a.onfinish = () => { if (fade === a) covered(); };
    }
    function covered() {
      fade.cancel();
      fade = null;
      rest(0);
      onArrive(0);
    }
    function rebuild() { // the screen has changed size: the same moment, with the new measures
      f = frame();
      channels.filter((c) => c.anim && typeof c.v0 === 'function').forEach((c) => {
        const t = c.anim.currentTime, state = c.anim.playState;
        put(c, c.f0, c.f1, c.delay, c.ms, c.easing, c.a, c.b);
        if (state === 'finished') c.anim.finish(); else { c.anim.currentTime = t; if (state === 'paused') c.anim.pause(); }
      });
    }

    rest(0);
    return { go, jump, dissolve, rebuild, get stop() { return stop; }, get moving() { return dir !== 0; }, get time() { return clock ? Math.round(+clock.currentTime || 0) : 0; }, get last() { return LAST; } };
  }

  // Wheel and trackpad: one stroke is everything until a pause, its momentum included; or, past
  // half a second, a push several times stronger than what it had died down to. Told by when the
  // events happened (timeStamp), not by when the page got to them: after a stall they come late
  // and added together, which looked like a pause and a push. ask(e, stroke) gets every event,
  // with a `stroke` object the caller keeps its notes on.
  function strokes(ask) {
    const PAUSE = 200, FRAME = 16;
    let last = -1e9, since = 0, low = Infinity, lowRate = Infinity, stroke = null;
    return (e) => {
      const t = e.timeStamp, gap = t - last;
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      const m = Math.abs(d), rate = m / Math.max(1, gap / FRAME); // …and px per frame
      // (stronger both ways: events added together are only bigger, events bunched only quicker)
      const push = t - since > 500 && m > 40 && m > low * 4 && rate > lowRate * 4;
      if (gap > PAUSE || push) { stroke = { fresh: true, sum: 0 }; since = t; low = lowRate = Infinity; }
      last = t;
      low = Math.min(low, Math.max(2, m));
      lowRate = Math.min(lowRate, Math.max(2, rate));
      stroke.sum += d;
      ask(e, stroke);
      stroke.fresh = false;
    };
  }

  window.Cenas = { create, strokes };
})();
