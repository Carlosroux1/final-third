const assert=require('node:assert/strict');require('../pitch');require('../club-tactics');require('../possession');require('../player-labels');
const E=FTPossession,P=E.pitch,L=FTLabels;
let count=0,min=21;
function check(s){
 const all=[...s.a.map(p=>({...p,key:'a'+p.id,opponent:false})),...s.d.map(p=>({...p,key:'d'+p.id,opponent:true}))];
 const boxes=L.arrange(all,P.view,P.markerRadius,['a'+s.carrier]);
 assert.ok(boxes.length>0);
 for(const b of boxes){
  assert.ok(b.x-b.halfX>=P.view.x&&b.x+b.halfX<=P.view.x+P.view.width);
  assert.ok(b.y-b.halfY>=P.view.y&&b.y+b.halfY<=P.view.y+P.view.height);
  assert.ok(all.every(p=>Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.halfX),Math.max(0,Math.abs(p.y-b.y)-b.halfY))>=P.markerRadius+2));
  assert.ok(boxes.every(q=>q===b||Math.abs(q.x-b.x)>=q.halfX+b.halfX+2||Math.abs(q.y-b.y)>=q.halfY+b.halfY+2));
 }
 min=Math.min(min,boxes.length);count++;
}
for(let k=0;k<6;k++)for(const mirror of [false,true]){
 const s=E.init(k,mirror);check(s);E.tick(s,.55);check(s);
 const o=E.options(s)[0],r=E.kick(s,o.id,o.type);r.frames.forEach(check);check(r.state);
}
console.log({states:count,minimumVisibleRoles:min});
