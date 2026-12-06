import { chromium } from 'playwright';
const KEY='AIzaSyCOWPWHOb5ARLqmuTK8kRlIc3d1CiVVSkE';
const r=Math.random().toString(36).slice(2,8);
const A=`songthai.test.a.${r}@example.com`, B=`songthai.test.b.${r}@example.com`, PW='Test-123456';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ctx = async()=>{ const c=await b.newContext({ viewport:{width:414,height:896}, deviceScaleFactor:2, permissions:['clipboard-read','clipboard-write'] }); const p=await c.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message)); p.on('dialog',d=>d.accept()); return p; };
const out={};
try {
  const p=await ctx();
  await p.goto('http://localhost:8765/'); await p.waitForSelector('[data-form=signin]');
  await p.fill('[name=email]',A); await p.fill('[name=pw]',PW); await p.click('[data-act=signup]');
  await p.waitForSelector('[data-form=setup]',{timeout:20000});
  await p.selectOption('[name=method]','edd'); await p.fill('[name=edd]','2027-05-01'); await p.click('[data-form=setup] button[type=submit]');
  await p.waitForSelector('.ga',{timeout:20000});
  await p.click('[data-act=tab][data-id=more]'); await p.fill('[data-form=invite] [name=email]',B.toUpperCase()); await p.click('[data-form=invite] button');
  await p.waitForTimeout(3000); await p.screenshot({path:'/tmp/i0.png',fullPage:true}); out.html=(await p.locator('h2:has-text("Gia đình") + .card').innerHTML()).slice(0,400); await p.waitForSelector('.msgbox',{timeout:5000}); out.msg = await p.inputValue('.msgbox');
  await p.locator('.sheet').screenshot({path:'/tmp/i1.png'});
  const link = out.msg.match(/https?:\S+/)[0];
  const q=await ctx();
  await q.goto(link); await q.waitForSelector('[data-form=signin]'); out.prefill = await q.inputValue('[name=email]');
  await q.fill('[name=pw]',PW); await q.click('[data-act=signup]');
  await q.waitForSelector('h1:has-text("Tham gia")',{timeout:20000});
  await q.screenshot({path:'/tmp/i2.png'});
  await q.click('[data-act=recheck]'); await q.waitForTimeout(1500); out.toast = await q.locator('#toast').innerText();
  out.errs=[...p.errs,...q.errs];
} catch(e){ out.err=e.message; try{ out.toastNow = await (await b.contexts()[0].pages()[0]).locator('#toast').innerText(); }catch{} }
await b.close();
for (const em of [A,B]) {
  const s = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:em,password:PW,returnSecureToken:true})})).json();
  if (!s.idToken) continue;
  if (em===A) out.delFam=(await fetch(`https://firestore.googleapis.com/v1/projects/theo-doi-thai-ky/databases/(default)/documents/families/${s.localId}`,{method:'DELETE',headers:{authorization:'Bearer '+s.idToken}})).status;
  out['del'+em[16]]=(await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${KEY}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:s.idToken})})).status;
}
console.log(JSON.stringify(out,null,1));
