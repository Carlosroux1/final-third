const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,G=FTGrading;
function check(s){
 const b=E.breakdown(s);
 assert.equal(b.total,Object.keys(G.METRICS).reduce((a,k)=>a+b[k],0));
 for(const [k,max] of Object.entries(G.METRICS))assert.ok(b[k]>=0&&b[k]<=max);
 return b;
}
for(let i=0;i<6;i++)for(const mirror of [false,true]){
 const s=E.init(i,mirror);
 assert.equal(check(s).total,0);
 const o=E.options(s)[0],snapshot=JSON.stringify(s);
 E.passChoice(s,o.id,o.type);
 assert.equal(JSON.stringify(s),snapshot);
 const next=E.kick(s,o.id,o.type).state;
 assert.equal(next.gradeEvents.length,1);
 const ev=next.gradeEvents[0];
 assert.ok(ev.alternatives.some(a=>a.id===o.id&&a.type===o.type));
 assert.ok(ev.best>=ev.value-1e-5);
 assert.equal(ev.from,s.carrier);assert.equal(ev.to,o.id);
 const n=check(next);assert.ok(n.total>0);
 const fake=E.copy(next);fake.passes+=100;assert.equal(E.score(fake),n.total);
 const shot=E.kick(next,'goal').state;
 assert.equal(shot.gradeEvents.length,2);check(shot);
 const finishing=shot.terminal==='Goal!'?10:shot.terminal==='Saved'?Math.round(6*Math.max(0,Math.min(1,shot.gradeEvents.at(-1).q/.65))+1e-8):0;
 assert.equal(E.breakdown(shot).finishing,finishing);
 const abandoned=E.copy(next);abandoned.terminal='Tackled';assert.ok(E.score(abandoned)<E.score(next));
}
const bad={from:1,to:2,type:'ground',outcome:'Intercepted',q:.1,after:.1,value:0,best:.8,danger:.8};
const good={from:1,to:9,type:'through',outcome:'Pass completed',q:.1,after:.8,value:.9,best:.9,danger:.3,room:5,productive:true,gain:.7,bypassed:3,keyPass:true};
const goodSaved={terminal:'Saved',gradeEvents:[good,{...good,to:'goal',outcome:'Saved',q:.8,after:.8,value:.9,best:.9}],gradeInitial:.1,gradePeak:.8};
const lucky={terminal:'Goal!',gradeEvents:[{...bad,to:'goal',outcome:'Goal!',value:.1}],gradeInitial:.1,gradePeak:.1};
assert.ok(check(goodSaved).total>check(lucky).total);
const repeat={...goodSaved,gradeEvents:Array(40).fill(good)};
assert.equal(E.score(repeat),E.score({...repeat,gradeEvents:[good]}));
console.log('12 mirrored possessions, bounded six-part grades, preview isolation, no pass-count farming, and good missed chance > lucky goal');
