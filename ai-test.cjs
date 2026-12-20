const assert=require("node:assert/strict");
const {fleet,grid,race,fresh,selectTrack,routes,difficulties,setClimate}=require("./sim");
const dt=1/120;
for(const [i,r] of routes.entries()){
  selectTrack(i);
  const times=difficulties.map((skill,level)=>{
    const player=fresh(),pack=grid(0,level),finish=new Map();
    for(let t=1;t<=120*140&&finish.size<pack.length;t++){
      race(player,pack,dt);
      for(const b of pack)if(b.lap===2&&!finish.has(b))finish.set(b,t*dt);
    }
    assert.equal(finish.size,3);
    return [...finish.values()].reduce((a,b)=>a+b)/3;
  });
  assert(times.every((t,j)=>!j||t<times[j-1]));
  console.log(r.name,times.map(t=>t.toFixed(2)));
}
// Starting 24 metres behind a rolling player, clear either side without contact.
selectTrack(1);
for(const level of [1,2,3])for(const x of [-2,0,2]){
  const player=fresh(),bot=grid(0,level)[0];
  player.s=38;player.x=x;player.v=22;bot.s=14;bot.x=x;bot.v=24;
  for(let j=0;j<600&&bot.s<player.s+7;j++){
    player.s+=player.v*dt;
    race(player,[bot],dt);
    assert(!player.hit&&player.x===x&&player.v===22);
  }
  assert(bot.s>=player.s+7);
}
console.log("9 rolling passes without contact");
if(process.argv.includes("--stress")){
  let runs=0;
  for(const r of routes.keys())for(const level of difficulties.keys())
    for(const id of fleet.keys())for(let c=0;c<4;c++){
      selectTrack(r);setClimate(c);
      const player=fresh(),pack=grid(id,level);
      for(let j=0;j<22500&&pack.some(b=>b.lap===1);j++)race(player,pack,dt);
      assert(pack.every(b=>b.lap>1&&Number.isFinite(b.v)),JSON.stringify({r,level,id,c}));
      runs++;
    }
  console.log(runs,"grids cleared a stationary player");
}
