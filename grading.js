/* Tactical grading v1. Model-based heuristics, not measured football IQ or xG. */
(function(g){
  const unit=n=>Math.max(0,Math.min(1,n));
  const round=n=>Math.round(n*1e6)/1e6;
  const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
  const METRICS={reading:25,decisions:20,creation:20,execution:15,timing:10,finishing:10};
  const completed=e=>e.outcome==='Pass completed'||e.outcome==='Possession secured';
  function passValue(before,after,progress,room,breaks){
    // A recycle that protects the ball can be sensible without being a chance.
    return round(unit(.28+.52*(after-before)+.22*unit(progress/18)+
      .19*unit(room/6)+.14*unit(breaks/3)-.14*unit(-progress/16)));
  }
  function shotValue(q){return round(unit((q-.08)/.78));}
  function lineBreaks(origin,arrival,defenders){
    // Count outfield opponents bypassed along the attacking axis, not a literal line count.
    return defenders.filter(d=>d.id!==1&&d.x>origin.x+2&&d.x<arrival.x-2).length;
  }
  function capture(s,id,type,api){
    const p=api.holder(s),P=api.pitch,scale=P.scale;
    const origin={x:p.x,y:p.y},q=round(api.quality(s));
    const defenders=s.d.map(d=>({id:d.id,x:d.x,y:d.y}));
    const gap=round(Math.min(...defenders.filter(d=>d.id!==1).map(d=>Math.hypot(p.x-d.x,p.y-d.y)))/scale);
    const danger=round(api.pressureInfo(s)?.danger||0);
    const alternatives=[];
    // Evaluate the exact delivery types available at release, not stale UI suggestions.
    // Preview kicks never collect grading events.
    for(const receiver of s.a){
      if(receiver.id===p.id||api.offside(s,receiver))continue;
      for(const mode of ['feet','through','loft','lobThrough','cross']){
        if(mode==='cross'&&!api.canCross(s,receiver.id))continue;
        const option=api.passChoice(s,receiver.id,mode);
        if(!option)continue;
        const bypassed=lineBreaks(origin,option.arrival,defenders);
        const value=passValue(q,option.chance,option.progress/scale,option.room/scale,bypassed);
        alternatives.push({id:option.id,type:option.type,value,arrival:{x:round(option.arrival.x),y:round(option.arrival.y)},chance:round(option.chance),room:round(option.room/scale)});
      }
    }
    const shot=shotValue(q);
    const plan=s.plans.find(r=>r.id===id)?.kind||null;
    return {from:p.id,to:id,type,clock:round(s.clock),elapsed:round(Math.max(0,(s.receivedAt??35)-s.clock)),
      origin,defenders,q,gap,danger,plan,pattern:s.pattern,alternatives,
      best:Math.max(shot,...alternatives.map(a=>a.value)),shot};
  }
  function resolve(snapshot,s,outcome,api){
    const {pitch:P}=api,scale=P.scale;
    const end={x:s.ball.x,y:s.ball.y};
    const success=completed({outcome});
    const isShot=snapshot.to==='goal';
    const after=success?round(api.quality(s)):snapshot.q;
    const progress=round((end.x-snapshot.origin.x)/scale);
    const lateral=round(Math.abs(end.y-snapshot.origin.y)/scale);
    const room=success?round(Math.min(...s.d.map(d=>Math.hypot(d.x-end.x,d.y-end.y)))/scale):0;
    const bypassed=success?lineBreaks(snapshot.origin,end,snapshot.defenders):0;
    const value=isShot?snapshot.shot:success?passValue(snapshot.q,after,progress,room,bypassed):0;
    const gain=round(after-snapshot.q);
    const keyPass=success&&after>=.48&&gain>=.10;
    const cutback=success&&Math.abs(snapshot.origin.y-P.cy)>=15*scale&&
      progress<=1&&Math.abs(end.y-P.cy)<Math.abs(snapshot.origin.y-P.cy)-6*scale&&after>=snapshot.q+.06;
    const switched=success&&lateral>=20&&room>=3&&gain>=.02;
    const productive=success&&(gain>=.055||bypassed>=2||progress>=8&&room>=3||cutback||switched);
    const {defenders,...data}=snapshot;
    return {...data,end,outcome,after,progress,lateral,room,bypassed,value,gain,keyPass,cutback,switched,productive};
  }
  function breakdown(s){
    const actions=s.gradeEvents||[];
    const pass=actions.filter(completed),shot=actions.find(a=>a.to==='goal');
    const peak=unit(Math.max(0,s.gradePeak||0,...actions.map(a=>Math.max(a.q,a.after))));
    const base=unit(s.gradeInitial||0);
    const productive=pass.filter(a=>a.productive);
    const bestExecution=Math.max(0,...productive.map(a=>unit(.25+.38*unit(a.gain/.22)+.23*unit(a.bypassed/3)+
      .24*(a.cutback||a.switched||!!a.plan?1:0))));
    // Quality is averaged, and creation/execution are bounded by peak value, not pass count.
    const reading=mean(actions.map(a=>unit(1-(Math.max(0,a.best-a.value))/.62)));
    const decisions=mean(actions.map(a=>a.to==='goal'?a.value:completed(a)?unit(a.value/.73):0));
    const timing=mean(actions.map(a=>a.to==='goal'?unit(a.value/.75):
      completed(a)?unit(.96-.36*a.danger+.10*unit(a.room/4)):0));
    const abandoned=['Tackled','Time expired'].includes(s.terminal);
    const creation=actions.length||peak>base+.08?unit(.60*unit((peak-.12)/.70)+.40*unit((peak-base)/.38)):0;
    const execution=Math.max(bestExecution,shot?unit(shot.q*.45):0);
    const scores={
      reading:25*reading*(abandoned?.78:1),decisions:20*decisions*(abandoned?.78:1),
      creation:20*creation,execution:15*execution,timing:10*timing*(abandoned?.65:1),
      finishing: s.terminal==='Goal!'?10:0
    };
    for(const k of Object.keys(scores))scores[k]=Math.round(scores[k]+1e-8);
    return {...scores,total:Object.values(scores).reduce((a,b)=>a+b,0)};
  }
  function summary(s){
    const events=s.gradeEvents||[],passes=events.filter(completed),shot=events.find(a=>a.to==='goal');
    const last=passes.at(-1);
    // Assist is only recorded for a direct pass-to-goal sequence without a new carry phase.
    const assist=s.terminal==='Goal!'&&shot&&last&&last.to===shot.from&&shot.elapsed<=3&&
      Math.hypot(shot.origin.x-last.end.x,shot.origin.y-last.end.y)<=18?last.from:null;
    const prior=passes.at(-2);
    return {actions:events.length,keyPasses:passes.filter(a=>a.keyPass).length,
      lineBreaks:passes.filter(a=>a.bypassed>=2).length,cutbacks:passes.filter(a=>a.cutback).length,
      switches:passes.filter(a=>a.switched).length,assist,preAssist:assist!==null&&prior&&prior.to===assist?prior.from:null};
  }
  g.FTGrading={METRICS,capture,resolve,breakdown,summary,passValue,shotValue};
})(globalThis);
