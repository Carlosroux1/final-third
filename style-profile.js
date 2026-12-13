/* Descriptive attacking tendencies. Independent of score and match outcome. */
(function(g){
  const profiles={
  "combination": {
    "name": "Combination play",
    "coach": "Pep Guardiola (Barcelona, 2008–2012) / Johan Cruyff (Barcelona, 1988–1996) / Rinus Michels (Ajax, 1965–1971)",
    "detail": "Short passing and positional support.",
    "source": "https://learning.coachesvoice.com/cv/positional-play-football-tactics-explained-guardiola-cruyff-manchester-city/"
  },
  "vertical": {
    "name": "Vertical attack",
    "coach": "Jürgen Klopp (Liverpool, 2015–2024) / José Mourinho (Real Madrid, 2010–2013)",
    "detail": "Forward progression into space and rapid attacking transitions.",
    "source": "https://learning.coachesvoice.com/cv/attacking-transitions-football-tactics-explained-klopp-liverpool-mourinho/"
  },
  "wide": {
    "name": "Wide progression",
    "coach": "Antonio Conte (Inter, 2019–2021) / Thomas Tuchel (Chelsea, 2021–2022) / Gian Piero Gasperini (Atalanta, 2016–2025)",
    "detail": "Wide outlets and combinations leading into central areas.",
    "source": "https://learning.coachesvoice.com/cv/wing-backs-football-tactics-explained-conte-tuchel/"
  }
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
    const offered=empty(),chosen=empty();let decisions=0;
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
    }
    return {offered,chosen,decisions};
  }
  function report(rows){
    const offered=empty(),chosen=empty();let decisions=0,plays=0;
    for(const row of rows||[]){
      const s=row.style;
      if(!s||!Number.isInteger(s.decisions)||s.decisions<1)continue;
      if(!keys.every(k=>Number.isInteger(s.offered?.[k])&&Number.isInteger(s.chosen?.[k])&&s.chosen[k]>=0&&s.offered[k]>=s.chosen[k]&&s.offered[k]<=s.decisions)||keys.reduce((n,k)=>n+s.chosen[k],0)!==s.decisions)continue;
      plays++;decisions+=s.decisions;
      for(const k of keys){offered[k]+=s.offered[k];chosen[k]+=s.chosen[k]}
    }
    const base={decisions,plays,offered,chosen};
    if(!decisions)return {...base,status:'insufficient',name:'Finishing-only sample',detail:'No passing preference recorded. Build a chance before shooting.'};
    const candidates=keys.filter(k=>chosen[k]>0).map(k=>({key:k,count:chosen[k]})).sort((a,b)=>b.count-a.count);
    const top=candidates[0],second=candidates[1];
    if(second&&top.count===second.count)return {...base,status:'mixed',name:'Mixed attacking style',coach:profiles[top.key].coach+'; '+profiles[second.key].coach,detail:'Your two most used routes were equally frequent.',confidence:'Tentative descriptive parallels, not a unique coach match.'};
    const p=profiles[top.key],confidence=decisions<8||plays<3?'Tentative: small sample.':'Descriptive comparison, not a measured coach match.';
    return {...base,status:'match',key:top.key,...p,confidence,evidence:top.count+' of '+decisions+' observed pass choices used this route.'};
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
    if(r.decisions<8||r.plays<3)return {name:'Not enough independent choices',detail:'At least eight comparable passing decisions across three first attempts are required for a coaching comparison.',confidence:'No coach match assigned.'};
    return r;
  }
  g.FTStyle={classify,collect,report,collectIndependent,independentReport,profiles};
})(globalThis);
