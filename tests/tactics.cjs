const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
const player=(s,id)=>s.a.find(a=>a.id===id);
for(const mirror of [false,true]){
  const s=E.init(1,mirror);
  E.tick(s,1); E.tick(s,1); E.tick(s,1);
  assert.ok(s.d.some(d=>[4,5].includes(d.id)&&d.homeX-d.x>13));
  const hold=E.init(1,mirror);
  Object.assign(player(hold,9),{x:450});
  Object.assign(hold.d.find(d=>d.id===8),{x:456,y:player(hold,9).y});
  const marks=E.defensiveAssignments(hold,E.holder(hold),[]);
  assert.equal(marks.find(m=>m.runner===9).id,8);
  for(const [k,id] of [[0,10],[1,9],[2,11],[3,11],[4,7],[5,7]]){
    const start=E.init(k,mirror);
    E.tick(start,.55);
    const next=E.kick(start,id,E.passChoice(start,id).type).state;
    E.tick(next,.8);
    const has=kind=>next.plans.some(p=>p.kind===kind);
    if(k===0)assert.ok(player(next,7).x>player(start,7).x);
    if(k===1)assert.ok(has('Attack vacated channel'));
    if(k===2)assert.ok(next.d.some(d=>Math.abs(d.facingY)>.3)&&has('Blind-side run'));
    if(k===3)assert.ok(has('Late arrival')&&start.plans.some(p=>p.kind==='Hold the edge'));
    if(k===4)assert.ok(player(next,2).x>player(next,7).x);
    if(k===5)assert.ok(has('Underlap')&&player(next,8).x>player(start,8).x);
  }
}
console.log('Six second phases and both defensive reads passed on both flanks');
