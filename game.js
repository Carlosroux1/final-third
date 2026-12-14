(function() {
  const E = FTPossession,
    $ = id => document.getElementById(id),
    NS = 'http://www.w3.org/2000/svg';
  const utc = new Date().toISOString().slice(0, 10),
    key = 'ft-single-attempt-daily-' + utc;
  let mode = 'daily',
    order = [],
    i = 0,
    scores = [], firstAttempts=[], firstInProgress=false,
    s, phase = 'ready',
    raf = 0,
    last = 0,
    selected = null,
    runPreview = [],
    replayFrames = [],
    currentOptions = [],
    slots = [],
    slotOwner = null,
    optionsAt = -Infinity,
    carrySample = Infinity,
    holdUntil = 0,
    shotAim=null, shotMenu=false, inspecting=false, settlingUntil=0, openingRead=false, pausedRead=0, targetMenu=false, trainingUntil=0;
  $('day').textContent = utc;

  function rng(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296
    }
  }

  function buildOrder(m){
    const rand = m === 'daily' ? rng(Number(utc.replaceAll('-', ''))) : Math.random;
    let order = E.formations.map((_, k) => ({
      k,
      mirror: rand() < .5,
      variation: rand() < .5
    }));
    for (let j = order.length - 1; j > 0; j--) {
      let k = Math.floor(rand() * (j + 1));
      [order[j], order[k]] = [order[k], order[j]]
    }
    order = m==='training'?[{k:0,mirror:false}]:order.slice(0, 6);
    // Alternate actual opening flank after shuffling. Central starts stay central.
    const firstRight=rand()<.5;
    order.forEach((entry,j)=>{
      const f=E.formations[entry.k],carrier=entry.variation?f.alternate.carrier:f.carrier;
      const y=entry.variation&&f.alternate.positions?.[carrier]?f.alternate.positions[carrier][1]:f.a.find(a=>a[0]===carrier)[2];
      const right=(j%2===0)===firstRight;
      entry.mirror=(y>185)!==right;
    });
    return order;
  }
  function readDailyScores(expectedOrder){
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'null');
      const valid=Array.isArray(saved)&&saved.length>0&&saved.length<=expectedOrder.length&&saved.every((row,j)=>
        row?.n===E.init(expectedOrder[j].k,expectedOrder[j].mirror,expectedOrder[j].variation).name&&Number.isFinite(row.points)&&row.points>=0&&row.points<=100&&
        typeof row.outcome==='string'&&typeof row.passed==='boolean'&&Number.isFinite(row.passes)&&row.grade&&Object.entries(FTGrading.METRICS).every(([k,max])=>Number.isFinite(row.grade[k])&&row.grade[k]>=0&&row.grade[k]<=max)&&row.assessment?.status==='complete'&&Number.isFinite(row.assessment.score)&&Object.entries(FTGrading.IQ_METRICS).every(([k,max])=>Number.isFinite(row.assessment.parts?.[k])&&row.assessment.parts[k]>=0&&row.assessment.parts[k]<=max));
      return valid?saved:[];
    }catch{return []}
  }
  function readFirstAttempts(){
    return readDailyScores(buildOrder('daily')).map(row=>row.assessment);
  }
  function assessedAttempts(rows){
    return rows.filter(a=>a?.status==='complete'&&Number.isFinite(a.score)&&a.parts&&Object.entries(FTGrading.IQ_METRICS).every(([k,max])=>Number.isFinite(a.parts[k])&&a.parts[k]>=0&&a.parts[k]<=max));
  }
  function init(m,fresh=false) {
    cancelAnimationFrame(raf);
    $('game').classList.remove('playing');
    mode = m;
    i = 0;
    scores = [];firstAttempts=[];firstInProgress=false;
    if(m==='daily')firstAttempts=readFirstAttempts();
    $('restartPlay').classList.toggle('hide',m==='daily');
    order=buildOrder(m);
    $('welcome').classList.add('hide');
    $('sessionNav').classList.remove('hide');
    $('sessionMode').textContent=m==='daily'?'Daily challenge':m==='training'?'Training':'Free play';
    $('game').classList.toggle('training',m==='training');
    $('showShortcuts').checked=false;$('game').classList.remove('shortcuts');
    $('game').classList.remove('hide');
    $('finish').classList.add('hide');
    $('shareStatus').textContent = '';
    if(m==='daily'){
      scores=readDailyScores(order);
      if(scores.length===order.length){finish();return}
      i=scores.length;
    }
    load()
  }

  function passMenu(id = null) {
    selected=id;targetMenu=false;settlingUntil=0;shotMenu=false;shotAim=null;runPreview=[];
    const picking=id!==null,wide=picking&&E.canCross(s,id);
    $('game').classList.toggle('picking',picking);
    $('game').classList.remove('shooting','targeting');
    $('actions').classList.toggle('hide',picking);
    $('passTypes').classList.toggle('hide',!picking);
    $('aerial').classList.toggle('hide',!picking);
    $('shotTypes').classList.add('hide');
    $('cross').classList.toggle('hide',!wide);
    $('choices').classList.toggle('hide',picking||!$('showShortcuts').checked);
    $('hint').textContent=picking?'Pick a pass':mode==='training'?(s.passes?'Pass again or shoot':'Tap a teammate to pass'):'';
  }
  function choosePass(){
    if(phase!=='live'||inspecting||shotMenu||selected!==null||targetMenu)return;
    pausedRead=Math.max(0,holdUntil-performance.now());cancelAnimationFrame(raf);
    holdUntil=0;settlingUntil=0;trainingUntil=0;targetMenu=true;
    $('game').classList.add('targeting');$('actions').classList.add('hide');$('aerial').classList.remove('hide');
    $('hint').textContent='Tap a teammate to pass';hud();controls();draw(s);
  }

  function selectReceiver(id) {
    if (phase !== 'live' || inspecting || id === s.carrier) return;
    if (selected === id) return resumePlay();
    if(selected===null&&!targetMenu&&!shotMenu)pausedRead=Math.max(0,holdUntil-performance.now());
    trainingUntil=0;
    cancelAnimationFrame(raf);
    passMenu(id);
    $('status').textContent = 'Paused';
    holdUntil=0;
    hud();
    $('passLabel').textContent = E.passChoice(s,id,'feet') ? 'To feet' : 'Tight lane';
    $('strongLabel').textContent=E.passChoice(s,id,'strong')?'Fast to feet':'Tight lane';
    $('loftLabel').textContent = E.passChoice(s,id,'loft') ? 'To player' : 'Tight lane';
    const player = s.a.find(p=>p.id===id), a=FTPlayers.stats(player);
    $('hint').textContent='Pass to No. '+id;
    for (const [type,label,color] of [['through','throughLabel','#48e5c2'],['lobThrough','lobLabel','#83e9ff']]) {
      const pass = E.passChoice(s,id,type);
      const tag = $(label);
      tag.textContent = 'Tight lane';
      tag.style.color = '';
      if (!pass) continue;
      const {x,y} = pass.arrival;
      const metres = Math.hypot(x-player.x,y-player.y)/E.pitch.scale;
      tag.textContent = Math.round(metres) + ' m ahead';
      tag.style.color = color;
      runPreview.push({id,x,y,color,type});
    }
    draw(s);
    controls();
    $('pass').focus({preventScroll:true});
  }

  function chooseShot(aim=null){
    if(phase!=='live'||s.objective==='retain'||inspecting||(mode==='training'&&!s.passes))return;
    if(shotMenu){if(aim!==null){shotAim=aim;draw(s)}return;}
    if(selected===null&&!targetMenu)pausedRead=Math.max(0,holdUntil-performance.now());
    cancelAnimationFrame(raf);passMenu();shotMenu=true;shotAim=aim;holdUntil=0;
    $('game').classList.add('shooting');
    $('choices').classList.add('hide');$('actions').classList.add('hide');
    $('shotTypes').classList.remove('hide');$('hint').textContent='Pick your shot';
    $('status').textContent='Paused';hud();controls();draw(s);
    $('driven').focus({preventScroll:true});
  }

  function resumePlay() {
    if (selected === null&&!shotMenu&&!targetMenu) return;
    passMenu();
    last = performance.now();
    holdUntil=mode==='training'?0:last+pausedRead;pausedRead=0;
    hud();controls();
    // A pause is not time spent waiting for a covered slot to clear.
    for (const slot of slots) if (slot?.closedAt != null) slot.closedAt = last;
    draw(s);
    raf = requestAnimationFrame(tick);
  }

  function skillControl() {
    const button=$('skill');
    const busy=s.touch || s.clock>s.recoverUntil;
    button.disabled=phase!=='live'||!!busy||mode==='training'||shotMenu||targetMenu||selected!==null||inspecting;
    const label=s.touch?'Feinting':busy?'Recovering':'Skill move';
    if($('skillLabel').textContent!==label) $('skillLabel').textContent=label;
  }

  function controls() {
    skillControl();
    const live = phase === 'live';
    $('dribble').disabled=!live||mode==='training'||shotMenu||targetMenu||selected!==null||inspecting;
    $('passAction').disabled=!live||shotMenu||targetMenu||selected!==null||inspecting;
    for(const id of ['driven','finesse','chip','shotBack'])$(id).disabled=!live||!shotMenu||inspecting;
    $('shot').disabled = !live || shotMenu || targetMenu || selected!==null || inspecting || s.objective === 'retain'||(mode==='training'&&!s.passes);
    for (const id of ['pass','strong','through','lob','loft','cross']) $(id).disabled = !live||shotMenu||selected===null||inspecting;
    $('back').disabled=!live||inspecting||(!targetMenu&&selected===null);
    $('choices').querySelectorAll('button').forEach(b => b.disabled = !live || shotMenu || inspecting || !b.available)
  }

  // Recheck lanes frequently without moving a player's button when ranks change.
  function receivers(force = false) {
    const now = performance.now();
    if (!force && now - optionsAt < 240) return;
    optionsAt = now;
    const ranked = E.options(s, 'ground', Infinity);
    const box = $('choices');
    if (slotOwner !== s.carrier) {
      slots = [null, null, null];
      slotOwner = s.carrier;
    }
    slots = slots.map(slot => {
      if (!slot) return null;
      const choice = ranked.find(o => o.id === slot.id);
      if (choice) return {...slot, choice, closedAt:null};
      const closedAt = slot.closedAt ?? now;
      if (now - closedAt >= 1250) return null;
      return {...slot, choice:null, closedAt};
    });
    const unused = ranked.filter(o => !slots.some(slot => slot?.id === o.id));
    currentOptions = [];
    for (let j=0; j<3; j++) {
      let b = box.children[j];
      if (!b) {
        b = document.createElement('button');
        b.append(document.createElement('span'),document.createElement('small'));
        b.onpointerdown = () => { b.pressedId = b.receiver };
        b.onpointercancel = () => { b.pressedId = null };
        b.onclick = e => {
          const id = e.detail && b.pressedId ? b.pressedId : b.receiver;
          b.pressedId = null;
          if (id != null) selectReceiver(id);
        };
        box.append(b);
      }
      if (!slots[j] && unused.length) {
        const choice = unused.shift();
        slots[j] = {id:choice.id,choice,closedAt:null};
      }
      const slot = slots[j], o = slot?.choice;
      if (o) currentOptions.push(o);
      b.receiver = slot?.id;
      b.available = !!o;
      b.classList.toggle('lane-open', !!o);
      b.classList.toggle('lane-covered', !o);
      const name = slot ? 'No. ' + slot.id : '—';
      const detail = !o ? 'Covered' : E.canCross(s,o.id) ? 'Cross option' :
        o.type==='loft' ? 'Lofted pass' : o.room>=16.2 ? 'Open pass' : 'Pass';
      if (b.firstChild.textContent !== name) b.firstChild.textContent = name;
      if (b.lastChild.textContent !== detail) b.lastChild.textContent = detail;
    }
    controls();
  }

  function saveDaily(){try{localStorage.setItem(key,JSON.stringify(scores));return true}catch{return false}}
  function load() {
    firstInProgress=false;
    cancelAnimationFrame(raf);
    holdUntil=0;
    openingRead=false;pausedRead=0;trainingUntil=0;
    $('gradeDetails').open=false;
    phase = 'ready';
    slotOwner = null;
    $('game').classList.remove('playing','reviewing');
    $('game').classList.add('briefing');
    replayFrames = [];
    carrySample = Infinity;
    $('next').disabled = false;
    $('replay').disabled = false;
    s = E.init(order[i].k, order[i].mirror,order[i].variation);
    $('round').textContent = 'Play ' + (i + 1) + ' / ' + order.length;
    $('match').textContent = s.club && s.opponent ? s.club + ' vs ' + s.opponent : s.score;
    $('name').textContent = s.name.split(' · ')[1] || s.name;
    $('context').textContent = s.context;
    $('tactic').textContent = s.goalDetail || s.instruction || '';
    $('goalTitle').textContent=s.goalTitle||'Create a chance';
    $('briefing').textContent=s.lesson||s.context;
    $('examplePlay').textContent=mode==='training'||firstAttempts[i]?s.instruction:'';
    const h=E.holder(s),lateral=(h.y-E.pitch.cy)/E.pitch.scale,flank=lateral<0?'left':'right',zone=Math.abs(lateral)<6?'centrally':Math.abs(lateral)<19?'in the '+flank+' half-space':'on the '+flank+' flank';
    $('defenseShape').textContent='No. '+h.id+' starts '+zone+'. '+s.defenseCue;
    $('scenarioContext').textContent=mode==='training'?'No time limit.':s.decisionCue;
    $('matchDetails').open=false;
    $('missionLive').textContent=s.goalTitle;
    $('playNumber').textContent=(i+1)+' / '+order.length;
    $('missionInstruction').textContent=s.goalDetail||s.instruction||'';
    $('openingInstruction').textContent=mode==='training'?'Choose any action when ready.':'Players begin moving after 3 seconds.';
    if(mode==='training'){$('name').textContent='Learn the controls';$('goalTitle').textContent='Complete a pass, then shoot';$('tactic').textContent='Complete a pass, then shoot.';$('missionLive').textContent='Pass, then shoot';}
    const src = $('matchSource');
    src.replaceChildren();
    if (s.source) {
      const link = document.createElement('a');
      link.href = s.source;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Original match analysis';
      src.append(link)
    }
    $('status').textContent = 'Tap Play.';
    $('objective').textContent = s.goalTitle || 'Create a clear chance';
    $('feedback').classList.add('hide');
    $('start').classList.remove('hide');
    passMenu();
    receivers(true);
    hud();
    draw(s)
  }

  let flightMessage='';
  function hud() {
    const settling=phase==='live'&&settlingUntil>0&&selected===null&&!shotMenu&&!targetMenu;
    const count=phase==='live'&&selected===null&&!shotMenu&&!targetMenu&&!inspecting?Math.max(0,Math.ceil((holdUntil-performance.now())/1000)):0;
    const message=phase==='flight'?flightMessage:phase!=='live'?'':inspecting||selected!==null||shotMenu||targetMenu?'Paused':mode==='training'?(trainingUntil>0?'Watch the runs':'Your turn'):count?(openingRead?'Players start moving in '+count+'s':'Play resumes in '+count+'s'):s.keeperRush?'Keeper coming out':(s.pressure?.danger||0)>.65?'Man on!':s.touch?'Skill move':s.dribbling?'Driving forward':settling?'First touch':(s.pressure?.danger||0)>.25?'Under pressure':'In possession';
    $('countdown').classList.toggle('hide',!message);
    if($('countdown').textContent!==message)$('countdown').textContent=message;
    const active = phase === 'live' && !count && !settling && selected===null && !shotMenu && !inspecting && s.pressure !== null;
    $('decision').classList.toggle('inactive', !active);
    $('decisionTime').textContent = phase==='flight'?'In flight':phase==='ready'?'Ready':phase==='done'?'Complete':active?(s.speed<.4?'Under pressure':'Closing down'):(selected!==null||shotMenu||inspecting?'Paused':settling?'Team adjusting':count?'Read the pitch':'Space available');
    const time = s.clock;
    $('clock').textContent = mode==='training'?'Untimed':time.toFixed(1)+'s';
    $('game').classList.toggle('in-flight',phase==='flight');
    $('game').classList.toggle('choosing',selected!==null||shotMenu||targetMenu);
    $('decisionTime').textContent=mode==='training'&&phase==='live'&&trainingUntil===0&&selected===null&&!shotMenu&&!targetMenu?'Your turn':$('decisionTime').textContent;
    $('bar').style.width = 100 * time / 35 + '%';
    $('chain').textContent = s.passes + ' completed ' + (s.passes === 1 ? 'pass' : 'passes');
    $('sequence').textContent = s.history.slice(-6).map(h => h.from + ' → ' + (h.to === 'goal' ? 'shot' : h
      .to)).join('  ·  ')
  }

  function el(tag, attrs, text) {
    let e = document.createElementNS(NS, tag);
    for (let [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text !== undefined) e.textContent = text;
    $('world').append(e);
    return e
  }

  function line(x1, y1, x2, y2, extra = {}) {
    el('line', {
      x1,
      y1,
      x2,
      y2,
      stroke: '#91b5a6',
      'stroke-width': 1.1,
      ...extra
    })
  }

  function field() {
    const P = E.pitch;
    el('rect', {
      x: P.view.x,
      y: P.view.y,
      width: P.view.width,
      height: P.view.height,
      fill: '#102b27'
    });
    for (let k = 0; k < 10; k++) el('rect', {
      x: P.left + k * P.width / 10,
      y: P.top,
      width: P.width / 10,
      height: P.height,
      fill: k % 2 ? '#1c493e' : '#163d35'
    });
    let a = {
      fill: 'none',
      stroke: '#91b5a6',
      'stroke-width': 1.05
    };
    el('rect', {
      x: P.left,
      y: P.top,
      width: P.width,
      height: P.height,
      ...a
    });
    line(P.cx, P.top, P.cx, P.bottom);
    el('circle', {
      cx: P.cx,
      cy: P.cy,
      r: P.centerRadius,
      ...a
    });
    el('circle', {
      cx: P.cx,
      cy: P.cy,
      r: 1.2,
      fill: '#91b5a6'
    });
    for (const right of [false, true]) {
      const edge = right ? P.right : P.left,
        sign = right ? -1 : 1;
      for (const [depth, w] of [
          [P.penaltyDepth, P.penaltyWidth],
          [P.goalAreaDepth, P.goalAreaWidth]
        ]) el('rect', {
        x: right ? edge - depth : edge,
        y: P.cy - w / 2,
        width: depth,
        height: w,
        ...a
      });
      const spot = edge + sign * P.penaltySpot;
      el('circle', {
        cx: spot,
        cy: P.cy,
        r: 1.25,
        fill: '#91b5a6'
      });
      const arcX = edge + sign * P.penaltyDepth,
        dy = Math.sqrt(P.centerRadius ** 2 - (P.penaltyDepth - P.penaltySpot) ** 2);
      el('path', {
        d: 'M ' + arcX + ' ' + (P.cy - dy) + ' A ' + P.centerRadius + ' ' + P.centerRadius + ' 0 0 ' + (
          right ? 0 : 1) + ' ' + arcX + ' ' + (P.cy + dy),
        ...a
      });
      el('rect', {
        x: right ? edge : edge - P.goalDepth,
        y: P.goalTop,
        width: P.goalDepth,
        height: P.goalWidth,
        fill: '#91b5a6',
        'fill-opacity': .12,
        stroke: '#f5f5e9',
        'stroke-width': 1
      });
      for (let n = 1; n < 5; n++) line(right ? edge : edge - P.goalDepth, P.goalTop + n * P.goalWidth / 5,
        right ? edge + P.goalDepth : edge, P.goalTop + n * P.goalWidth / 5, {
          stroke: '#c6d5ce',
          'stroke-opacity': .4,
          'stroke-width': .6
        });
    }
    for (const x of [P.left, P.right])
      for (const y of [P.top, P.bottom]) {
        let dx = x === P.left ? 1 : -1,
          dy = y === P.top ? 1 : -1;
        el('path', {
          d: 'M ' + (x + dx * P.cornerRadius) + ' ' + y + ' Q ' + (x + dx * P.cornerRadius * .7) + ' ' +
            (y + dy * P.cornerRadius * .7) + ' ' + x + ' ' + (y + dy * P.cornerRadius),
          ...a
        });
      }
  }
  // The field is immutable. Each player and run keeps its own SVG elements.
  let fieldReady = false;
  const nodes = new Map();

  function marker(key, tag, attrs, label) {
    let node = nodes.get(key);
    if (!node) {
      node = el(tag, attrs, label);
      nodes.set(key, node);
    }
    for (const [name, value] of Object.entries(attrs)) {
      if (node.getAttribute(name) !== String(value)) node.setAttribute(name, value);
    }
    if(label!==undefined&&node.textContent!==String(label))node.textContent=String(label);
    return node;
  }

  function draw(q) {
    if (!fieldReady) {
      field();
      fieldReady = true
    }
    const r = E.pitch.markerRadius;
    const controlled = phase==='replay' ? q.controlled : (phase==='ready'||phase==='live')&&!q.terminal ? q.carrier : null;
    const lost = phase==='done' && q.terminal==='Tackled' ? q.carrier : null;
    const suggested = selected !== null ? new Set([selected]) : new Set((phase === 'live' || phase === 'ready' ? currentOptions : []).map(o => o.id));
    for (const p of q.d) {
      const at = {
        cx: p.x,
        cy: p.y
      };
      marker('d' + p.id, 'circle', {
        ...at,
        r,
        fill: p.id === 1 ? '#263238' : '#e39994',
        stroke: p.id === 1 ? '#e39994' : '#f1bab5',
        'stroke-width': .8
      });
      marker('dn'+p.id,'text',{x:p.x,y:p.y,transform:'rotate(90 '+p.x+' '+p.y+')','text-anchor':'middle','dominant-baseline':'central',class:'shirt-number',fill:p.id===1?'#e9eeec':'#080e12','pointer-events':'none'},p.id);
      marker('press' + p.id, 'circle', {
        ...at,
        r: r + 3,
        fill: 'none',
        stroke: '#e39994',
        'stroke-width': 1.3,
        visibility: phase === 'live' && q.pressure?.id === p.id ? 'visible' : 'hidden'
      });
    }
    const visible=(phase==='ready'||phase==='live'||phase==='flight')&&!q.terminal;
    const guides=visible?(phase==='flight'?q.movementTargets||[]:E.movementGuides(q)):[];
    // Draw support first, then main paths, to keep the tactical routes legible.
    for(const p of q.a.slice().sort((a,b)=>Number(!!guides.find(z=>z.id===a.id)?.primary)-Number(!!guides.find(z=>z.id===b.id)?.primary))){
      const guide=guides.find(a=>a.id===p.id),show=!!guide&&(phase==='flight'||p.id!==q.carrier);
      const x=guide?.x??p.x,y=guide?.y??p.y,dx=x-p.x,dy=y-p.y,n=Math.hypot(dx,dy);
      const moving=show&&n>=4,primary=!!guide?.primary,color=primary?'#48e5c2':'#b7cfca';
      const opacity=selected!==null||shotMenu?(primary?.50:.19):(primary?.95:.35);
      const ux=n?dx/n:0,uy=n?dy/n:0,headX=x-ux*6,headY=y-uy*6;
      marker('guide'+p.id,'line',{x1:p.x+ux*Math.min(n,8),y1:p.y+uy*Math.min(n,8),x2:x,y2:y,
        stroke:color,'stroke-width':primary?1.7:1.05,'stroke-dasharray':primary?'none':'3 3','stroke-opacity':opacity,
        visibility:moving?'visible':'hidden','pointer-events':'none','data-guide':primary?'primary':'support','data-player':p.id});
      marker('guidehead'+p.id,'path',{d:'M '+(headX-uy*3)+' '+(headY+ux*3)+' L '+x+' '+y+' L '+(headX+uy*3)+' '+(headY-ux*3),fill:'none',stroke:color,'stroke-width':primary?1.9:1.05,'stroke-opacity':opacity,
        visibility:moving?'visible':'hidden','pointer-events':'none'});
      marker('hold'+p.id,'circle',{cx:x,cy:y,r:2.3,fill:'none',stroke:color,'stroke-opacity':opacity,
        visibility:show&&!moving?'visible':'hidden','pointer-events':'none'});
    }
    for(let i=0;i<2;i++){
      const guide=runPreview[i],p=q.a.find(a=>a.id===guide?.id);
      const show=visible&&selected!==null&&!!p&&!!guide&&guide.type==='through';
      marker('preview'+i,'line',{x1:p?.x||0,y1:p?.y||0,x2:guide?.x||0,y2:guide?.y||0,stroke:guide?.color||'#83e9ff','stroke-width':2.3,'stroke-dasharray':'5 2',visibility:show?'visible':'hidden','pointer-events':'none'});
      marker('previewEnd'+i,'circle',{cx:guide?.x||0,cy:guide?.y||0,r:3.2,fill:guide?.color||'#83e9ff',visibility:show?'visible':'hidden','pointer-events':'none'});
    }
    for (const p of q.a) {
      const at = {
          cx: p.x,
          cy: p.y
        },
        carrier = p.id === controlled;
      marker('a' + p.id, 'circle', {
        ...at,
        r,
        fill: carrier ? '#48e5c2' : '#e9eeec',
        stroke: carrier ? '#102b27' : '#a9c6bc',
        'stroke-width': carrier ? 1.5 : .5,
        'data-control': carrier ? 'true' : 'false',
        'data-target': p.id
      });
      marker('n' + p.id, 'text', {
        x: p.x,
        y: p.y,
        transform: 'rotate(90 '+p.x+' '+p.y+')',
        'text-anchor': 'middle',
        'dominant-baseline':'central',
        class:'shirt-number',
        fill: '#080e12',
        'data-target': p.id
      }, p.id);
      const velocity=Math.hypot(p.vx||0,p.vy||0),ux=velocity?(p.vx||0)/velocity:0,uy=velocity?(p.vy||0)/velocity:0;
      const noseX=p.x+ux*(r+2),noseY=p.y+uy*(r+2);
      marker('heading'+p.id,'path',{d:'M '+(noseX-ux*3-uy*2.5)+' '+(noseY-uy*3+ux*2.5)+' L '+noseX+' '+noseY+' L '+(noseX-ux*3+uy*2.5)+' '+(noseY-uy*3-ux*2.5),fill:'none',stroke:carrier?'#48e5c2':'#e9eeec','stroke-width':1.5,visibility:velocity>7&&visible?'visible':'hidden','pointer-events':'none'});

      marker('ring' + p.id, 'circle', {
        ...at,
        r: r + (carrier || lost===p.id ? 4 : 2.6),
        stroke: lost===p.id ? '#e39994' : carrier ? '#48e5c2' : '#e9eeec',
        'stroke-width': carrier || lost===p.id ? 2.4 : 1.2,
        fill: 'none',
        visibility: carrier || lost===p.id || suggested.has(p.id) ? 'visible' : 'hidden',
        'pointer-events':'none'
      });
    }
    const all=[...q.a.map(p=>({...p,key:'a'+p.id,opponent:false})),...q.d.map(p=>({...p,key:'d'+p.id,opponent:true}))];
    const positions=FTLabels.arrange(all,E.pitch.view,r,['a'+controlled,'a'+selected]);
    for(const p of all){
      const label=positions.find(z=>z.key===p.key),x=label?.x??p.x,y=label?.y??p.y;
      marker('role'+p.key,'text',{x,y,transform:'rotate(90 '+x+' '+y+')','text-anchor':'middle','dominant-baseline':'central',class:'position-tag','pointer-events':'none',visibility:label&&(phase==='ready'||$('allPositions').checked||p.key==='a'+controlled||p.key==='a'+selected)?'visible':'hidden','data-role-for':p.key},p.role);
    }
    const ball=phase==='replay'||phase==='flight'||q.terminal?q.ball:displayBall(q);
    marker('shadow','circle',{cx:ball.x,cy:ball.y,r:2.5,fill:'#102622',opacity:ball.height>1?.65:0});
    marker('ball', 'circle', {
      // World +x points toward the top of the rotated pitch. Height never shifts sideways.
      cx:ball.x+Math.min(12,(ball.height||0)*.4),
      cy:ball.y,
      r: 2.6 + Math.min(3,(ball.height || 0) * .11),
      fill: 'white',
      stroke: '#203428',
      'stroke-width': .7
    });
  }

  function readTime(opening=false){
    return opening?3000:0;
  }

  function start() {
    if (phase !== 'ready') return;
    if(mode==='daily'){
      const saved=readDailyScores(order);
      if(saved.length!==i){init('daily');return;}
      // Reserve the attempt before play. Closing/reloading consumes it as an abandoned attack.
      const grade=Object.fromEntries(Object.keys(FTGrading.METRICS).map(k=>[k,0]));grade.total=0;
      const assessment={status:'complete',...FTGrading.assessment({gradeEvents:[]}),style:FTStyle.collectIndependent([])};
      scores[i]={n:s.name,mission:s.goalTitle,points:0,outcome:'Abandoned',passed:false,passes:0,grade,assessment,actions:[]};
      if(!saveDaily()){scores.length=i;$('openingInstruction').textContent='Enable local storage to start the daily challenge.';return;}
    }
    phase = 'live';
    if(mode!=='training'&&!firstAttempts[i]){firstInProgress=true;firstAttempts[i]={status:'interrupted',score:null};}
    record(s);
    $('game').classList.remove('briefing','reviewing');
    $('game').classList.add('playing');
    $('start').classList.add('hide');
    document.querySelector('.play-layout').scrollIntoView({
      block: 'nearest'
    });
    $('status').textContent = 'No. ' + s.carrier + ' has the ball';
    controls();
    hud();
    last = performance.now();
    openingRead=true;
    holdUntil=last+readTime(true);
    if(mode==='training'){openingRead=false;holdUntil=0;trainingUntil=last+750;}
    hud();draw(s);
    raf = requestAnimationFrame(tick)
  }

  function tick(now) {
    if (phase !== 'live' || selected !== null || shotMenu || targetMenu || inspecting) return;
    if(mode==='training'){
      if(trainingUntil>0&&now<trainingUntil){const candidate=E.copy(s);E.tick(candidate,Math.min(.15,Math.max(0,now-last)/1000));if(!candidate.terminal)s=candidate;else trainingUntil=0;last=now;receivers();draw(s);hud();raf=requestAnimationFrame(tick);return}
      trainingUntil=0;receivers(true);hud();draw(s);return;
    }
    if(now<holdUntil){last=now;hud();raf=requestAnimationFrame(tick);return}
    openingRead=false;
    const dt=Math.min(.15,Math.max(0,now-Math.max(last,holdUntil))/1000);
    // Continuous first-touch window: slow motion ramps back to full speed.
    const factor=settlingUntil>now?.45+.55*(1-(settlingUntil-now)/1000):1;
    E.tick(s,dt*Math.max(.45,factor));
    if(now>=settlingUntil)settlingUntil=0;
    last = now;
    $('status').textContent = s.touch ? 'Skill move' : s.pressure ? (s.speed < .4 ? 'Man on!' : 'Under pressure') : s.keeperRush?'Keeper coming out': (s
      .dribbling ? 'Dribbling' : 'Space available');
    skillControl();
    if (carrySample-s.clock>=.035) {
      record(s);
      carrySample=s.clock;
    }
    hud();
    if (s.terminal) {
      review();
      return
    }
    receivers();
    draw(s);
    raf = requestAnimationFrame(tick)
  }

  function kick(id, aim = null, type = 'ground') {
    if (phase !== 'live' || id == null || id === s.carrier || (id === 'goal' && s.objective === 'retain')) return;
    if (type === 'cross' && !E.canCross(s,id)) return;
    cancelAnimationFrame(raf);
    holdUntil=0;openingRead=false;pausedRead=0;trainingUntil=0;
    let r = E.kick(s, id, type, null, aim);
    r.frames.forEach(q=>record(q,false));
    record(r.state,!r.state.terminal);
    passMenu();
    flightMessage=id==='goal'?'Shot away':type==='cross'?'Cross in':type==='lobThrough'?'Over the top':'Pass in play';
    phase = 'flight';
    $('hint').textContent = '';
    controls();
    hud();
    $('status').textContent = flightMessage;
    let begin = performance.now(),
      duration = Math.max(100, (s.clock - r.state.clock) * 1000), frameIndex=0;

    function animate(now) {
      if (phase !== 'flight') return;
      let f = Math.max(0, Math.min(1, (now - begin) / duration));
      // Sample by simulation time, not frame count (the final step can be shorter).
      const clock=s.clock+(r.state.clock-s.clock)*f;
      while(frameIndex<r.frames.length-1&&r.frames[frameIndex+1].clock>=clock)frameIndex++;
      const a=r.frames[frameIndex],b=r.frames[Math.min(r.frames.length-1,frameIndex+1)];
      const span=a.clock-b.clock,alpha=span>0?Math.max(0,Math.min(1,(a.clock-clock)/span)):0;
      $('clock').textContent=mode==='training'?'Untimed':clock.toFixed(1)+'s';
      const blend=(p,q)=>({...p,x:p.x+(q.x-p.x)*alpha,y:p.y+(q.y-p.y)*alpha});
      draw({...a,a:a.a.map((p,i)=>blend(p,b.a[i])),d:a.d.map((p,i)=>blend(p,b.d[i])),ball:{...blend(a.ball,b.ball),height:(a.ball.height||0)+((b.ball.height||0)-(a.ball.height||0))*alpha}});
      if (f < 1) {
        raf = requestAnimationFrame(animate);
        return
      }
      s = r.state;
      hud();
      draw(s);
      if (s.terminal) {
        review();
        return
      }
      phase = 'live';
      passMenu();
      $('status').textContent = s.buildPhase === 'recycle' ? 'Pass completed.' : 'No. ' + s.carrier +
        ' has the ball.';
      hud();
      receivers(true);
      draw(s);
      last = performance.now();
      holdUntil=0;
      settlingUntil=last+1000;
      if(mode==='training'){s.clock=35;settlingUntil=0;trainingUntil=0;hud();controls();draw(s);return}
      hud();
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(animate)
  }

  function review() {
    phase = 'done';
    $('game').classList.remove('playing','briefing','picking','shooting');
    $('game').classList.add('reviewing');
    record(s);
    $('replay').disabled = false;
    controls();
    const parts=E.breakdown(s), stats=E.gradeSummary(s);
    const points = parts.total,
      win = s.terminal === 'Goal!';
    const objective=FTGrading.objective(s);
    const passed=mode==='training'?win:objective.done;
    const iq=FTGrading.assessment(s);
    if(firstInProgress){firstAttempts[i]={status:'complete',...iq,style:FTStyle.collectIndependent(s.gradeEvents)};firstInProgress=false;}
    const baseline=firstAttempts[i];
    $('attemptIQ').textContent=mode==='training'?'Training is unscored':baseline?.status==='complete'?'Football IQ: '+baseline.score+'/100 (first try)': 'First try was interrupted';
    const coaching=FTGrading.coachingSummary(s);
    $('learningFeedback').textContent=coaching.decision;
    $('learningFeedback').classList.toggle('hide',!coaching.decision);
    if(passed||mode==='daily') scores[i]={
      n: s.name,
      points,
      outcome: s.terminal,
      passed,
      assessment:baseline,
      passes: s.passes,
      grade:parts,
      stats,
      style:FTStyle.collect(s.gradeEvents),mission:s.goalTitle,objective:FTGrading.objective(s).label,actions:s.gradeEvents.map(a=>({from:a.from,to:a.to,type:a.type,outcome:a.outcome,quality:a.q,after:a.after,description:FTGrading.actionDescription(a)}))
    };
    if(mode==='daily')saveDaily();
    $('feedback').classList.remove('hide');
    // One factual result, one tactical status; keep advice separate.
    const result=s.terminal==='Goal!'?'Goal scored':s.terminal;
    $('verdict').textContent=result;
    $('outcomeText').textContent='';
    $('objectiveResult').textContent=mode==='training'?'':objective.done?'Objective complete':objective.patternDone?'Tactical objective met · goal needed':'Tactical objective not met';
    $('objectiveResult').classList.toggle('hide',mode==='training');
    $('attemptIQ').classList.toggle('hide',mode==='training');
    $('iqExplanation').textContent=mode==='training'?'':FTGrading.assessmentExplanation(baseline);
    $('iqExplanation').classList.toggle('hide',!$('iqExplanation').textContent);
    document.querySelector('.review-score').classList.toggle('hide',mode==='training');
    $('verdict').className = passed ? 'right' : 'neutral';
    $('points').textContent = points + '/100';
    $('gradeBars').replaceChildren(...Object.entries(FTGrading.METRICS).map(([key,max])=>{const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong'),bar=document.createElement('div'),fill=document.createElement('div');row.className='grade-row';label.textContent=key==='execution'?'Mission':key[0].toUpperCase()+key.slice(1);value.textContent=parts[key]+'/'+max;bar.className='grade-track';fill.style.width=(100*parts[key]/max)+'%';bar.append(fill);row.append(label,value,bar);return row}));
    $('explain').textContent=coaching.good;
    $('explain').classList.toggle('hide',!coaching.good);
    $('coachTip').textContent=coaching.next||'';
    $('coachTip').classList.toggle('hide',!coaching.next);
    $('timing').textContent = Object.entries(FTGrading.METRICS).map(([k,max])=>(k==='execution'?'Mission':k[0].toUpperCase()+k.slice(1))+' '+parts[k]+'/'+max).join(' · ');
    $('playBreakdown').textContent=s.gradeEvents.length?s.gradeEvents.map(a=>FTGrading.actionDescription(a)+(a.to!=='goal'?' · chance '+Math.round(a.q*100)+' → '+Math.round(a.after*100):'')).join('\n'):'No pass or shot recorded. Tap a teammate or Shoot during the read period.';
    $('status').textContent = s.terminal==='Tackled' ? 'No. '+s.carrier+' tackled' : s.terminal==='Intercepted'?'Pass intercepted':s.terminal;
    $('hint').textContent = mode==='daily'?'':passed?'Play again or continue':'Try again';
    $('feedback').scrollIntoView({block:'start'});
    $('replay').classList.toggle('hide',mode==='daily');
    $('quickRetry').classList.toggle('hide',mode==='daily'||mode==='training'||passed);
    $('replay').textContent=mode==='training'||passed?'Play again':'Review tactic';
    $('missionProgress').textContent=mode==='training'?'Unscored practice':scores.filter(Boolean).length+'/6 completed';
    $('next').classList.toggle('hide',mode==='practice'&&!passed);
    $('next').disabled = mode==='practice'&&!passed;
    $('next').textContent = mode==='training'?'Daily challenge':mode==='practice'&&!passed?'Try again':i === order.length - 1 ? 'Results' : 'Next';
    hud();
    draw(s)
  }

  // Save only visible geometry. The decreasing match clock is shared by
  // live play and ball flight, including the shorter final physics step.
  function record(q, possession = !q.terminal) {
    const point = ({x,y,id}) => ({x,y,id});
    const frame = {clock:q.clock, carrier:q.carrier, controlled:possession?q.carrier:null, a:q.a.map(point),
      d:q.d.map(point), ball:possession?displayBall(q):{...q.ball}, plans:[]};
    const lastFrame = replayFrames[replayFrames.length-1];
    if (lastFrame && Math.abs(lastFrame.clock-q.clock)<1e-6) replayFrames.pop();
    replayFrames.push(frame);
  }

  function displayBall(q) {
    const h=E.holder(q);
    const offset=Math.max(0,E.pitch.markerRadius-Math.hypot(q.ball.x-h.x,q.ball.y-h.y));
    return {x:q.ball.x+offset,y:q.ball.y,height:q.ball.height || 0};
  }

  function replay(immediate=false) {
    if(phase!=='done'||mode==='daily')return;
    // Same seed, same flank, same scenario. Replace the previous attempt.
    scores.length=i;
    if(mode==='daily')try{localStorage.setItem(key,JSON.stringify(scores))}catch{}
    load();
    if(immediate)start();
    else $('pitch').scrollIntoView({block:'nearest'});
  }

  function next() {
    if (phase !== 'done') return;
    if(mode==='training'){init('daily');return}
    if(mode!=='daily'&&!FTGrading.objective(s).done)return;
    if (i + 1 < order.length) {
      i++;
      load()
    } else finish()
  }

  function finish() {
    phase = 'finished';
    if (mode === 'daily') try {
      localStorage.setItem(key, JSON.stringify(scores))
    } catch {}
    const mastery=FTGrading.averageParts(scores.map(a=>a.grade),FTGrading.METRICS),total=mastery.total;
    const measured=assessedAttempts(firstAttempts);
    const iq=FTGrading.averageParts(measured.map(a=>a.parts),FTGrading.IQ_METRICS),iqTotal=iq.total;
    const formatParts=(parts,metrics,labels)=>Object.entries(metrics).map(([k,max])=>(labels[k]||k)+' '+parts[k]+'/'+max).join(' · ');
    const iqLabels={reading:'Reading',selection:'Decision quality',risk:'Risk management',creation:'Chance creation'};
    $('game').classList.add('hide');
    $('finish').classList.remove('hide');
    $('total').textContent = iqTotal===null?'Not scored':iqTotal+'/100';
    $('iqCoverage').textContent=measured.length<6?measured.length+'/6 first attempts assessed · incomplete score':mode==='daily'?'One attempt per attack':'First attempts only';
    $('resultsDetail').open=false;
    $('shareStatus').textContent='';
    function renderScoreBars(id,parts,metrics,labels,available){
      $(id).replaceChildren(...Object.entries(metrics).map(([key,max])=>{
        const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong'),track=document.createElement('div'),fill=document.createElement('div');
        row.className='grade-row';label.textContent=labels[key]||key;value.textContent=available?parts[key]+'/'+max:'—/'+max;
        track.className='grade-track';fill.style.width=available?(100*parts[key]/max)+'%':'0%';track.append(fill);row.append(label,value,track);return row;
      }));
    }
    renderScoreBars('iqBars',iq.parts,FTGrading.IQ_METRICS,iqLabels,iqTotal!==null);
    renderScoreBars('masteryBars',mastery.parts,FTGrading.METRICS,{reading:'Reading',decisions:'Decisions',creation:'Chance creation',execution:'Tactical objective',timing:'Timing',finishing:'Finishing'},total!==null);
    $('masteryTotal').textContent=(total===null?'Not scored':total+'/100')+' · '+scores.filter(x=>x.passed).length+'/6 missions passed';
    $('again').textContent=mode==='daily'?'Free play':'Play again';
    $('rank').textContent = scores.filter(x => x.outcome === 'Goal!').length + ' goals · ' + scores.reduce((a,b)=>a+(b.stats?.keyPasses||0),0)+' key passes';
    $('iqGrade').textContent=iqTotal===null?'No completed first attempts.':formatParts(iq.parts,FTGrading.IQ_METRICS,iqLabels);
    $('sessionGrade').textContent='Mastery breakdown: '+formatParts(mastery.parts,FTGrading.METRICS,{reading:'Reading',decisions:'Decisions',creation:'Creation',execution:'Mission',timing:'Timing',finishing:'Finishing'});
    const style=FTStyle.independentReport(measured,scores);
    $('styleName').textContent=style.name;
    $('styleDetail').textContent=style.detail||'';
    for(const [id,value] of [
      ['styleCoach',style.coach?(style.status==='tentative'?'Early comparison: ':'Comparable to ')+style.coach+' · '+style.team:''],
      ['styleEvidence',style.evidence||''],
      ['styleConfidence',style.status==='tentative'||style.status==='observed'?style.confidence||'':style.coach?'Based on passing choices, not a full managerial assessment.':'']
    ]){
      $(id).textContent=value;$(id).classList.toggle('hide',!value);
    }
    const source=$('styleSource');
    source.classList.toggle('hide',!style.source);
    if(style.source)source.href=style.source;
    $('results').replaceChildren(...scores.map((x, j) => {
      let row = document.createElement('div'),
        a = document.createElement('span'),
        b = document.createElement('strong');
      a.textContent = (j + 1) + '. ' + (x.mission||x.n)+' · '+(x.passed?'Objective complete':x.outcome==='Abandoned'?'Abandoned':x.outcome==='Goal!'?'Goal, tactic missed':x.outcome);
      b.textContent = x.points + '/100';
      row.append(a,b);
      if(x.actions?.length){
        const details=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('p');
        summary.textContent='See decisions';
        list.textContent=x.actions.map(z=>z.description||FTGrading.actionDescription(z)).join('\n');
        details.append(summary,list);row.append(details);
      }
      return row
    }));
    $('share').onclick = async () => {
      const text = 'FINAL THIRD · ' + (mode === 'daily' ? utc : 'Practice') + '\nFootball IQ: ' +
        (iqTotal===null?'Not scored':iqTotal+'/100')+' ('+measured.length+'/6 first attempts)\n'+$('iqGrade').textContent+'\nTactical mastery: '+$('masteryTotal').textContent+'\n'+$('rank').textContent+'\n'+$('sessionGrade').textContent+'\nAttacking style: '+style.name+(style.coach?' · '+style.coach:'');
      try {
        await navigator.clipboard.writeText(text);
        $('shareStatus').textContent = 'Score copied.'
      } catch {
        $('shareStatus').textContent = text
      }
    }
  }
  $('showShortcuts').onchange=()=>{$('choices').classList.toggle('hide',selected!==null||shotMenu||!$('showShortcuts').checked);$('game').classList.toggle('shortcuts',$('showShortcuts').checked)};
  function home(){
    cancelAnimationFrame(raf);
    inspecting=false;
    if($('playerPanel').open)$('playerPanel').close();
    phase='home';
    $('game').classList.remove('playing','picking','shooting','briefing','reviewing');
    $('game').classList.add('hide');$('finish').classList.add('hide');
    $('sessionNav').classList.add('hide');$('welcome').classList.remove('hide');
    const saved=readDailyScores(buildOrder('daily'));
    $('dailyLabel').textContent=saved.length===6?'Daily results':saved.length?'Resume daily challenge':'Daily challenge';
    let subtitle=saved.length?saved.length+' of 6 attacks completed':'Six attacks · One attempt each';
    if(saved.length===6){
      const measured=assessedAttempts(readFirstAttempts());
      const iq=FTGrading.averageParts(measured.map(a=>a.parts),FTGrading.IQ_METRICS).total;
      if(iq!==null)subtitle='Football IQ: '+iq+'/100'+(measured.length<6?' · '+measured.length+'/6 assessed':' · 6 completed');
      else subtitle='6 attacks completed · IQ not scored';
    }
    $('dailySubtitle').textContent=subtitle;
    $('welcome').scrollIntoView({block:'start'});
  }
  $('home').onclick=home;
  $('daily').onclick=()=>init('daily');
  $('practice').onclick=()=>init('practice');
  $('training').onclick=()=>init('training');
  $('passAction').onclick=choosePass;
  $('allPositions').onchange=()=>draw(s);
  $('again').onclick = () => init(mode==='daily'?'practice':mode,true);
  $('start').onclick = start;
  $('restartPlay').onclick=()=>{if(mode!=='daily'&&(phase==='live'||phase==='flight'))load()};
  $('next').onclick = next;
  $('replay').onclick = ()=>replay(false);
  $('quickRetry').onclick = ()=>replay(true);
  $('shot').onclick = () => chooseShot();
  for(const type of ['driven','finesse','chip'])$(type).onclick=()=>{if(phase==='live'&&shotMenu&&!inspecting)kick('goal',shotAim,type)};
  $('shotBack').onclick=resumePlay;
  function inspectPlayers(){
    if(inspecting||!['ready','live'].includes(phase))return;
    if(phase==='live'&&selected===null&&!shotMenu&&!targetMenu)pausedRead=Math.max(0,holdUntil-performance.now());
    inspecting=true;settlingUntil=0;trainingUntil=0;cancelAnimationFrame(raf);hud();controls();
    const rows=[];
    for(const [players,opponent] of [[s.a,false],[s.d,true]]){
      const heading=document.createElement('h3');heading.textContent=opponent?'Opposition':'Your team';rows.push(heading);
      for(const p of players.slice().sort((a,b)=>a.id-b.id)){
        const row=document.createElement('div'),name=document.createElement('strong'),values=document.createElement('p'),a=FTPlayers.stats(p);
        row.className='player-row';name.textContent='No. '+p.id+' · '+p.role;
        values.textContent=p.role==='GK'?'Handling '+a.handling+' · Pace '+a.pace:opponent?'Pace '+a.pace+' · Interceptions '+a.interceptions:'Pace '+a.pace+' · Pass '+a.passing+' · Cross '+a.crossing+' · Finish '+a.finishing;
        row.append(name,values);rows.push(row);
      }
    }
    $('playerList').replaceChildren(...rows);$('playerPanel').showModal();
  }
  function closePlayers(){
    if(!inspecting)return;inspecting=false;
    if($('playerPanel').open)$('playerPanel').close();
    if(phase==='live'&&selected===null&&!shotMenu&&!targetMenu){last=performance.now();holdUntil=mode==='training'?0:last+pausedRead;pausedRead=0;hud();raf=requestAnimationFrame(tick)}
    controls();
  }
  $('players').onclick=inspectPlayers;
  $('closePlayers').onclick=closePlayers;
  $('playerPanel').addEventListener('cancel',event=>{event.preventDefault();closePlayers()});
  $('playerPanel').addEventListener('close',closePlayers);
  const pitch = $('pitch');
  pitch.addEventListener('click', e => {
    if (phase !== 'live'||inspecting) return;
    const P = E.pitch,
      ctm = $('world').getScreenCTM();
    if (!ctm) return;
    const {
      x,
      y
    } = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (x > P.right - 5 && y >= P.goalTop - 4 && y <= P.goalBottom + 4) {
      chooseShot(y);
      return
    }
    const nearest = s.a.map(v => ({
      id: v.id,
      d: Math.hypot(v.x - x, v.y - y)
    })).sort((a, b) => a.d - b.d)[0];
    if (nearest.d < Math.max(P.markerRadius, 22 / Math.hypot(ctm.a,ctm.b))) {
      if(nearest.id===s.carrier){resumePlay();$('hint').textContent='';}
      else selectReceiver(nearest.id);
      return;
    }
    // Empty pitch dismisses a deliberate selection without executing an action.
    resumePlay();
  });
  $('skill').onclick=()=>{
    if(phase==='live' && mode!=='training' && selected===null && !shotMenu && !targetMenu && !inspecting && E.skill(s)) {
      holdUntil=0;openingRead=false;pausedRead=0;
      skillControl();
      $('status').textContent='Feint and cut';
    }
  };
  $('back').onclick = resumePlay;
  $('dribble').onclick=()=>{if(phase==='live'&&!targetMenu&&!shotMenu&&!inspecting&&selected===null){if(E.dribble(s)){holdUntil=0;openingRead=false;settlingUntil=0;pausedRead=0;$('hint').textContent='';}else $('hint').textContent='No space. Try a pass.';}};
  $('pass').onclick = () => kick(selected,null,'ground');
  $('strong').onclick = () => kick(selected,null,'strong');
  $('through').onclick = () => kick(selected,null,'through');
  $('loft').onclick = () => kick(selected,null,'loft');
  $('lob').onclick = () => kick(selected,null,'lobThrough');
  $('cross').onclick = () => kick(selected,null,'cross');
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape'&&!inspecting) return resumePlay();
    if (e.repeat || ['BUTTON', 'INPUT'].includes(e.target.tagName)) return;
    if (e.code === 'Space' && phase === 'ready') {
      e.preventDefault();
      start()
    }
    if (phase === 'live' && e.key === 's') chooseShot()
  });
  home();
})();
