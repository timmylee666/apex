const W=require('./royale-sim.js'),assert=require('node:assert/strict');
function match(seed){return W.match(()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const starts=new Set(),counts=new Set(),drivers=new Set();
let finals=0,worst=0,stuck=0;
for(let i=0;i<60;i++){
 const s=match(i*99739+31),m=s.me;
 starts.add(m.x+','+m.z);counts.add(s.boxes.length);drivers.add(s.cars[1].name);
 assert.equal(new Set(s.cars.map(c=>c.name)).size,15);
 assert(s.cars.every(c=>c.level===1&&W.tiers[c.model]===1));
 assert(W.road(m.x,m.z)<.01&&s.rival());
 assert(s.boxes.length>=125&&s.boxes.length<=160);
 assert(s.boxes.every(b=>W.tiers[b.model]===b.level));
 assert(W.range(m,s.boxes[0])<90);
 if(i%2===0)m.level=10;
 for(let j=0;j<9000&&s.phase!=='over';j++){
  if(s.phase==='reward')s.claim(false);
  const goal=m.duel?.goal||s.goal;
  if(goal)m.a=W.direction(m,goal);
  s.step(1/30,{w:!!goal,shift:!!goal});
  assert(s.alive-s.duels.length>=5);
 }
 if(s.phase!=='over'){stuck++;console.log(i,s.phase,s.alive,s.duels.length)}
 if(s.finishers.length===5)finals++;
 worst=Math.max(worst,s.time)
}
console.log({starts:starts.size,counts:counts.size,drivers:drivers.size,finals,worst,stuck});
assert.equal(stuck,0);assert.equal(starts.size,60);assert(finals>0);