import { chromium } from 'playwright';
const PORT = process.env.PORT || 8766;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto(`http://localhost:${PORT}/`); await p.waitForSelector('[data-form=setup]');
await p.fill('[name=babyA]','Bông'); await p.fill('[name=babyB]','Bi');
await p.selectOption('[name=method]','edd'); await p.fill('[name=edd]','2027-03-01'); await p.click('[data-form=setup] button[type=submit]');
await p.waitForSelector('.ga');
const scans = [
 ['2026-09-10', {efw:'115',bpd:'31',hc:'112',ac:'90',fl:'16'}, {efw:'108',bpd:'30',hc:'110',ac:'88',fl:'15.5'}],
 ['2026-10-15', {efw:'335',bpd:'47.5',hc:'174',ac:'151',fl:'32',pres:'Ngôi đầu'}, {efw:'290',bpd:'45',hc:'168',ac:'140',fl:'30',pres:'Ngôi mông'}],
 ['2026-12-03', {efw:'1180',bpd:'70',hc:'258',ac:'238',fl:'51',pres:'Ngôi đầu'}, {efw:'900',bpd:'66',hc:'246',ac:'212',fl:'47',pres:'Ngôi ngang'}],
];
for (const [d,A,B] of scans) {
  await p.click('.quick [data-act=scanAdd]'); await p.fill('.sheet [name=date]', d);
  for (const [k,o] of [['a',A],['b',B]]) for (const [f,v] of Object.entries(o)) {
    if (f==='pres') await p.selectOption(`.sheet [name=${k}_pres]`, v); else await p.fill(`.sheet [name=${k}_${f}]`, v);
  }
  await p.click('.sheet button[type=submit]'); await p.waitForTimeout(150);
}
await p.click('[data-act=tab][data-id=twins]'); await p.waitForTimeout(200);
await p.screenshot({ path:'/tmp/g1.png', fullPage:true });
console.log('errors', errs);
await b.close();
