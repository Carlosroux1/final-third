const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession,G=FTGrading;
for(let k=0;k<6;k++)for(const mirror of [false,true]){
 const s=E.init(k,mirror),before=JSON.stringify(s);
 const guides=E.movementGuides(s);
 assert.equal(JSON.stringify(s),before);
 assert.equal(guides.length,s.a.length-1);
 assert.equal(new Set(guides.map(p=>p.id)).size,guides.length);
 assert.ok(guides.some(p=>p.primary)&&guides.some(p=>!p.primary));
 for(const target of guides)assert.ok(Number.isFinite(target.x)&&Number.isFinite(target.y)&&target.id!==s.carrier);
 E.tick(s,.25);assert.deepEqual(E.movementGuides(s),s.movementTargets);
 const o=E.options(s)[0],next=E.kick(s,o.id,o.type).state;
 if(!next.terminal){const ng=E.movementGuides(next);assert.equal(ng.length,next.a.length-1);assert.ok(ng.every(a=>a.id!==next.carrier))}
}
const event={outcome:'Pass completed',from:6,to:9,origin:{x:400,y:185},end:{x:420,y:185},progress:3.7,room:5,productive:true,bypassed:0,q:.2,after:.35,gain:.15,value:.6,best:.7,danger:.2};
const s={pattern:'counter',gradeEvents:[event],gradeInitial:.2,gradePeak:.35};
assert.equal(G.objective(s).points,8);
assert.equal(G.encouragement(s).good,'Your build-up opened space.');
const shot={...event,to:'goal',outcome:'Saved',q:.65,after:.65,value:.7};
assert.equal(G.breakdown({...s,terminal:'Saved',gradeEvents:[event,shot]}).finishing,6);
assert.equal(G.breakdown({...s,terminal:'Goal!',gradeEvents:[event,shot]}).finishing,10);
assert.equal(G.breakdown({pattern:'counter',gradeEvents:[],terminal:'Tackled'}).total,0);
console.log('All 12 starting states and reception guides, non-mutating read, useful partial credit, saved-shot credit and zero-action score passed.');
