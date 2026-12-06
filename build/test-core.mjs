import * as C from '../docs/core.js';
import assert from 'node:assert';
assert.equal(C.eddFromLmp('2026-01-01'), '2026-10-08');
assert.equal(C.gaDays('2026-10-08','2026-01-01'), 0);
assert.equal(C.gaLabel(C.gaDays('2026-10-08','2026-06-01')), '21 tuần 4 ngày');
assert.equal(C.plannedBirthDate('2026-10-08'), '2026-09-17');
assert.equal(C.eddFromScan('2026-03-01', 12, 3), C.addDays('2026-03-01', 280-87));
assert.equal(C.discordance(2000, 1600), 20);
assert.equal(C.scanFlags({a:{efw:2000},b:{efw:1600}}).flags.length, 1);
assert.equal(C.scanFlags({a:{efw:2000,centile:'8'},b:{efw:1900,centile:''}}).flags.length, 1);
assert.equal(C.bpFlag(140,80).level,'high'); assert.equal(C.bpFlag(161,80).level,'severe'); assert.equal(C.bpFlag(120,80),null);
assert.equal(C.weightGainRef(55,160).min,17);
const s = C.buildSchedule('2026-10-08', {scan20:{date:'2026-05-25',time:'08:30'}, x1:{custom:true,title:'OGTT',date:'2026-06-20',type:'test'}, visit16:{hidden:true}}, '2026-06-01');
console.log(s.map(x=>[x.id,x.sortDate,x.status].join(' ')).join('\n'));
console.log(C.nextAppointment(s,'2026-06-01').id);
const ics = C.buildICS([{uid:'a',date:'2026-05-25',time:'08:30',title:'Siêu âm, tuần 20',location:'BV'}]);
console.log(ics);
const o={a:{b:1}}; C.applyPaths(o,{'a.c':2,'a.b':undefined,'x.y':3}); assert.deepEqual(o,{a:{c:2},x:{y:3}});
console.log('OK');
{
  const appts = { nipt: { done: true }, screen1: { skipped: true } };
  const s2 = C.buildSchedule('2027-05-01', appts, '2026-12-06');
  console.log(s2.filter(x=>['nipt','screen1','triple'].includes(x.id)).map(x=>x.id+' '+x.status).join(', '));
  console.log(!!C.skipHint('triple', appts), C.skipHint('scan20', appts));
}
