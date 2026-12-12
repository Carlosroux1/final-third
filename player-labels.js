/* Collision-aware upright role labels in the rotated pitch's world coordinates. */
(function(g){
 function arrange(players,view,r,priority=[]){
  const placed=[],out=[];
  const order=players.slice().sort((a,b)=>{const rank=p=>{const i=priority.indexOf(p.key);return i<0?priority.length:i};return rank(a)-rank(b)||Number(a.opponent)-Number(b.opponent)||a.id-b.id});
  const edge=r+5, gap=2;
  for(const p of order){
   const role=p.role||'',halfX=5,halfY=Math.max(8,role.length*2.45+2);
   if(!role)continue;
   const spots=[[-edge-3,0],[edge+3,0],[0,edge+halfY],[0,-edge-halfY],[-edge-3,edge+halfY],[-edge-3,-edge-halfY],[edge+3,edge+halfY],[edge+3,-edge-halfY]];
   for(const [dx,dy] of spots){
    const x=p.x+dx,y=p.y+dy;
    const b={x,y,halfX,halfY,key:p.key,role};
    if(x-halfX<view.x+gap||x+halfX>view.x+view.width-gap||y-halfY<view.y+gap||y+halfY>view.y+view.height-gap)continue;
    if(players.some(q=>Math.hypot(Math.max(0,Math.abs(q.x-x)-halfX),Math.max(0,Math.abs(q.y-y)-halfY))<r+gap))continue;
    if(placed.some(q=>Math.abs(q.x-x)<q.halfX+halfX+gap&&Math.abs(q.y-y)<q.halfY+halfY+gap))continue;
    placed.push(b);out.push(b);break;
   }
  }
  return out;
 }
 g.FTLabels={arrange};
})(globalThis);
