const assert=require('node:assert/strict');
require('../pitch'); require('../club-tactics'); require('../possession');
const E=FTPossession;
const summary={};
for(const type of ['through','lobThrough']){
  let delivered=0, behind=0, lead=0, aligned=0, moving=0;
  for(let k=0;k<6;k++)for(const mirror of [false,true]){
    for(const wait of [.35,.65,1,1.6]){
      const s=E.init(k,mirror);
      E.tick(s,Math.min(wait,1));
      if(wait>1) E.tick(s,wait-1);
      const line=Math.max(...s.d.filter(d=>d.id!==1).map(d=>d.x));
      for(const p of s.a){
        const pace=Math.hypot(p.vx||0,p.vy||0);
        if(p.id===s.carrier||pace<14||p.vx<3||p.x<s.ball.x-5)continue;
        moving++;
        const r=E.kick(s,p.id,type);
        if(r.outcome!=='Pass completed')continue;
        delivered++;
        const end=r.state.ball;
        const dx=end.x-p.x,dy=end.y-p.y;
        const length=Math.hypot(dx,dy);
        if((dx*p.vx+dy*p.vy)/(pace*length)>.94)aligned++;
        if(p.x<=line && end.x>line)behind++;
        lead+=length/E.pitch.scale;
      }
    }
  }
  summary[type]={moving,delivered,aligned,behind,metres: +(lead/delivered).toFixed(2)};
}
console.log(summary);
// Alignment means a reception within 20 degrees of the runner's heading.
// Compare to 0.21 on the same release times and both flanks.
for(const [type,baseline] of [['through',22],['lobThrough',36]]){
  const r=summary[type];
  assert.ok(r.moving>=106); // faster movement can increase the eligible sample
  assert.ok(r.aligned>=r.delivered*.95 && r.behind/r.moving>baseline/106);
  assert.ok(r.metres>(type==='through'?6:9));
  for(const sign of [-1,1]){
    const s=E.init(0,sign===-1), p=s.a.find(a=>a.id===9);
    Object.assign(p,{x:470,y:185,vx:24,vy:sign*28});
    for(const d of s.d) Object.assign(d,{x:d.id===1?570:478,y:sign===1?35:335});
    // Contradictory old run plans must not reverse a player already sprinting.
    s.plans=[{id:9,x:475,y:185-sign*50}];
    const r=E.kick(s,9,type);
    assert.equal(r.outcome,'Pass completed');
    assert.ok(r.state.ball.x>478 && (r.state.ball.y-p.y)*sign>8);
    assert.ok(E.holder(r.state).vy*sign>5);
    assert.deepEqual(E.passChoice(s,9,type).arrival,r.state.ball);
    p.x=490;
    assert.equal(E.kick(s,9,type).outcome,'Offside');
  }
}
