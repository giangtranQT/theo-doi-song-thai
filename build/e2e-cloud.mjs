import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport: { width: 414, height: 896 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
await p.goto('http://localhost:8765/'); await p.waitForTimeout(4000);
console.log(await p.locator('#app').innerText()); console.log('errors', errs.slice(0,5));
await p.screenshot({path:'/tmp/c0.png'}); await b.close();
