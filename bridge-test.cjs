"use strict";
const assert=require("node:assert/strict");
const {fresh,selectTrack,step,bridge,deckHeight,grid,race,bridgePose}=require("./sim");
const dt=1/120;
function jump(v,angle=0){
  const b=Object.assign(fresh(),{s:bridge.lip-.02,v,angle,time:31});
  step(b,{},dt);assert(b.flight);
  let peak=0;
  for(let i=0;i<300&&b.flight;i++){
    peak=Math.max(peak,bridgePose(b).height);
    assert(!step(b,{s:true," ":true},dt));
  }
  assert(!b.flight&&b.time>31&&b.lap===1);
  assert(peak>=deckHeight(bridge.lip));
  return b;
}
selectTrack(2);
for(const v of [25,34,58,82]){
  const b=jump(v);assert(b.s>=bridge.end&&b.bridgeResult===1);
}
for(const b of [jump(12),jump(28,.55)]){
  assert.equal(b.s,bridge.retry);assert.equal(b.bridgeResult,-1);
}
const rivals=grid(0);
for(const [i,b] of rivals.entries())Object.assign(b,{s:bridge.lip-.01,v:15+10*i,x:(i-1)*3});
for(let j=0;j<240;j++)race(fresh(),rivals,dt);
assert(rivals.every(b=>b.s>bridge.end&&!b.flight));
selectTrack(1);
const normal=Object.assign(fresh(),{s:bridge.lip-.01,v:24});
step(normal,{},dt);assert(!normal.flight);
console.log("Shanghai jumps, misses, lap timer, rivals and route isolation passed");
