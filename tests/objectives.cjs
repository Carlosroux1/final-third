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

const deliveryTypes={ground:'soft pass',strong:'strong pass',through:'through ball',lobThrough:'lobbed through ball',loft:'lofted pass',cross:'cross'};
for(const [type,label] of Object.entries(deliveryTypes)){
 const ev={...samples.counter[0],type};
 const review=G.coachingSummary({pattern:'counter',gradeEvents:[ev],terminal:'Goal!'});
 assert.ok(review.good.includes(label));
}
for(const [type,label] of Object.entries({driven:'driven shot',finesse:'finesse shot',chip:'chip'})){
 const ev={from:9,to:'goal',type,outcome:'Saved',finishContext:{range:17}};
 assert.ok(G.decisionFeedback({gradeEvents:[ev]}).includes(label+' from 17 m was saved'));
 assert.ok(G.decisionFeedback({gradeEvents:[{...ev,outcome:'Goal!'}]}).includes('scored with a '+label));
}
assert.match(G.actionDescription({from:8,to:9,type:'strong',outcome:'Intercepted',contact:{opponent:4,keeper:false}}),/strong pass to No\. 9 was intercepted by opposition No\. 4/);
assert.match(G.actionDescription({from:9,to:'goal',type:'chip',outcome:'Shot wide',missReason:'over'}),/chip went over the bar/);
assert.match(G.decisionFeedback({gradeEvents:[{from:9,to:'goal',type:'driven',outcome:'Saved',finishAlternatives:[{type:'chip',outcome:'Goal!'}]}]}),/chip scored from the same position in the simulation/);
assert.ok(!G.decisionFeedback({gradeEvents:[{from:9,to:'goal',type:'driven',outcome:'Saved',finishAlternatives:[{type:'chip',outcome:'Saved'}]}]}).includes('chip'));
for(const type of ['driven','finesse','chip']){
 const s=E.init(0),before=JSON.stringify(s);
 const r=E.kick(s,'goal',type),preview=E.kick(s,'goal',type,null,null,true);
 const ev=r.state.gradeEvents.at(-1);
 assert.equal(JSON.stringify(s),before);
 assert.equal(ev.type,type);
 assert.equal(r.outcome,preview.outcome);
 assert.equal(ev.finishAlternatives.length,2);
 for(const alt of ev.finishAlternatives)assert.equal(alt.outcome,E.kick(s,'goal',alt.type,null,null,true).outcome);
 assert.ok(Number.isFinite(ev.finishContext.range));
}
console.log('Exact six pass types, three finishes, recorded contact, miss reasons and verified same-position alternatives passed.');
