"use strict";
const assert=require("node:assert/strict");
const {selectTrack,step,fresh,routes,race,grid,hazards}=require("./sim");
const dt=1/120;
function drive(s,x,v=40){
  const b={...fresh(),s,x,v};
  step(b,{},dt);
  return b;
}
selectTrack(5);
for(const [name,s,x] of [
  ["planter",8,-7],["hydrant",13,-7.3],["bin",3,-7.45],["lamp",12,8.35],
  ["gate",36,-7.45],["sign support",95,8.25],["right planter",60+26,7]
]){
  const b=drive(s,x);
  assert(b.hit>0&&Math.abs(b.x)<Math.abs(x)&&b.v<34,name);
  const v=b.v;
  step(b,{},dt);
  assert(b.v>v*.95,name+" repeated speed loss");
}
for(let s=0;s<routes[5].path.n;s++)for(const x of [-5.7,5.7]){
  const b=drive(s,x),h=hazards[5];
  const blocked=x>0&&s>=h.s-2&&s<=h.s+h.length+2;
  assert.equal(!!b.hit,blocked,"lane clearance at "+s);
  if(blocked)assert(b.hazardHit);
}
const fast={...fresh(),s:5,v:93,x:8.35};
for(let i=0;i<14&&!fast.hit;i++)step(fast,{},dt);
assert(fast.hit&&fast.s<12,"high speed lamp contact");
const player={...fresh(),s:8,x:-6.6},bot={...grid(0)[0],s:8,x:-5.24};
race(player,[bot],dt);
assert(player.hit&&player.x> -6.65,"side push into planter");
selectTrack(4);
assert(!drive(8,-7).hit,"NY objects leaked onto another track");
console.log("New York prop contacts, lane clearance, high speed and side pushes passed");
