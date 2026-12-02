/* Dreidel Dash - simulation (no DOM). Host-authoritative; also drives solo and same-screen play. */
(function (root) {
  'use strict';
  const W = 1000, H = 800, MARGIN = 54;
  const TYPES = ['dreidel', 'sufganiya', 'menorah', 'candle', 'oil', 'goldcoin', 'coin'];
  const FULL = (1 << TYPES.length) - 1;
  const SPEED = 360, PR = 30;
  const ROUND = 45;
  const WARN = 1.6, LETHAL = 0.35, SPIN = 1.1;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  class Game {
    constructor(n) { this.reset(n); }
    reset(n) {
      this.n = n || this.n || 1;
      this.phase = 'count'; this.count = 3.2; this.tl = ROUND; this.elapsed = 0;
      this.mask = 0; this.sets = 0; this.nid = 1; this.evN = this.evN || 0; this.ev = []; this._first = true;
      this.items = []; this.hz = [];
      this.spawnT = 0; this.hzT = 3.0; this.endT = 0; this.over = '';
      this.players = [];
      for (let i = 0; i < this.n; i++) {
        this.players.push({
          i, x: this.n === 1 ? W / 2 : (i === 0 ? W * 0.32 : W * 0.68), y: H * 0.62,
          vx: 0, vy: 0, ix: 0, iy: 0, alive: true, score: 0, cnt: TYPES.map(() => 0),
          remote: false, tx: 0, ty: 0, face: 0, hurt: 0
        });
      }
      for (let k = 0; k < 6; k++) this.spawnItem(true);
    }
    emit(e) { e.n = ++this.evN; this.ev.push(e); if (this.ev.length > 24) this.ev.shift(); }
    movePlayer(p, dt) {
      const L = Math.hypot(p.ix, p.iy), s = L > 1 ? 1 / L : 1;
      const tvx = p.ix * s * SPEED, tvy = p.iy * s * SPEED, k = Math.min(1, dt * 14);
      p.vx += (tvx - p.vx) * k; p.vy += (tvy - p.vy) * k;
      p.x = Math.max(MARGIN, Math.min(W - MARGIN, p.x + p.vx * dt));
      p.y = Math.max(MARGIN, Math.min(H - MARGIN, p.y + p.vy * dt));
    }
    spawnItem(initial) {
      const missing = TYPES.map((_, i) => i).filter((i) => !(this.mask & (1 << i)));
      const onField = new Set(this.items.map((it) => it.ty));
      let pool = missing.filter((i) => !onField.has(i));
      let ty;
      if (pool.length && Math.random() < 0.75) ty = pool[(Math.random() * pool.length) | 0];
      else ty = (Math.random() * TYPES.length) | 0;
      for (let tries = 0; tries < 30; tries++) {
        const x = rnd(MARGIN + 30, W - MARGIN - 30), y = rnd(MARGIN + 30, H - MARGIN - 30);
        let ok = true;
        for (const p of this.players) if (p.alive && dist(x, y, p.x, p.y) < (initial ? 110 : 150)) ok = false;
        for (const h of this.hz) if (h.age < WARN + LETHAL && dist(x, y, h.x, h.y) < 110) ok = false;
        for (const it of this.items) if (dist(x, y, it.x, it.y) < 90) ok = false;
        if (ok) { this.items.push({ id: this.nid++, ty, x, y, age: 0, life: 14 }); return; }
      }
    }
    spawnHazard() {
      const alive = this.players.filter((p) => p.alive);
      let x, y;
      if (alive.length && Math.random() < 0.65) {
        const p = alive[(Math.random() * alive.length) | 0];
        const a = rnd(0, 6.283), r = rnd(30, 200);
        x = p.x + Math.cos(a) * r; y = p.y + Math.sin(a) * r;
      } else { x = rnd(MARGIN, W - MARGIN); y = rnd(MARGIN, H - MARGIN); }
      x = Math.max(MARGIN + 20, Math.min(W - MARGIN - 20, x));
      y = Math.max(MARGIN + 20, Math.min(H - MARGIN - 20, y));
      this.hz.push({ id: this.nid++, x, y, age: 0, letter: (Math.random() * 4) | 0, boom: false });
    }
    collect(p, it) {
      p.cnt[it.ty]++; p.score += 1;
      this.emit({ k: 'pick', i: p.i, ty: it.ty, x: Math.round(it.x), y: Math.round(it.y) });
      this.items = this.items.filter((o) => o !== it);
      this.mask |= 1 << it.ty;
      if (this.mask === FULL) {
        this.mask = 0; this.sets++; p.score += 5;
        this.emit({ k: 'set', i: p.i, x: Math.round(it.x), y: Math.round(it.y) });
      }
    }
    step(dt) {
      if (this.phase === 'over') {
        for (const p of this.players) { p.ix = p.iy = 0; if (!p.remote) this.movePlayer(p, dt); }
        for (const h of this.hz) h.age += dt;
        this.hz = this.hz.filter((h) => h.age < WARN + LETHAL + SPIN);
        return;
      }
      for (const p of this.players) {
        if (p.alive) {
          if (p.remote) { p.vx = Math.max(-400, Math.min(400, (p.tx - p.x) * 8)); p.vy = Math.max(-400, Math.min(400, (p.ty - p.y) * 8)); p.x += (p.tx - p.x) * Math.min(1, dt * 18); p.y += (p.ty - p.y) * Math.min(1, dt * 18); }
          else this.movePlayer(p, dt);
        } else { p.vx = p.vy = 0; }
        p.hurt = Math.max(0, p.hurt - dt);
      }
      for (const it of this.items) { it.age += dt; }
      if (this.phase === 'count') {
        this.count -= dt;
        if (this.count <= 0) { this.phase = 'play'; this.emit({ k: 'go' }); }
        return;
      }
      // play
      this.elapsed += dt; this.tl -= dt;
      this.items = this.items.filter((it) => it.age < it.life);
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.items.length < 10) { this.spawnItem(false); this.spawnT = 0.75; }
      this.hzT -= dt;
      if (this.hzT <= 0) {
        this.spawnHazard();
        if (this.elapsed > 22 && Math.random() < 0.35) this.spawnHazard();
        this.hzT = Math.max(1.7, 3.6 - (this.elapsed / ROUND) * 1.9) * (this.n > 1 ? 0.8 : 1);
      }
      for (const h of this.hz) {
        const was = h.age; h.age += dt;
        if (was < WARN && h.age >= WARN) { h.boom = true; this.emit({ k: 'boom', x: Math.round(h.x), y: Math.round(h.y) }); }
        if (h.age >= WARN && h.age < WARN + LETHAL) {
          for (const p of this.players) {
            if (p.alive && dist(p.x, p.y, h.x, h.y) < 58 + PR * 0.55) {
              p.alive = false; p.hurt = 1; p.vx = p.vy = 0;
              this.emit({ k: 'hit', i: p.i, x: Math.round(p.x), y: Math.round(p.y) });
            }
          }
        }
      }
      this.hz = this.hz.filter((h) => h.age < WARN + LETHAL + SPIN);
      for (const p of this.players) {
        if (!p.alive) continue;
        for (const it of this.items.slice()) if (dist(p.x, p.y, it.x, it.y) < PR + 34) this.collect(p, it);
      }
      const anyAlive = this.players.some((p) => p.alive);
      if (!anyAlive) { this.endT += dt; if (this.endT > 1.1) this.finish('dead'); }
      else if (this.tl <= 0) { this.tl = 0; this.finish('time'); }
    }
    finish(why) { this.phase = 'over'; this.over = why; this.emit({ k: 'over', why }); }
    /* host -> guest snapshot */
    snapshot() {
      return {
        ph: this.phase, c: +this.count.toFixed(2), tl: +this.tl.toFixed(2), m: this.mask, s: this.sets, ov: this.over,
        p: this.players.map((p) => [Math.round(p.x), Math.round(p.y), p.alive ? 1 : 0, p.score, Math.round(p.vx), Math.round(p.vy), p.cnt.join('')]),
        it: this.items.map((i) => [i.id, i.ty, Math.round(i.x), Math.round(i.y), +i.age.toFixed(1), +(i.life - i.age).toFixed(1)]),
        hz: this.hz.map((h) => [h.id, Math.round(h.x), Math.round(h.y), +h.age.toFixed(2), h.letter]),
        ev: this.ev.slice(-8), en: this.evN
      };
    }
    /* guest: adopt snapshot. me = local player index */
    applySnapshot(s, me) {
      this.phase = s.ph; this.count = s.c; this.tl = s.tl; this.mask = s.m; this.sets = s.s; this.over = s.ov || '';
      s.p.forEach((a, i) => {
        const p = this.players[i]; if (!p) return;
        p.alive = !!a[2]; p.score = a[3]; p.cnt = a[6].split('').map(Number);
        if (i !== me) { p.tx = a[0]; p.ty = a[1]; p.vx = a[4]; p.vy = a[5]; }
        if (!p.alive && p.hurt === 0 && !p._dead) { p.hurt = 1; }
        p._dead = !p.alive;
      });
      const old = new Map(this.items.map((i) => [i.id, i]));
      this.items = s.it.map((a) => { const o = old.get(a[0]); return { id: a[0], ty: a[1], x: a[2], y: a[3], age: o ? o.age : a[4], life: a[4] + a[5] }; });
      this.hz = s.hz.map((a) => ({ id: a[0], x: a[1], y: a[2], age: a[3], letter: a[4] }));
      if (this._first) { this._first = false; this.evN = s.en; }
      const fresh = s.ev.filter((e) => e.n > this.evN);
      for (const e of fresh) { this.ev.push(e); }
      if (this.ev.length > 24) this.ev = this.ev.slice(-24);
      this.evN = Math.max(this.evN, s.en);
    }
    /* guest per-frame: advance local clocks and smooth others */
    mirrorStep(dt, me) {
      for (const p of this.players) {
        if (p.i === me) { if (p.alive && this.phase !== 'over') this.movePlayer(p, dt); else { p.vx = p.vy = 0; } }
        else { p.x += (p.tx - p.x) * Math.min(1, dt * 14); p.y += (p.ty - p.y) * Math.min(1, dt * 14); }
        p.hurt = Math.max(0, p.hurt - dt);
      }
      for (const it of this.items) it.age += dt;
      for (const h of this.hz) h.age += dt;
      if (this.phase === 'play') this.tl = Math.max(0, this.tl - dt);
      if (this.phase === 'count') this.count = Math.max(0, this.count - dt);
    }
  }
  root.DD = { Game, W, H, MARGIN, TYPES, FULL, SPEED, PR, ROUND, WARN, LETHAL, SPIN };
  if (typeof module !== 'undefined') module.exports = root.DD;
})(typeof window !== 'undefined' ? window : globalThis);
