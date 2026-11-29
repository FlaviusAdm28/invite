// The invitation as scenes (prototype, ?cenas): one gesture, one scene, played by its own clock.
// Nothing scrolls. Every change is a track on one timeline (ms) with a stop for each screen; a
// gesture plays the timeline to the next stop or back to the one before, and turning back in
// the middle plays it backwards from where it is. The save the date's sheet, alone, answers the
// finger before it goes (the timeline is scrubbed). main.js decides when gestures count.
(() => {
  'use strict';

  const STOPS = [0, 3400, 7700, 11300]; // the cover, the prologue, the save the date, the end
  const SOFT = [0, 2300, 6900, 10300]; // from here the scene has been seen: a gesture may go on
  const START = [0, 3450, 7800]; // where the scene after each stop begins to move
  const BACK = [1.7, 1.9, 2.2]; // how much faster each scene goes back
  const SHEET = [7800, 9200]; // the sheet's lift
  const OUT = [0.16, 1, 0.3, 1], SOFTLY = [0.45, 0, 0.25, 1], LIFT = [0.3, 0.1, 0.2, 1];
  const css = (b) => `cubic-bezier(${b.join(',')})`;
  const TOTAL = STOPS[3] + 100;

  // y of a cubic-bezier at x, and back: the finger's distance gives the sheet's time
  function bezier([x1, y1, x2, y2]) {
    const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
    const solve = (f, v) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (f(m) < v) lo = m; else hi = m; } return (lo + hi) / 2; };
    return { y: (x) => at(y1, y2, solve((t) => at(x1, x2, t), x)), x: (y) => at(x1, x2, solve((t) => at(y1, y2, t), y)) };
  }
  const lift = bezier(LIFT);

  function create({ hero, passage, finale, frame, onStop, onLeave }) {
    let anims = [];
    let t = -1; // the timeline, when still (−1: the cover at rest, nothing applied to it)
    let stop = 0; // the last stop reached
    let goal = 0; // the stop being played to
    let dir = 0; // 0 still, 1 onwards, −1 back
    let queued = 0;
    let raf = 0;

    // prop: [[from ms, to ms, from value, to value, curve], …] in order; held between
    function track(el, prop, segs, cover) {
      if (!el) return;
      const kf = [{ offset: 0, [prop]: segs[0][2] }];
      for (const [a, b, from, to, curve] of segs) {
        kf.push({ offset: a / TOTAL, [prop]: from, easing: css(curve) }, { offset: b / TOTAL, [prop]: to });
      }
      kf.push({ offset: 1, [prop]: segs[segs.length - 1][3] });
      const a = el.animate(kf, { duration: TOTAL, fill: cover ? 'forwards' : 'both' });
      a.pause();
      a.currentTime = t;
      anims.push(a);
    }
    const all = (root, sel) => [...root.querySelectorAll(sel)];
    const rise = (els, at, step, dur = 1000) => els.forEach((el, i) => track(el, 'transform', [[at + i * step, at + i * step + dur, 'translateY(140%)', 'translateY(0%)', OUT]]));

    function build() {
      anims.forEach((a) => a.cancel());
      anims = [];
      // the cover goes dark, as the end of a shot
      const cover = true;
      track(hero.querySelector('.veil'), 'opacity', [[0, 900, 0, 1, SOFTLY]], cover);
      track(hero.querySelector('.stage'), 'translate', [[0, 900, '0 0', '0 -5%', SOFTLY]], cover);
      track(hero.querySelector('.titles'), 'opacity', [[0, 500, 1, 0, SOFTLY]], cover);
      track(hero.querySelector('.titles'), 'translate', [[0, 600, '0 0', '0 -36px', SOFTLY]], cover);
      all(hero, '.bar, .cover-extras').forEach((el) => track(el, 'opacity', [[0, 320, 1, 0, SOFTLY]], cover));
      track(hero, 'opacity', [[900, 950, 1, 0, [0, 0, 1, 1]]], cover);
      track(hero, 'visibility', [[940, 950, 'visible', 'hidden', [0, 0, 1, 1]]], cover);
      // the phrases, and the photograph coming out of the dark behind them
      rise(all(passage, '.intertitle .rise > span'), 900, 350);
      track(passage.querySelector('.intertitle'), 'opacity', [[3450, 4050, 1, 0, SOFTLY]]);
      track(passage.querySelector('.intertitle'), 'transform', [[3450, 4100, 'translateY(0)', 'translateY(-34px)', SOFTLY]]);
      const shot = passage.querySelector('.shot156'), img = shot.querySelector('img');
      track(img, 'opacity', [[1700, 3300, 0, 0.24, SOFTLY], [3950, 4850, 0.24, 1, SOFTLY]]);
      // (the dark behind it goes once it is opaque: the crop and the move run on different threads,
      // a frame apart, and the dark showed as a thread along the frame's edge)
      track(shot, 'backgroundColor', [[4860, 4900, 'rgb(20, 18, 16)', 'rgba(20, 18, 16, 0)', [0, 0, 1, 1]]]);
      // …takes all the light, and draws back to its place on the page
      const f = frame();
      track(img, 'clipPath', [[5050, 6350, `inset(${f.t1}px ${f.r1}px ${f.b1}px ${f.l1}px)`, `inset(${f.t2}px ${f.r2}px ${f.b2}px ${f.l2}px)`, SOFTLY]]);
      track(img, 'transform', [[5050, 6350, `translate(${f.x1}px, ${f.y1}px) scale(1)`, `translate(${f.x2}px, ${f.y2}px) scale(${f.k})`, SOFTLY]]);
      track(passage.querySelector('.eyebrow'), 'opacity', [[6000, 6700, 0, 1, SOFTLY]]);
      rise(all(passage, '.invite__lead .rise > span'), 6000, 110);
      rise(all(passage, '.invite__names .rise > *'), 6250, 120);
      track(passage.querySelector('.invite__date'), 'opacity', [[6850, 7550, 0, 1, SOFTLY]]);
      // the sheet lifts off the last photograph; it is alone a moment; its words come in
      track(passage, 'transform', [[SHEET[0], SHEET[1], 'translateY(0%)', 'translateY(-104%)', LIFT]]);
      rise(all(finale, '.finale__mark .rise > span'), 9550, 0, 1000);
      track(finale.querySelector('.finale__date'), 'opacity', [[9950, 10700, 0, 1, SOFTLY]]);
      track(finale.querySelector('.finale__note'), 'opacity', [[10200, 10950, 0, 1, SOFTLY]]);
      track(finale.querySelector('.finale__foot'), 'opacity', [[10500, 11200, 0, 1, SOFTLY]]);
    }

    const clock = () => anims[0].currentTime ?? t;
    function put(ms) {
      t = ms;
      anims.forEach((a) => { a.pause(); a.currentTime = ms; });
    }
    function rest(i) {
      cancelAnimationFrame(raf);
      dir = 0;
      stop = goal = i;
      put(i === 0 ? -1 : STOPS[i]);
      onStop(i);
      if (queued) { const q = queued; queued = 0; go(q); }
    }
    function watch() {
      const now = clock();
      if (dir > 0 ? now >= STOPS[goal] : now <= STOPS[goal]) { rest(goal); return; }
      raf = requestAnimationFrame(watch);
    }
    function play(to, rate) {
      const from = clock();
      goal = to;
      dir = STOPS[to] > from ? 1 : -1;
      cancelAnimationFrame(raf);
      anims.forEach((a) => {
        // playing backwards from the very end (or forwards from before the start) would restart it
        a.currentTime = Math.max(0, Math.min(TOTAL - 1, from));
        a.playbackRate = rate;
        a.play();
      });
      raf = requestAnimationFrame(watch);
    }

    // A gesture: 1 onwards, −1 back. One scene each.
    function go(d) {
      if (dir === 0) {
        const to = stop + d;
        if (to < 0 || to > 3) return false;
        onLeave(stop, to);
        if (d > 0) { put(Math.max(clock(), START[stop])); play(to, 1); } else play(to, -BACK[to]);
        return true;
      }
      if (d !== dir) { // turn back, from here
        queued = 0;
        const lo = dir > 0 ? goal - 1 : goal;
        play(d > 0 ? lo + 1 : lo, d > 0 ? 1 : -BACK[lo]);
        return true;
      }
      // once more, the same way: kept if the scene has been seen, and its tail goes quicker
      const seen = d > 0 ? clock() >= SOFT[goal] : clock() - STOPS[goal] < 700;
      if (!seen || goal + d < 0 || goal + d > 3) return false;
      queued = d;
      anims.forEach((a) => a.updatePlaybackRate(d > 0 ? 2.6 : -BACK[goal] * 1.5));
      return true;
    }
    function jump(i) { queued = 0; rest(i); }

    // ── the finger under the sheet ──
    const GIVE = 0.6; // the sheet's resistance
    const FREE = 0.12; // of the screen: past it, it comes away
    function pull(px, height) { // px the finger has gone up, at the save the date
      if (dir !== 0 || stop !== 2) return false;
      const part = Math.max(0, px) * GIVE / height;
      put(part > 0 ? SHEET[0] + lift.x(Math.min(0.5, part / 1.04)) * (SHEET[1] - SHEET[0]) : STOPS[2]);
      if (part < FREE) return true;
      release(1);
      return false; // gone: the finger no longer holds it
    }
    function release(velocity) { // px/ms upwards
      if (dir !== 0 || stop !== 2) return;
      if (clock() <= SHEET[0]) { put(STOPS[2]); return; }
      if (velocity > 0.45) { onLeave(2, 3); play(3, 1); } else play(2, -0.7);
    }

    function rebuild() { // the screen has changed size: same moment, new measures
      const at = dir === 0 ? (stop === 0 ? -1 : STOPS[stop]) : null;
      if (at === null) { rest(goal); }
      build();
      put(stop === 0 ? -1 : STOPS[stop]);
    }

    build();
    put(-1);
    return { go, jump, pull, release, rebuild, get stop() { return stop; }, get moving() { return dir !== 0; }, get time() { return clock(); } };
  }

  // Wheel and trackpad: one stroke, one request. A stroke's momentum is the same stroke; a new
  // one is a pause, or the delta growing again after it had been dying away.
  function strokes(ask) {
    let last = 0, low = Infinity, sum = 0, spent = false, since = 0;
    return (e) => {
      const now = performance.now();
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1), m = Math.abs(d);
      const fresh = now - last > 160 || (spent && now - since > 350 && m > 14 && m > low * 2.2);
      if (fresh) { sum = 0; spent = false; low = Infinity; }
      last = now;
      low = Math.min(low, Math.max(1, m));
      if (spent) return;
      sum += d;
      if (Math.abs(sum) < 16) return;
      spent = true;
      since = now;
      low = m;
      ask(Math.sign(sum));
    };
  }

  window.Cenas = { create, strokes };
})();
