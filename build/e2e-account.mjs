import { chromium } from 'playwright';
const KEY='AIzaSyCOWPWHOb5ARLqmuTK8kRlIc3d1CiVVSkE';
const A=`songthai.test.c.${Math.random().toString(36).slice(2,8)}@example.com`, PW='Test-123456';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await (await b.newContext({ viewport:{width:414,height:896}, deviceScaleFactor:2 })).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
const out={};
try {
  await p.goto('http://localhost:8765/'); await p.waitForSelector('[data-form=signin]');
  await p.fill('[name=email]',A); await p.fill('[name=pw]',PW);
  await p.click('[data-act=togglePw]'); out.typeAfter = await p.getAttribute('[name=pw]','type');
  await p.locator('[data-form=signin]').screenshot({path:'/tmp/a1.png'});
  await p.click('[data-act=signup]'); await p.waitForSelector('[data-form=setup]',{timeout:20000});
  await p.selectOption('[name=method]','edd'); await p.fill('[name=edd]','2027-05-01'); await p.click('[data-form=setup] button[type=submit]');
  await p.waitForSelector('.ga',{timeout:20000});
  await p.click('[data-act=account]'); await p.waitForTimeout(500);
  await p.locator('h2:has-text("Tài khoản") + .card').screenshot({path:'/tmp/a2.png'});
  await p.click('h2:has-text("Tài khoản") + .card [data-act=signout]');
  await p.waitForSelector('[data-form=signin]',{timeout:10000}); out.signedOut = true;
} catch(e){ out.err=e.message; }
await b.close();
const s = await (await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${KEY}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:A,password:PW,returnSecureToken:true})})).json();
if (s.idToken) {
  const base=`https://firestore.googleapis.com/v1/projects/theo-doi-thai-ky/databases/(default)/documents/families/${s.localId}`;
  out.delFam=(await fetch(base,{method:'DELETE',headers:{authorization:'Bearer '+s.idToken}})).status;
  out.delUser=(await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${KEY}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:s.idToken})})).status;
}
console.log(JSON.stringify(out), errs);
