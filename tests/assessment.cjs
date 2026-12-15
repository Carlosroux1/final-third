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
assert.equal(S.independentReport([{style:S.collectIndependent([pass])}]).status,'tentative');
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
assert.equal(S.independentReport(wide).name,'Wide combinations');
assert.equal(S.independentReport(wide).coach,undefined);
// Direct play is available twice as frequently as each other route but
// the choices exactly match the equal-per-available-style baseline.
const balanced=styleRows({combination:2,vertical:4,wide:2},{combination:1,vertical:2,wide:1});
assert.equal(S.independentReport(balanced).status,'mixed');
assert.equal(S.independentReport(balanced).coach,undefined);
const triple=styleRows({combination:3,vertical:3,wide:3},{combination:1,vertical:1,wide:1});
assert.deepEqual(S.independentReport(triple).expected,{combination:3,vertical:3,wide:3});
assert.equal(S.independentReport(triple).status,'mixed');
assert.equal(S.independentReport(combinations.slice(0,2)).status,'tentative');
assert.equal(S.independentReport(combinations.slice(0,2)).coach,'Pep Guardiola');
assert.equal(S.independentReport([{style:{offered:{combination:9,vertical:0,wide:0},chosen:{combination:9,vertical:0,wide:0},decisions:9}}]).coach,undefined);
const contextual=S.collectIndependent([{...pass,goalSide:4,pattern:'counter'},{...pass,goalSide:9,pattern:'counter'},{...pass,goalSide:4,pattern:'overload'}]);
assert.equal(contextual.transitionOffered,2);
assert.equal(contextual.transitionChosen,2);
console.log('Opportunity-adjusted preferences, three broad coaching parallels, mixed styles, insufficient evidence and context independence passed.');

/* Manager-specific selections require repeat evidence and available alternatives. */
const refinements=[
 ['ancelotti',direct,'Carlo Ancelotti'],
 ['flick',direct,'Hansi Flick'],
 ['simeone',direct,'Diego Simeone'],
 ['zidane',wide,'Zinedine Zidane'],
 ['arteta',wide,'Mikel Arteta']
];
for(const [key,rows,coach] of refinements){
 const repeated=rows.map(r=>({style:{...r.style,signature:{[key]:{offered:2,chosen:2}}}}));
 assert.equal(S.independentReport(repeated).coach,coach);
 const single=rows.map((r,i)=>({style:{...r.style,signature:{[key]:{offered:3,chosen:i===0?3:0}}}}));
 assert.notEqual(S.independentReport(single).coach,coach);
}
const choice=(id,type,x,y)=>({id,type,arrival:{x,y}});
assert.ok(S.signatureMatches({origin:{x:400,y:185},goalSide:4,from:8},choice(7,'through',470,85)).includes('ancelotti'));
assert.ok(S.signatureMatches({origin:{x:465,y:55},goalSide:9,from:2},choice(9,'cross',535,185)).includes('zidane'));
assert.ok(S.signatureMatches({origin:{x:400,y:185},goalSide:9,from:8},choice(9,'through',480,185)).includes('flick'));
assert.ok(S.signatureMatches({origin:{x:400,y:185},goalSide:4,danger:.6,from:8},choice(9,'strong',480,185)).includes('simeone'));
assert.ok(S.signatureMatches({origin:{x:420,y:70},goalSide:9,from:7},choice(11,'loft',435,290)).includes('arteta'));
assert.ok(!S.signatureMatches({origin:{x:400,y:185},goalSide:4,danger:.1,from:8},choice(9,'strong',480,185)).includes('simeone'));
const tie=direct.map(r=>({style:{...r.style,signature:{flick:{offered:2,chosen:2},simeone:{offered:2,chosen:2}}}}));
assert.equal(S.independentReport(tie).coach,'Jürgen Klopp');
console.log('Five new manager parallels, minimum repeated evidence, tactical signatures and ambiguous comparisons passed.');

const measuredPass={...pass,outcome:'Pass completed',q:.26,after:.56,gain:.30,room:4,progress:12};
assert.match(G.passEffect(measuredPass),/advanced 12 m/);
assert.match(G.passEffect(measuredPass),/26 to 56/);
assert.match(G.passEffect({...measuredPass,q:.32,after:.26}),/fell from 32 to 26/);
assert.match(G.assessmentExplanation({parts:{reading:10,selection:30,risk:18,creation:9}}),/10\/35/);

// Losing the ball after an otherwise good pass must not be invisible to IQ.
const retained=G.assessment({gradeEvents:[pass]});
for(const terminal of ['Tackled','Keeper claimed','Time expired']){
 const lost=G.assessment({terminal,gradeEvents:[pass]});
 assert.equal(lost.parts.reading,retained.parts.reading);
 assert.equal(lost.parts.selection,retained.parts.selection);
 assert.equal(lost.parts.creation,retained.parts.creation);
 assert.ok(lost.parts.risk<retained.parts.risk);
 assert.equal(lost.unresolvedLoss,true);
 assert.match(G.assessmentExplanation(lost),/reduced risk management/);
}
assert.equal(G.assessment({terminal:'Tackled',gradeEvents:[]}).score,0);
assert.equal(G.assessment({terminal:'Intercepted',gradeEvents:[{...pass,outcome:'Intercepted',to:3}]}).unresolvedLoss,false);
console.log('Unresolved possession loss affects risk management without rewriting previous decisions or penalising shot conversion.');
