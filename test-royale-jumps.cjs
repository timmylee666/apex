const W=require('./royale-sim.js'),assert=require('node:assert/strict');
for(const speed of [10,25,40,60,80]){
  let seed=25;
  const s=W.match(()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),m=s.me;
  const at=z=>({x:W.bend(z),z});
  Object.assign(m,at(250),{a:W.direction(at(250),at(315)),v:speed,level:10});
  let peak=0,landings=0;
  for(let i=0;i<720&&m.z<425;i++){
    const {lift,v,a,boost}=m;
    s.step(1/60,lift?{s:true,d:true,shift:true}:{w:v<speed});
    assert(Number.isFinite(m.lift)&&m.lift>=0);
    if(lift&&m.lift){
      assert.equal(m.a,a);assert.equal(m.v,v);assert.equal(m.boost,boost);
      assert(!s.challenge()&&!s.pick())
    }
    if(lift&&!m.lift){landings++;assert.equal(m.vy,0);assert(m.impact>0)}
    peak=Math.max(peak,m.lift)
  }
  assert.equal(m.lift,0);
  if(speed<=25)assert.equal(peak,0);
  else {assert(peak>2);assert.equal(landings,1)}
  console.log(speed,'m/s',peak.toFixed(2),'m',landings);
}