"use strict";
const assert=require("node:assert/strict");
const {hazards,fresh,step,selectTrack,setClimate,grid,race}=require("./sim");
const dt=1/120;
for(const zone of [0,1,3,5]){
  selectTrack(zone);
  const h=hazards[zone];
  for(const weather of [0,2,3]){
    setClimate(weather);
    for(const safe of [true,false]){
      const b=Object.assign(fresh(),{s:h.s-3,x:safe?h.side*4:0,v:30,time:15});
      for(let i=0;i<300&&!b.hazardTimer;i++)step(b,{w:true},dt);
      assert.equal(b.hazardHit,!safe,h.name);
      assert.equal(b.hazardLap,1);
      assert(b.time>15&&b.lap===1);
      if(!safe){
        assert(b.v<17);
        if(zone!==3)assert(b.s<h.s&&b.x*h.side>=1.8);
      }
      const speed=b.v;
      step(b,{w:true},dt);
      assert(b.v>=speed-.1);
      Object.assign(b,{s:h.s-2.02,x:0,v:25,lap:2,hazardTimer:0});
      step(b,{},dt);
      assert(b.hazardHit&&b.hazardLap===2);
    }
    const bots=grid(0);
    bots.forEach((b,i)=>{b.s=h.s-152-i*12;b.v=30});
    for(let i=0;i<2400&&bots.some(b=>!b.hazardLap);i++)race(fresh(),bots,dt);
    assert(bots.every(b=>b.hazardLap===1));
    assert(bots.some(b=>!b.hazardHit));
  }
  console.log(h.name,"clear, collision, next lap, AI and weather passed");
}
