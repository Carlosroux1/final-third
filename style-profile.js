/* Descriptive attacking tendencies. Independent of score and match outcome. */
(function(g){
  const profiles={
    combination:{name:'Combination play',coach:'Pep Guardiola · Manchester City (2016–2026)',detail:'Short combinations and patient support, associated with Guardiola’s possession play.',source:'https://learning.coachesvoice.com/cv/pep-guardiola-man-city-tactics-2016-2026/'},
    vertical:{name:'Vertical attack',coach:'Jürgen Klopp · Liverpool (2015–2024)',detail:'Direct forward progression and passes into runners, associated with Klopp’s attacks.',source:'https://learning.coachesvoice.com/cv/jurgen-klopp-tactics-liverpool/'},
    wide:{name:'Wide progression',coach:'Antonio Conte · Inter Milan (2019–2021)',detail:'Using wide outlets and deliveries into central areas, a feature of Conte’s wing-back system.',source:'https://learning.coachesvoice.com/cv/wing-backs-football-tactics-explained-conte-tuchel/'}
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
    if(option.type==='ground'&&Math.hypot(dx,dy)<=20)return 'combination';
    return null;
  }
  function collect(events){
    const offered=empty(),chosen=empty();let decisions=0;
    for(const event of events||[]){
      const choices=event.alternatives||[];
      const available=new Set(choices.map(a=>classify(event.origin,a)).filter(Boolean));
      // Only meaningful comparisons where two different routes were viable.
      if(available.size<2)continue;
      const actual=choices.find(a=>a.id===event.to&&a.type===event.type);
      const selected=classify(event.origin,actual);
      if(!selected)continue;
      decisions++;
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
    const candidates=keys.filter(k=>offered[k]>=4).map(k=>({key:k,rate:chosen[k]/offered[k]})).sort((a,b)=>b.rate-a.rate);
    const top=candidates[0],second=candidates[1];
    const base={decisions,plays,offered,chosen};
    if(decisions<8||plays<3||!second)return {...base,status:'insufficient',name:'More decisions needed',detail:'Choose between different viable attacking routes across at least three plays.'};
    if(top.rate<.55||top.rate-second.rate<.15||chosen[top.key]<4)return {...base,status:'mixed',name:'Adaptable attacking style',detail:'Your decisions vary with the available routes; no single coaching comparison stands out.'};
    const p=profiles[top.key];
    return {...base,status:'match',key:top.key,...p,evidence:chosen[top.key]+' of '+offered[top.key]+' comparable opportunities used this route.'};
  }
  g.FTStyle={classify,collect,report,profiles};
})(globalThis);
