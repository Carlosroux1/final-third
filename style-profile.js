/* Descriptive attacking tendencies. Independent of score and match outcome. */
(function(g){
  const profiles={
    combination:{name:'Combination play',coach:'Pep Guardiola',team:'Barcelona (2008–2012)',detail:'You favour short passes and combinations when more direct options are available.',source:'https://learning.coachesvoice.com/cv/positional-play-football-tactics-explained-guardiola-cruyff-manchester-city/'},
    vertical:{name:'Direct football',coach:'Jürgen Klopp',team:'Liverpool (2015–2024)',detail:'You favour forward passes into space or behind the defensive line.',source:'https://learning.coachesvoice.com/cv/attacking-transitions-football-tactics-explained-klopp-liverpool-mourinho/'},
    wide:{name:'Wide combinations',detail:'You favour switches of play and deliveries from wide areas.'}
  };
  // Specific attacking signatures; these are descriptive parallels, not
  // claims about a player's defensive system, pressing or overall management.
  const signatures={
    ancelotti:{name:'Wide counter-attacks',coach:'Carlo Ancelotti',team:'Real Madrid (2021–2022)',detail:'You release wide runners against an exposed defence.',source:'https://learning.coachesvoice.com/cv/carlo-ancelotti-real-madrid/',groups:['vertical','wide']},
    zidane:{name:'Full-back deliveries',coach:'Zinedine Zidane',team:'Real Madrid (2016–2018)',detail:'You use advanced full-backs to deliver into the box.',source:'https://learning.coachesvoice.com/real-madrid-zinedine-zidane-la-liga/',groups:['wide']},
    flick:{name:'Penetrative passing',coach:'Hansi Flick',team:'Barcelona (2024–2025)',detail:'You look for runs behind an organised defence with through balls.',source:'https://learning.coachesvoice.com/cv/hansi-flick-tactics-barcelona/',groups:['vertical']},
    simeone:{name:'Direct outlets under pressure',coach:'Diego Simeone',team:'Atlético Madrid (2018–2019)',detail:'You relieve pressure by playing forward to a central attacking outlet against an exposed defence.',source:'https://learning.coachesvoice.com/tactical-analysis-atletico-madrid-1-barcelona-1/',groups:['vertical']},
    arteta:{name:'Width and combinations',coach:'Mikel Arteta',team:'Arsenal (2024–2025)',detail:'You combine or switch play against a settled defence to open space.',source:'https://learning.coachesvoice.com/cv/mikel-arteta-arsenal-pep-guardiola/',groups:['wide','combination']}
  };
  const signatureKeys=Object.keys(signatures);
  const signatureCounts=()=>Object.fromEntries(signatureKeys.map(k=>[k,{offered:0,chosen:0,attacks:0}]));
  function signatureMatches(event,option){
    if(!event.origin||!option?.arrival)return [];
    const dx=(option.arrival.x-event.origin.x)/5.4,dy=Math.abs(option.arrival.y-event.origin.y)/5.4;
    const exposed=Number.isFinite(event.goalSide)&&event.goalSide<=6;
    const settled=Number.isFinite(event.goalSide)&&event.goalSide>=8;
    const wide=Math.abs(option.arrival.y-185)/5.4>=15;
    const central=Math.abs(option.arrival.y-185)/5.4<=12;
    const through=['through','lobThrough'].includes(option.type);
    const group=classify(event.origin,option);
    const list=[];
    if(exposed&&dx>=8&&wide&&[7,11].includes(option.id))list.push('ancelotti');
    if([2,3].includes(event.from)&&Math.abs(event.origin.y-185)/5.4>=14&&option.type==='cross'&&central)list.push('zidane');
    if(settled&&through&&dx>=8)list.push('flick');
    if(exposed&&event.danger>=.35&&dx>=8&&central&&[9,10].includes(option.id))list.push('simeone');
    if(settled&&(dy>=20&&option.type!=='cross'||group==='combination'&&Math.abs(event.origin.y-185)/5.4>=12&&wide&&Math.sign(event.origin.y-185)===Math.sign(option.arrival.y-185)))list.push('arteta');
    return list;
  }
  const keys=Object.keys(profiles);
  const empty=()=>Object.fromEntries(keys.map(k=>[k,0]));
  function classify(origin,option,scale=5.4){
    if(!origin||!option?.arrival)return null;
    const dx=(option.arrival.x-origin.x)/scale,dy=Math.abs(option.arrival.y-origin.y)/scale;
    const wideStart=Math.abs(origin.y-185)/scale>=15;
    const inward=(Math.abs(origin.y-185)-Math.abs(option.arrival.y-185))/scale;
    if(option.type==='cross'||dy>=20||wideStart&&inward>=9&&dx<=8)return 'wide';
    if(dx>=8)return 'vertical';
    if(['ground','soft','strong'].includes(option.type)&&Math.hypot(dx,dy)<=20)return 'combination';
    return null;
  }
  function collect(events){
    const offered=empty(),chosen=empty();let decisions=0,transitionOffered=0,transitionChosen=0;
    const signature=signatureCounts();
    for(const event of events||[]){
      const choices=event.alternatives||[];
      const available=new Set(choices.map(a=>classify(event.origin,a)).filter(Boolean));
      // Only meaningful comparisons where two different routes were viable.
      if(event.to==='goal')continue;
      const actual=choices.find(a=>a.id===event.to&&a.type===event.type)||{type:event.type,arrival:event.intended};
      const selected=classify(event.origin,actual);
      if(!selected)continue;
      decisions++;
      available.add(selected);
      for(const k of available)offered[k]++;
      chosen[selected]++;
      const availableSignatures=new Set(choices.flatMap(a=>signatureMatches(event,a)));
      const actualSignatures=new Set(signatureMatches(event,actual));
      for(const k of availableSignatures){signature[k].offered++;if(actualSignatures.has(k))signature[k].chosen++;}
      // Count direct opportunities against a recovering opposition, not simply the scenario name.
      if(event.goalSide<=6&&Number.isFinite(event.goalSide)&&available.has('vertical')){transitionOffered++;if(selected==='vertical')transitionChosen++;}
    }
    return {offered,chosen,decisions,transitionOffered,transitionChosen,signature};
  }
  function report(rows){
    const offered=empty(),chosen=empty(),expected=empty();let decisions=0,plays=0,transitionOffered=0,transitionChosen=0;
    const signature=signatureCounts();
    for(const row of rows||[]){
      const s=row.style;
      if(!s||!Number.isInteger(s.decisions)||s.decisions<1)continue;
      if(!keys.every(k=>Number.isInteger(s.offered?.[k])&&Number.isInteger(s.chosen?.[k])&&s.chosen[k]>=0&&s.offered[k]>=s.chosen[k]&&s.offered[k]<=s.decisions)||keys.reduce((n,k)=>n+s.chosen[k],0)!==s.decisions)continue;
      plays++;decisions+=s.decisions;
      for(const k of signatureKeys){const v=s.signature?.[k];if(v&&Number.isInteger(v.offered)&&Number.isInteger(v.chosen)&&v.chosen>=0&&v.chosen<=v.offered&&v.offered<=s.decisions){signature[k].offered+=v.offered;signature[k].chosen+=v.chosen;if(v.chosen>0)signature[k].attacks++;}}
      for(const k of keys){offered[k]+=s.offered[k];chosen[k]+=s.chosen[k]}
      if(Number.isInteger(s.transitionOffered)&&Number.isInteger(s.transitionChosen)&&s.transitionChosen>=0&&s.transitionChosen<=s.transitionOffered&&s.transitionOffered<=s.decisions){transitionOffered+=s.transitionOffered;transitionChosen+=s.transitionChosen;}
    }
    // Independent decisions offer either two or three styles. Equal weight per
    // available style gives a descriptive baseline, not a probability model.
    // With three styles the number of all-three offers is reconstructible from
    // the saved totals, so existing first-attempt results remain compatible.
    const triple=keys.reduce((n,k)=>n+offered[k],0)-2*decisions;
    const valid=decisions>0&&triple>=0&&triple<=decisions&&keys.every(k=>offered[k]>=triple);
    for(const k of keys)expected[k]=valid?(offered[k]-triple)/2+triple/3:0;
    const base={decisions,plays,offered,chosen,expected,transitionOffered,transitionChosen,signature};
    if(!decisions)return {...base,status:'insufficient',name:'No passing sample',detail:'No comparable passing decisions yet.'};
    if(!valid)return {...base,status:'insufficient',name:'Not enough independent choices',detail:'More comparable passing decisions are needed.'};
    const candidates=keys.map(key=>({key,count:chosen[key],edge:chosen[key]-expected[key]})).sort((a,b)=>b.edge-a.edge||b.count-a.count);
    const top=candidates[0],second=candidates[1];
    if(top.count<3||top.edge<1.5||top.edge-second.edge<1)return {...base,status:'mixed',name:'Mixed attacking style',detail:'You use different routes according to the options available.',confidence:'No clear preference yet.'};
    const matches=signatureKeys.filter(k=>signatures[k].groups.includes(top.key)&&signature[k].chosen>=3&&signature[k].attacks>=2&&signature[k].chosen/signature[k].offered>=2/3).sort((a,b)=>signature[b].chosen-signature[a].chosen);
    if(matches.length&&(!matches[1]||signature[matches[0]].chosen>signature[matches[1]].chosen)){
      const k=matches[0],{offered:n,chosen:m}=signature[k],{groups,...profile}=signatures[k];
      return {...base,status:'match',key:top.key,...profile,evidence:'Chose this route on '+m+' of '+n+' occasions when available.',confidence:'An attacking-style parallel, not a full managerial assessment.'};
    }
    const profile=profiles[top.key];
    const counter=top.key==='vertical'&&transitionOffered>=3&&transitionChosen>=3&&transitionChosen/transitionOffered>=2/3;
    return {...base,status:'match',key:top.key,...profile,
      ...(counter?{name:'Counter-attacking tendency',coach:'José Mourinho',team:'Real Madrid (2010–2013)',detail:'You favour direct passes when the opposition leave space behind.',source:'https://learning.coachesvoice.com/cv/jose-mourinho-roma/'}:{}),
      evidence:'Chose '+({combination:'short combinations',vertical:'direct play',wide:'wide play'}[top.key])+' on '+top.count+' of '+offered[top.key]+' occasions when available.',
      confidence:'A passing-style comparison, not a full managerial assessment.'};
  }
  function collectIndependent(events){
    const eligible=(events||[]).filter(e=>{
      const choices=e.alternatives||[],actual=choices.find(a=>a.id===e.to&&a.type===e.type);
      return !!actual&&new Set(choices.map(a=>classify(e.origin,a)).filter(Boolean)).size>=2;
    });
    return collect(eligible);
  }
  // Short sessions still yield a descriptive report. A tentative comparison
  // is not the same as a repeated, opportunity-adjusted preference.
  function independentReport(rows,completedRows=[]){
    const r=report(rows);
    const valid=r.decisions>0&&Math.abs(keys.reduce((n,k)=>n+r.expected[k],0)-r.decisions)<1e-6;
    if(valid&&r.decisions>=8&&r.plays>=3)return r;
    if(valid){
      const ranked=keys.map(key=>({key,count:r.chosen[key],edge:r.chosen[key]-r.expected[key]})).sort((a,b)=>b.edge-a.edge||b.count-a.count);
      const top=ranked[0],second=ranked[1];
      if(top.count>0&&top.edge>0&&top.edge>second.edge){
        const profile=r.status==='match'?r:profiles[top.key];
        return {...r,...profile,status:'tentative',key:top.key,
          detail:'Your early choices lean towards '+({combination:'short combinations',vertical:'forward passes into space',wide:'wide play'}[top.key])+'.',
          evidence:'Chose this route on '+top.count+' of '+r.offered[top.key]+' available occasions.',
          confidence:'Early comparison from '+r.decisions+' comparable passes.'};
      }
      return {...r,status:'mixed',name:'Mixed attacking style',coach:undefined,team:undefined,source:undefined,evidence:undefined,detail:'You used different passing routes in '+r.decisions+' comparable decisions.',confidence:''};
    }
    // If first attempts offered no comparable alternatives, describe what was
    // actually played in the completed attacks without inferring a preference.
    const observed=report(completedRows);
    if(observed.decisions>0){
      const ranked=keys.slice().sort((a,b)=>observed.chosen[b]-observed.chosen[a]);
      const k=ranked[0],n=observed.chosen[k],clear=n>observed.chosen[ranked[1]];
      return {...r,status:'observed',name:clear?profiles[k].name:'Mixed attacking style',coach:undefined,team:undefined,source:undefined,
        detail:clear?'Your completed attacks most often used '+({combination:'short combinations',vertical:'forward passes into space',wide:'wide play'}[k])+'.':'Your completed attacks used a mix of passing routes.',
        evidence:clear?n+' of '+observed.decisions+' classified passes in completed attacks.':observed.decisions+' classified passes in completed attacks.',
        confidence:'Observed routes, not an independent preference.'};
    }
    return {...r,status:'observed',name:'No passing pattern recorded',coach:undefined,team:undefined,source:undefined,evidence:undefined,detail:'No classified passing route was recorded in these attacks.',confidence:''};
  }
  g.FTStyle={classify,collect,report,collectIndependent,independentReport,profiles,signatures,signatureMatches};
})(globalThis);
