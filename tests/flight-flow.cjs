const assert=require('node:assert/strict');require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
for(let k=0;k<6;k++)for(const mirror of [false,true]){
 const s=E.init(k,mirror);E.tick(s,.55);
 const choice=E.options(s)[0],r=E.kick(s,choice.id,choice.type);
 assert.equal(r.outcome,'Pass completed');
 const flying=r.frames.filter(f=>f.arrival);
 assert.ok(flying.length>2);
 const first=flying[0],last=flying.at(-1);
 assert.ok(first.arrival.plans.every(p=>p.id!==choice.id));
 assert.ok(last.movementTargets.some(p=>p.id===choice.id&&p.kind==='Receive pass'));
 const changed=last.a.filter(p=>p.id!==choice.id&&p.id!==s.carrier&&Math.hypot(p.x-s.a.find(q=>q.id===p.id).x,p.y-s.a.find(q=>q.id===p.id).y)>3);
 assert.ok(changed.length>=3);
 assert.ok(last.movementTargets.some(p=>p.primary&&p.id!==choice.id));
}
console.log('12 mirrored opening passes: next receiver plans, moving teammates and receiver path during flight.');