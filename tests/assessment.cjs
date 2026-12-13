const assert=require('node:assert/strict');
require('../grading');require('../style-profile');
const G=FTGrading,S=FTStyle;
const alternatives=[{id:9,type:'through',value:.75,room:5,arrival:{x:500,y:185}},{id:7,type:'ground',value:.4,room:4,arrival:{x:420,y:130}}];
const shot={from:9,to:'goal',shot:.8,best:.8,value:.8,alternatives:[]};
const pass={from:8,to:9,type:'through',origin:{x:400,y:185},alternatives,best:.75,danger:.2,gain:.2,outcome:'Pass completed'};
const scored={terminal:'Goal!',gradeEvents:[pass,{...shot,outcome:'Goal!'}]};
const saved={terminal:'Saved',gradeEvents:[pass,{...shot,outcome:'Saved'}]};
assert.deepEqual(G.assessment(scored),G.assessment(saved));
assert.ok(G.assessment({gradeEvents:[pass]}).score>G.assessment({gradeEvents:[{...pass,to:3,outcome:'Intercepted',gain:0}]}).score);
assert.ok(G.assessment(scored).score<=100);
assert.equal(G.assessment({gradeEvents:[]}).score,0);
assert.match(G.decisionFeedback({gradeEvents:[{...pass,to:3,outcome:'Intercepted'}]}),/No\. 9/);
assert.equal(S.independentReport([{style:S.collectIndependent([pass])}]).name,'Not enough independent choices');
assert.equal(S.collectIndependent([{...pass,alternatives:alternatives.slice(0,1)}]).decisions,0);
console.log('Independent assessment, goal invariance, alternatives and coaching evidence passed');

assert.equal(Object.values(G.IQ_METRICS).reduce((a,b)=>a+b,0),100);
assert.equal(Object.values(G.METRICS).reduce((a,b)=>a+b,0),100);
for(const metrics of [G.IQ_METRICS,G.METRICS]){
 const rows=Array.from({length:6},(_,i)=>Object.fromEntries(Object.entries(metrics).map(([k,max],j)=>[k,(i+j)%2?max:Math.floor(max/3)])));
 const a=G.averageParts(rows,metrics);
 assert.equal(a.total,Object.values(a.parts).reduce((n,v)=>n+v,0));
 for(const [k,max] of Object.entries(metrics))assert.ok(a.parts[k]>=0&&a.parts[k]<=max);
 assert.equal(G.averageParts([metrics],metrics).total,100);
}

/* Compare preference with opportunity, not raw frequency or the club scenario. */
const styleRows=(offered,chosen,extra={})=>Array.from({length:3},()=>({style:{offered,chosen,decisions:Object.values(chosen).reduce((a,b)=>a+b,0),...extra}}));
const combinations=styleRows({combination:3,vertical:3,wide:0},{combination:3,vertical:0,wide:0});
assert.equal(S.independentReport(combinations).coach,'Pep Guardiola');
const direct=styleRows({combination:3,vertical:3,wide:0},{combination:0,vertical:3,wide:0});
assert.equal(S.independentReport(direct).coach,'Jürgen Klopp');
const counter=styleRows({combination:3,vertical:3,wide:0},{combination:0,vertical:3,wide:0},{transitionOffered:2,transitionChosen:2});
assert.equal(S.independentReport(counter).coach,'José Mourinho');
const wide=styleRows({combination:0,vertical:3,wide:3},{combination:0,vertical:0,wide:3});
assert.equal(S.independentReport(wide).coach,'Antonio Conte');
// Direct play is available twice as frequently as each other route but
// the choices exactly match the equal-per-available-style baseline.
const balanced=styleRows({combination:2,vertical:4,wide:2},{combination:1,vertical:2,wide:1});
assert.equal(S.independentReport(balanced).status,'mixed');
assert.equal(S.independentReport(balanced).coach,undefined);
const triple=styleRows({combination:3,vertical:3,wide:3},{combination:1,vertical:1,wide:1});
assert.deepEqual(S.independentReport(triple).expected,{combination:3,vertical:3,wide:3});
assert.equal(S.independentReport(triple).status,'mixed');
assert.equal(S.independentReport(combinations.slice(0,2)).coach,undefined);
assert.equal(S.independentReport([{style:{offered:{combination:9,vertical:0,wide:0},chosen:{combination:9,vertical:0,wide:0},decisions:9}}]).coach,undefined);
const contextual=S.collectIndependent([{...pass,goalSide:4,pattern:'counter'},{...pass,goalSide:9,pattern:'counter'},{...pass,goalSide:4,pattern:'overload'}]);
assert.equal(contextual.transitionOffered,2);
assert.equal(contextual.transitionChosen,2);
console.log('Opportunity-adjusted preferences, four coaching parallels, mixed styles, insufficient evidence and context independence passed.');
