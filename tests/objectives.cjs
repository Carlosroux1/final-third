const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const G=FTGrading,E=FTPossession;
const pass=(from,to,x,y,xx,yy,other={})=>({from,to,origin:{x,y},end:{x:xx,y:yy},outcome:'Pass completed',progress:(xx-x)/5.4,room:4,bypassed:0,...other});
const samples={
 counter:[pass(6,9,420,185,520,185,{bypassed:3})],
 false9:[pass(8,9,410,150,450,185),pass(9,7,450,185,520,120)],
 cross:[pass(11,9,490,320,530,190)],
 cutback:[pass(11,9,530,320,505,185)],
 rotate:[pass(7,2,460,40,480,45),pass(2,9,480,45,520,180)],
 overload:[pass(8,7,410,70,470,40),pass(7,9,470,40,520,180)]
};
for(const [pattern,gradeEvents] of Object.entries(samples)){
 assert.equal(G.objective({pattern,gradeEvents,terminal:'Goal!'}).points,40);
 assert.equal(G.objective({pattern,gradeEvents,terminal:'Saved'}).done,false);
 assert.equal(G.objective({pattern,gradeEvents,terminal:'Saved'}).points,22);
 assert.equal(G.objective({pattern,gradeEvents:[],terminal:'Goal!'}).done,false);
 assert.equal(G.objective({pattern,gradeEvents:[]}).points,0);
 const mirror=gradeEvents.map(a=>({...a,origin:{...a.origin,y:370-a.origin.y},end:{...a.end,y:370-a.end.y}}));
 assert.equal(G.objective({pattern,gradeEvents:mirror,terminal:'Goal!'}).points,40);
}
assert.equal(G.objective({pattern:'rotate',gradeEvents:samples.rotate.slice(0,1)}).points,22);
assert.equal(G.objective({pattern:'rotate',gradeEvents:samples.rotate.slice(1)}).points,0);
assert.equal(G.objective({pattern:'cutback',gradeEvents:samples.cross}).points,22);
// A defender merely stepping forward is not proof of a false-nine rotation.
const unrelated=pass(8,7,400,185,520,100,{stepped:true,bypassed:3});
assert.equal(G.objective({pattern:'false9',terminal:'Goal!',gradeEvents:[unrelated]}).done,false);
assert.equal(G.objective({pattern:'false9',terminal:'Goal!',gradeEvents:[{...unrelated,nineDrawsMarker:true}]}).done,true);
assert.equal(G.objective({pattern:'cutback',terminal:'Goal!',gradeEvents:[pass(3,8,467,311,465,113)]}).done,false);
assert.equal(G.objective({pattern:'cutback',terminal:'Goal!',gradeEvents:[pass(3,9,530,320,505,185,{type:'loft'})]}).done,true);
assert.equal(G.objective({pattern:'rotate',terminal:'Goal!',gradeEvents:[pass(2,3,460,40,480,45),pass(3,9,480,45,520,180)]}).done,false);
for(let k=0;k<6;k++){const s=E.init(k);assert.ok(s.goalTitle&&s.goalDetail)}
console.log('Six objectives, both flanks, partial completion and unrelated goal paths passed.');

for(const [pattern,gradeEvents] of Object.entries(samples)){
 const review=G.coachingSummary({pattern,gradeEvents,terminal:'Goal!'});
 assert.ok(review.good.includes('No. '+gradeEvents.at(-1).from));
 assert.ok(review.good.includes('No. '+gradeEvents.at(-1).to));
 assert.equal(review.next,'');
 const failed=G.coachingSummary({pattern,gradeEvents:[],terminal:'Time expired'});
 assert.ok(failed.next);
 assert.equal(failed.good,'');
}
assert.match(G.coachingSummary({pattern:'counter',gradeEvents:samples.counter,terminal:'Saved'}).good,/3 defenders/);
assert.match(G.coachingSummary({pattern:'cutback',gradeEvents:samples.cutback,terminal:'Goal!'}).good,/No\. 11 cut the ball back to No\. 9/);
assert.match(G.coachingSummary({pattern:'rotate',gradeEvents:samples.rotate,terminal:'Goal!'}).good,/No\. 7 linked with No\. 2/);
assert.match(G.decisionFeedback({gradeEvents:[{from:8,to:7,type:'ground',outcome:'Intercepted',alternatives:[{id:9,type:'through',value:.8,room:5}]}]}),/No\. 9 \(5 m/);
console.log('Specific event-backed coaching across six tactical objectives passed.');
