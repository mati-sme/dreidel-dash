import { launch, ipad, sleep, URL } from './lib.mjs';
const b = await launch(); const p = await ipad(b);
await p.goto(URL); await sleep(800);
await p.screenshot({ path: '/tmp/dd-menu.png' });
await p.click('#m-solo'); await sleep(300); await p.screenshot({ path: '/tmp/dd-help.png' });
await p.click('#h-go'); await sleep(4500);
await p.screenshot({ path: '/tmp/dd-play1.png' });
console.log(p.errs);
await b.close();
