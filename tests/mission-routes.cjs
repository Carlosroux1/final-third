const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,G=FTGrading;
// Actual engine actions. Each step: [simulated seconds, receiver or goal, delivery].
const routes=[
[[[0,7,"lobThrough"],[0,"goal","driven"]],[[0,9,"through"],[0,"goal","driven"]]],
[[[0,9,"ground"],[0,7,"through"],[0,"goal","driven"]],[[0,9,"strong"],[0,11,"lobThrough"],[0,"goal","driven"]]],
[[[0,9,"loft"],[0,"goal","driven"]],[[0.65,9,"cross"],[0.35,8,"through"],[0,"goal","driven"]]],
[[[0,10,"cross"],[0,9,"ground"],[0,"goal","driven"]],[[0.35,9,"through"],[0,7,"lobThrough"],[0,"goal","driven"]]],
[[[0,7,"lobThrough"],[0.85,2,"lobThrough"],[0.35,6,"ground"],[0,"goal","chip"]],[[0,7,"lobThrough"],[0.85,2,"lobThrough"],[0.35,10,"through"],[0,"goal","driven"]]],
[[[0,7,"lobThrough"],[0.35,6,"lobThrough"],[0,"goal","driven"]],[[0,7,"lobThrough"],[0.35,8,"ground"],[0,"goal","driven"]]]
];
let count=0;
for(let k=0;k<routes.length;k++){
  assert.equal(new Set(routes[k].map(r=>r.filter(a=>a[1]!=='goal').map(a=>a[1]).join('-'))).size,2);
  for(const mirror of [false,true])for(const route of routes[k]){
    let s=E.init(k,mirror);
    for(const [wait,id,type] of route){
      E.tick(s,wait);
      assert.equal(s.terminal,null,JSON.stringify({k,mirror,route,wait}));
      const r=E.kick(s,id,type);s=r.state;
      assert.equal(r.outcome,id==='goal'?'Goal!':'Pass completed',JSON.stringify({k,mirror,route,id}));
    }
    assert.equal(G.objective(s).done,true,JSON.stringify({k,mirror,route}));
    assert.equal(E.breakdown(s).execution,40);
    if(k===1)assert.ok(s.gradeEvents.some(e=>e.from===9&&e.to!=='goal'));
    if(k===3)assert.ok(s.gradeEvents.some(e=>e.from===3&&Math.abs(e.end.y-185)<=12*5.4&&e.progress<=1.5));
    count++;
  }
}
assert.equal(count,24);
console.log('24 actual engine routes: goal and objective verified, six scenarios on both flanks');

// Opening opportunity windows: don't require the same pass to remain viable.
let windows=0;
for(let k=0;k<6;k++)for(const mirror of [false,true])for(const delay of [.35,.65,1]){
  const s=E.init(k,mirror);E.tick(s,delay);
  assert.equal(s.terminal,null,JSON.stringify({k,mirror,delay}));
  const viable=E.options(s).filter(o=>o.room>=2*E.pitch.scale);
  assert.ok(new Set(viable.map(o=>o.id)).size>=2,JSON.stringify({k,mirror,delay,viable}));
  windows++;
}
assert.equal(windows,36);
console.log('36 opening windows retain at least two viable receivers');
