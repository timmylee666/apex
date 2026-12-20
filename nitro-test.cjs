const assert=require("node:assert/strict");
const {fresh,step,config,fleet,selectTrack,setClimate}=require("./sim");
const dt=1/120;
// Hold the test car on a straight to isolate longitudinal acceleration.
function run(b,keys,frames){
  for(let i=0;i<frames;i++){
    b.s=10;b.x=0;b.angle=0;
    step(b,keys,dt);
    assert(b.nitro>=0&&b.nitro<=1&&Number.isFinite(b.v));
  }
}
for(const spec of fleet)for(let c=0;c<4;c++){
  Object.assign(config,spec);
  selectTrack(1);setClimate(c);
  const b=fresh(),normal=fresh();
  run(b,{shift:true},120);
  run(normal,{w:true},120);
  assert(Math.abs(b.nitro-.75)<1e-8&&b.v>normal.v+10);
  run(b,{shift:true},360);
  assert.equal(b.nitro,0);
  run(b,{shift:true},360);
  assert(!b.boosting&&b.nitro>0&&b.boostEmpty);
  run(b,{w:true},1);
  run(b,{shift:true},1);
  assert(b.boosting);
  const left=b.nitro;
  run(b,{shift:true,s:true},1);
  assert(!b.boosting&&b.nitro===left);
  run(b,{shift:true," ":true,d:true},60);
  assert(!b.boosting&&b.nitro>left);
  run(b,{w:true},3300);
  assert.equal(b.nitro,1);
  b.x=config.width;
  step(b,{shift:true},dt);
  assert(!b.boosting&&b.nitro===1);
  b.x=0;b.hit=.2;
  step(b,{shift:true},dt);
  assert(!b.boosting&&b.nitro===1);
}
console.log("24 nitro combinations passed");

const {grid,race,difficulties}=require("./sim");
setClimate(0);
selectTrack(1);
for(const level of difficulties.keys()){
  const pack=grid(0,level),player=fresh();
  const used=new Set(),refilled=new Set();
  for(let frame=0;frame<120*70;frame++){
    const before=pack.map(b=>b.nitro);
    race(player,pack,dt);
    pack.forEach((b,i)=>{
      assert(b.nitro>=0&&b.nitro<=1);
      if(b.boosting){
        assert(Math.abs(b.nitro-Math.max(0,before[i]-dt/4))<1e-8);
        assert(!b.motion.braking&&!b.handTime);
        used.add(b);
      }else if(b.nitro>before[i])refilled.add(b);
    });
  }
  assert.equal(used.size,3);
  assert.equal(refilled.size,3);
  assert.equal(player.nitro,1);
  const b=grid(0,level)[0];
  b.v=15;b.x=0;player.s=b.s+9;
  race(player,[b],dt);
  assert(!b.boosting&&b.nitro===1);
  const dry=grid(0,level)[0],full=grid(0,level)[0];
  dry.nitro=0;dry.refillDelay=2;
  dry.v=full.v=15;
  player.s=400;
  for(let j=0;j<60;j++){
    race(player,[full],dt);
    race(player,[dry],dt);
  }
  assert(full.v>dry.v+4&&full.s>dry.s);
}
console.log("AI acceleration, independent tanks, burn rate, recharge and traffic checks passed");
