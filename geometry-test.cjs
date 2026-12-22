const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),THREE=require("./three.min.js");
const {fleet}=require("./sim");
const art={decal:()=>new THREE.MeshBasicMaterial({map:new THREE.Texture()})};
const context=vm.createContext({fleet,document:{createElement:()=>({getContext:()=>({fillRect(){},lineTo(){},stroke(){},beginPath(){}})})},clamp:(x,l,h)=>Math.min(h,Math.max(l,x)),atob});
for(const name of ["italia-data","italia","sports"])vm.runInContext(fs.readFileSync(name+".js","utf8"),context);
for(const distant of [false,true])for(const [i,f] of fleet.entries()){
 const car=i?context.sportsCar(THREE,f.cockpit??i,null,art,distant):context.loadItalia(THREE,null)(f.paint,Number(distant));
 assert.equal(car.wheels.length,4);
 let triangles=0,parts=0;
 car.root.traverse(m=>{
  if(!m.isMesh)return;
  const g=m.geometry;
  assert(g.attributes.position.array.every(Number.isFinite));
  assert(g.attributes.normal.array.every(Number.isFinite));
  if(g.index)assert(g.index.array.every(n=>n<g.attributes.position.count));
  triangles+=(g.index?.count??g.attributes.position.count)/3;parts++;
 });
 const bounds=new THREE.Box3().setFromObject(car.root),size=bounds.getSize(new THREE.Vector3());
 if(i)assert(distant?triangles<150000:triangles>350000);
 console.log(distant?"far":"near",f.name,triangles,parts,size.toArray().map(v=>v.toFixed(3)),bounds.min.y);
 assert(size.z>4.3&&size.z<5.2&&size.x<2.5&&size.y<1.55&&Math.abs(bounds.min.y)<.03);
}


const models=vm.runInNewContext(fs.readFileSync("exteriors-data.js","utf8")+fs.readFileSync("r8-rx7-data.js","utf8")+fs.readFileSync("amg-data.js","utf8")+";exteriorModels");
assert.equal(models.length,fleet.length-1);
const build=vm.runInNewContext(fs.readFileSync('italia.js','utf8')+fs.readFileSync("exteriors.js","utf8")+";buildExterior",{atob,exteriorModels:models});
for(let id=1;id<fleet.length;id++){
  const paint=new THREE.MeshPhysicalMaterial(),lights=new THREE.MeshStandardMaterial();
  const car=build(THREE,id,paint,lights);
  const wheels=models[id-1].hubs.map(([x,y,z])=>({position:{x,y,z},rotation:{y:z<0?.22:0}}));
  const motion={roll:0,pitch:0,lift:0,travel:[0,0,0,0]};
  car.update(motion,wheels,false);
  const bounds=new THREE.Box3().setFromObject(car.root),size=bounds.getSize(new THREE.Vector3());
  assert(size.z>4.3&&size.z<5.2&&size.x<2.5&&size.y<1.55&&Math.abs(bounds.min.y)<.04);
  const [shell,...pivots]=car.root.children;
  assert(shell.children.some(m=>m.material===paint)&&shell.children.some(m=>m.material===lights));
  assert.equal(pivots.length,4);
  const span=pivots[2].position.z-pivots[0].position.z;
  assert(Math.abs(span-fleet[id].wheelbase)<.08);
  motion.travel.fill(2);
  car.update(motion,wheels,true);
  pivots.forEach((p,i)=>{
    assert.equal(p.rotation.y,wheels[i].rotation.y);
    assert(p.children[0].rotation.x!==0&&p.children[0].children.length>=2);
  });
  car.root.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry;
    assert(g.attributes.position.array.every(Number.isFinite));
    assert(g.index.array.every(i=>i<g.attributes.position.count));
  });
  console.log("Imported exterior passed",models[id-1].credit.title);
}
