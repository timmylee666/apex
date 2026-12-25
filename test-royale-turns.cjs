const W=require('./royale-sim.js'),assert=require('node:assert/strict');
let seed=931, left=0,right=0,wins=0,finals=0;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
const error=(c,g)=>Math.atan2(Math.sin(W.direction(c,g)-c.a),Math.cos(W.direction(c,g)-c.a));
for(let i=0;i<32;i++){
 const s=W.match(rand),m=s.me;
 m.level=10;
 assert(s.challenge());
 const duel=m.duel,turn=error(m,duel.goal);
 if(turn>0)left++;else right++;
 assert(Math.abs(turn)>.2&&Math.abs(turn)<=Math.PI/2);
 assert(Math.abs(turn-error(duel.b,duel.goal))<1e-7);
 assert(Math.abs(W.range(m,duel.goal)-W.range(duel.b,duel.goal))<1e-6);
 let final=false;
 for(let j=0;j<9000&&s.phase!=='over';j++){
   if(s.phase==='reward'){wins++;s.claim(false)}
   if(s.phase==='final'&&!final){
     final=true;finals++;
     for(const c of s.cars.filter(c=>c.alive)){
       assert(Math.abs(error(c,s.goal)-error(m,s.goal))<1e-7);
       assert(Math.abs(W.range(c,s.goal)-W.range(m,s.goal))<1e-6)
     }
   }
   const g=m.duel?.goal||s.goal;
   const e=g?error(m,g)-m.steer*.095:0;
   s.step(1/30,{w:!!g,a:e>.012,d:e<-.012,shift:!!g&&Math.abs(e)<.15});
 }
 assert.equal(s.phase,'over')
}
assert(left&&right&&finals>0);console.log({left,right,wins,finals});