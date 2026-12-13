const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
let opening=0,reception=0,min=Infinity;
function options(s){
  assert.equal(s.terminal,null);
  const choices=E.options(s,'ground',Infinity).filter(o=>o.room>=2*E.pitch.scale);
  const distinct=new Set(choices.map(o=>o.id));
  assert.ok(distinct.size>=2);
  assert.ok(choices.some(o=>Math.sign(o.arrival.y-185)!==Math.sign(s.ball.y-185)));
  min=Math.min(min,distinct.size);
  return choices;
}
for(let k=0;k<6;k++)for(const variant of [false,true])for(const mirror of [false,true]){
  const s=E.init(k,mirror,variant);
  for(const dt of [.35,.35,.30,.50]){
    E.tick(s,dt);
    const slots=Object.values(s.support?.slots||{});
    for(let i=0;i<slots.length;i++)for(let j=i+1;j<slots.length;j++)
      assert.ok(Math.hypot(slots[i].x-slots[j].x,slots[i].y-slots[j].y)>=25);
    options(s);opening++;
  }
  const start=E.init(k,mirror,variant);
  E.tick(start,.35);
  for(const o of options(start).slice(0,2)){
    const r=E.kick(start,o.id,o.type);
    assert.equal(r.outcome,'Pass completed');
    for(const delay of [.35,.65,1]){
      const q=E.copy(r.state);E.tick(q,delay);options(q);reception++;
    }
  }
}
assert.equal(opening,96);assert.equal(reception,144);
console.log({opening,reception,min,detail:'Open passing lanes, weak-side alternatives and distinct support spaces. Not a goal-completion or human success-rate test.'});
