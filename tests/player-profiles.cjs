const assert=require('node:assert/strict');require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,A=FTPlayers;
for(let k=0;k<6;k++)for(const mirror of [false,true]){
 const s=E.init(k,mirror);
 assert.ok([...s.a,...s.d].every(p=>p.role&&Number.isFinite(A.value(p,'pace'))));
 const winger=s.a.find(p=>p.id===7),cb=s.a.find(p=>p.id===4);
 assert.ok(A.value(winger,'pace')>A.value(cb,'pace'));
 assert.ok(A.value(winger,'crossing')>A.value(cb,'crossing'));
 assert.equal(winger.role,winger.homeY<185?'LW':'RW');
}
const s=E.init(0),h=E.holder(s);h.x=500;h.y=185;h.role='ST';const q=E.shotPlan(s,null,'driven').q;h.role='CB';assert.ok(E.shotPlan(s,null,'driven').q<q);
