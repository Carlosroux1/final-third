(function(g){
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function pos(p,t,att){const f=clamp(t/4,0,1);return [p[0]+(p[att?3:2]||0)*f,p[1]+(p[att?4:3]||0)*f]}
function carrier(s){return s.a.find(p=>p[2]===s.carrier)}
function point(s,id,t){if(id==='goal')return [588,s.mirror?207:163];const p=s.a.find(q=>q[2]===id);return p?pos(p,t,true):null}
function ideal(s,id,t,style){return clamp(Math.round(25+dist(pos(carrier(s),t,true),point(s,id,t+(style==='through'?.8:.35)))*.22+(style==='loft'?7:0)),30,95)}
function resolve(s,id,style,power,t){const start=pos(carrier(s),t,true);if(id==null||t>=5)return {outcome:'Time expired',points:0,read:0,timing:0,execution:0,start,end:start,duration:.15,ideal:0,style,success:false};
const shot=id==='goal';if(shot)style='shot';const target=point(s,id,t);if(!target||id===s.carrier)throw Error('Invalid target');
const offside=!shot&&target[0]>300&&target[0]>start[0]+2&&target[0]>s.d.map(p=>pos(p,t,false)[0]).sort((a,b)=>b-a)[1]+1;
const wanted=ideal(s,id,t,style),error=power-wanted,correct=point(s,id,t+(style==='through'?.8:.35)),length=Math.max(1,dist(start,correct)),end=[clamp(correct[0]+(correct[0]-start[0])/length*error*1.7,0,599),clamp(correct[1]+(correct[1]-start[1])/length*error*1.7,0,370)],duration=clamp(length/(170+power*3),.25,1.6);
let hit=null;if(!offside)for(let k=2;k<=36;k++){const f=k/36,b=[start[0]+(end[0]-start[0])*f,start[1]+(end[1]-start[1])*f];if(style==='loft'&&Math.sin(Math.PI*f)*55>18)continue;for(let j=0;j<s.d.length;j++){const q=pos(s.d[j],t+f*duration,false),keeper=j===s.d.length-1;const chase=Math.min(keeper?8:7,f*duration*8);if(dist(q,b)<(keeper?10:8)+chase){hit={point:b,f,j};break}}if(hit)break}
const missed=Math.abs(error)>23||(shot&&(end[0]<577||end[1]<145||end[1]>225));const outcome=offside?'Offside':hit?(shot&&hit.j===s.d.length-1?'Saved':'Intercepted'):missed?(shot?'Shot missed':'Pass misplaced'):shot?'Goal!':'Pass completed';
const read=Math.round((s.values[id]||0)*(id===s.target&&style!==s.style?.83:1)),gap=Math.max(s.w[0]-t,t-s.w[1],0),timing=Math.round(clamp(15-gap*9,0,15)*read/70),execution=Math.round(clamp(15-Math.abs(error)*.6,0,15));let points=read+timing+execution;
if(offside)points=Math.min(points,18);else if(hit||missed)points=Math.min(points,48);return {outcome,points,read,timing,execution,start,end:offside?start:hit?hit.point:end,duration:offside?.25:duration*(hit?hit.f:1),ideal:wanted,style,success:!offside&&!hit&&!missed};
}g.FTEngine={clamp,dist,pos,carrier,point,ideal,resolve};})(globalThis);
