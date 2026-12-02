import { launch, ipad, sleep, URL } from './lib.mjs';
import fs from 'node:fs';
const b = await launch(); const p = await ipad(b);
await p.goto(URL); await sleep(600);
const out = await p.evaluate(() => {
  const mk = (S) => {
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    const gr = g.createRadialGradient(S / 2, S * 0.4, S * 0.05, S / 2, S / 2, S * 0.75); gr.addColorStop(0, '#3d72ea'); gr.addColorStop(1, '#0a1d55');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.save(); g.translate(S / 2, S * 0.54); const k = S / 150; g.scale(k, k);
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 8;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -4, 62, 0, 7); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = '#ffffff';
    g.restore();
    // gold dreidel big
    g.save(); g.translate(S / 2, S * 0.54); g.scale(S / 105, S / 105); Art.raw.dreidel(g); g.restore();
    return c.toDataURL('image/png');
  };
  return { a: mk(180), b: mk(192), c: mk(512) };
});
const w = (n, d) => fs.writeFileSync('icons/' + n, Buffer.from(d.split(',')[1], 'base64'));
w('apple-touch-icon.png', out.a); w('icon-192.png', out.b); w('icon-512.png', out.c);
await b.close();
