const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,P=E.pitch;
let checks=0,depth=0,earliest=Infinity,minGap=Infinity;
const phases=new Set();
assert.equal(E.formations.length,6);
for(let k=0;k<6;k++)for(const mirror of [false,true]){
  const s=E.init(k,mirror),h=E.holder(s);
  assert.ok(h.x>=P.right-P.width/3);
  const gap=Math.min(...s.d.map(d=>Math.hypot(d.x-h.x,d.y-h.y)))/P.scale;
  minGap=Math.min(gap,minGap);
  assert.ok(gap>4);
  assert.ok(s.context&&s.instruction);
  const opening=s.plans;
  for(let j=0;j<120&&!s.terminal;j++){
    const xs=s.d.slice(0,-1).map(d=>d.x);
    const currentDepth=(Math.max(...xs)-Math.min(...xs))/P.scale;
    // Recovering transition intentionally starts stretched; settled blocks must stay compact.
    assert.ok(currentDepth<(s.pattern==='counter'?35:30));
    depth=Math.max(depth,currentDepth);
    if(j%10===0){
      for(const mode of ['ground','through']){
        const opts=E.options(s,mode);
        if(!j)assert.ok(opts.length>=2);
        for(const o of opts){
          const r=E.kick(s,o.id,o.type);
          assert.equal(r.outcome,'Pass completed');
          assert.deepEqual(r.state.ball,o.arrival);
          assert.ok(r.frames.slice(0,-1).every(f=>f.speed===1));
          checks++;
        }
      }
    }
    E.tick(s,.1);
    if(j===9){
      assert.ok(s.dribbleDistance>0);
      assert.notDeepEqual(s.plans,opening);
      assert.ok(s.marks.length);
      for(const p of s.a){
        const o=E.passChoice(s,p.id);
        if(!o)continue;
        const next=E.kick(s,o.id,o.type).state;
        phases.add(next.buildPhase);
        assert.notDeepEqual(next.plans,s.plans);
        assert.ok(next.plans.every(r=>r.id!==p.id));
        E.tick(next,.6);
        assert.ok(next.marks.length);
      }
    }
    if(s.terminal)earliest=Math.min(earliest,(j+1)/10);
  }
  assert.equal(s.terminal,'Tackled');
}
assert.equal(phases.size,3);
assert.ok(earliest>=4);
const free=E.init(0),h=E.holder(free);
for(const d of free.d){d.x=55;d.y=25}
E.updatePressure(free);
assert.equal(free.speed,1);
E.tick(free,1);
assert.ok(free.dribbleDistance>15);
let previous=1;
for(const gap of [26,18,10,6]){
  Object.assign(free.d[0],{x:h.x+gap,y:h.y,vx:0,vy:0});
  h.vx=h.vy=0;
  E.updatePressure(free);
  assert.ok(free.speed<previous);
  previous=free.speed;
}
console.log({checks,depth,earliest,minGap,phases});
