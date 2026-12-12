const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,P=E.pitch,S=FTShotPhysics;
function setup(m,k){
 const s=E.init(2),h=E.holder(s);h.x=P.right-m*P.scale;h.y=P.cy;s.ball={x:h.x,y:h.y};
 for(const d of s.d){d.x=d.id===1?P.right-k*P.scale:290;d.y=d.id===1?P.cy:30}return s;
}
const s=setup(14,9),p=S.types.map(t=>E.shotPlan(s,null,t));
assert.ok(p[0].duration<p[1].duration&&p[1].duration<p[2].duration);
assert.ok(S.position(p[2],p[2].duration/2).height>S.position(p[0],p[0].duration/2).height);
assert.ok(Math.abs(p[1].bend)>0&&p[0].bend===0);
for(const plan of p){
 const end=S.position(plan,plan.duration);
 assert.ok(Math.abs(end.x-plan.end.x)<1e-6&&Math.abs(end.y-plan.end.y)<1e-6);
 assert.ok(Math.abs(end.height/P.scale-plan.endHeight)<1e-6);
}
for(const type of S.types){
 const r=E.kick(s,'goal',type);assert.equal(r.state.history.at(-1).type,type);
 assert.equal(r.state.gradeEvents.at(-1).type,type);
 assert.ok(r.frames.some(f=>f.ball.height>0));
}
const rush=setup(15,2.5),keeper=rush.d.find(d=>d.id===1),start=keeper.x;
E.tick(rush,.9);assert.ok(keeper.x<start-4&&rush.keeperRush);
const far=setup(30,2.5),k=far.d.find(d=>d.id===1);E.tick(far,.9);assert.ok(!far.keeperRush&&k.x>P.right-35);
console.log('Distinct shot paths, gravity endpoints, recorded shot choices, and keeper rush conditions passed.');
