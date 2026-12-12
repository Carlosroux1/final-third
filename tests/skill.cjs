const assert=require('node:assert/strict');
require('../pitch');require('../club-tactics');require('../possession');
const E=FTPossession;
for(let k=0;k<6;k++){
  const pair=[false,true].map(mirror=>{
    const s=E.init(k,mirror);
    for(let j=0;j<50;j++){E.tick(s,.05);if(s.pressure?.gap<21)break}
    const h=E.holder(s),x=h.x,y=h.y;
    assert.ok(E.skill(s));
    assert.ok(s.touch.fooled);
    assert.ok(!E.skill(s));
    const o=E.options(s)[0];
    assert.equal(E.kick(s,o.id,o.type).state.touch,null);
    E.tick(s,1);E.tick(s,.3);
    assert.ok(!s.touch && !s.terminal && !E.skill(s));
    assert.ok(h.x>x+10 && Math.abs(h.y-y)>12);
    return h;
  });
  assert.ok(Math.abs(pair[0].y+pair[1].y-370)<.001);
}
const trapped=E.init(0),h=E.holder(trapped);
for(const d of trapped.d.slice(0,3))Object.assign(d,{x:h.x+1,y:h.y});
E.skill(trapped);
E.tick(trapped,.6);
assert.equal(trapped.terminal,'Tackled');
console.log('12 mirrored feints, repeat prevention, pass cancellation and covered tackle passed');
