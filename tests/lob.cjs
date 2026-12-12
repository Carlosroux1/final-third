const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
let attempts=0, completed=0, splits=0;
for(let k=0;k<6;k++){
  const pair=[false,true].map(mirror=>{
    const s=E.init(k,mirror);
    for(const p of s.a)
      assert.ok(s.d.every(d=>Math.hypot(d.x-p.x,d.y-p.y)>2*E.pitch.markerRadius));
    const outcomes=[];
    for(const p of s.a){
      if(p===E.holder(s)||p.x<=s.ball.x)continue;
      const r=E.kick(s,p.id,'lobThrough');
      const preview=E.passChoice(s,p.id,'lobThrough');
      assert.equal(!!preview,r.outcome==='Pass completed');
      attempts++;
      if(preview){
        completed++;
        assert.deepEqual(preview.arrival,r.state.ball);
        assert.ok(r.frames.some(f=>f.ball.height>8));
        assert.ok(r.state.ball.x>p.x);
        if(!E.passChoice(s,p.id,'through'))splits++;
      }
      outcomes.push([p.id,r.outcome]);
    }
    assert.ok(outcomes.some(o=>o[1]==='Pass completed'));
    return outcomes;
  });
  assert.deepEqual(...pair);
}
const off=E.init(0);
off.a.find(p=>p.id===9).x=560;
assert.equal(E.kick(off,9,'lobThrough').outcome,'Offside');
console.log({attempts,completed,splits});
assert.ok(splits>0 && completed<attempts);
