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
