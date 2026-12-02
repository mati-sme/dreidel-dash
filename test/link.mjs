import { launch, ipad, sleep, URL } from './lib.mjs';
const b = await launch(); const h = await ipad(b), g = await ipad(b);
await h.goto(URL); await sleep(500); await h.tap('#m-online'); await h.tap('#o-host'); await sleep(2500);
const code = (await h.textContent('#l-code')).trim();
await g.goto(URL + '?room=' + code); await sleep(3500);
console.log('code', code, '| guest:', await g.textContent('#j-status'), '| host start disabled:', await h.isDisabled('#l-start'), '| host status:', await h.textContent('#l-status'));
await b.close();
