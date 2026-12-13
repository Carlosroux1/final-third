/* Tactical grading v1. Model-based heuristics, not measured football IQ or xG. */
(function(g){
  const unit=n=>Math.max(0,Math.min(1,n));
  const round=n=>Math.round(n*1e6)/1e6;
  const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
  const METRICS={reading:15,decisions:15,creation:15,execution:40,timing:5,finishing:10};
  const completed=e=>e.outcome==='Pass completed'||e.outcome==='Possession secured';
  function passValue(before,after,progress,room,breaks){
    // A recycle that protects the ball can be sensible without being a chance.
    return round(unit(.28+.52*(after-before)+.22*unit(progress/18)+
      .19*unit(room/6)+.14*unit(breaks/3)-.14*unit(-progress/16)));
  }
  // Context matters only where the actual space and chance justify the choice.
  // No penalty merely for waiting, and no reward for accumulating passes.
  function contextualPassValue(pattern,goalSide,before,after,progress,room,breaks,lateral=0){
    let value=passValue(before,after,progress,room,breaks);
    if(pattern==='counter'&&goalSide<=6&&progress>=5&&room>=2)
      value+=.08*unit(progress/15);
    if(pattern==='overload'&&goalSide>=8&&room>=3&&after>before+.03&&(progress<0||lateral>=15))
      value+=.08*unit((after-before)/.15);
    return round(unit(value));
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
    const goalSide=defenders.filter(d=>d.id!==1&&d.x>p.x).length;
    const gap=round(Math.min(...defenders.filter(d=>d.id!==1).map(d=>Math.hypot(p.x-d.x,p.y-d.y)))/scale);
    const danger=round(api.pressureInfo(s)?.danger||0);
    const alternatives=[];
    // Evaluate the exact delivery types available at release, not stale UI suggestions.
    // Preview kicks never collect grading events.
    for(const receiver of s.a){
      if(receiver.id===p.id||api.offside(s,receiver))continue;
      for(const mode of ['feet','strong','through','loft','lobThrough','cross']){
        if(mode==='cross'&&!api.canCross(s,receiver.id))continue;
        const option=api.passChoice(s,receiver.id,mode);
        if(!option)continue;
        const bypassed=lineBreaks(origin,option.arrival,defenders);
        const value=contextualPassValue(s.pattern,goalSide,q,option.chance,option.progress/scale,option.room/scale,bypassed,Math.abs(option.arrival.y-origin.y)/scale);
        alternatives.push({id:option.id,type:option.type,value,arrival:{x:round(option.arrival.x),y:round(option.arrival.y)},chance:round(option.chance),room:round(option.room/scale)});
      }
    }
    const shot=shotValue(q);
    const plan=s.plans.find(r=>r.id===id)?.kind||null;
    return {from:p.id,to:id,type,clock:round(s.clock),elapsed:round(Math.max(0,(s.receivedAt??35)-s.clock)),
      origin,defenders,q,gap,danger,goalSide,plan,pattern:s.pattern,alternatives,
      intended:s.a.find(p=>p.id===id)?{x:s.a.find(p=>p.id===id).x,y:s.a.find(p=>p.id===id).y}:null,
      stepped:s.d.some(d=>[4,5].includes(d.id)&&d.homeX-d.x>13),
      nineDrawsMarker:s.marks?.some(m=>m.runner===9&&[4,5].includes(m.id)&&s.d.some(d=>d.id===m.id&&d.homeX-d.x>10))||false,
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
    const value=isShot?snapshot.shot:success?contextualPassValue(snapshot.pattern,snapshot.goalSide,snapshot.q,after,progress,room,bypassed,lateral):0;
    const gain=round(after-snapshot.q);
    const keyPass=success&&after>=.48&&gain>=.10;
    const cutback=success&&Math.abs(snapshot.origin.y-P.cy)>=15*scale&&
      progress<=1&&Math.abs(end.y-P.cy)<Math.abs(snapshot.origin.y-P.cy)-6*scale&&after>=snapshot.q+.06;
    const switched=success&&lateral>=20&&room>=3&&gain>=.02;
    const productive=success&&(gain>=.055||bypassed>=2||progress>=8&&room>=3||cutback||switched);
    const {defenders,...data}=snapshot;
    return {...data,end,outcome,after,progress,lateral,room,bypassed,value,gain,keyPass,cutback,switched,productive};
  }
  function objective(s){
    const passes=(s.gradeEvents||[]).filter(completed),scale=5.4;
    const wide=p=>Math.abs(p.y-185)>=14*scale;
    const inside=p=>Math.abs(p.y-185)<=20*scale;
    const sameFlank=(a,b)=>Math.sign(a.y-185)===Math.sign(b.y-185);
    const inBoxArea=p=>p.x>=583.5-25*scale;
    const toWide=a=>wide(a.end)&&a.end.x>=400;
    const inward=a=>wide(a.origin)&&inside(a.end)&&Math.abs(a.origin.y-185)-Math.abs(a.end.y-185)>=7*scale&&inBoxArea(a.end)&&a.room>=2;
    const split=a=>a.bypassed>=2&&a.progress>=5&&a.room>=2;
    const flankLink=a=>[[2,7,8],[3,11,10]].some(ids=>ids.includes(a.from)&&ids.includes(a.to))&&sameFlank(a.origin,a.end)&&wide(a.origin)&&wide(a.end);
    const central=p=>Math.abs(p.y-185)<=12*scale;
    const wingerFullback=a=>[[2,7],[3,11]].some(ids=>ids.includes(a.from)&&ids.includes(a.to)&&a.from!==a.to);
    let setup=false,done=false,nineReceived=false;
    for(const a of passes){
      if(!a.origin||!a.end)continue;
      switch(s.pattern){
        case 'counter':
          setup ||= a.progress>=5&&a.room>=2;
          done ||= split(a)&&inBoxArea(a.end);
          break;
        case 'false9':
          // Either use the dropping striker or attack the channel opened by his actual marker.
          done ||= a.nineDrawsMarker&&a.to!==9&&split(a)&&inBoxArea(a.end)||nineReceived&&a.from===9&&a.progress>=4&&a.room>=2&&inBoxArea(a.end);
          nineReceived ||= a.to===9&&a.room>=2;
          setup ||= nineReceived||a.nineDrawsMarker&&a.progress>=4;
          break;
        case 'cross':
          setup ||= toWide(a)||wide(a.origin);
          done ||= inward(a)&&a.to!==a.from;
          break;
        case 'cutback':
          setup ||= toWide(a)||wide(a.origin)&&a.origin.x>=440;
          done ||= inward(a)&&central(a.end)&&a.progress<=1.5&&a.origin.x>=440;
          break;
        case 'rotate':
          done ||= setup&&inward(a);
          setup ||= flankLink(a)&&wingerFullback(a);
          break;
        case 'overload':
          done ||= setup&&(inward(a)||a.switched);
          setup ||= flankLink(a);
          break;
      }
    }
    if(done)setup=true;
    const useful=passes.some(a=>a.productive);
    const patternDone=done,goal=s.terminal==='Goal!';
    done=patternDone&&goal;
    return {points:done?40:setup?22:useful?8:0,setup,done,patternDone,goal,label:done?'Mission achieved':patternDone?'Pattern complete · goal required':goal?'Goal scored · tactical objective missed':setup?'Good setup · goal and pattern required':useful?'Useful buildup · mission not passed':'Mission not passed'};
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
    const abandoned=['Tackled','Time expired','Keeper claimed'].includes(s.terminal);
    const creation=actions.length||peak>base+.08?unit(.60*unit((peak-.12)/.70)+.40*unit((peak-base)/.38)):0;
    const execution=Math.max(bestExecution,shot?unit(shot.q*.45):0);
    const scores={
      reading:15*reading*(abandoned?.9:1),decisions:15*decisions*(abandoned?.9:1),
      creation:15*creation,execution:s.pattern?objective(s).points:40*execution,timing:5*timing*(abandoned?.85:1),
      finishing: s.terminal==='Goal!'?10:s.terminal==='Saved'&&shot?6*unit(shot.q/.65):0
    };
    for(const k of Object.keys(scores))scores[k]=Math.round(scores[k]+1e-8);
    return {...scores,total:Object.values(scores).reduce((a,b)=>a+b,0)};
  }
  function encouragement(s){
    const obj=objective(s), events=s.gradeEvents||[], passes=events.filter(completed);
    const good=obj.done?'You executed the tactical mission and scored.':obj.patternDone?'You created the required chance, but did not score.':obj.goal?'You scored, but did not execute the required tactical pattern.':obj.setup?'You created the setup the mission needed.':obj.points?'Your buildup created useful space.':passes.length?'You kept possession with completed passes.':'Every attempt is a chance to read the pitch.';
    const next=obj.done?'Keep using that pattern under pressure.':obj.patternDone?'Retry and finish the chance.':s.instruction||s.goalDetail||'Look for a teammate in open space.';
    return {good,next};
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
  const IQ_METRICS={reading:35,selection:35,risk:20,creation:10};
  // Largest-remainder rounding: displayed category averages add exactly to displayed total.
  function averageParts(rows,metrics){
    if(!rows.length)return {total:null,parts:{}};
    const entries=Object.keys(metrics).map(key=>{
      const sum=rows.reduce((n,row)=>n+Math.max(0,Math.min(metrics[key],Math.round(Number(row[key])||0))),0);
      return {key,sum,floor:Math.floor(sum/rows.length),remainder:sum%rows.length};
    });
    const total=Math.round(entries.reduce((n,e)=>n+e.sum,0)/rows.length);
    const parts=Object.fromEntries(entries.map(e=>[e.key,e.floor]));
    const remainder=total-entries.reduce((n,e)=>n+e.floor,0);
    entries.sort((a,b)=>b.remainder-a.remainder);
    for(let i=0;i<remainder;i++)parts[entries[i].key]++;
    return {total,parts};
  }
  // First-attempt assessment: release-time choices, not whether the shot went in.
  // Simulation-derived proxy; not a validated cognitive test.
  function assessment(s){
    const events=s.gradeEvents||[];
    const choices=events.map(e=>{
      const selected=(e.alternatives||[]).find(a=>a.id===e.to&&a.type===e.type);
      const value=e.to==='goal'?unit(e.shot??e.value??0):unit(selected?.value??0);
      const best=Math.max(value,e.best||0);
      return {value,best,room:selected?.room??0,danger:e.danger||0,shot:e.to==='goal'};
    });
    const reading=mean(choices.map(a=>a.best>0?unit(a.value/a.best):0));
    const selection=mean(choices.map(a=>unit(a.value/.75)));
    const risk=mean(choices.map(a=>a.shot?a.value:a.value>0?unit(.55+.45*unit(a.room/5)-.25*a.danger):0));
    const creation=events.length?unit(Math.max(0,...events.filter(completed).map(e=>e.gain||0))/.30):0;
    const parts={reading:Math.round(35*reading),selection:Math.round(35*selection),risk:Math.round(20*risk),creation:Math.round(10*creation)};
    return {score:Object.values(parts).reduce((a,b)=>a+b,0),parts,decisions:events.length};
  }
  const deliveryName=t=>({ground:'soft pass',strong:'strong pass',through:'through ball',lobThrough:'lob through',loft:'loft',cross:'cross'}[t]||t);
  function decisionFeedback(s){
    const events=s.gradeEvents||[];
    if(!events.length)return 'No delivery or shot was recorded. Scan the nearest defenders and release the ball before they close you down.';
    const worst=events.map(e=>{
      const chosen=(e.alternatives||[]).find(a=>a.id===e.to&&a.type===e.type);
      const value=e.to==='goal'?(e.shot??e.value??0):(chosen?.value??0);
      return {e,value,miss:Math.max(0,(e.best||0)-value)};
    }).sort((a,b)=>b.miss-a.miss)[0];
    const {e,value,miss}=worst;
    const alt=(e.alternatives||[]).filter(a=>a.id!==e.to||a.type!==e.type).sort((a,b)=>b.value-a.value)[0];
    const prefix=e.to==='goal'?'No. '+e.from+' shot': 'No. '+e.from+' → No. '+e.to+' ('+deliveryName(e.type)+')';
    const reason=e.outcome==='Offside'?'The receiver was offside at release. Wait for an onside run.':e.outcome==='Intercepted'?'The defender reached the ball first.':e.outcome==='Pass misplaced'?'The delivery did not reach a controllable reception.':e.to==='goal'?'The model rated this shooting position '+Math.round(value*100)+'/100.':miss>=.12?'A better option was available at release.':'This was a reasonable option given the available routes.';
    const suggestion=alt&&alt.value>=value+.12?' The simulation favored a '+deliveryName(alt.type)+' to No. '+alt.id+' (about '+Math.round(alt.room)+' m of room at reception).':e.to==='goal'&&value<.35?' Build closer to goal or open the shooting angle before finishing.':'';
    return prefix+': '+reason+suggestion;
  }
  g.FTGrading={METRICS,IQ_METRICS,averageParts,capture,resolve,breakdown,summary,objective,encouragement,assessment,decisionFeedback,passValue,contextualPassValue,shotValue};
})(globalThis);
