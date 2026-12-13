const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
let both=0,softOnly=0,strongOnly=0,dribbles=0;
for(let k=0;k<6;k++)for(const mirror of [false,true]){
 const s=E.init(k,mirror);E.tick(s,.35);
 const before=E.copy(s);
 if(E.dribble(s)){assert.ok(s.carryBoostUntil<s.clock);dribbles++}
 for(const p of before.a){
  if(p.id===before.carrier)continue;
  const soft=E.kick(before,p.id,'ground'),firm=E.kick(before,p.id,'strong');
  const x=soft.outcome==='Pass completed',y=firm.outcome==='Pass completed';
  if(x&&y){both++;assert.ok(firm.state.clock>soft.state.clock)}
  else if(x)softOnly++;else if(y)strongOnly++;
  if(y)assert.equal(E.passChoice(before,p.id,'strong').arrival.x,firm.state.ball.x);
 }
}
assert.ok(both>50&&softOnly>0&&strongOnly>0&&dribbles>0);
console.log({both,softOnly,strongOnly,dribbles});
