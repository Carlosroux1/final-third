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

// Compare a range of real wing deliveries without demanding that every cross succeeds.
// "Clear" is a release-time spacing proxy, not a full judgement of lane safety.
const counts={clear:{attempts:0,completed:0,intercepted:0},contested:{attempts:0,completed:0,intercepted:0},marked:{attempts:0,completed:0,intercepted:0}};
for(let k=0;k<6;k++)for(const variant of [false,true])for(const mirror of [false,true]){
 const start=E.init(k,mirror,variant),starts=[start];
 for(const wing of [7,11]){
  if(start.carrier===wing)continue;
  const p=E.passChoice(start,wing);
  if(p){const r=E.kick(start,wing,p.type,null,null,true);if(r.outcome==='Pass completed')starts.push(r.state)}
 }
 for(const base of starts)for(const delay of [0,.35,.7]){
  const s=E.copy(base);E.tick(s,delay);if(s.terminal)continue;
  const h=E.holder(s),room=p=>Math.min(...s.d.filter(d=>d.id!==1).map(d=>Math.hypot(d.x-p.x,d.y-p.y)))/E.pitch.scale;
  for(const p of s.a.filter(p=>E.canCross(s,p.id))){
   const group=room(h)>=5&&room(p)>=3?'clear':room(h)<3||room(p)<2?'marked':'contested';
   const r=E.kick(s,p.id,'cross',null,null,true),n=counts[group];
   n.attempts++;n.completed+=Number(r.outcome==='Pass completed');n.intercepted+=Number(r.outcome==='Intercepted');
  }
 }
}
const rate=n=>n.completed/n.attempts;
assert.ok(counts.clear.attempts>=100&&counts.marked.attempts>=20);
assert.ok(rate(counts.clear)>=.65);
assert.ok(rate(counts.clear)>rate(counts.marked)+.15);
assert.ok(counts.marked.intercepted/counts.marked.attempts>=.35);
console.log('Crossing release-space sweep (synthetic):',counts);
