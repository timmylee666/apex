const W=require("./sim"),assert=require("node:assert/strict");
for(let i=0;i<W.routes.length;i++){
 W.selectTrack(i);
 const car=W.fresh(),event=W.newEvent("pursuit"),cars=W.startPursuit(event,car,i,1);
 const a=event.pursuit.air;
 car.s=W.routes[i].path.n-12;
 for(let j=0;j<245;j++){
   W.tickPursuit(event,car,cars,1/60);
   assert(a.s>=0&&a.s<W.routes[i].path.n&&a.height>10);
 }
 assert(a.locked&&cars.every(b=>b.airSupport));
 car.x=-5;W.tickPursuit(event,car,cars,1/60);
 assert(!a.locked&&cars.every(b=>!b.airSupport));
 assert(a.evaded&&a.searchUntil>event.elapsed+4);
 const e=W.newEvent("pursuit"),c=W.fresh(),squad=W.startPursuit(e,c,i,1);
 const p=e.pursuit,original=p.next;
 for(const [j,b] of squad.entries())b.s=W.routes[i].path.n-600-j*15;
 const run=n=>{for(let j=0;j<n;j++)W.tickPursuit(e,c,squad,1/60)};
 run(210);
 assert(p.air.holding&&p.next<original);
 const held=p.escape;
 run(12);assert.equal(p.escape,held);
 c.x=5;run(1);assert(!p.air.holding&&p.escape>held);
 run(40);assert.equal(squad.length,4);
 assert.equal(squad[3].role,"block");
 assert(p.next>e.elapsed+10);
 console.log(W.routes[i].name,"lock, hold, evasion and dispatch passed")
}