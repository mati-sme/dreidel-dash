/* Tiny WebAudio sound effects (no files). */
(function (root) {
  'use strict';
  let ctx = null, on = true;
  try { on = localStorage.getItem('dd.sound') !== '0'; } catch (_) {}
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, t0, dur, type, vol, f2) {
    const a = ac(); if (!a || !on) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const A = {
    unlock() { ac(); },
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('dd.sound', on ? '1' : '0'); } catch (_) {} if (on) A.pick(0); return on; },
    pick(i) { const b = 660 * Math.pow(1.122, (i || 0)); tone(b, 0, 0.12, 'triangle', 0.16); tone(b * 1.5, 0.07, 0.16, 'triangle', 0.13); },
    set() { [523, 659, 784, 1047, 1319].forEach((f, k) => tone(f, k * 0.09, 0.28, 'triangle', 0.17)); },
    boom() { tone(140, 0, 0.35, 'sine', 0.3, 40); tone(90, 0, 0.25, 'square', 0.06, 40); },
    hit() { tone(520, 0, 0.5, 'sawtooth', 0.1, 140); },
    beep() { tone(660, 0, 0.12, 'sine', 0.18); },
    go() { tone(880, 0, 0.35, 'sine', 0.2); tone(1320, 0.05, 0.3, 'triangle', 0.1); },
    over() { [784, 659, 523].forEach((f, k) => tone(f, k * 0.14, 0.3, 'triangle', 0.15)); },
    tick() { tone(1000, 0, 0.05, 'square', 0.04); }
  };
  root.Sfx = A;
})(window);
