import { chromium } from 'playwright';
const PORT = process.env.PORT || 8766;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true })).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
await p.goto(`http://localhost:${PORT}/`); await p.waitForSelector('[data-form=setup]');
await p.selectOption('[name=method]','edd'); await p.fill('[name=edd]','2027-03-01'); await p.click('[data-form=setup] button[type=submit]');
await p.waitForSelector('.ga');
const r = {};
for (const act of ['weightAdd','bpAdd','symAdd','scanAdd']) {
  await p.tap(`.quick [data-act=${act}]`); await p.waitForSelector('.sheet');
  await p.tap('.sheet [data-act=closeModal]'); await p.waitForTimeout(150);
  r[act+'_close'] = await p.locator('.sheet').count() === 0;
}
// chạm vào vùng tối bên ngoài
await p.tap('.quick [data-act=weightAdd]'); await p.waitForSelector('.sheet'); await p.mouse.click(195, 80); await p.waitForTimeout(150);
r.outside = await p.locator('.sheet').count() === 0;
// chạm vào nền sheet không đóng
await p.tap('.quick [data-act=weightAdd]'); await p.waitForSelector('.sheet'); await p.tap('.sheet h2'); await p.waitForTimeout(150);
r.insideStays = await p.locator('.sheet').count() === 1;
// lưu rồi xoá bằng nút Xoá trong sheet
await p.fill('.sheet [name=kg]','60'); await p.tap('.sheet button[type=submit]'); await p.waitForTimeout(150);
await p.tap('.quick [data-act=scanAdd]'); await p.fill('.sheet [name=a_efw]','300'); await p.tap('.sheet button[type=submit]'); await p.waitForTimeout(150);
await p.tap('[data-act=tab][data-id=twins]'); await p.tap('.card[data-act=scanEdit]'); await p.waitForSelector('.sheet');
await p.tap('.sheet [data-act=modalDelete]'); await p.waitForTimeout(200);
r.deleted = await p.locator('.card[data-act=scanEdit]').count() === 0;
console.log(JSON.stringify(r), errs); await b.close();
