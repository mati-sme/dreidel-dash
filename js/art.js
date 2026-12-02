/* Dreidel Dash - art. "Paper-cut sticker" style: flat colour shapes, white sticker outline, soft paper shadows.
   Sprites are drawn once into offscreen canvases. */
(function (root) {
  'use strict';
  const { TYPES, W, H } = root.DD;
  const GOLD = '#ffc933', GOLD2 = '#ffe27a', GOLD3 = '#c98a12', NAVY = '#0c1f66', BLUE = '#2a5bd0', ICE = '#eaf3ff';
  const FONT = '"SF Pro Rounded","Arial Hebrew","Heebo","Segoe UI",Arial,sans-serif';
  const LETTERS = ['נ', 'ג', 'ה', 'ש'];

  function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function poly(g, pts) { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function grad(g, x0, y0, x1, y1, a, b) { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; }
  function star6(g, cx, cy, r) {
    g.beginPath();
    for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + (k ? Math.PI : 0) - Math.PI / 2;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      (i === 0) ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.closePath();
  }
  function sparkle(g, x, y, r, col) {
    g.fillStyle = col; g.beginPath();
    g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill();
  }
  /* add a white sticker outline around whatever is drawn by fn */
  function sticker(size, scale, fn, outline) {
    const pad = 12, S = size + pad * 2;
    const c = mk(S * scale, S * scale), g = c.getContext('2d');
    g.scale(scale, scale); g.translate(S / 2, S / 2);
    const body = mk(c.width, c.height), bg = body.getContext('2d');
    bg.scale(scale, scale); bg.translate(S / 2, S / 2); fn(bg);
    const sil = mk(c.width, c.height), sg = sil.getContext('2d');
    sg.drawImage(body, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = outline || '#fff'; sg.fillRect(0, 0, sil.width, sil.height);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const r = 4.5 * scale;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.drawImage(sil, Math.cos(a) * r, Math.sin(a) * r); }
    g.drawImage(body, 0, 0);
    return { c, half: S / 2 };
  }

  /* ---------- the 7 collectibles (nominal radius ~34) ---------- */
  const DRAW = {
    dreidel(g) {
      g.fillStyle = GOLD3; rr(g, -3, -38, 6, 14, 3); g.fill();
      g.fillStyle = grad(g, -24, -24, 24, 30, GOLD2, GOLD); poly(g, [[-24, -24], [24, -24], [26, 2], [0, 34], [-26, 2]]); g.fill();
      g.fillStyle = 'rgba(201,138,18,.45)'; poly(g, [[0, -24], [24, -24], [26, 2], [0, 34]]); g.fill();
      g.strokeStyle = GOLD3; g.lineWidth = 2.5; g.lineJoin = 'round'; poly(g, [[-24, -24], [24, -24], [26, 2], [0, 34], [-26, 2]]); g.stroke();
      g.fillStyle = NAVY; g.font = '800 26px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('נ', 0, -5);
    },
    sufganiya(g) {
      g.fillStyle = '#d68a3c'; g.beginPath(); g.ellipse(0, 4, 36, 26, 0, 0, 7); g.fill();
      g.fillStyle = '#b86d25'; g.beginPath(); g.ellipse(0, 14, 34, 14, 0, 0, Math.PI); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -3, 28, 17, 0, 0, 7); g.fill();
      g.fillStyle = '#e8edf7';
      for (const [x, y] of [[-14, 0], [-4, 6], [10, 3], [18, -4], [2, -9]]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
      g.fillStyle = '#e0334f'; g.beginPath(); g.ellipse(0, -6, 11, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#ff8aa0'; g.beginPath(); g.ellipse(-3, -8, 4, 2.4, 0, 0, 7); g.fill();
    },
    menorah(g) {
      g.strokeStyle = GOLD3; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-32, -6); g.quadraticCurveTo(-32, 20, 0, 20); g.quadraticCurveTo(32, 20, 32, -6); g.stroke();
      g.beginPath(); g.moveTo(0, 20); g.lineTo(0, 30); g.stroke();
      g.strokeStyle = GOLD; g.lineWidth = 4;
      g.beginPath(); g.moveTo(-32, -6); g.quadraticCurveTo(-32, 20, 0, 20); g.quadraticCurveTo(32, 20, 32, -6); g.stroke();
      g.fillStyle = GOLD; rr(g, -18, 28, 36, 9, 4); g.fill(); g.strokeStyle = GOLD3; g.lineWidth = 2; g.stroke();
      for (let i = -4; i <= 4; i++) {
        const x = i * 8, top = i === 0 ? -22 : -9, bt = i === 0 ? 10 : -3;
        g.fillStyle = '#5ea0ff'; rr(g, x - 3, top, 6, bt - top, 2); g.fill();
        g.fillStyle = '#ff9d2e'; g.beginPath(); g.ellipse(x, top - 6, 3.6, 6.4, 0, 0, 7); g.fill();
        g.fillStyle = '#ffe98a'; g.beginPath(); g.ellipse(x, top - 5, 1.6, 3.4, 0, 0, 7); g.fill();
      }
    },
    candle(g) {
      g.fillStyle = grad(g, -9, 0, 9, 0, '#ffffff', '#b9d4ff'); rr(g, -9, -12, 18, 46, 4); g.fill();
      g.strokeStyle = '#7fa8ec'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#5ea0ff'; rr(g, -9, 2, 18, 5, 0); g.fill(); rr(g, -9, 14, 18, 5, 0); g.fill();
      g.fillStyle = GOLD3; g.fillRect(-1.5, -18, 3, 7);
      g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(0, -42); g.quadraticCurveTo(12, -26, 0, -17); g.quadraticCurveTo(-12, -26, 0, -42); g.fill();
      g.fillStyle = '#ffe98a'; g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(5, -26, 0, -21); g.quadraticCurveTo(-5, -26, 0, -34); g.fill();
    },
    oil(g) {
      g.fillStyle = grad(g, -22, 0, 22, 0, '#e9a53a', '#b9741a'); 
      g.beginPath(); g.moveTo(-9, -32); g.lineTo(9, -32); g.lineTo(11, -20); g.quadraticCurveTo(30, -8, 24, 14); g.quadraticCurveTo(20, 34, 0, 34); g.quadraticCurveTo(-20, 34, -24, 14); g.quadraticCurveTo(-30, -8, -11, -20); g.closePath(); g.fill();
      g.strokeStyle = '#8c5410'; g.lineWidth = 2.5; g.stroke();
      g.strokeStyle = '#d98f2a'; g.lineWidth = 6; g.beginPath(); g.arc(22, -2, 11, -1.2, 1.4); g.stroke();
      g.fillStyle = '#8c5410'; rr(g, -11, -37, 22, 7, 3); g.fill();
      g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(12, 8, 0, 18); g.quadraticCurveTo(-12, 8, 0, -6); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-12, 4, 3, 9, .2, 0, 7); g.fill();
    },
    goldcoin(g) {
      g.fillStyle = GOLD3; g.beginPath(); g.arc(0, 3, 32, 0, 7); g.fill();
      g.fillStyle = grad(g, -28, -28, 28, 28, GOLD2, GOLD); g.beginPath(); g.arc(0, 0, 32, 0, 7); g.fill();
      g.strokeStyle = GOLD3; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 25, 0, 7); g.stroke();
      g.fillStyle = GOLD3; star6(g, 0, 1, 15); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-14, -16, 8, 3, -.7, 0, 7); g.fill();
    },
    coin(g) {
      g.fillStyle = '#8aa0c8'; g.beginPath(); g.arc(0, 3, 29, 0, 7); g.fill();
      g.fillStyle = grad(g, -26, -26, 26, 26, '#ffffff', '#b8c9ea'); g.beginPath(); g.arc(0, 0, 29, 0, 7); g.fill();
      g.strokeStyle = '#7f97c4'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.stroke();
      g.fillStyle = '#5b78b8'; g.font = '800 28px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('₪', 0, 2);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(-13, -15, 7, 2.6, -.7, 0, 7); g.fill();
    }
  };

  /* big falling dreidel (hazard): navy + white, letter on face, gold trim */
  function drawHazardBody(g, letter) {
    g.fillStyle = '#7c8cc0'; rr(g, -4, -62, 8, 20, 4); g.fill();
    g.fillStyle = GOLD; g.beginPath(); g.arc(0, -64, 8, 0, 7); g.fill();
    g.fillStyle = grad(g, -44, -44, 44, 50, '#3d6ee6', '#16358f'); poly(g, [[-44, -42], [44, -42], [48, 6], [0, 62], [-48, 6]]); g.fill();
    g.fillStyle = 'rgba(8,20,80,.35)'; poly(g, [[0, -42], [44, -42], [48, 6], [0, 62]]); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 5; g.lineJoin = 'round'; poly(g, [[-44, -42], [44, -42], [48, 6], [0, 62], [-48, 6]]); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.moveTo(-44, -26); g.lineTo(44, -26); g.stroke();
    g.fillStyle = '#fff'; g.font = '800 56px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(LETTERS[letter % 4], 0, -2);
  }

  const Art = { raw: DRAW, hazBody: drawHazardBody, sprites: {}, hz: [], icons: {}, LETTERS, FONT, GOLD, NAVY, BLUE, ICE };
  Art.init = function () {
    TYPES.forEach((t) => { Art.sprites[t] = sticker(84, 2, DRAW[t]); });
    for (let l = 0; l < 4; l++) Art.hz[l] = sticker(150, 1.5, (g) => drawHazardBody(g, l), '#ffffff');
    TYPES.forEach((t) => { const s = Art.sprites[t]; Art.icons[t] = s.c.toDataURL(); });
  };

  /* ---------- background (pre-rendered per size) ---------- */
  Art.makeBackground = function (cw, ch, ox, oy, sc, dpr) {
    const c = mk(cw * dpr, ch * dpr), g = c.getContext('2d'); g.scale(dpr, dpr);
    g.fillStyle = grad(g, 0, 0, 0, ch, '#06153f', '#123a8f'); g.fillRect(0, 0, cw, ch);
    // layered paper hills behind
    const cols = ['rgba(60,110,220,.20)', 'rgba(90,140,240,.16)', 'rgba(255,255,255,.07)'];
    cols.forEach((col, k) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, ch);
      for (let x = 0; x <= cw; x += 20) g.lineTo(x, ch * (0.78 - k * 0.07) + Math.sin(x / (110 + k * 40) + k * 2) * 28);
      g.lineTo(cw, ch); g.closePath(); g.fill();
    });
    // cut-out stars/snowflakes
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) {
      const x = r() * cw, y = r() * ch, s = 3 + r() * 9;
      g.globalAlpha = 0.25 + r() * 0.4; g.fillStyle = r() > 0.7 ? GOLD : '#fff';
      if (r() > 0.5) { star6(g, x, y, s); g.fill(); } else { g.beginPath(); g.arc(x, y, s * 0.28, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
    // arena (paper layers)
    g.save(); g.translate(ox, oy); g.scale(sc, sc);
    g.shadowColor = 'rgba(0,0,10,.55)'; g.shadowBlur = 40; g.shadowOffsetY = 14;
    g.fillStyle = '#ffffff'; rr(g, -4, -4, W + 8, H + 8, 52); g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = GOLD; rr(g, 8, 8, W - 16, H - 16, 44); g.fill();
    g.fillStyle = grad(g, 0, 0, W, H, '#3568e0', '#1f47b0'); rr(g, 22, 22, W - 44, H - 44, 34); g.fill();
    g.save(); rr(g, 22, 22, W - 44, H - 44, 34); g.clip();
    g.fillStyle = 'rgba(255,255,255,.07)';
    for (let y = 0; y < H; y += 120) for (let x = ((y / 120) % 2) * 70; x < W; x += 140) { star6(g, x + 40, y + 50, 26); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.05)';
    g.beginPath(); g.arc(W / 2, H / 2, 300, 0, 7); g.fill();
    g.restore();
    g.setLineDash([16, 14]); g.strokeStyle = 'rgba(255,226,122,.65)'; g.lineWidth = 4; rr(g, 40, 40, W - 80, H - 80, 24); g.stroke();
    g.restore();
    return c;
  };

  /* ---------- dynamic draws ---------- */
  Art.item = function (g, it, t) {
    const sp = Art.sprites[TYPES[it.ty]];
    const pop = Math.min(1, it.age / 0.25), left = it.life - it.age;
    if (left < 3 && Math.floor(left * 6) % 2 === 0) g.globalAlpha = 0.45;
    const bob = Math.sin(t * 3 + it.id) * 5, sc = (0.35 + 0.65 * (1 - Math.pow(1 - pop, 3))) * 1.3 * (1 + Math.sin(t * 5 + it.id) * 0.03);
    g.fillStyle = 'rgba(0,10,60,.28)'; g.beginPath(); g.ellipse(it.x, it.y + 36, 34 * sc, 11 * sc, 0, 0, 7); g.fill();
    g.save(); g.translate(it.x, it.y + bob - 4); g.rotate(Math.sin(t * 2 + it.id) * 0.08); g.scale(sc, sc);
    const w = sp.half * 2; g.drawImage(sp.c, -w / 2, -w / 2, w, w); g.restore();
    g.globalAlpha = 1;
    if (Math.sin(t * 4 + it.id * 3) > 0.92) sparkle(g, it.x + 22, it.y - 28 + bob, 9, '#fff');
  };
  Art.hazard = function (g, h, t, WARN, LETHAL, SPIN, pass) {
    const a = h.age;
    if (a < WARN) {
      if (pass === 1) { fall(); return; }
      const k = a / WARN, pulse = 0.5 + 0.5 * Math.sin(a * 16);
      // warning ring on the floor
      g.save(); g.translate(h.x, h.y);
      g.fillStyle = `rgba(255,70,80,${0.12 + 0.2 * k})`; g.beginPath(); g.ellipse(0, 0, 66, 62, 0, 0, 7); g.fill();
      g.setLineDash([14, 10]); g.lineDashOffset = -t * 40; g.strokeStyle = `rgba(255,${120 + 100 * pulse | 0},120,${0.75 + 0.25 * pulse})`; g.lineWidth = 6;
      g.beginPath(); g.ellipse(0, 0, 66 - 10 * k, 62 - 10 * k, 0, 0, 7); g.stroke(); g.setLineDash([]);
      g.fillStyle = 'rgba(0,10,60,.35)'; const ss = 0.4 + 0.6 * k; g.beginPath(); g.ellipse(0, 6, 48 * ss, 16 * ss, 0, 0, 7); g.fill();
      g.restore();
      function fall() {
      const k = a / WARN;
      const e = k * k, y = -520 * (1 - e), sc = 0.7 + 0.3 * e;
      const sp = Art.hz[h.letter % 4], w = sp.half * 2 * sc, spin = Math.abs(Math.cos(a * 18)) * 0.6 + 0.4;
      g.save(); g.translate(h.x, h.y + y - 40); g.rotate(Math.sin(a * 9) * 0.12); g.scale(spin, 1);
      g.drawImage(sp.c, -w / 2, -w / 2, w, w); g.restore();
      }
      if (pass !== 1) { /* ring drawn above */ }
    } else {
      if (pass === 1) return;
      const b = a - WARN, sp = Art.hz[h.letter % 4];
      const w = sp.half * 2;
      if (b < LETHAL + SPIN) {
        const fade = b > LETHAL + SPIN * 0.6 ? 1 - (b - LETHAL - SPIN * 0.6) / (SPIN * 0.4) : 1;
        g.globalAlpha = Math.max(0, fade);
        const wob = b < LETHAL ? 0 : Math.min(1, (b - LETHAL) / SPIN);
        g.fillStyle = 'rgba(0,10,60,.3)'; g.beginPath(); g.ellipse(h.x, h.y + 8, 56, 20, 0, 0, 7); g.fill();
        if (b < LETHAL) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 6; g.beginPath(); g.arc(h.x, h.y, 64 + b * 90, 0, 7); g.stroke(); }
        g.save(); g.translate(h.x, h.y - 28); g.rotate(wob * wob * 1.2 * (h.id % 2 ? 1 : -1));
        g.scale(Math.abs(Math.cos(b * (18 - 14 * wob))) * 0.6 + 0.4, 1 - 0.1 * Math.sin(b * 30) * (1 - wob));
        g.drawImage(sp.c, -w / 2, -w / 2, w, w); g.restore(); g.globalAlpha = 1;
      }
    }
  };
  Art.player = function (g, p, t, opt) {
    const moving = Math.hypot(p.vx, p.vy), mv = Math.min(1, moving / 300);
    const body = p.i === 0 ? ['#ffffff', '#cfe0ff'] : [GOLD2, GOLD];
    const cap = p.i === 0 ? '#1d49b8' : '#1d49b8';
    const bob = Math.sin(t * 14) * 3 * mv;
    g.fillStyle = 'rgba(0,10,60,.3)'; g.beginPath(); g.ellipse(p.x, p.y + 34, 34, 12, 0, 0, 7); g.fill();
    g.save(); g.translate(p.x, p.y + bob);
    if (!p.alive) { g.rotate(Math.sin(t * 6) * 0.15); }
    const sx = 1.2 * (1 + 0.06 * mv), sy = 1.2 * (1 - 0.06 * mv); g.scale(sx, sy);
    // sticker outline
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fill();
    g.fillStyle = grad(g, -26, -26, 26, 26, body[0], body[1]); g.beginPath(); g.arc(0, 0, 31, 0, 7); g.fill();
    // kippah cap
    g.fillStyle = cap; g.beginPath(); g.arc(0, -8, 28, Math.PI * 1.12, Math.PI * 1.88); g.closePath(); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 3; g.beginPath(); g.arc(0, -8, 24, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.fillStyle = GOLD; star6(g, 0, -27, 6); g.fill();
    // eyes
    const lx = Math.max(-1, Math.min(1, p.vx / 300)) * 3, ly = Math.max(-1, Math.min(1, p.vy / 300)) * 2;
    if (p.alive) {
      for (const ex of [-11, 11]) {
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, 3, 8, 9.5, 0, 0, 7); g.fill();
        g.strokeStyle = NAVY; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = NAVY; g.beginPath(); g.arc(ex + lx, 4 + ly, 4.6, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + lx + 1.5, 2.5 + ly, 1.5, 0, 7); g.fill();
      }
      g.strokeStyle = NAVY; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(0, 12, 8, 0.25, Math.PI - 0.25); g.stroke();
    } else {
      g.strokeStyle = NAVY; g.lineWidth = 3.5; g.lineCap = 'round';
      for (const ex of [-11, 11]) { g.beginPath(); g.moveTo(ex - 5, 0); g.lineTo(ex + 5, 10); g.moveTo(ex + 5, 0); g.lineTo(ex - 5, 10); g.stroke(); }
      g.beginPath(); g.ellipse(0, 19, 6, 4, 0, 0, 7); g.stroke();
    }
    g.restore();
    if (!p.alive) {
      for (let k = 0; k < 3; k++) { const a = t * 4 + k * 2.1; sparkle(g, p.x + Math.cos(a) * 32, p.y - 40 + Math.sin(a) * 8, 8, GOLD); }
    }
    if (opt && opt.you && p.alive) {
      g.fillStyle = '#fff'; const yy = p.y - 74 + Math.sin(t * 6) * 3; poly(g, [[p.x - 12, yy - 10], [p.x + 12, yy - 10], [p.x, yy + 6]]); g.fill();
      g.fillStyle = GOLD; poly(g, [[p.x - 8, yy - 7], [p.x + 8, yy - 7], [p.x, yy + 2]]); g.fill();
    }
  };
  root.Art = Art;
})(window);
