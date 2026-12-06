import { chromium } from 'playwright';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = await browser.newContext({ viewport: { width: 414, height: 896 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'vi-VN' });
const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type()==='error' && errs.push(m.text()));
page.on('dialog', d => d.accept());
await page.goto('http://localhost:8765/');
await page.waitForSelector('[data-form=setup]');
await page.screenshot({ path: '/tmp/s0-setup.png' });
await page.fill('[name=motherName]', 'Mẹ Giang');
await page.fill('[name=babyA]', 'Bông'); await page.fill('[name=babyB]', 'Bi');
// siêu âm ngày 2026-10-20 ở 12+3 → hôm nay 06/12 ~ 19 tuần
await page.fill('[name=scanDate]', '2026-10-20'); await page.fill('[name=scanW]', '12'); await page.fill('[name=scanD]', '3');
await page.click('[data-form=setup] button[type=submit]');
await page.waitForSelector('.ga');
await page.screenshot({ path: '/tmp/s1-today.png', fullPage: true });
// thêm thuốc
await page.click('[data-act=medEdit]'); await page.fill('.sheet [name=name]', 'Sắt'); await page.fill('.sheet [name=dose]', '1 viên sau ăn sáng'); await page.click('.sheet button[type=submit]');
await page.waitForSelector('[data-change=medtick]'); await page.check('[data-change=medtick]');
// cân nặng
await page.click('.quick [data-act=weightAdd]'); await page.fill('.sheet [name=kg]', '58.5'); await page.click('.sheet button[type=submit]');
// huyết áp cao → modal khẩn cấp
await page.click('.quick [data-act=bpAdd]'); await page.fill('.sheet [name=sys]', '145'); await page.fill('.sheet [name=dia]', '85'); await page.click('.sheet button[type=submit]');
await page.waitForTimeout(200); await page.screenshot({ path: '/tmp/s2-urgent.png' });
await page.click('.sheet button[type=submit]');
// siêu âm 2 lần
for (const [d,a,b] of [['2026-11-20','250','240'],['2026-12-05','330','260']]) {
  await page.click('.quick [data-act=scanAdd]'); await page.fill('.sheet [name=date]', d);
  await page.fill('.sheet [name=a_efw]', a); await page.fill('.sheet [name=b_efw]', b); await page.selectOption('.sheet [name=a_pres]', 'Ngôi đầu');
  await page.click('.sheet button[type=submit]'); await page.waitForTimeout(100);
}
await page.click('[data-act=tab][data-id=twins]'); await page.waitForTimeout(100);
await page.screenshot({ path: '/tmp/s3-twins.png', fullPage: true });
await page.click('[data-act=tab][data-id=sched]'); await page.waitForTimeout(100);
await page.click('[data-act=toggle][data-id=scan20]'); await page.click('[data-act=apptEdit][data-id=scan20]');
await page.fill('.sheet [name=date]', '2026-12-10'); await page.fill('.sheet [name=time]', '08:30'); await page.click('.sheet button[type=submit]');
await page.waitForTimeout(100);
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=ics][data-id=scan20]')]);
await dl.saveAs('/tmp/test.ics');
await page.screenshot({ path: '/tmp/s4-sched.png', fullPage: true });
await page.click('[data-act=tab][data-id=mom]'); await page.waitForTimeout(100);
await page.click('[data-act=symAdd]'); await page.click('.sheet .pill >> text=Buồn nôn'); await page.click('.sheet .pill.emo >> nth=3'); await page.click('.sheet button[type=submit]');
await page.waitForTimeout(100);
await page.screenshot({ path: '/tmp/s5-mom.png', fullPage: true });
await page.click('[data-act=tab][data-id=more]'); await page.waitForTimeout(100);
await page.screenshot({ path: '/tmp/s6-more.png', fullPage: true });
await page.click('[data-act=tab][data-id=today]'); await page.waitForTimeout(100);
await page.screenshot({ path: '/tmp/s7-today2.png', fullPage: true });
console.log('errors:', errs);
await browser.close();
