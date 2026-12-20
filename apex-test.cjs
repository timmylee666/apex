const {grid,race,fresh,selectTrack,setClimate,routes,difficulties,fleet}=require("./sim");
const assert=require("node:assert/strict");
let total=0,miss=0;
for(const [r,{path,name}] of routes.entries()){
  selectTrack(r);
  const apexes=new Map();
  path.line.forEach(({arc},i)=>{
    if(Math.abs(arc)<.0035)return;
    for(let d=-16;d<=16;d++)if(Math.abs(path.get(i+d).arc)>Math.abs(arc))return;
    apexes.set(i,Math.sign(arc));
  });
  console.log(name,apexes.size);
  for(const id of (process.argv.includes("--fleet")?fleet.keys():[0]))
  for(const climate of (process.argv.includes("--weather")?[0,1,2,3]:[0]))for(const level of difficulties.keys()){
    setClimate(climate);
    const player=fresh(),pack=grid(id,level);
    const seen=pack.map(()=>new Set());
    for(let frame=0;frame<24000&&seen.some(s=>s.size<apexes.size);frame++){
      race(player,pack,1/120);
      for(const [index,b] of pack.entries()){
        const i=Math.floor(b.s);
        // Check the start grid on the next crossing, once the cars are moving.
        if(b.lap===1&&i<30||seen[index].has(i)||!apexes.has(i))continue;
        seen[index].add(i);
        total++;
        if(b.slip*apexes.get(i)<.14){
          miss++;
          if(miss<=12)console.log({r,id,climate,level,index,i,v:b.v,slip:b.slip});
        }
      }
    }
    assert(seen.every(s=>s.size===apexes.size));
  }
}
console.log({total,miss});
assert.equal(miss,0);
