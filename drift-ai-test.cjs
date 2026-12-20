const assert=require("node:assert/strict");
const {grid,race,fresh,selectTrack,routes,difficulties}=require("./sim");
const dt=1/120;
for(const r of routes.keys()){
  selectTrack(r);
  const stats=[];
  for(const level of difficulties.keys()){
    const player=fresh(),bots=grid(0,level);
    let peak=0,seconds=0,reverse=0,recovered=0,lock=0;
    for(let j=0;j<18000&&bots.some(b=>b.lap===1);j++){
      const before=bots.map(b=>b.motion.travel[2]);
      race(player,bots,dt);
      bots.forEach((b,i)=>{
        if(b.lap>1)return;
        assert(Math.abs(b.slip)<=.47&&Math.abs(b.x)<=5.25);
        peak=Math.max(peak,Math.abs(b.slip));
        if(b.driftDir&&b.motion.travel[2]===before[i])lock++;
        if(Math.abs(b.slip)>.14){
          seconds+=dt;b.wasSliding=true;
          if(b.motion.steering*b.slip<0)reverse++;
        }else if(b.wasSliding&&Math.abs(b.slip)<.035){
          b.wasSliding=false;recovered++;
        }
      });
    }
    assert(peak>.2&&seconds>1&&reverse>0&&recovered>0&&lock>0, routes[r].name+difficulties[level].name);
    stats.push([Math.round(peak*180/Math.PI),+(seconds/3).toFixed(2),reverse,recovered,lock]);
  }
  console.log(routes[r].name,stats);
}

// Exercise the game effects with separate axle histories and a shared pool.
const T=require("./three.min.js"),fs=require("fs"),vm=require("vm");
const source=fs.readFileSync("world.js","utf8");
const context={T,smoke:Array.from({length:12},()=>new T.Sprite()),
  marks:new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(),600),
  pole:new T.Object3D(),tick:0,car:fresh(),weather:{rain:0,snow:0},
  clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),noise:()=>.5};
const effects=vm.runInNewContext(source.slice(source.indexOf("  let previousCar,mark"),source.indexOf("  const hazeColor"))+";tireEffects",context);
const models=[0,1].map(()=>({root:new T.Group(),rear:[new T.Vector3(-.8,0,1.2),new T.Vector3(.8,0,1.2)],nextWheel:0,particles:0}));
const driver={v:25,slip:.3};
for(let i=0;i<2;i++)for(const [j,m] of models.entries()){
  m.root.position.set(4*j,0,-i);
  effects(m,driver,1/25);
}
assert.equal(context.tick,4);
assert.equal(context.marks.count,4);
const matrix=new T.Matrix4();
for(let i=0;i<4;i++){
  context.marks.getMatrixAt(i,matrix);
  assert(Math.abs(new T.Vector3().setFromMatrixScale(matrix).y-1.018)<.001);
}
context.weather.rain=1;
effects(models[0],driver,1/25);
assert.equal(context.marks.count,4);
assert.equal(context.smoke[4].userData.fade,6);
effects(models[0],{v:25,slip:0},1/30);
assert.equal(context.tick,5);
console.log("Independent rear tire marks, smoke, spray and recovery passed");

context.weather.rain=0;
effects(models[0],{v:25,slip:.45},1/30);
assert.equal(context.tick,6);
assert(context.smoke[5].material.opacity>context.smoke[0].material.opacity);
