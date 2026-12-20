const {grid,race,fresh,selectTrack,routes,difficulties,fleet}=require("./sim");
const assert=require("node:assert/strict");
// Flying lap, one AI at a time. Keep the reference car half a lap away.
for(const level of difficulties.keys()){
  let n=0,entry=0,apex=0,exit=0,lost=0,lapTime=0;
  for(const [r,{path}] of routes.entries()){
    selectTrack(r);
    const peaks=[];
    path.line.forEach(({arc},i)=>{
      if(Math.abs(arc)<.0035)return;
      for(let j=-16;j<=16;j++)if(Math.abs(path.get(i+j).arc)>Math.abs(arc))return;
      peaks.push(i);
    });
    for(const id of fleet.keys()){
      const p=fresh(),b=grid(id,level)[0],pack=[b],speeds=[];
      for(let j=0;j<36000&&b.lap<3;j++){
        p.s=(b.s+path.n/2)%path.n;
        if(b.lap===2){
          speeds[Math.floor(b.s)]=b.v*3.6;
          lapTime+=1/120;
        }
        race(p,pack,1/120);
      }
      assert.equal(b.lap,3);
      for(const i of peaks){
        const start=speeds[(i+path.n-20)%path.n],mid=speeds[i];
        entry+=start;apex+=mid;exit+=speeds[(i+20)%path.n];n++;
        lost+=Math.max(0,start-mid);
      }
    }
  }
  assert(Number.isFinite(entry+apex+exit));
  assert.equal(n,414);
  if(level>0){
    assert(lost/n<[0,12,9,6][level]);
    assert(apex/n>[0,113,128,140][level]);
  }
  console.log(difficulties[level].name,n,"entry/apex/exit/mean loss (km/h), lap (s)",[entry/n,apex/n,exit/n,lost/n,lapTime/(routes.length*fleet.length)].map(x=>x.toFixed(2)));
}
