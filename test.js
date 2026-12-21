const assert=require("node:assert/strict");
const {fresh,track,step}=require("./sim");
const dt=1/120;
let c=fresh();
for(let i=0;i<360;i++)step(c,{w:true},dt);
assert(c.v>20);
for(let i=0;i<240;i++)step(c,{s:true},dt);
assert.equal(c.v,0);
c=fresh();c.v=30;c.x=8.49;c.angle=.4;
step(c,{},dt);
assert(c.off && c.hit && c.v<17);
c=fresh();
let max=0;
for(let i=0;i<24000&&c.lap===1;i++){
  const target=track.at(c.s+6).curve*3-c.x*.16-c.angle;
  step(c,{w:c.v<11,a:target<-.004,d:target>.004},dt);
  max=Math.max(max,Math.abs(c.x));
}
console.log({lap:c.lap,time:c.last,maxOffset:max});
assert.equal(c.lap,2);
assert(max<6.5);
assert(c.last>100&&c.time===0);


const {grid,race}=require("./sim");
const driver=fresh(),bots=grid();
driver.v=21;
for(let i=0;i<60;i++)step(driver,{d:true," ":true},dt);
assert(driver.score>0 && driver.slip>.3);
for(let i=0;i<150;i++)step(driver,{},dt);
assert(Math.abs(driver.slip)<.01);
const parked=fresh();
for(let i=0;i<120*125;i++)race(parked,bots,dt);
assert(bots.every(b=>b.lap>1&&Number.isFinite(b.s)));
const lead=grid()[0],chaser=fresh();
lead.s=4.3;lead.x=0;chaser.v=25;
race(chaser,[lead],dt);
assert(chaser.v<1&&chaser.hit>0);
console.log("Drift, recovery, AI laps and contact passed");

// Hold speed fixed to exclude the tighter turn caused by handbrake deceleration.
function steeringTrial(kmh,dir,hand){
  const b=fresh();
  for(let i=0;i<60;i++){
    b.v=kmh/3.6;
    step(b,{[dir]:true," ":hand},dt);
  }
  const heading=track.at(b.s).h-track.at(0).h+b.angle;
  return {b,deg:heading*180/Math.PI};
}
for(const speed of [60,90,144]){
  for(const key of ["a","d"]){
    const normal=steeringTrial(speed,key,false),slide=steeringTrial(speed,key,true);
    console.log(speed,key,normal.deg.toFixed(2),slide.deg.toFixed(2));
    assert(slide.deg/normal.deg>1.8);
    assert(Math.abs(slide.b.x)>Math.abs(normal.b.x)*1.5);
    const b=slide.b;
    for(let i=0;i<36;i++)step(b,{[key==="a"?"d":"a"]:true," ":true},dt);
    assert(b.steer*slide.deg<0);
  }
}
assert.equal(steeringTrial(15,"d",true).b.slip,0);

const {routes,fleet,config,selectTrack,hazards}=require("./sim");
const speeds=new Set(),slips=new Set();
for(const [id,spec] of fleet.entries()){
  Object.assign(config,spec);
  const start=fresh();
  for(let i=0;i<240;i++)step(start,{w:true},dt);
  speeds.add(start.v.toFixed(1));
  for(let i=0;i<36;i++)step(start,{w:true,d:true," ":true},dt);
  slips.add(start.slip.toFixed(2));
  const ai=grid(id);
  assert.equal(new Set([id,...ai.map(b=>b.id)]).size,4);
  for(const [r,{path}] of routes.entries()){
    selectTrack(r);
    const vehicle=fresh(),rivals=grid(id);
    for(let j=0;j<Math.max(30000,path.n*14)&&vehicle.lap===1;j++){
      // At jump speed, look farther ahead and unwind steering before take-off.
      const fast=r===2&&vehicle.s>=2375&&vehicle.s<2550;
      const event=hazards[r],lane=event?event.side*3.8*Math.max(0,Math.min(1,
        (vehicle.s-event.s+120)/60,(event.s+event.length+70-vehicle.s)/60)):0;
      const target=path.at(vehicle.s+6).curve*3-(vehicle.x-lane)*(fast?.045:.16)-vehicle.angle-(fast?vehicle.steer*.09:0);
      const approach=r===2&&vehicle.s>=2380&&vehicle.s<2456;
      const landing=r===2&&vehicle.s>=2476&&vehicle.s<2550;
      step(vehicle,{w:vehicle.v<(approach?26:10),s:landing&&vehicle.v>11,a:target<-.004,d:target>.004},dt);
      race(vehicle,rivals,dt);
      assert(!vehicle.hit&&!vehicle.off,JSON.stringify({r,id,vehicle,rivals:rivals.map(b=>[b.s,b.x,b.v])}));
    }
    assert.equal(vehicle.lap,2);
    assert(rivals.every(b=>b.lap>1));
  }
}
assert(speeds.size===fleet.length&&slips.size===fleet.length);
console.log(fleet.length*routes.length+" race combinations passed",speeds,slips);


// Wheel motion and spring recovery should be independent of the lap counter.
selectTrack(0);
for(const spec of fleet){
  Object.assign(config,spec);
  const b=fresh(),m=b.motion;
  for(let n=0;n<240;n++)step(b,{w:true},dt);
  assert(m.pitch>0);
  for(let n=0;n<36;n++)step(b,{s:true,d:true},dt);
  assert(m.pitch<0&&m.roll>0&&m.braking);
  assert(m.travel[0]>m.travel[1]);
  const prev=m.travel.slice();
  for(let n=0;n<18;n++)step(b,{" ":true,d:true},dt);
  assert(m.travel[0]>prev[0]&&m.travel[2]===prev[2]&&m.travel[3]===prev[3]);
  b.s=track.n-.001;
  const distance=m.travel[2];
  step(b,{},dt);assert(b.lap===2&&m.travel[2]>distance);
  b.v=0;
  for(let n=0;n<180;n++)step(b,{},dt);
  assert(Math.abs(m.pitch)<.0001&&Math.abs(m.roll)<.0001);
}
console.log("Chassis, brake lamps, turn radii, rear lock and lap continuity passed");

const {setClimate,weather,advanceClimate,roadGrip}=require("./sim");
selectTrack(0);
for(const [id,spec] of fleet.entries()){
  Object.assign(config,spec);
  const stopping=[],launch=[],driftRecovery=[];
  for(let mode=0;mode<4;mode++){
    setClimate(mode);
    const stop=fresh();stop.v=100/3.6;
    for(let j=0;j<1500&&stop.v>0;j++)step(stop,{s:true},dt);
    assert.equal(stop.v,0);
    assert(!stop.hit);
    stopping.push(stop.s);
    const go=fresh();
    for(let j=0;j<240;j++)step(go,{w:true},dt);
    launch.push(go.v);
    go.v=22;go.slip=.45;
    for(let j=0;j<60;j++)step(go,{},dt);
    driftRecovery.push(go.slip);
    if(mode===2)assert(roadGrip(60)<roadGrip(15));
    const field=grid(id),park=fresh();
    for(let j=0;j<120*130;j++)race(park,field,dt);
    assert(field.every(a=>a.lap>1&&Number.isFinite(a.v)));
  }
  for(let i=1;i<4;i++){
    assert(stopping[i]>stopping[i-1]);
    assert(launch[i]<launch[i-1]);
    assert(driftRecovery[i]>driftRecovery[i-1]);
  }
  console.log(spec.name,"100-0 km/h (m)",stopping.map(n=>n.toFixed(1)).join(" / "));
}
setClimate(4);
advanceClimate(34);
assert(Math.abs(weather.fog-.5)<.001);
advanceClimate(46);assert.equal(weather.rain,1);
advanceClimate(40);assert.equal(weather.snow,1);
advanceClimate(40);assert.equal(weather.grip,1);
console.log("Weather transitions, grip, braking, recovery and AI passed");

const {newEvent,progressEvent,positionInRace,difficulties}=require("./sim");
{
  const player=fresh(),field=grid(),circuit=newEvent("circuit");
  field[0].lap=4;
  progressEvent(circuit,player,field,dt);
  assert.equal(field.length,2);
  player.lap=4;player.s=.22;field[0].lap=4;field[0].s=.12;
  progressEvent(circuit,player,field,dt);
  assert(circuit.done&&circuit.place===2);
  const solo=newEvent("trial");
  player.lap=1;
  progressEvent(solo,player,[],dt);assert(!solo.done);
  player.lap=2;
  progressEvent(solo,player,[],dt);assert(solo.done);
  const drift=newEvent("drift"),open=newEvent("open");
  for(let i=0;i<10800;i++){
    assert(!drift.done);
    progressEvent(drift,player,[],dt);
    progressEvent(open,player,field,dt);
  }
  assert(drift.done&&!open.done);
  const win=newEvent("knockout"),rivals=grid();
  for(let i=1;i<=3;i++){
    progressEvent(win,player,rivals,45);
    assert.equal(rivals.length,3-i);
    assert.equal(win.done,i===3);
  }
  assert.equal(win.place,1);
  const lose=newEvent("knockout"),rookie=fresh(),pack=grid();
  assert.equal(positionInRace(rookie,pack,lose),4);
  progressEvent(lose,rookie,pack,45);
  assert(lose.done&&lose.place===4);
}
for(let i=0;i<4;i++){
  selectTrack(i);
  for(const climate of [0,3]){
    setClimate(climate);
    const distances=difficulties.map((skill,level)=>{
      const park=fresh(),field=grid(0,level);
      for(let j=0;j<Math.max(140*120,routes[i].path.n*8);j++)race(park,field,dt);
      assert(field.every(o=>o.lap>1&&Math.abs(o.x)<6.5));
      return Math.round(field.reduce((sum,b)=>sum+(b.lap-1)*routes[i].path.n+b.s,0)/field.length);
    });
    console.log(routes[i].name,climate?"snow":"dry",distances);
    assert(distances.every((d,j)=>!j||d>distances[j-1]));
  }
}
console.log("Race modes and difficulty progression passed");
