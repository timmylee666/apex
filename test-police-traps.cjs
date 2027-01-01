const W=require("./sim"),assert=require("node:assert/strict");
for(let i=0;i<W.routes.length;i++){
 W.selectTrack(i);
 for(const kind of ["spikes","barrier"])for(const avoid of [true,false])for(const side of [-1,1]){
   const e=W.newEvent("pursuit"),c=W.fresh(),b=W.startPursuit(e,c,0,1);
   e.elapsed=3;e.pursuit.deployments=kind==="spikes"?0:1;
   c.s=W.routes[i].path.n-90;c.v=55;c.x=-side*2;
   W.tickPursuit(e,c,b,1/60);
   const t=e.pursuit.trap;
   assert(t&&t.distance>=200&&t.safe===side&&t.kind===kind);
   c.s=t.s-1;c.x=avoid?side*3:0;
   W.tickPursuit(e,c,b,1/60);
   assert(!e.pursuit.trap);
   assert.equal(c.v,avoid?55:55*(kind==="spikes"?.74:.42));
   assert.equal(!!e.pursuit.flatUntil,!avoid&&kind==="spikes");
   assert(b.every(o=>!o.trap))
 }
 console.log(W.routes[i].name,"passed")
}
