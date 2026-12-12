const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,unit=E.pitch.scale;
let samples=0,open=0,two=0,forward=0;
for(let k=0;k<6;k++)for(const mirror of [false,true]){
  const start=E.init(k,mirror);
  const states=[start];
  for(const p of start.a){
    const o=E.passChoice(start,p.id);
    if(o)states.push(E.kick(start,p.id,o.type,null,null,true).state);
  }
  for(const s of states)for(const dt of [.75,.75,1]){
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
console.log({samples,open,forward,two});
// 0.16 had 672 total, 428 forward and 208 with multiple options.
assert.equal(samples,354);
assert.ok(open>672 && forward>428 && two>208);
