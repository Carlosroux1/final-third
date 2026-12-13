const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
let maxDepth=0,minGap=Infinity,kicks=0;
const counts={};
for(let k=0;k<6;k++)for(let r=0;r<9;r++){
  const pair=[E.init(k,false),E.init(k,true)];
  for(let i=0;i<5;i++){
    const results=pair.map(s=>{
      E.tick(s,.75);
      const options=E.options(s);
      const o=options[(r+i)%options.length];
      assert.ok(o);
      const result=E.kick(s,o.id,o.type);
      assert.equal(result.outcome,'Pass completed');
      const next=result.state;
      const xs=next.d.slice(0,-1).map(p=>p.x);
      const depth=(Math.max(...xs)-Math.min(...xs))/E.pitch.scale;
      assert.ok(depth<(next.pattern==='counter'?35:30),JSON.stringify({k,depth}));
      maxDepth=Math.max(maxDepth,depth);
      for(const a of next.a)for(const b of next.a)if(a!==b)
        minGap=Math.min(minGap,Math.hypot(a.x-b.x,a.y-b.y));
      counts[next.buildPhase]=(counts[next.buildPhase]||0)+1;
      kicks++;
      return next;
    });
    const [a,b]=results;
    assert.equal(a.carrier,b.carrier);
    assert.ok(Math.abs(a.ball.y+b.ball.y-370)<.001);
    assert.ok(Math.abs(a.ball.x-b.ball.x)<.001);
    assert.equal(E.score(a),E.score(b));
    assert.equal(E.kick(a,'goal').outcome,E.kick(b,'goal').outcome);
    pair.splice(0,2,...results);
  }
}
console.log({kicks,maxDepth,minGap,counts});
assert.ok(minGap>2*E.pitch.markerRadius);
assert.ok(counts.recycle&&counts.switch&&counts.progress);
