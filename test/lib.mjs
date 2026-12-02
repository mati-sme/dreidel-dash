import { createRequire } from 'node:module';
const require = createRequire('/var/tmp/sand-playwright-runtime/f0711f6ee495e548ce6141ccfd681424/node_modules/');
export const pw = require('playwright-core');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const URL = process.env.URL || 'http://localhost:8791/';
export async function launch() { return pw.chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }); }
export async function ipad(browser, o = {}) {
  const ctx = await browser.newContext({ viewport: o.portrait ? { width: 820, height: 1180 } : { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.errs = errs; page.cdp = await ctx.newCDPSession(page); return page;
}
export async function touch(page, type, id, x, y) {
  await page.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id }] });
}
export async function drag(page, x, y, dx, dy, ms = 600, id = 1) {
  await touch(page, 'touchStart', id, x, y);
  const steps = 6; for (let i = 1; i <= steps; i++) { await touch(page, 'touchMove', id, x + dx * i / steps, y + dy * i / steps); await sleep(ms / steps); }
}
export const release = (page) => touch(page, 'touchEnd', 1, 0, 0);
