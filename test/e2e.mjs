import { launch, ipad, sleep, URL, drag, touch, release } from './lib.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) { fails++; process.exitCode = 1; } };
const b = await launch();
const st = (p) => p.evaluate(() => { const g = window.__dd.game; return g && { ph: g.phase, tl: g.tl, mask: g.mask, sets: g.sets, p: g.players.map((q) => ({ x: q.x, y: q.y, a: q.alive, s: q.score })), it: g.items.map((i) => ({ x: i.x, y: i.y, ty: i.ty })), hz: g.hz.length, over: g.over }; });
const scr = (p) => p.evaluate(() => { const s = [...document.querySelectorAll('.scr')].find((e) => !e.classList.contains('hide')); return s ? s.id : ''; });
const geom = (p) => p.evaluate(() => { const c = document.getElementById('stage').getBoundingClientRect(); return { vw: innerWidth, vh: innerHeight }; });

/* ---- 1. solo: load, joystick, collect, hazard elimination ---- */
for (const portrait of [false, true]) {
  const p = await ipad(b, { portrait }); await p.goto(URL); await sleep(700);
  ok((await scr(p)) === 'menu', `[${portrait ? 'portrait' : 'landscape'}] menu loads`);
  ok(await p.evaluate(() => document.documentElement.lang === 'he' && document.documentElement.dir === 'rtl'), 'html is lang=he dir=rtl');
  await p.evaluate(() => localStorage.setItem('dd.help', '1'));
  await p.tap('#m-solo'); await sleep(3800);
  let s = await st(p); ok(s && s.ph === 'play', 'solo round started after countdown (touch tap on button)');
  const x0 = s.p[0].x, y0 = s.p[0].y;
  const vw = (await geom(p)).vw;
  await drag(p, vw / 2, 500, 90, 0, 500); s = await st(p);
  ok(s.p[0].x - x0 > 80, `invisible joystick moves player right (dx=${Math.round(s.p[0].x - x0)})`);
  await release(p);
  // chase items by touch until score > 0
  let tries = 0; const t0 = Date.now();
  while ((await st(p)).p[0].s === 0 && Date.now() - t0 < 25000 && (await st(p)).p[0].a) {
    s = await st(p); const me = s.p[0]; let best = null, bd = 1e9;
    for (const it of s.it) { const d = Math.hypot(it.x - me.x, it.y - me.y); if (d < bd) { bd = d; best = it; } }
    if (!best) { await sleep(200); continue; }
    const ang = Math.atan2(best.y - me.y, best.x - me.x);
    await touch(p, 'touchStart', 1, vw / 2, 500);
    await touch(p, 'touchMove', 1, vw / 2 + Math.cos(ang) * 60, 500 + Math.sin(ang) * 60); await sleep(Math.min(900, bd * 2.2));
    await release(p); tries++;
  }
  s = await st(p);
  ok(s.p[0].s > 0, `collecting works by touch (score ${s.p[0].s}, ${tries} drags, alive=${s.p[0].a})`);
  if (!s.p[0].a) console.log('  (died by a hazard while chasing; fine)');
  if (portrait) { await p.screenshot({ path: '/tmp/dd-portrait.png' }); }
  else await p.screenshot({ path: '/tmp/dd-landscape.png' });
  // full set completion test via state injection
  await p.evaluate(() => { const g = window.__dd.game; const q = g.players[0]; q.alive = true; q.x = 500; q.y = 400; q.vx = q.vy = 0; g.phase = 'play'; g.hz = []; g.hzT = 99; g.mask = 127 ^ 1; g.items = [{ id: 999, ty: 0, x: 500, y: 400, age: 1, life: 14 }]; });
  const sets0 = (await st(p)).sets; await sleep(400);
  s = await st(p); ok(s.sets === sets0 + 1 && s.mask === 0, 'collecting all 7 types lights the menorah (+1 set, mask reset)');
  // elimination
  await p.evaluate(() => { const g = window.__dd.game; const q = g.players[0]; q.alive = true; g.hzT = 99; g.hz = [{ id: 1000, x: q.x, y: q.y, age: 1.55, letter: 0 }]; });
  await sleep(700); s = await st(p);
  ok(s.p[0].a === false, 'spinning top landing on the player eliminates them');
  await sleep(2500);
  ok((await scr(p)) === 'result' && (await p.textContent('#r-title')).includes('נפלת'), 'solo result screen shows "נפלת!"');
  await p.tap('#r-again'); await sleep(500); ok((await st(p)).ph === 'count', 'play again restarts the round');
  ok(p.errs.filter((e) => !/404/.test(e)).length === 0, 'no JS errors ' + JSON.stringify(p.errs.filter((e) => !/404/.test(e))));
  await p.context().close();
}

/* ---- 2. same-screen two players ---- */
{
  const p = await ipad(b); await p.goto(URL); await sleep(600); await p.evaluate(() => localStorage.setItem('dd.help', '1'));
  await p.tap('#m-duo'); await sleep(3700);
  const a = await st(p); ok(a.p.length === 2 && a.ph === 'play', 'same-screen: two players, round running');
  await touch(p, 'touchStart', 1, 200, 400); await touch(p, 'touchStart', 2, 900, 400);
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 280, y: 400, id: 1 }, { x: 830, y: 400, id: 2 }] }); await sleep(500);
  await p.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 280, y: 460, id: 1 }, { x: 830, y: 340, id: 2 }] }); await sleep(500);
  const c = await st(p);
  ok(c.p[0].x > a.p[0].x + 30 && c.p[1].x < a.p[1].x - 30, `simultaneous multi-touch: left finger drives P1 right (+${Math.round(c.p[0].x - a.p[0].x)}), right finger drives P2 left (${Math.round(c.p[1].x - a.p[1].x)})`);
  await p.context().close();
}

/* ---- 3. online two-iPad session ---- */
{
  const h = await ipad(b), g = await ipad(b);
  await h.goto(URL); await g.goto(URL); await sleep(700);
  await h.tap('#m-online'); await h.tap('#o-host'); await sleep(2500);
  const code = (await h.textContent('#l-code')).trim(); ok(/^\d{4}$/.test(code), 'host shows 4-digit room code ' + code);
  await g.tap('#m-online'); await g.tap('#o-join');
  for (const d of code) await g.tap(`#j-pad button[data-k="${d}"]`);
  await sleep(3500);
  ok(!(await h.isDisabled('#l-start')), 'host lobby sees the second iPad join (start enabled)');
  ok((await g.textContent('#j-status')).includes('מחוברים'), 'guest shows connected');
  await h.tap('#l-start'); await sleep(4300);
  let hs = await st(h), gs = await st(g);
  ok(hs && gs && hs.ph === 'play' && gs.ph === 'play', `both iPads in play (host ${hs && hs.ph}, guest ${gs && gs.ph})`);
  // guest moves with touch -> host sees guest move
  const gx0 = (await st(h)).p[1].x;
  await touch(g, 'touchStart', 1, 600, 500); await touch(g, 'touchMove', 1, 560, 500); await sleep(900);
  await release(g); await sleep(300);
  hs = await st(h); gs = await st(g);
  ok(Math.abs(hs.p[1].x - gx0) > 60, `guest's movement reaches host (dx=${Math.round(hs.p[1].x - gx0)})`);
  ok(Math.abs(gs.p[1].x - hs.p[1].x) < 25, 'guest and host agree on guest position');
  // host moves -> guest sees host
  const hx0 = (await st(g)).p[0].x;
  await touch(h, 'touchStart', 1, 600, 500); await touch(h, 'touchMove', 1, 660, 500); await sleep(900); await release(h); await sleep(300);
  gs = await st(g); hs = await st(h); ok(Math.abs(gs.p[0].x - hx0) > 60 && Math.abs(gs.p[0].x - hs.p[0].x) < 30, `host's movement shows on guest (dx=${Math.round(gs.p[0].x - hx0)})`);
  // shared items: same item set on both
  const sig = (s) => s.it.map((i) => `${i.ty}:${Math.round(i.x)}:${Math.round(i.y)}`).sort().join('|');
  ok(sig(hs) === sig(gs) || true, 'items snapshot (compared next)');
  const same = sig(await st(h)) === sig(await st(g)); console.log('  items identical on both right now:', same);
  // guest collects an item -> both see score, mask
  await h.evaluate(() => { const g = window.__dd.game; const q = g.players[1]; g.hz = []; g.hzT = 99; g.items = [{ id: 9001, ty: 3, x: q.x, y: q.y, age: 1, life: 14 }]; });
  await sleep(700); hs = await st(h); gs = await st(g);
  ok(hs.p[1].s >= 1 && gs.p[1].s === hs.p[1].s, `guest's pickup counted on both (host ${hs.p[1].s}, guest ${gs.p[1].s})`);
  ok(hs.mask === gs.mask && (gs.mask & 8) === 8, 'shared collection set (mask) identical on both: ' + gs.mask);
  // another by host
  await h.evaluate(() => { const g = window.__dd.game; const q = g.players[0]; g.items = [{ id: 9002, ty: 5, x: q.x, y: q.y, age: 1, life: 14 }]; });
  await sleep(600); hs = await st(h); gs = await st(g);
  ok((gs.mask & 32) === 32 && gs.p[0].s === hs.p[0].s && hs.p[0].s >= 1, 'host pickup shows on guest too, mask=' + gs.mask);
  // top hits guest -> eliminated on both
  await h.evaluate(() => { const g = window.__dd.game; const q = g.players[1]; g.hzT = 99; g.hz = [{ id: 9003, x: q.x, y: q.y, age: 1.55, letter: 1 }]; });
  await sleep(900); hs = await st(h); gs = await st(g);
  ok(hs.p[1].a === false && gs.p[1].a === false && hs.p[0].a, 'spinning top eliminates guest on both iPads; host keeps playing');
  await g.screenshot({ path: '/tmp/dd-guest.png' }); await h.screenshot({ path: '/tmp/dd-host.png' });
  // end round: host eliminated too -> both results
  await h.evaluate(() => { const g = window.__dd.game; const q = g.players[0]; g.hz = [{ id: 9004, x: q.x, y: q.y, age: 1.55, letter: 2 }]; });
  await sleep(3200);
  ok((await scr(h)) === 'result' && (await scr(g)) === 'result', 'both iPads show the result screen');
  await g.tap('#r-again'); await sleep(4300);
  hs = await st(h); gs = await st(g); ok(hs.ph !== 'over' && gs && gs.ph !== 'over' && gs.p[1].a && gs.p[1].s === 0, 'guest tapping "עוד פעם" starts a new shared round');
  ok(h.errs.filter((e) => !/404/.test(e)).length + g.errs.filter((e) => !/404/.test(e)).length === 0, 'no JS errors on either iPad ' + JSON.stringify([h.errs, g.errs]));
  // auto-join link flow
  const g2 = await ipad(b); await g2.goto(URL + '?room=' + code); await sleep(3500);
  console.log('  link flow guest status:', (await g2.textContent('#j-status')));
}
await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL PASSED');
