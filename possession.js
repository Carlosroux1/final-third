(function(g) {
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    copy = s => JSON.parse(JSON.stringify(s));
  const CONTACT_RADIUS = 8,
    TACKLE_TIME = .65,
    P = g.FTPitch;
  const formations = g.FTClubTactics;
  if (!g.FTGrading && typeof require==='function') require('./grading');
  const G=g.FTGrading;
  if(!g.FTShotPhysics&&typeof require==='function')require('./shot-physics');
  const S=g.FTShotPhysics;
  if(!g.FTPlayers&&typeof require==='function')require('./player-profiles');
  const A=g.FTPlayers;

  function make(k, mirror = false, variation = false) {
    const original=formations[k % formations.length];
    const f=variation?{...original,...original.alternate,a:original.a.map(t=>original.alternate.positions?.[t[0]]?[t[0],...original.alternate.positions[t[0]]]:t)}:original;
    const model = f.defense;
    const player = ([id, x, v]) => {
      const y = mirror ? 370 - v : v;
      return {
        id,
        x,
        y,
        homeX: x,
        homeY: y
      };
    };
    const ids = [2, 4, 5, 3, 6, 8, 10, 7, 11, 9],
      d = [];
    model.rows.forEach((count, row) => {
      for (let j = 0; j < count; j++) {
        const offset = (j - (count - 1) / 2) * model.interval;
        d.push(player([ids[d.length], model.line - row * model.gap, 185 + offset]));
      }
    });
    d.push(player([1, P.right - 14, 185]));
    d.forEach(p=>p.role=A.role(p,true,model));
    const {
      a,
      ...info
    } = f;
    return {
      ...info,
      name: f.name + (variation?' · alternate start':'') + (mirror ? ' · reverse flank' : ''),
      variation,
      mirror,
      a: a.map(tuple=>{const p=player(tuple);p.role=A.role(p);return p}),
      d,
      clock: 35,
      passes: 0,
      actions: 0,
      progress: 0,
      history: [],
      gradeEvents: [],
      receivedAt: 35,
      terminal: null,
      tackle: 0,
      plans: [],
      planClock: 0,
      buildPhase: 'opening',
      lastPass: null,
      returnRun: null,
      dribbling: false,
      dribbleDistance: 0,
      marks: []
    };
  }

  function init(k, mirror, variation=false) {
    let s = make(k, mirror,variation);
    s.initialX = holder(s).x;
    s.ball = {
      x: holder(s).x,
      y: holder(s).y
    };
    s.plans = plan(s);
    s.lastCarrier = s.carrier;
    updatePressure(s);
    s.gradeInitial=s.gradePeak=quality(s);
    return s
  }

  function holder(s) {
    return s.a.find(p => p.id === s.carrier)
  }

  function move(p, x, y, speed, dt, acceleration = 56) {
    const dx = x - p.x,
      dy = y - p.y,
      n = Math.hypot(dx, dy),
      v = Math.min(speed*A.factor(p,'pace',.0005), n * 3.5),
      vx = n > .01 ? dx / n * v : 0,
      vy = n > .01 ? dy / n * v : 0;
    let ax = vx - (p.vx || 0),
      ay = vy - (p.vy || 0),
      a = Math.hypot(ax, ay),
      f = a > 0 ? Math.min(1, acceleration * dt / a) : 0;
    p.vx = (p.vx || 0) + ax * f;
    p.vy = (p.vy || 0) + ay * f;
    p.x = clamp(p.x + p.vx * dt, P.left + P.playerRadius, P.right - P.playerRadius);
    p.y = clamp(p.y + p.vy * dt, P.top + P.playerRadius, P.bottom - P.playerRadius);
  }

  function offside(s, p) {
    const line = s.d.map(d => d.x).sort((a, b) => b - a)[1];
    return p.x > 300 && p.x > holder(s).x + 2 && p.x > line + 2
  }

  function laneClear(s, h, p) {
    let dx = p.x - h.x,
      dy = p.y - h.y,
      len = dx * dx + dy * dy,
      clear = 100;
    for (const d of s.d) {
      let f = clamp(((d.x - h.x) * dx + (d.y - h.y) * dy) / Math.max(1, len), .10, .95);
      clear = Math.min(clear, Math.hypot(d.x - h.x - dx * f, d.y - h.y - dy * f))
    }
    return clear
  }
  // Re-evaluate the club's preferred spaces against the current passing lane.
  function plan(s) {
    const h = holder(s),
      line = Math.max(h.x - 5, Math.max(...s.d.filter(d => d.id !== 1).map(d => d.x)) - 9);
    // A short look-ahead discourages a lane a moving defender is about to close.
    const forecast={d:s.d.map(d=>({x:d.x+(d.vx||0)*.32,y:d.y+(d.vy||0)*.32}))};
    const side = (h.y === 185 ? (s.mirror ? 1 : -1) : Math.sign(h.y - 185));
    const top = side === (s.mirror ? 1 : -1),
      wing = top ? 7 : 11,
      back = top ? 2 : 3;
    const mid = top ? 8 : 10,
      far = top ? 11 : 7,
      active = [];

    function seek(id, kind, x, y) {
      const p = s.a.find(a => a.id === id);
      if (!p || p === h || active.length === 3 || active.some(r => r.id === id)) return;
      let best = -Infinity,
        target;
      for (const [dx, dy] of [
          [0, 0],
          [0, 24],
          [0, -24],
          [23, 0],
          [-23, 0],
          [-15, 34],
          [15, -34]
        ]) {
        const t = {
          x: clamp(x + dx, 300, Math.min(562, line)),
          y: clamp(y + side * dy, 22, 348)
        };
        const space = Math.min(...s.a.filter(a => a !== p).concat(active).map(a => dist(a, t)));
        if (space < 23 || dist(t, h) < 35) continue;
        const gap = Math.min(...s.d.map(d => dist(t, d)));
        const currentLane=Math.min(35,laneClear(s,h,t));
        const futureLane=Math.min(35,laneClear(forecast,h,t));
        // Prefer a still-useful existing route, but replan when a better lane emerges.
        const previous=s.lastCarrier===s.carrier?s.plans.find(r=>r.id===id&&r.kind===kind):null;
        const continuity=previous?Math.max(0,1-dist(previous,t)/30)*2:0;
        const value = Math.min(gap, 41) + currentLane*.93 + (futureLane-currentLane)*.12+continuity +
          Math.min(space, 49) * .38 - dist(p, t) * .23 - Math.hypot(dx, dy) * .38;
        if (value > best) {
          target = t;
          best = value
        }
      }
      if (target) active.push({
        id,
        kind,
        ...target
      });
    }
    if (s.buildPhase === 'recycle') seek(far, 'Switch outlet', line - 18, 185 - side * 136);
    if (s.buildPhase === 'switch') seek(mid, 'Inside link', h.x - 22, 185 + side * 62);
    switch (s.pattern) {
      case 'counter':
        seek(wing, 'Channel sprint', line, 185 + side * 98);
        seek(9, 'Split the line', line, 185 - side * 20);
        seek(10, 'Transition link', h.x + 39, h.y - side * 57);
        break;
      case 'false9':
        seek(9, 'Drop short', line - 39, 185 + side * 24);
        const gap = s.d.find(d=>[4,5].includes(d.id) && d.homeX-d.x>13);
        if (gap) {
          const runner = (gap.homeY<185)!==s.mirror ? 7 : 11;
          seek(runner,'Attack vacated channel',line,gap.homeY);
        }
        seek(wing, 'Inside run', line, 185 + side * 54);
        seek(far, 'Diagonal run', line, 185 - side * 52);
        break;
      case 'cross':
        const nine = s.a.find(p=>p.id===9);
        const tracker = s.d.filter(d=>d.homeX===s.defense.line).sort((a,b)=>dist(a,nine)-dist(b,nine))[0];
        const gaze = tracker.facingY ?? side;
        if (!s.lastPass) { seek(9,"Blind-side run",line,185-side*18); } else
        seek(9, 'Blind-side run', line, tracker.y - (Math.abs(gaze)<.08?side:Math.sign(gaze))*20);
        seek(wing, 'Wide delivery', line, 185 + side * 147);
        seek(far, 'Back post', line - 8, 185 - side * 63);
        break;
      case 'cutback':
        seek(wing, 'Byline run', line, 185 + side * 135);
        seek(9, 'Cutback', Math.max(484, h.x - 45), 185 + side * 18);
        const deep = h.x>500 && Math.abs(h.y-185)>85;
        seek(mid, deep?'Late arrival':'Hold the edge', deep ? h.x-28 : 466, 185+side*(deep?43:72));
        break;
      case 'rotate':
        seek(back, 'Overlap', h.x + 89, 185 + side * 154);
        seek(wing, 'Rotate inside', line - 11, 185 + side * 65);
        seek(mid, 'Cover wide', h.x - 34, 185 + side * 98);
        break;
      case 'overload':
        seek(wing, 'Hold width', line - 7, 185 + side * 148);
        seek(mid, 'Underlap', line, 185 + side * 79);
        seek(back, 'Wide support', h.x - 37, h.y + side * 52);
        break;
    }
    if (s.returnRun && s.clock > s.returnRun.until) seek(s.returnRun.id, 'Return option', h.x - 24, h.y -
      side * 54);
    seek(9, 'Box run', line, 185);
    seek(mid, 'Support', h.x - 30, h.y - side * 56);
    seek(far, 'Far side', line, 185 - side * 97);
    return active;
  }
  // A bounded chance-quality index, not a calibrated xG probability.
  function quality(s, p = holder(s)) {
    const goal = {
        x: P.right,
        y: P.cy
      },
      range = dist(p, goal) / P.scale;
    const dx = Math.max(1, P.right - p.x);
    const aperture = Math.atan2(P.goalBottom - p.y, dx) - Math.atan2(P.goalTop - p.y, dx);
    const room = Math.min(...s.d.filter(d => d.id !== 1).map(d => dist(p, d)));
    const keeper = s.d.find(d => d.id === 1);
    const displacement = Math.abs(keeper.y - P.cy) / 20;
    return clamp(.59 - range * .018 + Math.min(.5, aperture) * .93 -
      .32 * clamp(1 - room / 25, 0, 1) + displacement * .14, 0, 1);
  }

  function shotPlan(s, aim, type='driven') {
    const h=holder(s),keeper=s.d.find(p=>p.id===1);
    const pressure=clamp(1-Math.min(...s.d.filter(d=>d.id!==1).map(d=>dist(d,h)))/25,0,1);
    return S.plan({origin:{x:h.x,y:h.y},goal:{x:P.right+P.ballRadius,y:P.cy},quality:clamp(quality(s)+(A.value(h,'finishing')-80)*.0015,0,1),pressure,keeper,aim,mirror:s.mirror,scale:P.scale,goalWidth:P.goalWidth,type});
  }

  // Release-time shot suitability: geometry and type, not actual conversion.
  // Deliberately a bounded heuristic, not an estimated goal probability.
  function shotSuitability(s,type,aim=null){
    const plan=shotPlan(s,aim,type),keeper=s.d.find(p=>p.id===1),h=holder(s);
    const range=dist(h,{x:P.right,y:P.cy})/P.scale,depth=(P.right-keeper.x)/P.scale;
    const margin=(P.goalWidth/2-Math.abs(plan.end.y-P.cy)-P.ballRadius)/P.scale;
    const high=plan.endHeight>2.44-P.ballRadius/P.scale;
    // Sample the planned trajectory at the keeper's current depth.
    let at=S.position(plan,0);
    for(let j=1;j<=40;j++){at=S.position(plan,plan.duration*j/40);if(at.x>=keeper.x)break}
    const separation=Math.abs(at.y-keeper.y)/P.scale;
    const clearance=at.height/P.scale;
    const pressure=clamp(1-Math.min(...s.d.filter(d=>d.id!==1).map(d=>dist(d,h)))/25,0,1);
    const chipWindow=type==='chip'&&depth>=4&&depth<=range-2&&clearance>2.35;
    const aimFactor=.72+.28*clamp(separation/2.3,0,1);
    const targetFactor=high?.22:margin<0?clamp(.55+margin*.45,.18,.55):.85+.15*clamp(margin/.5,0,1);
    let typeFactor=type==='chip'?(chipWindow?1.12:.62+.18*clamp(depth/4,0,1)):type==='finesse'?1-.12*pressure:1;
    const value=clamp(G.shotValue(quality(s))*aimFactor*targetFactor*typeFactor+(chipWindow?.10*targetFactor:0),0,1);
    const reason=high||margin<0?'The planned trajectory risks missing the target.':chipWindow?'The keeper is advanced and the planned chip clears his current position.':type==='chip'?'A chip is less suitable with the keeper in this position.':separation<1?'The planned shot passes close to the keeper’s current position.':type==='finesse'&&pressure>.5?'Pressure reduces the time available to shape a finesse shot.':'The planned shot has room away from the keeper.';
    return {type,aim,value:Math.round(value*1e6)/1e6,reason};
  }

  function rankOptions(s) {
    const h = holder(s);
    return s.a.filter(p => p !== h && !offside(s, p)).map(p => {
      const run = s.plans.find(r => r.id === p.id);
      return {
        id: p.id,
        kind: run?.kind || (p.x < h.x ? 'Recycle' : 'Support'),
        run: !!run
      };
    });
  }

  function defensiveAssignments(s, b, nearest) {
    const used = new Set(nearest.slice(0, 2).map(p => p.id)),
      marks = [];
    const runners = s.plans.filter(r => r.kind !== 'Support' && r.kind !== 'Check to ball').map(r => ({
      r,
      p: s.a.find(p => p.id === r.id)
    })).filter(x => x.p && x.p.x > 285).sort((a, b) => b.p.x - a.p.x);
    for (const {
        r,
        p
      }
      of runners) {
      const choices = s.d.filter(d => d.id !== 1 && !used.has(d.id) && d.x > 250 && Math.hypot(d.x - p.x, d
        .y - p.y) < 125).sort((a, b) => dist(a, p) - dist(b, p));
      // A pivot already protecting the striker lets the back four hold.
      // Otherwise a center-back steps out as the false nine checks short.
      const step = s.pattern==='false9' && p.id===9 && p.x<p.homeX-5 &&
        (s.marks.some(m=>m.runner===9 && [4,5].includes(m.id)) || !s.d.some(v=>[6,8].includes(v.id) && dist(v,p)<27 && v.x>p.x-9));
      const center = step && choices.find(v=>[4,5].includes(v.id));
      const d = center || choices[0];
      if (d) {
        used.add(d.id);
        marks.push({
          id: d.id,
          runner: p.id,
          x: clamp(p.x + (center?9:16), 30, 555),
          y: clamp(p.y + (185 - p.y) * .12, 24, 346)
        })
      }
    }
    return marks
  }

  function supportShape(s, p, h, b, line, flight, receiver) {
    const phase = s.buildPhase,
      flank = b.y === 185 ? (s.mirror ? 1 : -1) : Math.sign(b.y - 185),
      advance = clamp((b.x - 210) * .55, -75, 155),
      recycle = phase === 'recycle',
      homeSide = p.homeY < 185 ? -1 : 1;
    let x = p.homeX + advance,
      y = p.homeY;
    if (p.id === 1) return {
      x: clamp(30 + (b.x - 185) * .07, 22, 61),
      y: clamp(185 + (b.y - 185) * .12, 145, 225)
    };
    if ([4, 5].includes(p.id)) {
      x = clamp(b.x - (recycle ? 88 : 125), 294, 370);
      y = 185 + homeSide * (recycle ? 60 : 74)
    } else if ([2, 3].includes(p.id)) {
      x = b.x + (homeSide === flank ? 25 : -28);
      y = homeSide < 0 ? 40 : 330
    } else if (p.id === 6) {
      x = b.x - 65;
      y = clamp(185 + (b.y - 185) * .26, 105, 265)
    } else if ([8, 10].includes(p.id)) {
      x = b.x + (homeSide === flank ? -18 : 35);
      y = clamp(185 + homeSide * 64 + (b.y - 185) * .2, 45, 325)
    } else if ([7, 11].includes(p.id)) {
      x = b.x + (homeSide === flank ? 90 : 110);
      y = homeSide < 0 ? 42 : 328
    } else if (p.id === 9) {
      x = b.x + 110;
      y = clamp(185 + (b.y - 185) * .24, 100, 270)
    }
    if (recycle && [7, 9, 11].includes(p.id)) x = Math.max(b.x + 75, p.x - 45);
    const maxX = Math.max(b.x - 4, line - 7);
    x = clamp(x, 294, Math.min(555, maxX));
    y = clamp(y, 24, 346);
    const others = s.a.filter(v => v.id !== p.id && v.id !== h.id && v.id !== receiver);
    for (const other of others) {
      const dx = x - other.x,
        dy = y - other.y,
        d = Math.hypot(dx, dy);
      if (d < 30) {
        y = clamp(y + (dy === 0 ? homeSide : Math.sign(dy)) * (30 - d) * .55, 24, 346)
      }
    }
    return {
      x,
      y
    }
  }

  function dribbleTarget(s) {
    const h = holder(s);
    if (h.id === 1 || h.x >= P.right - 18 || s.objective === 'retain') return null;
    const defenders = s.d,
      near = Math.min(...defenders.map(d => dist(d, h)));
    if (near < 16) return null;
    let best = null;
    for (const step of [38, 23])
      for (const dy of [0, -14, 14, -27, 27]) {
        const x = Math.min(P.right - 17, h.x + step),
          y = clamp(h.y + (s.mirror ? -dy : dy), P.top + 12, P.bottom - 12);
        if (x - h.x < 3) continue;
        const target = {
          x,
          y
        };
        let clearance = Infinity;
        for (const d of defenders) {
          for (const t of [.25, .5, .75, 1]) {
            const bx = h.x + (x - h.x) * t,
              by = h.y + (y - h.y) * t,
              px = d.x + (d.vx || 0) * t * .38,
              py = d.y + (d.vy || 0) * t * .38;
            clearance = Math.min(clearance, Math.hypot(px - bx, py - by))
          }
        }
        if (clearance < 17) continue;
        const teammateGap = Math.min(...s.a.filter(p => p.id !== h.id).map(p => dist(p, target)));
        if (teammateGap < 11) continue;
        const value = Math.min(65, clearance) * .7 + step * .15 - Math.abs(dy) * .22 - Math.abs(y - P.cy) *
          .025 + Math.min(45, teammateGap) * .12;
        if (!best || value > best.value) best = {
          x,
          y,
          value,
          clearance
        }
      }
    return best
  }

  // One body feint, then a diagonal cut. Only a committed presser follows
  // the fake. Cover defenders keep their normal movement and can win it.
  function skill(s) {
    if (s.terminal || s.touch || s.clock > (s.recoverUntil ?? Infinity)) return false;
    const h = holder(s);
    const marker = s.d.filter(d => d.id !== 1).sort((a,b) => dist(h,a)-dist(h,b))[0];
    const gap = dist(h,marker);
    let best = -Infinity, side;
    for (const sign of (s.mirror ? [1,-1] : [-1,1])) {
      const exit = {x:Math.min(h.x+14,P.right-9), y:h.y+sign*17};
      const room = Math.min(...s.d.map(d=>dist(exit,{
        x:d.x+(d.vx||0)*.35, y:d.y+(d.vy||0)*.35
      })));
      const margin = Math.min(exit.y-P.top,P.bottom-exit.y);
      const value = room - Math.abs(exit.y-P.cy)*.06 - Math.max(0,14-margin)*5;
      if (value>best) {best=value;side=sign}
    }
    const closing = (marker.vx||0)*(h.x-marker.x)+(marker.vy||0)*(h.y-marker.y);
    s.touch = {x:h.x,y:h.y,side,time:0,
      fooled:gap>9 && gap<29 && closing>gap*4 ? marker.id : null};
    s.recoverUntil = s.clock-1.65;
    return true;
  }

  function cut(s,h,dt) {
    const m=s.touch;
    m.time+=dt;
    const ox=h.x, oy=h.y;
    const t=clamp((m.time-.18)/.68,0,1);
    const ease=t*t*(3-2*t);
    const fake=Math.sin(Math.PI*clamp(m.time/.36,0,1));
    h.x=Math.min(P.right-7,m.x+14*ease);
    h.y=clamp(m.y+m.side*(17*ease-2.6*fake),P.top+6,P.bottom-6);
    h.vx=(h.x-ox)/dt;
    h.vy=(h.y-oy)/dt;
    s.dribbling=true;
    s.dribbleDistance+=Math.hypot(h.x-ox,h.y-oy);
    s.progress=Math.max(s.progress,h.x-s.initialX);
    if (t>=1) s.touch=null;
  }

  function dribble(s){
    if(s.terminal||s.touch||!dribbleTarget(s))return false;
    s.carryBoostUntil=s.clock-.8;return true;
  }

  // One user action: prefer a safe carry, then a feint only against a
  // committed presser with a usable exit. No new player attributes.
  function contextualDribble(s){
    if(s.terminal||s.touch||s.objective==='retain'||holder(s).x>=P.right-18)return null;
    if(dribble(s))return 'carry';
    const pressure=pressureInfo(s);
    if(!pressure||pressure.gap<=9||pressure.gap>=29||pressure.closing<=4||pressure.danger<.25)return null;
    const h=holder(s),marker=s.d.find(d=>d.id===pressure.id);
    if(!marker||((marker.vx||0)*(h.x-marker.x)+(marker.vy||0)*(h.y-marker.y))<=pressure.gap*4)return null;
    const exits=[-1,1].map(side=>({x:Math.min(h.x+14,P.right-9),y:h.y+side*17})).filter(e=>e.y>P.top+14&&e.y<P.bottom-14);
    if(!exits.some(e=>s.d.every(d=>d.id===pressure.id||dist(e,{x:d.x+(d.vx||0)*.35,y:d.y+(d.vy||0)*.35})>=14)))return null;
    return skill(s)?'feint':null;
  }

  function carry(s, dt) {
    if (s.touch) return cut(s,holder(s),dt);
    const h = holder(s),
      before = {
        x: h.x,
        y: h.y
      },
      target = dribbleTarget(s);
    if (!target) {
      move(h, h.x, h.y, 36, dt);
      s.dribbling = false;
      return
    }
    const boost=s.clock>(s.carryBoostUntil??Infinity)?1.12:1;
    const speed = Math.min(39, Math.min(36, Math.max(11, (target.clearance - 14) * 1.8))*boost);
    move(h, target.x, target.y, speed, dt);
    s.dribbling = dist(before, h) > .001;
    s.dribbleDistance += dist(before, h);
    s.progress = Math.max(s.progress, h.x - s.initialX);
    if (h.x - before.x > 0 && s.buildPhase === 'recycle' && s.lastPass && h.x > s.lastPass.arrivalX + 25) s
      .buildPhase = 'progress';
  }

  function pressureInfo(s) {
    const h = holder(s);
    let best = null;
    for (const d of s.d) {
      if (d.id === 1) continue;
      const dx = h.x - d.x,
        dy = h.y - d.y,
        gap = dist(h, d);
      const closing = (((d.vx || 0) - (h.vx || 0)) * dx + ((d.vy || 0) - (h.vy || 0)) * dy) / Math.max(1,
        gap);
      const range = 32 + clamp(closing * .65, 0, 30);
      const danger = clamp((range - gap) / (range - CONTACT_RADIUS), 0, 1);
      if (danger > 0 && (!best || danger > best.danger)) best = {
        id: d.id,
        gap,
        closing,
        danger
      };
    }
    return best;
  }

  function updatePressure(s) {
    s.pressure = pressureInfo(s);
    const t = s.pressure?.danger || 0;
    s.speed = 1 - .79 * t * t * (3 - 2 * t);
    return s.pressure;
  }

  function defend(s, b, nearest, dt) {
    const m = s.defense;
    const recovery=m.behavior==='recover', low=m.behavior==='low', regain=m.behavior==='regain';
    const shift = recovery?clamp((35-s.clock)*12,0,42):low?clamp((b.x-440)*.20,-12,551-m.line):clamp((b.x - 411) * .46, -46, 551 - m.line);
    const slide = (b.y - 185) * m.slide;
    const press = nearest[0];
    // Keep the next defender goal-side of the press. Reserve both before matching runners.
    const cover = nearest.slice(1).find(p => p.x > press.x + 6 && dist(p, b) < 93) || nearest[1];
    s.marks = defensiveAssignments(s, b, [press, cover]);
    for (const p of s.d) {
      if (p.id === 1) {
        if(!s.shotFlight){
          const close=b.x>=P.right-20*P.scale&&Math.abs(b.y-P.cy)<P.penaltyWidth/2;
          const isolated=dist(nearest[0],b)>4*P.scale;
          s.keeperRush=!s.arrival&&close&&isolated&&(b.x<p.x-2*P.scale||s.keeperRush&&dist(p,b)<8*P.scale);
          if(s.keeperRush)move(p,Math.max(P.right-P.penaltyDepth+4,b.x+4),b.y,36,dt,46);
          else move(p,P.right-(b.x>485?24:14),clamp(185+(b.y-185)*.15,P.goalTop+2,P.goalBottom-2),21,dt);
        }else if(s.shotFlight.time>.18){
          move(p,Math.max(P.right-P.penaltyDepth+4,Math.min(p.x,P.right-5)),b.y,28,dt,55);
        }
        continue;
      }
      if (s.touch?.fooled===p.id && s.touch.time<.48) {
        move(p,s.touch.x,s.touch.y-s.touch.side*14,35,dt);
        continue;
      }
      if (s.pattern==='cross') {
        const gaze = (b.y-p.y)/Math.max(1,dist(b,p));
        p.facingY = (p.facingY ?? gaze) + (gaze-(p.facingY ?? gaze))*Math.min(1,dt*4);
      }
      if (p === press && (!low || dist(p,b)<72)) {
        move(p, b.x, b.y, (regain&&s.clock>33?43:38) * s.press, dt);
        continue
      }
      const x = p.homeX + shift,
        y = p.homeY + slide;
      const mark = s.marks.find(a => a.id === p.id);
      const target = p === cover ? {
        x: b.x + 34,
        y: b.y + (185 - b.y) * .23
      } : mark;
      const weight = p === cover ? (low?.3:.72) : m.track;
      const dx = target ? clamp((target.x - x) * weight, -32, 32) : 0;
      const dy = target ? clamp((target.y - y) * weight, -39, 39) : 0;
      move(p, Math.min(560, x + dx), clamp(y + dy, 22, 348), (recovery?35:31) * s.press, dt);
    }
  }
  // Steer around teammates, giving the receiver and the carrier priority.
  function separate(s, p, x, y) {
    for (const a of s.a) {
      if (a === p) continue;
      const dx = p.x - a.x,
        dy = p.y - a.y;
      const gap = Math.hypot(dx, dy);
      // Start separating before two accelerating runs meet.
      if (gap >= 42) continue;
      const approach = -((p.vx-a.vx)*dx + (p.vy-a.vy)*dy)/Math.max(1,gap);
      const buffer = 24 + clamp((approach || 0)*.35,0,18);
      if (gap >= buffer) continue;
      const push = (buffer - gap) * 2.3 / Math.max(.1, gap);
      const scale = Math.min(1, 24 / Math.max(1, Math.hypot(x - p.x, y - p.y)));
      x = p.x + (x - p.x) * scale + dx * push;
      y = p.y + (y - p.y) * scale + dy * push;
    }
    return {
      x: Math.max(294, x),
      y: clamp(y, 15, 355)
    };
  }

  // Non-runners can leave their formation slot to show for a ground pass.
  // Evaluate reachable pockets against moving defenders, then hold the choice
  // between tactical updates so a marker cannot induce frame-by-frame wobble.
  function showForBall(s, h, p, slot, line) {
    const side = s.mirror ? -1 : 1;
    const goalSide = Math.min(555, Math.max(h.x - 6, line - 9));
    let best = slot, high = -Infinity;
    const future = s.d.map(d => ({
      x: d.x + (d.vx || 0) * .38,
      y: d.y + (d.vy || 0) * .38
    }));
    for (const [dx, dy] of [[0,0],[12,16],[12,-16],[0,28],[0,-28],[28,0],[-28,0],
      [22,22],[22,-22],[-22,22],[-22,-22],[38,15],[38,-15],[0,44],[0,-44],[-36,18],[-36,-18]]) {
      const t = {x: clamp(p.x + dx, 300, goalSide), y: clamp(p.y + side * dy, 25, 345)};
      const range = dist(h,t);
      if (range < 32 || range > 138 || dist(t,slot)>110) continue;
      // Account for teammates' intended support positions, not only their current positions.
      const reserved=s.arrival?.slots||s.support?.slots||{};
      const gap = Math.min(...s.a.filter(a=>a!==p).map(a=>dist(a,t)),...Object.entries(reserved).filter(([id])=>Number(id)!==p.id).map(([,a])=>dist(a,t)));
      if (gap < 25) continue;
      const room = Math.min(...future.map(d=>dist(d,t)));
      const lane = laneClear({d:future},h,t);
      const score = Math.min(22,lane)*1.9 + Math.min(34,room)*1.2 +
        Math.min(gap,44)*.32 - dist(slot,t)*.21 - dist(p,t)*.10 -
        Math.abs(range-68)*.38 + clamp(t.x-h.x,-55,60)*.21;
      if (score > high) {
        best = t;
        high = score;
      }
    }
    return best;
  }

  function nextPhasePlans(s,receiver){
    const p=s.a.find(a=>a.id===receiver),point=s.arrival.point;
    return plan({...s,carrier:receiver,buildPhase:point.x<holder(s).x-18?'recycle':Math.abs(point.y-holder(s).y)>100?'switch':'progress',a:s.a.map(a=>a===p?{...a,x:point.x,y:point.y}:a)});
  }
  function shape(s, dt, flight = false, receiver = null) {
    const h = holder(s);
    if (!flight) {
      carry(s, dt);
      s.ball = {
        x: h.x,
        y: h.y
      }
    }
    const b = s.ball || h,
      nearest = s.d.filter(p => p.id !== 1).slice().sort((p, q) => dist(p, b) - dist(q, b));
    const line = s.d.map(p => p.x).sort((a, b) => b - a)[1];
    s.planClock += dt;
    if (s.lastCarrier !== s.carrier || s.planClock > .30) {
      s.plans = plan(s);
      if(flight&&receiver&&s.arrival)s.arrival.plans=nextPhasePlans(s,receiver);
      s.planClock = 0;
      s.lastCarrier = s.carrier
    }
    if (!flight && (!s.support || s.support.owner !== h.id || s.planClock === 0)) {
      s.support = {owner:h.id, slots:{}};
    }
    s.movementTargets=[];
    s.movementCarrier=h.id;
    for (const p of s.a) {
      if ((p === h && !flight) || p.id === receiver) continue;
      const next = flight && receiver ? s.a.find(v => v.id === receiver) : null;
      const anchor = next ? {
        x: b.x * .35 + next.x * .65,
        y: b.y * .35 + next.y * .65
      } : b;
      let {
        x,
        y
      } = supportShape(s, p, h, anchor, line, flight, receiver);
      const run = (flight&&receiver&&s.arrival?.plans?s.arrival.plans:s.plans).find(r => r.id === p.id);
      const widePass = flight && [7,11].includes(receiver);
      const strongSide = receiver===7 ? (s.mirror?1:-1) : (s.mirror?-1:1);
      // The next run starts on the pass, before the receiver takes a touch.
      if (widePass && s.pattern==='rotate' && p.id===(receiver===7?2:3)) {
        x=line-6; y=185+strongSide*153;
      } else if (widePass && s.pattern==='overload' && p.id===(receiver===7?8:10)) {
        x=line-9; y=185+strongSide*79;
      } else if (flight && s.pattern==='counter' && receiver===10 && [7,11,9].includes(p.id)) {
        x=line-5; y=185+(p.homeY-185)*.7;
      } else if (run && (!flight||receiver)) {
        const weight=flight?.72:1;
        x=x*(1-weight)+weight*Math.min(run.x,Math.max(anchor.x-4,line-5));
        y=y*(1-weight)+weight*run.y
      } else if (flight && receiver && [2,3,6,7,8,9,10,11].includes(p.id)) {
        const {point,slots} = s.arrival;
        slots[p.id] ??= showForBall(s,point,p,{x,y},line);
        ({x,y} = slots[p.id]);
      } else if (!flight && [2,3,6,7,8,9,10,11].includes(p.id)) {
        const slots = s.support.slots;
        slots[p.id] ??= showForBall(s,h,p,{x,y},line);
        ({x,y} = slots[p.id]);
      }
      ({
        x,
        y
      } = separate(s, p, x, y));
      const primary=!!run&&!['Support','Cover wide','Wide support','Return option','Hold the edge','Far side','Check to ball'].includes(run.kind);
      s.movementTargets.push({id:p.id,x,y,kind:run?.kind||'Support',primary});
      move(p, x, y, run && !flight ? 49 : p.id===4||p.id===5 ? 32 : 44, dt, flight ? 64 : 85)
    }
    defend(s, b, nearest, dt);
    if (!flight) {
      s.ball = {
        x: h.x,
        y: h.y
      };
      const close = Math.min(...s.d.filter(p => p.id !== 1).map(p => dist(p, h)));
      s.tackle = close < CONTACT_RADIUS ? s.tackle + dt : Math.max(0, s.tackle - dt * 2);
      if (s.touch && close<5.5 && s.touch.time>.18) s.terminal='Tackled';
      if (s.tackle > TACKLE_TIME) s.terminal = 'Tackled';
      const keeper=s.d.find(p=>p.id===1);
      if(s.keeperRush&&dist(keeper,h)<6.2)s.terminal='Keeper claimed';
    }
    s.clock = Math.max(0, s.clock - dt);
    if (s.clock <= 0 && !s.terminal) s.terminal = 'Time expired';
  }

  // Read the same steering targets used by shape(), without advancing live state.
  function movementGuides(s) {
    if(s.terminal)return [];
    if(s.movementCarrier===s.carrier&&s.movementTargets?.length===s.a.length-1)return s.movementTargets;
    const snapshot=copy(s);
    shape(snapshot,0);
    return snapshot.movementTargets;
  }

  function tick(s, dt) {
    if (s.terminal) return s;
    let left = clamp(dt, 0, 1);
    while (left > 1e-6 && !s.terminal) {
      let d = Math.min(.05, left);
      updatePressure(s);
      shape(s, d * (s.touch ? Math.max(.68,s.speed) : s.speed));
      updatePressure(s);
      left -= d
    }
    if (!s.terminal) s.gradePeak=Math.max(s.gradePeak||0,quality(s));
    return s
  }

  // Eligibility depends on position, so overlapping fullbacks can cross too.
  function canCross(s,id) {
    const h = holder(s), p = s.a.find(a=>a.id===id);
    const wide = Math.abs(h.y-P.cy) >= 15*P.scale;
    const boxEdge = P.right-P.penaltyDepth;
    return !!p && p!==h && !s.terminal && wide && h.x>=P.right-P.width/3 &&
      p.x>=boxEdge-8*P.scale && Math.abs(p.y-P.cy)<=P.penaltyWidth/2 &&
      Math.abs(h.y-p.y)>=9*P.scale && Math.abs(p.y-P.cy)<Math.abs(h.y-P.cy);
  }

  function powerFor(s, id, type) {
    const h = holder(s),
      p = id === 'goal' ? {
        x: P.right + P.ballRadius,
        y: P.cy
      } : s.a.find(p => p.id === id);
    return clamp(Math.round(30 + dist(h, p) * .19 + (type === 'loft' ? 7 : 0)), 30, 95)
  }

  // The runner owns the path. Solve for where the pass and the runner
  // meet, without making the runner brake at a moving ball target.
  function throughRun(s, p, origin, lob, speed) {
    const run = s.plans.find(r => r.id === p.id);
    const vx = p.vx || 0, vy = p.vy || 0;
    const pace = Math.hypot(vx,vy);
    // Trust actual movement once the run is underway. From a standing start
    // release beyond the onside staging point, keeping the chosen channel.
    let dx = pace > 10 ? vx : run ? Math.max(15,run.x-p.x) : 1;
    let dy = pace > 10 ? vy : run ? run.y-p.y : 0;
    const norm = Math.hypot(dx,dy);
    dx /= norm;
    dy /= norm;
    // A player moving across the last defender can turn upfield on release.
    // Keep the change of bearing small enough to preserve the diagonal.
    const line = Math.max(...s.d.filter(d=>d.id!==1).map(d=>d.x));
    if (dx>=0 && p.x>=line-55) {
      const turn = Math.min(Math.acos(clamp(dx,-1,1)), .30);
      const forward = dx*Math.cos(turn) + Math.abs(dy)*Math.sin(turn);
      dy = Math.sign(dy)*(Math.abs(dy)*Math.cos(turn)-dx*Math.sin(turn));
      dx = forward;
    }
    // Continue along the field boundary if the run bends out toward touch.
    const goal = {
      x:clamp(p.x+dx*130,294,P.right-8),
      y:clamp(p.y+dy*130,P.top+8,P.bottom-8)
    };
    const travel = distance => lob ? clamp(.65+distance/148,1.18,2.65) :
      clamp(distance/(speed*.92),.50,2.4);
    let duration = travel(dist(origin,p)), dest;
    for(let i=0;i<7;i++){
      const runner = {...p};
      for(let t=0;t<duration;t+=.035)
        move(runner,goal.x,goal.y,48,Math.min(.035,duration-t),72);
      dest={x:runner.x,y:runner.y};
      const next = travel(dist(origin,dest));
      if(Math.abs(next-duration)<.001) break;
      duration=next;
    }
    return {dest,goal,duration};
  }

  const gradingAPI=()=>({holder,pitch:P,quality,pressureInfo,offside,canCross,passChoice,shotSuitability});

  function kick(state, id, type = 'ground', power = null, aim = null, preview = false) {
    let s = copy(state);
    if (s.terminal) throw Error('Possession ended');
    let h = holder(s),
      shot = id === 'goal',
      target = shot ? null : s.a.find(p => p.id === id);
    if (!shot && (!target || id === h.id)) throw Error('Invalid receiver');
    if (shot) type = S.types.includes(type)?type:'driven';
    if (type === 'cross' && !canCross(s,id)) throw Error('Invalid crossing position');
    const snapshot=preview?null:G.capture(state,id,type,gradingAPI(),aim);
    if (power == null) power = powerFor(s, id, type);
    const ideal = powerFor(s, id, type),
      error = power - ideal,
      origin = {
        x: h.x,
        y: h.y
      };
    s.speed = 1;
    s.pressure = null;
    s.dribbling = false;
    s.touch = null;
    h.vx = 0;
    h.vy = 0;
    s.actions++;
    let frames = preview ? [] : [copy(s)],
      outcome = '';
    if (!shot && offside(s, target)) {
      s.terminal = 'Offside';
      if(snapshot)s.gradeEvents.push(G.resolve(snapshot,s,'Offside',gradingAPI()));
      return {
        state: s,
        frames: [copy(s)],
        outcome: 'Offside'
      }
    }
    const strike = shot ? shotPlan(s, aim, type) : null;
    // Record simulated alternative outcomes for coaching only, not scoring.
    if(snapshot&&shot){
      const keeper=state.d.find(p=>p.id===1);
      snapshot.finishContext={range:Math.hypot(P.right-origin.x,P.cy-origin.y)/P.scale,keeperDepth:(P.right-keeper.x)/P.scale,keeperRush:!!state.keeperRush,aim:aim==null?'automatic':'manual'};
      snapshot.finishAlternatives=S.types.filter(t=>t!==type).map(t=>({type:t,outcome:kick(state,'goal',t,null,aim,true).outcome}));
    }
    if(shot)s.shotFlight={time:0};
    if (shot) s.bestChance = Math.max(s.bestChance || 0, strike.q);
    const goalY = strike?.end.y;
    let dest = shot ? {
      x: P.right + P.ballRadius,
      y: goalY
    } : {
      x: target.x,
      y: target.y
    };
    const lob = type === 'lobThrough';
    const speed = shot ? 1 : type === 'cross' ? 104*A.factor(h,'crossing',.0015) : (88+power*.96)*A.factor(h,'passing')*(type==='strong'?1.18:1);
    const leadRun = lob || type === 'through' ? throughRun(s,target,origin,lob,speed) : null;
    if (leadRun) dest = leadRun.dest;
    else if (target) {
      const run = s.plans.find(p => p.id === id),
        flight = clamp(dist(origin, target) / (88 + power * .96), .16, 2.4);
      let dx = run ? run.x - target.x : (target.vx || 0) * flight,
        dy = run ? run.y - target.y : (target.vy || 0) * flight,
        n = Math.hypot(dx, dy);
      if (type === 'cross') {
        // Lead a near or far post runner toward the six-yard area.
        dx = clamp(P.right - P.goalAreaDepth - target.x, 0, 36);
        dy = clamp((P.cy-target.y)*.55,-24,24);
        n = Math.hypot(dx,dy);
      }
      const reach = type === 'cross' ? Math.min(30,flight*24) : Math.min(12,flight*20),
        lead = Math.min(n, reach);
      if (n > .01) {
        dest.x += dx / n * lead;
        dest.y += dy / n * lead
      }
      dest.x = clamp(dest.x, 295, P.right - 5);
      dest.y = clamp(dest.y, P.top + 3, P.bottom - 3);
    }
    const length = Math.max(1, dist(origin, dest)),
      duration = shot?strike.duration:leadRun ? leadRun.duration : clamp(length / speed, .16, 2.4);
    dest = {
      x: dest.x + (dest.x - origin.x) / length * error * 1.15,
      y: dest.y + (dest.y - origin.y) / length * error * 1.15
    };
    if (shot) {
      dest.x = P.right + P.ballRadius;
      dest.y += error * .7
    }
    // Start supporting the intended receiver as soon as the pass leaves.
    if (target){s.arrival={point:dest,slots:{}};s.arrival.plans=nextPhasePlans(s,target.id);}
    let time = 0;
    while (time < duration && !outcome) {
      let dt = Math.min(.035, duration - time);
      time += dt;
      let f = time / duration;
      s.ball = {
        x: origin.x + (dest.x - origin.x) * f,
        y: origin.y + (dest.y - origin.y) * f
      };
      if(shot){s.ball=S.position(strike,time);s.ball.y+=error*.7*(time/duration);s.shotFlight.time=time;}
      shape(s, dt, true, target?.id);
      if (leadRun) move(target,leadRun.goal.x,leadRun.goal.y,48,dt,72);
      // A runner adjusts to a cross with the same acceleration used for a through-ball run.
      // Top speed and reception tolerance remain unchanged.
      else if (target) move(target,dest.x,dest.y,38,dt,type==='cross'?72:56);
      if(target)s.movementTargets.push({id:target.id,x:leadRun?.goal.x??dest.x,y:leadRun?.goal.y??dest.y,kind:'Receive pass',primary:true});
      // At 5.4 units/m, the peak of a ballistic arc is g * duration² / 8.
      // Crosses rise earlier than a lobbed through ball and descend into the receiver's path.
      // Keep a continuous arc and the existing interception reach; close blocks remain possible.
      const height = shot?s.ball.height:lob ? 4*f*(1-f)*duration*duration*6.62 : type === 'cross' ? 4*f*(1-f)*(1+.55*(1-2*f))*clamp(duration*duration*6.62,14,36) :
        type === 'loft' ? Math.sin(Math.PI * f) * 58 : 0;
      if (lob || type === 'cross') s.ball.height = height;
      if (type === 'loft') s.ball.height = height; // render the same altitude used for interception
      const reach = shot ? clamp(7.5+Math.max(0,time-.18)*14,7.5,17) : 7;
      let hit = s.d.find(p => dist(p,s.ball)<(p.id===1?reach*A.factor(p,'handling',.002):5.5*A.factor(p,'interceptions',.002))&&
        height<(shot?(p.id===1?2.35*P.scale:1.9*P.scale):(lob||type==='cross'?(p.id===1?15:11):18))&&f>.045);
      if (hit) {
        if(snapshot)snapshot.contact={opponent:hit.id,keeper:hit.id===1};
        outcome = shot && hit.id === 1 ? 'Saved' : shot ? 'Shot blocked' : 'Intercepted';
        s.terminal = outcome
      }
      if (s.terminal && !outcome) outcome = s.terminal;
      if (!preview) frames.push(copy(s))
    }
    delete s.arrival;
    delete s.shotFlight;
    if (!outcome) {
      if (shot) {
        if (dest.y >= P.goalTop + P.ballRadius && dest.y <= P.goalBottom - P.ballRadius && s.ball.height<=2.44*P.scale-P.ballRadius && Math.abs(error) <
          32) {
          outcome = 'Goal!';
          s.terminal = outcome
        } else {
          if(snapshot)snapshot.missReason=s.ball.height>2.44*P.scale-P.ballRadius?'over':dest.y<P.goalTop+P.ballRadius||dest.y>P.goalBottom-P.ballRadius?'wide':'power';
          outcome = 'Shot wide';
          s.terminal = outcome
        }
      } else if (Math.abs(error) > 30 || dist(target, s.ball) > (type==='strong'?7.5:9) || dest.x > P.right || dest.x < P.left ||
        dest.y < P.top || dest.y > P.bottom) {
        if(snapshot)snapshot.missReason=dest.x>P.right||dest.x<P.left||dest.y<P.top||dest.y>P.bottom?'out':Math.abs(error)>30?'power':'uncontrolled';
        outcome = 'Pass misplaced';
        s.terminal = outcome
      } else {
        s.carrier = target.id;
        s.receivedAt=s.clock;
        // Cushion a pressured reception; carry more momentum in available space.
        const room=Math.min(...s.d.filter(d=>d.id!==1).map(d=>dist(d,target)));
        const momentum = leadRun ? .88 : (.52+clamp((room-12)/38,0,1)*.12)*(type==='strong'?.88:1);
        target.vx *= momentum;
        target.vy *= momentum;
        s.lastPass = {
          from: h.id,
          to: target.id,
          dx: target.x - origin.x,
          dy: target.y - origin.y,
          arrivalX: target.x
        };
        s.buildPhase = s.lastPass.dx < -18 ? 'recycle' : Math.abs(s.lastPass.dy) > 100 ? 'switch' :
          'progress';
        s.returnRun = h.id !== 1 && dist(h, target) < 155 ? {
          id: h.id,
          until: s.clock - 4
        } : null;
        s.plans = plan(s);
        s.lastCarrier = s.carrier;
        s.planClock = 0;
        s.ball = {
          x: target.x,
          y: target.y
        };
        s.bestChance = Math.max(s.bestChance || 0, quality(s));
        s.passes++;
        s.tackle = 0;
        updatePressure(s);
        s.progress = Math.max(s.progress, target.x - s.initialX);
        outcome = 'Pass completed';
        if (s.objective === 'retain' && s.passes >= 5) {
          s.terminal = 'Possession secured';
          outcome = s.terminal
        }
      }
    }
    s.history.push({
      from: h.id,
      to: id,
      type,
      power,
      outcome,
      start: origin,
      end: {
        x: s.ball.x,
        y: s.ball.y
      }
    });
    if (snapshot) {
      const event=G.resolve(snapshot,s,outcome,gradingAPI());
      s.gradeEvents.push(event);
      s.gradePeak=Math.max(s.gradePeak||0,event.q,event.after);
    }
    if (!preview) frames.push(copy(s));
    return {
      state: s,
      frames,
      outcome
    };
  }

  function autoType(s, id) {
    return dist(holder(s), s.a.find(v => v.id === id)) > 195 ? 'loft' : 'ground'
  }

  function passChoice(s, id, mode = 'ground') {
    if (s.terminal || id === s.carrier) return null;
    const p = s.a.find(v => v.id === id);
    if (!p || offside(s, p)) return null;
    // Automatic suggestions may use a loft. Explicit buttons preview only
    // their exact delivery, so a ground ball never turns into a chip.
    const preferred = autoType(s,id);
    const types = mode === 'ground' ? [preferred, preferred==='ground' ? 'loft' : 'ground'] :
      [mode === 'feet' ? 'ground' : mode];
    for (const type of types) {
      const r = kick(s, id, type, null, null, true);
      if (r.outcome === 'Pass completed' || r.outcome === 'Possession secured') return {
        id,
        type,
        arrival: r.state.ball,
        chance: quality(r.state),
        room: Math.min(...r.state.d.map(d => dist(d, r.state.ball))),
        progress: r.state.ball.x - holder(s).x
      }
    }
    return null
  }

  function options(s, mode = 'ground', limit = 3) {
    if (s.terminal) return [];
    const found = [],
      h = holder(s),
      base = quality(s);
    for (const c of rankOptions(s)) {
      const o = passChoice(s, c.id, mode);
      if (!o) continue;
      const gain = o.chance - base;
      const towardGoal = dist(h, {
        x: P.right,
        y: 185
      }) - dist(o.arrival, {
        x: P.right,
        y: 185
      });
      const tactical = (o.room<16 ? -16 : 0) + gain * 76 + clamp(towardGoal, -95, 100) * .25 +
        clamp(o.progress, -60, 65) * .14 + Math.min(35, o.room) * .44 +
        (c.run ? 9 : 0) + (o.type === 'loft' ? -4 : 0) - (s.lastPass?.from === c.id && gain < .05 ? 12 : 0);
      found.push({
        ...c,
        ...o,
        tactical
      });
    }
    return found.sort((a, b) => b.tactical - a.tactical || a.id - b.id).slice(0, limit);
  }

  function breakdown(s) { return G.breakdown(s); }

  function score(s) {
    return breakdown(s).total;
  }

  function advice(s) {
    if(s.terminal==='Keeper claimed')return 'The keeper closed the angle. Release a pass earlier or chip over him before he reaches you.';
    if (s.terminal === 'Shot wide' && quality(s) < .3)
    return 'Get closer or cut the ball inside for a clearer angle.';
    if (s.terminal === 'Goal!' && s.objective === 'retain')
    return 'You scored, but the challenge was to retain possession for five passes.';
    if (s.terminal === 'Goal!') return s.lesson ||
      'You created and finished a chance. Look for combinations that open a clear lane to goal.';
    if (s.terminal === 'Possession secured') return 'Five completed passes protected the lead.';
    if (s.terminal === 'Offside')
    return 'Release the pass before the receiver crosses the second-last defender.';
    if (s.terminal === 'Tackled') return 'Move the ball before the nearest defender closes you down.';
    if (s.terminal === 'Intercepted')
    return 'Check the entire passing lane, not just the receiver. Try a shorter combination or a lofted switch.';
    if (s.terminal === 'Pass misplaced')
    return 'Match the power to the distance and use a through ball only when there is space ahead.';
    if (s.terminal === 'Time expired')
    return 'Keep the ball moving and create the chance before the possession clock ends.';
    return 'Look for a shooting lane away from the goalkeeper and defenders.'
  }
  g.FTPossession = {
    quality,
    shotPlan,
    shotSuitability,
    movementGuides,
    formations,
    init,
    holder,
    offside,
    tick,
    skill,
    dribble,
    contextualDribble,
    livePace:1.05,
    kick,
    powerFor,
    canCross,
    score,
    breakdown,
    gradeSummary: G.summary,
    advice,
    copy,
    plan,
    options,
    passChoice,
    autoType,
    defensiveAssignments,
    pressureInfo,
    updatePressure,
    dribbleTarget,
    pitch: P
  };
})(globalThis);
