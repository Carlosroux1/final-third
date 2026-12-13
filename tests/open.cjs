const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,unit=E.pitch.scale;
function sample(times){
let samples=0,open=0,two=0,forward=0;
for(let k=0;k<6;k++)for(const mirror of [false,true]){
  const start=E.init(k,mirror);
  const states=[start];
  for(const p of start.a){
    const o=E.passChoice(start,p.id);
    if(o)states.push(E.kick(start,p.id,o.type,null,null,true).state);
  }
  for(const s of states)for(const dt of times){
    E.tick(s,dt);
    if(s.terminal)continue;
    samples++;
    const h=E.holder(s);
    let count=0;
    for(const p of s.a){
      const distance=Math.hypot(h.x-p.x,h.y-p.y)/unit;
      if(p===h||distance<4||distance>25||p.x<h.x-8*unit)continue;
      const r=E.kick(s,p.id,'ground',null,null,true);
      if(r.outcome!=='Pass completed')continue;
      const b=r.state.ball;
      if(r.state.d.some(d=>Math.hypot(b.x-d.x,b.y-d.y)<3*unit))continue;
      count++;
      if(b.x>h.x+unit)forward++;
    }
    open+=count;
    if(count>=2)two++;
  }
}
assert.ok(samples>=354,'retain at least historical sample coverage');
return {samples,open,forward,two};
}
const early=sample([.35,.35,.30]), sustained=sample([.75,.75,1]);
console.log({early,sustained});
// 0.20 baselines for the first second and longer holds.
assert.ok(early.open/early.samples>866/354 && early.forward/early.samples>602/354 && early.two/early.samples>240/354);
assert.ok(sustained.open/sustained.samples>820/354 && sustained.forward/sustained.samples>544/354 && sustained.two/sustained.samples>238/354);
