const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,P=E.pitch;
function setup(metres,lateral,keeper,pressure=false){
  const s=E.init(2),h=E.holder(s);
  h.x=P.right-metres*P.scale;h.y=185+lateral*P.scale;
  s.ball={x:h.x,y:h.y};
  for(const p of s.d){
    if(p.id===1){p.x=P.right-13;p.y=185+keeper}
    else {p.x=290;p.y=30}
  }
  if(pressure)Object.assign(s.d[0],{x:h.x-7,y:h.y});
  return s;
}
function sweep(depths,pressure=false){
  let goals=0,shots=0;
  for(const depth of depths)for(const y of [-6,-3,0,3,6])for(const keeper of [-10,-5,0,5,10]){
    const s=setup(depth,y,keeper,pressure);
    const r=E.kick(s,'goal');
    shots++;
    if(r.outcome==='Goal!')goals++;
  }
  return {goals,shots};
}
const close=sweep([8,11,14,16]),far=sweep([40,44,48,52]),pressed=sweep([8,11,14,16],true);
console.log({close,far,pressed});
assert.ok(close.goals>far.goals+40);
assert.ok(close.goals>pressed.goals+15);
assert.ok(E.quality(setup(12,0,0))>E.quality(setup(12,15,0)));
assert.ok(E.quality(setup(12,0,0))>E.quality(setup(12,0,0,true)));
assert.ok(E.quality(setup(12,0,10))>E.quality(setup(12,0,0)));
for(let i=0;i<6;i++){
  const s=E.init(i);
  assert.ok(E.options(s)[0].progress>0);
  const points=E.score(s);
  s.passes=40;
  assert.equal(E.score(s),points);
  const high=E.kick(s,9,E.passChoice(s,9).type).state;
  assert.ok(E.score(high)>points);
}
for(const terminal of ['Goal!', 'Saved'])for(let i=0;i<=100;i++){
  const state={terminal,bestChance:i/100,progress:100-i};
  const b=E.breakdown(state);
  assert.equal(b.total,Math.round((terminal==='Goal!'?60:0)+Math.min(25,Math.max(0,i/100-.12)*37)+Math.min(15,(100-i)/6)));
  assert.equal(b.finish+b.chance+b.buildup,b.total);
}
