/* Concept: Desiree. Fictional role-based ratings, not real footballer data. */
(function(g){
 const fields=['pace','passing','crossing','finishing','interceptions','handling'];
 const data={GK:[58,70,40,25,55,87],CB:[68,74,45,45,88,35],FB:[85,76,88,58,77,35],DM:[72,88,65,64,85,35],CM:[78,89,73,71,75,35],AM:[83,90,79,82,60,35],W:[91,80,90,80,55,35],ST:[85,74,57,92,53,35]};
 function role(p,opponent=false,shape=null){
  const flank=p.homeY<185?'L':'R';
  if(p.id===1)return 'GK';
  if(opponent&&shape){
   const row=Math.round((shape.line-p.homeX)/shape.gap);
   if(row===0)return Math.abs(p.homeY-185)>=75?flank+'B':'CB';
   if(row===shape.rows.length-1)return Math.abs(p.homeY-185)>50?flank+'W':'ST';
   return row===1?'DM':'CM';
  }
  return ({2:flank+'B',3:flank+'B',4:'CB',5:'CB',6:'DM',8:'CM',10:'AM',7:flank+'W',11:flank+'W',9:'ST'})[p.id]||'CM';
 }
 function values(p){const role=p.role||'CM';return data[/^[LR]B$/.test(role)?'FB':/^[LR]W$/.test(role)?'W':role]||data.CM}
 const value=(p,k)=>values(p)[fields.indexOf(k)]??80;
 const stats=p=>Object.fromEntries(fields.map((k,i)=>[k,values(p)[i]]));
 const factor=(p,k,w=.001)=>1+(value(p,k)-80)*w;
 g.FTPlayers={role,stats,value,factor};
})(globalThis);
