const assert=require('node:assert/strict');
require('../style-profile');const S=FTStyle;
const origin={x:410,y:185},ground={id:8,type:'ground',arrival:{x:430,y:210}},forward={id:9,type:'through',arrival:{x:490,y:180}},wide={id:7,type:'loft',arrival:{x:430,y:320}};
const event=(choice,others=[ground,forward,wide])=>({origin,to:choice.id,type:choice.type,alternatives:others});
const row=choice=>({style:S.collect([event(choice),event(choice),event(choice)])});
assert.equal(S.report([]).status,'insufficient');
assert.equal(S.report([row(ground)]).key,'combination');
assert.equal(S.independentReport([row(ground)]).status,'tentative');
assert.equal(S.independentReport([row(ground)]).coach,'Pep Guardiola');
for(const [option,key] of [[ground,'combination'],[forward,'vertical'],[wide,'wide']]){
 const rows=[row(option),row(option),row(option)];
 assert.equal(S.report(rows).key,key);
 const report=S.independentReport(rows);
 if(key==='wide')assert.equal(report.coach,undefined);
 else {assert.ok(report.coach);assert.ok(report.team.includes('('));}
 assert.equal(report.status,'match');
 assert.equal(S.report(rows).decisions,9);
 assert.deepEqual(S.report(JSON.parse(JSON.stringify(rows))),S.report(rows));
 const mirrored={...event(option),origin:{x:origin.x,y:370-origin.y},alternatives:[ground,forward,wide].map(a=>({...a,arrival:{x:a.arrival.x,y:370-a.arrival.y}}))};
 assert.deepEqual(S.collect([mirrored]),S.collect([event(option)]));
}
assert.equal(S.report([row(ground),row(forward),row(wide)]).status,'mixed');
assert.equal(S.collect([event(forward,[forward])]).decisions,1);
assert.equal(S.collect([event({id:'goal',type:'shot'})]).decisions,0);
assert.equal(S.collect([event({id:99,type:'ground'})]).decisions,0);
assert.equal(S.report([{style:{decisions:500,offered:{},chosen:{}}}]).decisions,0);
console.log('All three style profiles, mixed/insufficient samples, mirror symmetry and persistence passed.');

const short=S.independentReport([{style:S.collectIndependent([event(forward)])}]);
assert.equal(short.status,'tentative');assert.equal(short.coach,'Jürgen Klopp');
const observed=S.independentReport([],[{style:S.collect([event(wide,[wide])])}]);
assert.equal(observed.status,'observed');assert.equal(observed.name,'Wide combinations');assert.equal(observed.coach,undefined);
assert.equal(S.independentReport([]).name,'No passing pattern recorded');
assert.equal(S.independentReport([{style:S.collectIndependent([event(forward),event(ground)])}]).status,'mixed');
