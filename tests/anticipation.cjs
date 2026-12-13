const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
let changed=0,states=0,received=0,min=1,max=0;
for(let k=0;k<6;k++)for(const mirror of [false,true])for(const wait of [.35,.65,1]){
 const s=E.init(k,mirror);E.tick(s,wait);
 const frozen=E.copy(s);frozen.d.forEach(d=>{d.vx=d.vy=0});
 const before=JSON.stringify(s),moving=E.plan(s),staticPlan=E.plan(frozen);
 assert.equal(JSON.stringify(s),before,'planning must not mutate state');
 if(JSON.stringify(moving)!==JSON.stringify(staticPlan))changed++;
 states++;
 for(const o of E.options(s).slice(0,2)){
  const r=E.kick(s,o.id,o.type);
  if(r.outcome!=='Pass completed')continue;
  const last=r.frames.at(-2).a.find(p=>p.id===o.id),p=E.holder(r.state);
  const speed=Math.hypot(last.vx||0,last.vy||0);
  if(speed<.001)continue;
  const ratio=Math.hypot(p.vx||0,p.vy||0)/speed;
  const room=Math.min(...r.state.d.filter(d=>d.id!==1).map(d=>Math.hypot(d.x-p.x,d.y-p.y)));
  const expected=['through','lobThrough'].includes(o.type)?.88:.52+Math.min(1,Math.max(0,(room-12)/38))*.12;
  assert.ok(Math.abs(ratio-expected)<1e-8);
  if(!['through','lobThrough'].includes(o.type)){min=Math.min(min,ratio);max=Math.max(max,ratio);received++}
 }
}
assert.ok(changed>0,'defender momentum must sometimes change the chosen route');
assert.ok(received>0&&max>min,'uncontested receptions retain more momentum');
console.log({states,forecastChangedPlans:changed,received,min,max});