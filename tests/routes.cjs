const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
// Search legal touchscreen actions for distinct first receivers and finishes within 25 m.
function routes(k,mirror){
  const start=E.init(k,mirror),found=[];
  E.tick(start,.65);
  for(const p of start.a){
    if(p.id===start.carrier)continue;
    outer:for(const mode of ['ground','through']){
      const o=E.passChoice(start,p.id,mode);
      if(!o)continue;
      const first=E.kick(start,p.id,o.type,null,null,true).state;
      E.tick(first,.65);
      for(const q of first.a){
        if(q.id===first.carrier||q.x<445)continue;
        for(const type of ['ground','through']){
          const next=E.passChoice(first,q.id,type);
          if(!next)continue;
          const end=E.kick(first,q.id,next.type,null,null,true).state;
          E.tick(end,.65);
          const h=E.holder(end);
          if(Math.hypot(583.5-h.x,185-h.y)>135||end.terminal)continue;
          if(E.kick(end,'goal',undefined,null,null,true).outcome==='Goal!'){
            found.push([p.id,o.type,q.id,next.type]);break outer;
          }
        }
      }
    }
  }
  return found;
}
for(let k=0;k<6;k++){
  const normal=routes(k,false),reverse=routes(k,true);
  console.log(k,normal.length,reverse.length,normal.slice(0,2));
  {assert.ok(normal.length>=2);assert.deepEqual(reverse,normal)}
}
