/* Simplified SI-based shot trajectory model; not a full aerodynamics solver. */
(function(g){
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const types=['driven','finesse','chip'];
  function plan({origin,goal,quality,pressure,keeper,aim,mirror,scale,goalWidth,type}){
    type=types.includes(type)?type:'driven';
    const range=Math.hypot(goal.x-origin.x,goal.y-origin.y)/scale;
    const projected=origin.y+(goal.y-origin.y)*clamp((keeper.x-origin.x)/Math.max(1,goal.x-origin.x),0,1);
    const side=Math.abs(projected-keeper.y)<1e-6?(mirror?1:-1):Math.sign(projected-keeper.y);
    const chosen=aim==null?goal.y+side*(goalWidth/2-4):clamp(aim,goal.y-goalWidth/2+.6,goal.y+goalWidth/2-.6);
    const direction=Math.sign(chosen-goal.y)||side;
    const error=Math.max(0,.44-quality)*11+Math.max(0,range-24)*.51+pressure*(1.4+range*.245);
    // Finesse needs time to shape the body; pressure reduces its placement advantage.
    const drift=error*(type==='finesse'?.72+pressure*.30:type==='chip'?1.15:1);
    const end={x:goal.x,y:chosen+direction*drift};
    const length=Math.hypot(end.x-origin.x,end.y-origin.y)/scale;
    const speed=type==='driven'?30+quality*6:type==='finesse'?23+quality*5:15+quality*3;
    const drag=type==='chip'?.18:.25;
    const duration=clamp(-Math.log(Math.max(.12,1-length*drag/speed))/drag,.12,3.2);
    const flight=type==='chip'?Math.max(1.35,duration):duration;
    const endHeight=type==='driven'?.32:type==='finesse'?1.12:range>28?2.8:1.05;
    const z0=.11,gravity=9.81,vz=(endHeight-z0+.5*gravity*flight*flight)/flight;
    const bend=type==='finesse'?-direction*Math.min(3.2,range*.12)*scale:0;
    // Driven and finesse deliveries use a bounded low-flight approximation;
    // chips keep the ballistic arc. Preserve the arrival height and duration.
    return {type,q:quality,origin,end,duration:flight,drag,z0,vz,gravity,bend,scale,endHeight,arc:type==='chip'?null:Math.min(gravity*flight*flight/8,type==='driven'?.42:1.05)};
  }
  function position(p,t){
    t=clamp(t,0,p.duration);
    const f=(1-Math.exp(-p.drag*t))/(1-Math.exp(-p.drag*p.duration));
    const u=t/p.duration;
    const z=p.arc==null?p.z0+p.vz*t-.5*p.gravity*t*t:p.z0+(p.endHeight-p.z0)*u+4*u*(1-u)*p.arc;
    return {x:p.origin.x+(p.end.x-p.origin.x)*f,y:p.origin.y+(p.end.y-p.origin.y)*f-p.bend*4*f*(1-f),height:Math.max(0,z)*p.scale};
  }
  g.FTShotPhysics={types,plan,position};
})(globalThis);
