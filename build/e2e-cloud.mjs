import { chromium } from 'playwright';
const KEY='AIzaSyCOWPWHOb5ARLqmuTK8kRlIc3d1CiVVSkE';
const r = Math.random().toString(36).slice(2,8);
const A = `songthai.test.a.${r}@example.com`, B = `songthai.test.b.${r}@example.com`, PW='Test-123456';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
async function newPage(){ const p = await (await b.newContext({ viewport:{width:414,height:896} })).newPage(); p.on('dialog',d=>d.accept()); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); return p; }
const out = {};
try {
  const p = await newPage();
  await p.goto('http://localhost:8765/'); await p.waitForSelector('[data-form=signin]');
  await p.fill('[name=email]',A); await p.fill('[name=pw]',PW); await p.click('[data-act=signup]');
  await p.waitForSelector('[data-form=setup], .warn, h1:has-text("Có lỗi")',{timeout:20000});
  out.afterSignup = (await p.locator('h1').first().innerText());
  if (await p.locator('[data-form=setup]').count()) {
    await p.selectOption('[name=method]','edd'); await p.fill('[name=edd]','2027-05-01');
    await p.click('[data-form=setup] button[type=submit]');
    await p.waitForSelector('.ga, h1:has-text("Có lỗi")',{timeout:20000});
    out.afterSetup = await p.locator('h1').first().innerText();
    if (await p.locator('.ga').count()) {
      await p.click('.quick [data-act=weightAdd]'); await p.fill('.sheet [name=kg]','60'); await p.click('.sheet button[type=submit]');
      await p.waitForTimeout(1500);
      await p.click('[data-act=tab][data-id=more]'); await p.fill('[data-form=invite] [name=email]',B); await p.click('[data-form=invite] button');
      await p.waitForTimeout(2000);
      out.family = await p.locator('h2:has-text("Gia đình") + .card').innerText();
      // tải lại trang: dữ liệu còn từ máy chủ
      await p.reload(); await p.waitForSelector('.ga',{timeout:20000});
      await p.click('[data-act=tab][data-id=mom]'); out.weightAfterReload = await p.locator('.stat').first().innerText();
    }
  }
  out.errsA = p.errs;
  // B: chưa xác minh → không được đọc
  const q = await newPage();
  await q.goto('http://localhost:8765/'); await q.waitForSelector('[data-form=signin]');
  await q.fill('[name=email]',B); await q.fill('[name=pw]',PW); await q.click('[data-act=signup]');
  await q.waitForSelector('[data-form=setup], h1:has-text("Có lỗi"), h1:has-text("mời")',{timeout:20000});
  out.B = await q.locator('h1').first().innerText();
  out.errsB = q.errs;
  await p.screenshot({path:'/tmp/c1.png'});
} catch(e){ out.err = e.message; }
await b.close();
// dọn dẹp: xoá tài khoản thử qua REST
for (const em of [A,B]) {
  const s = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:em,password:PW,returnSecureToken:true})})).json();
  if (s.idToken) {
    if (em===A) { // xoá dữ liệu gia đình
      const base=`https://firestore.googleapis.com/v1/projects/theo-doi-thai-ky/databases/(default)/documents/families/${s.localId}`;
      const ents = await (await fetch(base+'/entries',{headers:{authorization:'Bearer '+s.idToken}})).json();
      for (const d of ents.documents||[]) await fetch('https://firestore.googleapis.com/v1/'+d.name,{method:'DELETE',headers:{authorization:'Bearer '+s.idToken}});
      out.delFam = (await fetch(base,{method:'DELETE',headers:{authorization:'Bearer '+s.idToken}})).status;
    }
    const d = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${KEY}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:s.idToken})});
    out['del_'+em.slice(15,16)] = d.status;
  } else out['signin_'+em.slice(15,16)] = s.error && s.error.message;
}
console.log(JSON.stringify(out,null,1));
