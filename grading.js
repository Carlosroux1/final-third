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
  function capture(s,id,type,api,aim=null){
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
    const shotChoices=api.shotSuitability&&s.objective!=='retain'?['driven','finesse','chip'].flatMap(t=>[null,P.cy,P.cy-P.goalWidth*.35,P.cy+P.goalWidth*.35].map(a=>api.shotSuitability(s,t,a))):[];
    const chosenShot=id==='goal'&&api.shotSuitability?api.shotSuitability(s,type,aim):null;
    const shot=chosenShot?.value??shotValue(q);
    const bestShot=shotChoices.length?Math.max(chosenShot?.value??0,...shotChoices.map(a=>a.value)):s.objective==='retain'?0:shot;
    const plan=s.plans.find(r=>r.id===id)?.kind||null;
    return {from:p.id,to:id,type,clock:round(s.clock),elapsed:round(Math.max(0,(s.receivedAt??35)-s.clock)),
      origin,defenders,q,gap,danger,goalSide,plan,pattern:s.pattern,alternatives,
      intended:s.a.find(p=>p.id===id)?{x:s.a.find(p=>p.id===id).x,y:s.a.find(p=>p.id===id).y}:null,
      stepped:s.d.some(d=>[4,5].includes(d.id)&&d.homeX-d.x>13),
      nineDrawsMarker:s.marks?.some(m=>m.runner===9&&[4,5].includes(m.id)&&s.d.some(d=>d.id===m.id&&d.homeX-d.x>10))||false,
      best:Math.max(bestShot,...alternatives.map(a=>a.value)),shot,chosenShot,shotChoices};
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
    const good=obj.done?'You created the chance and finished it.':obj.patternDone?'Good build-up, but the finish was missing.':obj.goal?'Good finish. Now try the required tactic.':obj.setup?'Good start. Look for the next pass.':obj.points?'Your build-up opened space.':passes.length?'You kept possession with completed passes.':'Look for space before releasing the ball.';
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
    // A possession that ends without a delivery has an additional observed
    // risk failure. Preserve earlier decision quality and do not double-count
    // intercepted passes or saved shots, which already have a recorded action.
    const last=events.at(-1);
    const unresolvedLoss=['Tackled','Keeper claimed','Time expired'].includes(s.terminal)&&(!last||completed(last));
    const risks=choices.map(a=>a.shot?a.value:a.value>0?unit(.55+.45*unit(a.room/5)-.25*a.danger):0);
    if(unresolvedLoss)risks.push(0);
    const risk=mean(risks);
    const creation=events.length?unit(Math.max(0,...events.filter(completed).map(e=>e.gain||0))/.30):0;
    const parts={reading:Math.round(35*reading),selection:Math.round(35*selection),risk:Math.round(20*risk),creation:Math.round(10*creation)};
    return {score:Object.values(parts).reduce((a,b)=>a+b,0),parts,decisions:events.length,unresolvedLoss};
  }
  const deliveryName=t=>({ground:'soft pass',feet:'soft pass',strong:'strong pass',through:'through ball',lobThrough:'lobbed through ball',loft:'lofted pass',cross:'cross'}[t]||'pass');
  const finishName=t=>({driven:'driven shot',finesse:'finesse shot',chip:'chip'}[t]||'shot');
  function actionDescription(e){
    const player='No. '+e.from,receiver='No. '+e.to,delivery=deliveryName(e.type);
    if(e.to==='goal'){
      const range=Number.isFinite(e.finishContext?.range)?' from '+Math.round(e.finishContext.range)+' m':'';
      const shot=player+"'s "+finishName(e.type)+range;
      return e.outcome==='Goal!'?player+' scored with a '+finishName(e.type)+range+'.':
        e.outcome==='Saved'?shot+' was saved.':
        e.outcome==='Shot blocked'?shot+' was blocked'+(e.contact?.opponent?' by No. '+e.contact.opponent:'')+'.':
        e.outcome==='Shot wide'?shot+(e.missReason==='over'?' went over the bar':e.missReason==='power'?' missed the target':' went wide')+'.':shot+': '+e.outcome+'.';
    }
    return e.outcome==='Offside'?receiver+' was offside when '+player+' played the '+delivery+'.':
      e.outcome==='Intercepted'?player+"'s "+delivery+' to '+receiver+' was intercepted'+(e.contact?.keeper?' by the keeper':e.contact?.opponent?' by opposition No. '+e.contact.opponent:'')+'.':
      e.outcome==='Pass misplaced'?player+"'s "+delivery+' to '+receiver+(e.missReason==='out'?' went out of play':e.missReason==='uncontrolled'?' failed to reach the receiver in a controllable position':' went astray')+'.':
      completed(e)?player+' found '+receiver+' with a '+delivery+'.':player+"'s "+delivery+' to '+receiver+': '+e.outcome+'.';
  }
  // Explain measured effects, not invented defender reactions or real-world xG.
  function passEffect(e){
    if(!completed(e))return '';
    const facts=[];
    if(Number.isFinite(e.progress)&&e.progress>=5)facts.push('advanced '+Math.round(e.progress)+' m towards goal');
    if(Number.isFinite(e.room)&&e.room>=2)facts.push('gave No. '+e.to+' '+Math.round(e.room)+' m of room at reception');
    if(e.switched)facts.push('shifted play across the pitch');
    else if(e.cutback)facts.push('returned the ball from wide into a central scoring area');
    const delta=Number.isFinite(e.q)&&Number.isFinite(e.after)?Math.round(100*(e.after-e.q)):0;
    const effect=delta>=5?'The chance-quality index rose from '+Math.round(e.q*100)+' to '+Math.round(e.after*100)+'.':delta<=-5?'The chance-quality index fell from '+Math.round(e.q*100)+' to '+Math.round(e.after*100)+'; retaining possession did not immediately improve the scoring position.':'The immediate scoring position changed little.';
    return (facts.length?'This '+facts.join(' and ')+'. ':'')+effect;
  }
  function improvement(s){
    const passes=(s.gradeEvents||[]).filter(completed);
    const candidates=passes.map(e=>{
      const selected=(e.alternatives||[]).find(a=>a.id===e.to&&a.type===e.type);
      const alt=(e.alternatives||[]).filter(a=>(a.id!==e.to||a.type!==e.type)&&Number.isFinite(a.value)&&Number.isFinite(a.chance)).sort((a,b)=>b.value-a.value)[0];
      return {e,selected,alt,edge:selected&&alt?alt.value-selected.value:0};
    }).sort((a,b)=>b.edge-a.edge);
    const item=candidates.find(a=>a.edge>=.15&&a.alt.chance>=(a.selected.chance??a.e.q)+.06&&a.alt.room>=2);
    if(item){const {e,alt}=item;return 'An alternative for No. '+e.from+' was a '+deliveryName(alt.type)+' to No. '+alt.id+'. The model rated that option higher, with about '+Math.round(alt.room)+' m of receiving space. It was an option, not a guaranteed completion.';}
    const loss=passes.filter(e=>Number.isFinite(e.gain)&&e.gain<=-.055).sort((a,b)=>a.gain-b.gain)[0];
    if(loss)return 'The '+deliveryName(loss.type)+' from No. '+loss.from+' to No. '+loss.to+' reduced immediate chance quality. It may have helped the later build-up, but check whether a forward option is open before making that delivery.';
    return '';
  }
  function assessmentExplanation(a){
    if(!a||!a.parts)return '';
    const labels={reading:'recognising stronger available options',selection:'choosing higher-value passes or shots',risk:'managing pressure and receiving space',creation:'improving the scoring position'};
    const keys=Object.keys(IQ_METRICS),weak=keys.sort((x,y)=>a.parts[x]/IQ_METRICS[x]-a.parts[y]/IQ_METRICS[y])[0];
    if(a.parts[weak]===IQ_METRICS[weak])return 'First attempt: full marks in all four decision categories.';
    return 'First-attempt priority: '+labels[weak]+' ('+a.parts[weak]+'/'+IQ_METRICS[weak]+').'+(a.unresolvedLoss?' Losing possession or running out of time without a delivery reduced risk management.':'');
  }
  // Describe what happened, then suggest only a simulated, available alternative.
  function decisionFeedback(s){
    const events=s.gradeEvents||[];
    if(!events.length)return s.terminal==='Tackled'?'No. '+s.carrier+' lost possession before making a pass or shot.':s.terminal==='Keeper claimed'?'The keeper reached No. '+s.carrier+' before a pass or shot.':s.terminal==='Time expired'?'Time ran out without a pass or shot.':'No pass or shot recorded.';
    const ranked=events.map(e=>{
      const chosen=(e.alternatives||[]).find(a=>a.id===e.to&&a.type===e.type);
      const value=e.to==='goal'?(e.shot??e.value??0):(chosen?.value??0);
      const alt=(e.alternatives||[]).filter(a=>a.id!==e.to||a.type!==e.type).sort((a,b)=>b.value-a.value)[0];
      return {e,value,alt,miss:Math.max(0,(alt?.value||0)-value)};
    }).sort((a,b)=>b.miss-a.miss);
    const shot=ranked.find(r=>r.e.to==='goal');
    const failed=ranked.find(r=>['Offside','Intercepted','Pass misplaced'].includes(r.e.outcome));
    const {e,value,alt,miss}=shot||failed||ranked[0];
    const reason=actionDescription(e);
    if(shot){
      const bestShot=e.shotChoices?.slice().sort((a,b)=>b.value-a.value)[0];
      const shotAdvice=e.chosenShot?.reason||'';
      if(bestShot&&e.chosenShot&&bestShot.value-e.chosenShot.value>=.15)return reason+' '+shotAdvice+' '+(bestShot.type===e.type?'A different aim was rated higher.':'The model rated a '+finishName(bestShot.type)+' higher from this position.');
      if(e.outcome==='Goal!')return reason+(shotAdvice?' '+shotAdvice:'');
      const other=e.finishAlternatives?.find(a=>a.outcome==='Goal!');
      if(other)return reason+' A '+finishName(other.type)+' scored from the same position in the simulation.';
      if(e.finishContext?.keeperRush)return reason+' The keeper was already rushing out.';
    }
    const alternative=alt&&miss>=.12?' Consider the '+deliveryName(alt.type)+' to No. '+alt.id+(Number.isFinite(alt.room)?' ('+Math.round(alt.room)+' m of space at reception)':'')+'.':'';
    if(alternative)return reason+alternative;
    if(shot||failed)return reason+(e.outcome==='Offside'?' Time the pass with the run.':shot&&value<.35?' Look for a clearer chance.':'');
    if(s.terminal==='Tackled')return 'No. '+s.carrier+' was tackled. Release the ball before the defender closes in.';
    if(s.terminal==='Keeper claimed')return 'The keeper reached the ball at No. '+s.carrier+"'s feet.";
    if(s.terminal==='Time expired')return 'Time expired before you could finish the attack.';
    return '';
  }
  function coachingSummary(s){
    const events=s.gradeEvents||[],passes=events.filter(completed),obj=objective(s);
    // Locate the exact action that first fulfilled the tactical requirement.
    const defining=passes.find((e,i)=>objective({...s,gradeEvents:passes.slice(0,i+1)}).patternDone);
    const setup=passes.find((e,i)=>objective({...s,gradeEvents:passes.slice(0,i+1)}).setup);
    const best=defining||passes.filter(e=>e.productive).sort((a,b)=>(b.gain||0)-(a.gain||0))[0]||passes.at(-1);
    let good='';
    if(defining){
      const p='No. '+defining.from+' found No. '+defining.to+' with a '+deliveryName(defining.type);
      const names={counter:p+' beyond '+defining.bypassed+' defenders.',
        false9:defining.from===9?p+' near goal.':p+' in the gap left by the centre-back.',
        cross:p+' from out wide.',
        cutback:'No. '+defining.from+' cut the ball back to No. '+defining.to+' with a '+deliveryName(defining.type)+'.',
        rotate:setup?'No. '+setup.from+' linked with No. '+setup.to+' with a '+deliveryName(setup.type)+' out wide; '+p+' inside.':p+' inside after the wide combination.',
        overload:setup?'No. '+setup.from+' combined with No. '+setup.to+' out wide; '+p+(defining.switched?' with a switch of play.':' inside.'):p+' after the wide combination.'};
      good=names[s.pattern]||p+'.';
    }else if(best){
      good='No. '+best.from+' found No. '+best.to+' with a '+deliveryName(best.type)+(Number.isFinite(best.room)?' ('+Math.round(best.room)+' m of room at reception).':'.');
    }
    if(obj.patternDone&&defining&&Number.isFinite(defining.room)&&defining.room>=2&&s.pattern!=='counter')good+=' '+Math.round(defining.room)+' m of room at reception.';
    const missing={counter:'Find a runner beyond the defensive line near goal.',false9:setup?'Use No. 9 to release a runner near goal.':'Use No. 9 or the gap left by his marker.',cross:'Play from wide to a teammate near goal.',cutback:'Cut the ball back or square to a central teammate near goal.',rotate:setup?'Play inside to a teammate near goal.':'Link the winger and full-back on the same flank.',overload:setup?'Switch play or find a teammate inside near goal.':'Combine with a teammate on the same flank.'};
    if(best&&Number.isFinite(best.q)&&Number.isFinite(best.after))good+=' '+passEffect(best);
    const decisive=passes.filter(e=>e!==best&&Number.isFinite(e.gain)&&e.gain>=.10).sort((a,b)=>b.gain-a.gain)[0];
    if(decisive)good+=' '+actionDescription(decisive)+' '+passEffect(decisive);
    const decision=decisionFeedback(s);
    const next=(!obj.patternDone&&s.pattern?missing[s.pattern]:'')||improvement(s);
    return {good,decision,next};
  }
  g.FTGrading={METRICS,IQ_METRICS,averageParts,capture,resolve,breakdown,summary,objective,encouragement,assessment,decisionFeedback,coachingSummary,actionDescription,passEffect,improvement,assessmentExplanation,passValue,contextualPassValue,shotValue};
})(globalThis);
