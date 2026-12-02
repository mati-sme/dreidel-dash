/* Dreidel Dash - UI, input, render loop, online flow. */
(function () {
  'use strict';
  const { Game, W, H, TYPES, WARN, LETHAL, SPIN } = window.DD;
  const $ = (id) => document.getElementById(id);
  const cv = $('stage'), g = cv.getContext('2d');
  const HE = ['סביבון', 'סופגנייה', 'חנוכייה', 'נר', 'פך שמן', 'מטבע זהב', 'מטבע'];
  let dpr = 1, vw = 0, vh = 0, ox = 0, oy = 0, sc = 1, bg = null;
  let game = null, mode = '', me = 0, t = 0, last = 0, seenN = -1, shown = '', overAt = 0;
  let particles = [], floats = [], shake = 0, bestSolo = +(localStorage.getItem('dd.best') || 0);
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} } };

  /* ---------- screens ---------- */
  const SCR = ['menu', 'help', 'online', 'lobby', 'join', 'result', 'lost'];
  function show(id) { SCR.forEach((s) => $(s).classList.toggle('hide', s !== id)); }
  function hudOn(on) { $('hud').classList.toggle('hide', !on); if (!on) { $('big').classList.add('hide'); $('banner').classList.add('hide'); } }
  function say(txt, ms) { const b = $('big'); b.textContent = txt; b.style.fontSize = /^\d$/.test(txt) ? '' : 'min(15vw,22vh)'; b.classList.remove('hide'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; clearTimeout(say._t); say._t = setTimeout(() => b.classList.add('hide'), ms || 700); }
  function banner(txt) { const b = $('banner'); b.textContent = txt; b.classList.remove('hide'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; clearTimeout(banner._t); banner._t = setTimeout(() => b.classList.add('hide'), 1600); }

  /* ---------- layout ---------- */
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = window.innerWidth; vh = window.innerHeight;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const hudB = $('hud').classList.contains('hide') ? 0 : $('hud').getBoundingClientRect().bottom;
    const topPad = Math.max(hudB, 8) + 6, availH = vh - topPad - 10, availW = vw - 16;
    sc = Math.max(0.2, Math.min(availW / W, availH / H));
    ox = (vw - W * sc) / 2; oy = topPad + (availH - H * sc) / 2;
    bg = window.Art.makeBackground(vw, vh, ox, oy, sc, dpr);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));

  /* ---------- input: invisible floating joystick ---------- */
  const ptr = new Map(); // pointerId -> {slot, ox, oy, x, y}
  const keys = new Set();
  const R = 52;
  function slotFor(x) { return mode === 'duo' ? (x < vw / 2 ? 0 : 1) : (mode === 'guest' ? 1 : 0); }
  cv.addEventListener('pointerdown', (e) => {
    if (!game || game.phase === 'over') return;
    e.preventDefault(); window.Sfx.unlock();
    const slot = slotFor(e.clientX);
    for (const [id, p] of ptr) if (p.slot === slot) ptr.delete(id);
    ptr.set(e.pointerId, { slot, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY });
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  });
  cv.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return; e.preventDefault();
    p.x = e.clientX; p.y = e.clientY;
    const dx = p.x - p.ox, dy = p.y - p.oy, d = Math.hypot(dx, dy), lim = R * 1.4;
    if (d > lim) { p.ox = p.x - (dx / d) * lim; p.oy = p.y - (dy / d) * lim; }
  });
  const up = (e) => { ptr.delete(e.pointerId); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  window.addEventListener('keydown', (e) => { keys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); ptr.clear(); });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('touchmove', (e) => { if (!e.target.closest('.scr')) e.preventDefault(); }, { passive: false });
  function kvec(a, b, c, d) { return [(keys.has(d) ? 1 : 0) - (keys.has(c) ? 1 : 0), (keys.has(b) ? 1 : 0) - (keys.has(a) ? 1 : 0)]; }
  function readInput(slot) {
    for (const p of ptr.values()) if (p.slot === slot) {
      const dx = p.x - p.ox, dy = p.y - p.oy, d = Math.hypot(dx, dy);
      if (d < 7) return [0, 0];
      const m = Math.min(1, d / R); return [(dx / d) * m, (dy / d) * m];
    }
    let v;
    if (mode === 'duo') v = slot === 0 ? kvec('KeyW', 'KeyS', 'KeyA', 'KeyD') : kvec('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
    else { const a = kvec('KeyW', 'KeyS', 'KeyA', 'KeyD'), b = kvec('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'); v = [a[0] + b[0], a[1] + b[1]]; }
    return v;
  }

  /* ---------- effects ---------- */
  function burst(x, y, n, cols, spd, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, s = spd * (0.3 + Math.random() * 0.8);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.2, life: life * (0.6 + Math.random() * 0.6), max: life, col: cols[(Math.random() * cols.length) | 0], r: 3 + Math.random() * 5, star: Math.random() < 0.5 });
    }
  }
  function floatText(x, y, txt) { floats.push({ x, y, txt, life: 0.9 }); }
  function processEvents() {
    if (!game) return;
    for (const e of game.ev) {
      if (e.n <= seenN) continue; seenN = e.n;
      if (e.k === 'pick') { burst(e.x, e.y, 10, ['#ffe27a', '#ffffff', '#ffc933'], 220, 0.6); floatText(e.x, e.y - 30, '+1'); window.Sfx.pick(((game.mask ? bits(game.mask) : 7)) - 1); }
      else if (e.k === 'set') { burst(e.x, e.y, 70, ['#ffe27a', '#ffffff', '#5ea0ff', '#ffc933'], 520, 1.3); banner('החנוכייה נדלקה!  +5'); window.Sfx.set(); }
      else if (e.k === 'boom') { shake = 0.35; burst(e.x, e.y, 18, ['#ffffff', '#9fc0ff'], 300, 0.5); window.Sfx.boom(); }
      else if (e.k === 'hit') { burst(e.x, e.y, 24, ['#ffe27a', '#ffffff'], 300, 0.8); window.Sfx.hit(); }
      else if (e.k === 'go') { say('קדימה!', 800); window.Sfx.go(); }
    }
  }
  const bits = (m) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };

  /* ---------- HUD ---------- */
  const slotsEl = $('slots');
  slotsEl.innerHTML = '';
  function buildHud() {
    slotsEl.innerHTML = TYPES.map((t, i) => `<div class="sl" data-i="${i}"><img src="${window.Art.icons[t]}" alt="${HE[i]}"></div>`).join('');
    $('legend').innerHTML = TYPES.map((t, i) => `<div><img src="${window.Art.icons[t]}" alt="">${HE[i]}</div>`).join('');
    $('logo').innerHTML = `<img src="${window.Art.hz[0].c.toDataURL()}" alt="">`;
  }
  let lastMask = -1, lastSets = -1;
  function updateHud() {
    if (!game) return;
    $('sc0').textContent = game.players[0].score;
    $('sc1').textContent = game.players[1] ? game.players[1].score : 0;
    const tl = Math.ceil(game.phase === 'count' ? 45 : game.tl);
    const te = $('time'); te.textContent = tl; te.classList.toggle('low', game.phase === 'play' && game.tl <= 8);
    if (game.mask !== lastMask) { lastMask = game.mask; [...slotsEl.children].forEach((el, i) => el.classList.toggle('on', !!(game.mask & (1 << i)))); }
    if (game.sets !== lastSets) { lastSets = game.sets; $('sets').textContent = game.sets ? 'חנוכיות שנדלקו: ' + game.sets : ''; }
  }
  function setHudPlayers(n) { $('hud').querySelector('.s1').style.visibility = n > 1 ? 'visible' : 'hidden'; }

  /* ---------- render ---------- */
  function render(dt) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, vw, vh);
    if (bg) g.drawImage(bg, 0, 0, vw, vh);
    // twinkle
    g.fillStyle = '#fff';
    for (let i = 0; i < 8; i++) { const a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); g.globalAlpha = a * 0.6; const x = (i * 197 + 40) % vw, y = (i * 113 + 30) % vh; g.fillRect(x, y, 3, 3); }
    g.globalAlpha = 1;
    if (!game) return;
    g.save();
    const sh = shake > 0 ? (Math.random() - 0.5) * 12 * shake : 0;
    g.translate(ox + sh, oy + sh * 0.6); g.scale(sc, sc);
    g.beginPath(); g.rect(-30, -30, W + 60, H + 60); g.clip();
    for (const h of game.hz) window.Art.hazard(g, h, t, WARN, LETHAL, SPIN, 0);
    for (const it of game.items) window.Art.item(g, it, t);
    const ps = game.players.slice().sort((a, b) => a.y - b.y);
    for (const p of ps) window.Art.player(g, p, t, { you: (mode === 'host' || mode === 'guest') && p.i === me && game.phase !== 'over' });
    for (const h of game.hz) window.Art.hazard(g, h, t, WARN, LETHAL, SPIN, 1);
    for (const p of particles) {
      g.globalAlpha = Math.max(0, p.life / p.max); g.fillStyle = p.col;
      if (p.star) { g.save(); g.translate(p.x, p.y); g.rotate(p.life * 6); g.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8); g.fillRect(-p.r * 0.4, -p.r, p.r * 0.8, p.r * 2); g.restore(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
    g.direction = 'ltr'; g.font = '900 38px ' + window.Art.FONT; g.textAlign = 'center'; g.lineJoin = 'round';
    for (const f of floats) { g.globalAlpha = Math.min(1, f.life * 2); g.strokeStyle = '#1d49b8'; g.lineWidth = 8; g.strokeText(f.txt, f.x, f.y - (0.9 - f.life) * 60); g.fillStyle = '#ffe27a'; g.fillText(f.txt, f.x, f.y - (0.9 - f.life) * 60); }
    g.globalAlpha = 1;
    g.restore();
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; }
    particles = particles.filter((p) => p.life > 0);
    for (const f of floats) f.life -= dt; floats = floats.filter((f) => f.life > 0);
    shake = Math.max(0, shake - dt);
  }

  /* ---------- main loop ---------- */
  let snapT = 0, posT = 0, cdShown = 4;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts; t += dt;
    if (game) {
      const mine = game.players[me];
      if (mode === 'duo') { game.players[0].ix = readInput(0)[0]; game.players[0].iy = readInput(0)[1]; game.players[1].ix = readInput(1)[0]; game.players[1].iy = readInput(1)[1]; }
      else { const v = readInput(mode === 'guest' ? 1 : 0); mine.ix = v[0]; mine.iy = v[1]; }
      if (mode === 'guest') game.mirrorStep(dt, me); else game.step(dt);
      if (mode === 'host') { snapT += dt; if (snapT >= 0.066) { snapT = 0; window.Net.send({ t: 's', h: gid, s: game.snapshot() }); } if (Date.now() - (peerSeen || 0) > 7000 && game.phase !== 'over') peerLost(); }
      if (mode === 'guest') { posT += dt; if (posT >= 0.066 && game.phase !== 'over') { posT = 0; window.Net.send({ t: 'p', g: gid, x: Math.round(mine.x), y: Math.round(mine.y) }); } if (Date.now() - hostSeen > 7000) hostLost(); }
      // countdown display
      if (game.phase === 'count') { const c = Math.ceil(game.count - 0.2); if (c !== cdShown && c >= 1 && c <= 3) { cdShown = c; say(String(c), 800); window.Sfx.beep(); } }
      processEvents(); updateHud();
      if (game.phase === 'over' && shown !== 'result') { overAt += dt; if (overAt > 0.9) showResult(); }
    }
    render(dt);
    requestAnimationFrame(frame);
  }

  /* ---------- game start / results ---------- */
  function startLocal(m) {
    mode = m; me = 0; game = new Game(m === 'duo' ? 2 : 1); beginRound(game.n);
  }
  function beginRound(n) {
    ptr.clear(); seenN = game.evN; overAt = 0; shown = 'play'; cdShown = 4; lastMask = lastSets = -1;
    particles = []; floats = []; setHudPlayers(n); hudOn(true); show(''); resize(); updateHud();
    $('quit').classList.remove('arm'); $('quit').textContent = '☰';
    window.Sfx.unlock();
    try { if ('wakeLock' in navigator) navigator.wakeLock.request('screen').catch(() => {}); } catch (_) {}
  }
  function showResult() {
    shown = 'result'; hudOn(false);
    const ps = game.players, solo = ps.length === 1;
    const dead = game.over === 'dead';
    $('r-title').textContent = game.over === 'time' ? 'נגמר הזמן!' : (solo ? 'נפלת!' : 'נפלתם!');
    let html = '';
    if (solo) {
      const sc0 = ps[0].score; const newBest = sc0 > bestSolo; if (newBest) { bestSolo = sc0; store.set('dd.best', String(sc0)); }
      html = `<div class="res"><div class="p a"><small>נקודות</small><b>${sc0}</b><em>${newBest && sc0 > 0 ? 'שיא חדש!' : 'השיא שלך: ' + bestSolo}</em></div></div>`;
    } else {
      const top = Math.max(ps[0].score, ps[1].score);
      html = `<div class="res"><div class="p a"><small>כחול</small><b>${ps[0].score}</b><em>${ps[0].score === top && top > 0 ? 'הכי הרבה!' : ''}</em></div><div class="p b"><small>זהב</small><b>${ps[1].score}</b><em>${ps[1].score === top && top > 0 ? 'הכי הרבה!' : ''}</em></div></div>`;
    }
    html += `<div class="sum">חנוכיות שנדלקו: ${game.sets}</div>`;
    $('r-body').innerHTML = html;
    $('r-again').textContent = mode === 'guest' ? 'עוד פעם' : 'עוד פעם';
    show('result'); window.Sfx.over();
  }

  /* ---------- online ---------- */
  let role = '', code = '', gid = '', guestId = '', peerSeen = 0, hostSeen = 0, hbT = null, joinTimer = null, joinTries = 0;
  const rid = () => Math.random().toString(36).slice(2, 10);
  function newCode() { return String(1000 + ((Math.random() * 9000) | 0)); }
  function netStop() { clearInterval(hbT); clearInterval(joinTimer); window.Net.close(); role = ''; guestId = ''; }

  function openHost() {
    netStop(); role = 'host'; mode = 'host'; me = 0; code = newCode(); gid = rid(); guestId = ''; peerSeen = 0;
    $('l-code').textContent = code; setLobbyStatus('מתחברים...', ''); $('l-start').disabled = true; show('lobby');
    window.Net.open(code, onHostMsg, (st) => {
      if (st === 'SUBSCRIBED') { setLobbyStatus('מחכים לחבר...', ''); hbT = setInterval(() => window.Net.send({ t: 'hb', h: gid }), 1500); }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') setLobbyStatus('אין חיבור לאינטרנט', 'bad');
    }).catch(() => setLobbyStatus('אין חיבור לאינטרנט', 'bad'));
  }
  function setLobbyStatus(txt, cls) { const s = $('l-status'); s.textContent = txt; s.className = 'status ' + cls; }
  function onHostMsg(m) {
    if (m.t === 'hi') {
      if (guestId && guestId !== m.id && Date.now() - peerSeen < 6000) { window.Net.send({ t: 'full', id: m.id }); return; }
      guestId = m.id; peerSeen = Date.now();
      window.Net.send({ t: 'wel', id: m.id, h: gid });
      if (!game || game.phase === 'over' || shown !== 'play') { setLobbyStatus('החבר התחבר!', 'ok'); $('l-start').disabled = false; }
    } else if (m.id === guestId || m.g === guestId) {
      peerSeen = Date.now();
      if (m.t === 'p' && game && game.players[1]) { const p = game.players[1]; p.tx = Math.max(54, Math.min(W - 54, m.x)); p.ty = Math.max(54, Math.min(H - 54, m.y)); p.remote = true; }
      else if (m.t === 'again' && game && game.phase === 'over') startOnline();
      else if (m.t === 'bye') { guestGone(); }
    }
  }
  function guestGone() {
    guestId = ''; peerSeen = 0;
    if (game) { game = null; hudOn(false); }
    setLobbyStatus('החבר התנתק. מחכים לחבר...', 'bad'); $('l-start').disabled = true; show('lobby');
  }
  function peerLost() { guestGone(); }
  function startOnline() {
    game = new Game(2); game.players[1].remote = true; game.players[1].tx = game.players[1].x; game.players[1].ty = game.players[1].y;
    window.Net.send({ t: 'go', h: gid }); beginRound(2); snapT = 1;
  }

  function openJoin(prefill) {
    netStop(); role = 'guest'; mode = 'guest'; me = 1; code = ''; gid = rid(); hostSeen = 0; connected = false;
    $('j-status').textContent = '\u00a0'; $('j-status').className = 'status'; renderCode(''); show('join');
    if (prefill && /^\d{4}$/.test(prefill)) { code = prefill; renderCode(prefill); connectGuest(prefill); }
  }
  function renderCode(c) { [...$('j-code').children].forEach((el, i) => { el.textContent = c[i] || ''; }); }
  function connectGuest(c) {
    $('j-status').textContent = 'מתחברים...'; $('j-status').className = 'status'; joinTries = 0; hostSeen = Date.now();
    window.Net.open(c, onGuestMsg, (st) => {
      if (st === 'SUBSCRIBED') {
        const hi = () => { window.Net.send({ t: 'hi', id: gid }); joinTries++; if (joinTries > 7 && !connected) { clearInterval(joinTimer); $('j-status').textContent = 'לא מצאנו חדר. בדקו את הקוד'; $('j-status').className = 'status bad'; code = ''; renderCode(''); window.Net.close(); } };
        connected = false; hi(); joinTimer = setInterval(hi, 1000);
      } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { $('j-status').textContent = 'אין חיבור לאינטרנט'; $('j-status').className = 'status bad'; }
    }).catch(() => { $('j-status').textContent = 'אין חיבור לאינטרנט'; $('j-status').className = 'status bad'; });
  }
  let connected = false;
  function onGuestMsg(m) {
    if (m.t === 'wel' && m.id === gid) {
      connected = true; clearInterval(joinTimer); hostSeen = Date.now();
      $('j-status').textContent = 'מחוברים! מחכים שההורה יתחיל...'; $('j-status').className = 'status ok';
      hbT = setInterval(() => window.Net.send({ t: 'hb', g: gid }), 1500);
    } else if (m.t === 'full' && m.id === gid) {
      clearInterval(joinTimer); $('j-status').textContent = 'החדר מלא'; $('j-status').className = 'status bad';
    } else if (m.h && connected) {
      hostSeen = Date.now();
      if (m.t === 'go') { game = new Game(2); game._first = true; game.phase = 'count'; game.items = []; game.hz = []; beginRound(2); posT = 0; }
      else if (m.t === 's') {
        if (!game) { game = new Game(2); game._first = true; beginRound(2); }
        game.applySnapshot(m.s, me);
      }
    }
  }
  function hostLost() { hostSeen = Date.now() + 1e9; $('x-msg').textContent = 'האייפד השני לא עונה. נסו שוב מהתפריט.'; leaveToMenu(false); show('lost'); }

  function leaveToMenu(sendBye) {
    if (sendBye && role === 'guest') window.Net.send({ t: 'bye', id: gid, g: gid });
    setTimeout(netStop, sendBye ? 150 : 0);
    game = null; shown = ''; mode = ''; hudOn(false); ptr.clear(); say._t && clearTimeout(say._t);
  }
  function toMenu() { leaveToMenu(true); show('menu'); }

  /* ---------- wiring ---------- */
  function firstThen(fn) { if (store.get('dd.help')) fn(); else { show('help'); $('h-go').onclick = () => { store.set('dd.help', '1'); fn(); }; } }
  $('m-solo').onclick = () => { window.Sfx.unlock(); firstThen(() => startLocal('solo')); };
  $('m-duo').onclick = () => { window.Sfx.unlock(); firstThen(() => startLocal('duo')); };
  $('m-online').onclick = () => { window.Sfx.unlock(); show('online'); };
  $('m-help').onclick = () => { show('help'); $('h-go').onclick = () => show('menu'); };
  $('m-sound').onclick = () => { const on = window.Sfx.toggle(); $('m-sound').textContent = 'צליל: ' + (on ? 'פועל' : 'כבוי'); };
  $('o-back').onclick = () => show('menu');
  $('o-host').onclick = () => openHost();
  $('o-join').onclick = () => openJoin('');
  $('l-cancel').onclick = () => toMenu();
  $('l-start').onclick = () => { window.Sfx.unlock(); startOnline(); };
  $('l-share').onclick = async () => {
    const url = location.origin + location.pathname + '?room=' + code;
    try { if (navigator.share) { await navigator.share({ title: 'סביבון זהב', text: 'הצטרפו למשחק! קוד: ' + code, url }); return; } } catch (_) { return; }
    try { await navigator.clipboard.writeText(url); setLobbyStatus('הקישור הועתק', 'ok'); } catch (_) { setLobbyStatus(url, ''); }
  };
  $('j-cancel').onclick = () => toMenu();
  (function pad() {
    const pd = $('j-pad'); let h = '';
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9]) h += `<button data-k="${k}">${k}</button>`;
    h += '<button class="del" data-k="del">⌫</button><button data-k="0">0</button><span></span>';
    pd.innerHTML = h;
    pd.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || connected && role === 'guest' && code.length === 4) return;
      const k = b.dataset.k; window.Sfx.unlock();
      if (k === 'del') code = code.slice(0, -1); else if (code.length < 4) code += k;
      renderCode(code); $('j-status').textContent = '\u00a0';
      if (code.length === 4) connectGuest(code);
    };
  })();
  $('r-again').onclick = () => {
    window.Sfx.unlock();
    if (mode === 'guest') { window.Net.send({ t: 'again', id: gid, g: gid }); $('r-again').textContent = 'מחכים...'; setTimeout(() => ($('r-again').textContent = 'עוד פעם'), 3000); }
    else if (mode === 'host') startOnline();
    else startLocal(mode);
  };
  $('r-menu').onclick = () => toMenu();
  $('x-menu').onclick = () => show('menu');
  $('quit').onclick = () => {
    const q = $('quit');
    if (q.classList.contains('arm')) { toMenu(); return; }
    q.classList.add('arm'); q.textContent = 'לתפריט?'; setTimeout(() => { q.classList.remove('arm'); q.textContent = '☰'; }, 2500);
  };
  window.addEventListener('pagehide', () => { if (role === 'guest') window.Net.send({ t: 'bye', id: gid, g: gid }); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && 'wakeLock' in navigator && game) navigator.wakeLock.request('screen').catch(() => {}); });

  /* ---------- boot ---------- */
  window.Art.init(); buildHud(); $('m-sound').textContent = 'צליל: ' + (window.Sfx.on ? 'פועל' : 'כבוי');
  resize(); show('menu');
  const room = new URLSearchParams(location.search).get('room');
  if (room && /^\d{4}$/.test(room)) { openJoin(room); }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__dd = { get game() { return game; }, get mode() { return mode; }, get shown() { return shown; } };
  requestAnimationFrame((ts) => { last = ts; frame(ts); });
})();
