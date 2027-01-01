const W=require("./sim"),assert=require("node:assert/strict");
for(let i=0;i<W.routes.length;i++){
 W.selectTrack(i);
 function setup(){
   const e=W.newEvent("pursuit"),p=W.fresh(),b=W.startPursuit(e,p,i,1);
   function run(n){for(let j=0;j<n&&!e.done;j++){W.step(p,{},1/60);W.tickPursuit(e,p,b,1/60)}}
   return {e,p,b,run}
 }
 const idle=setup();idle.run(1);
 assert(Math.abs(idle.e.pursuit.nearest-26)<1);
 idle.run(5400);assert.equal(idle.e.pursuit.result,"被捕");
 const escape=setup();
 escape.b.forEach((b,j)=>b.s=W.routes[i].path.n-450-j*14);
 // Isolate the ground-only five-second escape during a search.
 escape.e.pursuit.air.searchUntil=6;
 escape.run(299);assert(!escape.e.done);escape.run(1);assert.equal(escape.e.pursuit.result,"成功甩脱");
 const survive=setup();
 for(const t of [18,36,54,72]){survive.p.s+=60;survive.e.elapsed=t;survive.run(1)}
 assert.equal(survive.b.length,6);
 assert.equal(new Set(survive.b.map(b=>b.id)).size,6);
 survive.e.elapsed=89.99;survive.b[0].s=survive.p.s-8;survive.run(1);
 assert(!survive.e.done&&survive.e.pursuit.finalPush);
 survive.b.forEach((b,j)=>b.s=W.routes[i].path.n-450-j*14);
 survive.run(179);assert(!survive.e.done);
 survive.run(1);assert.equal(survive.e.pursuit.result,"突围成功");
 const timeout=setup();timeout.e.elapsed=119.99;timeout.run(1);
 assert.equal(timeout.e.pursuit.result,"突围超时");assert.equal(timeout.e.place,2);
 console.log(W.routes[i].name,"passed")
}

