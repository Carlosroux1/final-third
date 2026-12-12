const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
let completed=0, cutOut=0;
for(let k=0;k<6;k++)for(const wing of [7,11]){
  const pair=[false,true].map(mirror=>{
    const s=E.init(k,mirror);
    const pass=E.passChoice(s,wing);
    if(!pass)return [];
    const a=E.kick(s,wing,pass.type).state;
    const receivers=a.a.filter(p=>E.canCross(a,p.id));
    assert.ok(receivers.length);
    return receivers.map(p=>{
      const r=E.kick(a,p.id,'cross');
      assert.equal(r.outcome,E.kick(a,p.id,'cross',null,null,true).outcome);
      if(r.outcome==='Pass completed'){
        assert.ok(r.frames.some(f=>f.ball.height>10));
        assert.equal(r.state.carrier,p.id);
        assert.equal(r.state.history.at(-1).type,'cross');
        completed++;
      } else if(r.outcome==='Intercepted')cutOut++;
      return [p.id,r.outcome];
    });
  });
  assert.deepEqual(...pair);
}
const middle=E.init(0);
assert.ok(!E.canCross(middle,9));
assert.throws(()=>E.kick(middle,9,'cross'),/Invalid crossing/);
assert.ok(completed && cutOut);
console.log({completed,cutOut});
