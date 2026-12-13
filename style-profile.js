/* Descriptive attacking tendencies. Independent of score and match outcome. */
(function(g){
  const profiles={
    combination:{name:'Combination play',coach:'Pep Guardiola',team:'Manchester City (2016–2026)',detail:'You favour short passes and combinations when more direct options are available.',source:'https://learning.coachesvoice.com/cv/pep-guardiola-man-city-tactics-2016-2026/'},
    vertical:{name:'Direct football',coach:'Jürgen Klopp',team:'Liverpool (2015–2024)',detail:'You favour forward passes into space or behind the defensive line.',source:'https://learning.coachesvoice.com/cv/jurgen-klopp-tactics-liverpool/'},
    wide:{name:'Wide combinations',coach:'Antonio Conte',team:'Inter (2019–2021)',detail:'You favour switches of play and deliveries from wide areas.',source:'https://learning.coachesvoice.com/cv/antonio-conte-tottenham-nuno-espirito-santo/'}
  };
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
      // Count direct opportunities against a recovering opposition, not simply the scenario name.
      if(event.goalSide<=6&&Number.isFinite(event.goalSide)&&available.has('vertical')){transitionOffered++;if(selected==='vertical')transitionChosen++;}
    }
    return {offered,chosen,decisions,transitionOffered,transitionChosen};
  }
  function report(rows){
    const offered=empty(),chosen=empty(),expected=empty();let decisions=0,plays=0,transitionOffered=0,transitionChosen=0;
    for(const row of rows||[]){
      const s=row.style;
      if(!s||!Number.isInteger(s.decisions)||s.decisions<1)continue;
      if(!keys.every(k=>Number.isInteger(s.offered?.[k])&&Number.isInteger(s.chosen?.[k])&&s.chosen[k]>=0&&s.offered[k]>=s.chosen[k]&&s.offered[k]<=s.decisions)||keys.reduce((n,k)=>n+s.chosen[k],0)!==s.decisions)continue;
      plays++;decisions+=s.decisions;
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
    const base={decisions,plays,offered,chosen,expected,transitionOffered,transitionChosen};
    if(!decisions)return {...base,status:'insufficient',name:'No passing sample',detail:'No comparable passing decisions yet.'};
    if(!valid)return {...base,status:'insufficient',name:'Not enough independent choices',detail:'More comparable passing decisions are needed.'};
    const candidates=keys.map(key=>({key,count:chosen[key],edge:chosen[key]-expected[key]})).sort((a,b)=>b.edge-a.edge||b.count-a.count);
    const top=candidates[0],second=candidates[1];
    if(top.count<3||top.edge<1.5||top.edge-second.edge<1)return {...base,status:'mixed',name:'Mixed attacking style',detail:'You use different routes according to the options available.',confidence:'No clear preference yet.'};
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
  function independentReport(rows){
    const r=report(rows);
    if(r.decisions<8||r.plays<3)return {...r,status:'insufficient',name:'Not enough independent choices',coach:undefined,team:undefined,source:undefined,evidence:undefined,detail:r.decisions+' comparable passes in '+r.plays+' attacks. Need at least 8 across 3.',confidence:''};
    return r;
  }
  g.FTStyle={classify,collect,report,collectIndependent,independentReport,profiles};
})(globalThis);
