const W=require("./royale-sim.js"),assert=require("node:assert/strict");
let seed=173;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function duel(win){
 const s=W.match(rand),m=s.me;
 assert.equal(s.alive,15);assert.equal(s.cars.length,15);
 Object.assign(m,{x:s.boxes[0].x,z:s.boxes[0].z});
 assert(s.pick());assert.equal(m.model,s.boxes[0].model);
 assert(s.challenge());const d=m.duel;
 assert.equal(s.launch.go-s.launch.at,6);
 const b=d.b,start=[m.x,m.z,b.x,b.z];
 for(let frame=0;frame<359;frame++)s.step(1/60,{w:true,shift:true});
 assert.deepEqual([m.x,m.z,b.x,b.z],start);
 assert.equal(m.boost,1);
 Object.assign(s.boxes[1],{x:m.x,z:m.z});assert(!s.pick());
 s.time=d.go;Object.assign(win?m:d.b,d.goal);s.step(1/60);return s
}
let lost=duel(false);assert.equal(lost.me.rank,15);assert.equal(lost.phase,'over');
let win=duel(true),model=win.me.model,l=win.me.level;
win.claim(false);assert.equal(win.me.model,model);assert.equal(win.me.level,l+1);
let swap=duel(true),prize=swap.prizeModel;swap.claim(true);assert.equal(swap.me.model,prize);
for(let i=0;i<8;i++){
 const s=W.match(rand);let firstFinal=false;
 for(let j=0;j<24000&&s.phase!=="over";j++){
   const m=s.me;
   if(s.phase==="reward")s.claim(s.prize>m.level+1);
   if(s.phase==="final"&&!firstFinal){
     assert.equal(s.alive,5);assert(Math.abs(s.ready-s.launch.at-8)<1e-6);assert.equal(s.duels.length,0);assert(!s.pick());assert(!s.challenge());
     firstFinal=true;
   }
   if(s.phase==="hunt"&&!m.duel&&s.rival())s.challenge();
   const goal=m.duel?.goal||s.goal;
   if(goal&&s.time>=(m.duel?.go||s.ready))m.a=W.direction(m,goal);
   s.step(1/60,{w:!!goal,shift:!!goal});
   assert(s.alive>=5&&s.alive-s.duels.length>=5)
 }
 console.log(s.phase,s.time.toFixed(1),s.alive,s.me.rank,s.wins,s.finishers.map(c=>c.id));
 assert.equal(s.phase,"over");
 if(firstFinal){assert.equal(s.finishers.length,5);assert.deepEqual(s.finishers.map(c=>c.rank),[1,2,3,4,5])}
}
