const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const {createCanvas}=require("@napi-rs/canvas");
const T=require("../three.min.js"),{fleet,fresh}=require("../sim.js");
const read=name=>fs.readFileSync(__dirname+"/../"+name+".js","utf8");
const state=vm.createContext({fleet,atob,document:{createElement:()=>createCanvas(256,256)},
  clamp:(v,l,h)=>Math.max(l,Math.min(h,v))});
for(const name of ["sound","vehicle-rig","italia-data","italia","sports"])vm.runInContext(read(name),state);
const src=read("render");
vm.runInContext(src.slice(src.indexOf("const gaugeStyles"),src.indexOf("// Keep both grips")),state);
const sheet=createCanvas(1160,1090),g=sheet.getContext("2d");
const dash=createCanvas(1140,190),hud=dash.getContext("2d");
hud.fillStyle="#22303d";hud.fillRect(0,0,1140,190);
g.fillStyle="#080e16";g.fillRect(0,0,1160,1090);
const art={decal:()=>new T.MeshBasicMaterial({map:new T.Texture()})};
for(const [id,spec] of fleet.entries()){
  const b=fresh(),body=new T.Group();
  const update=state.instrumentCluster(T,body,id,0);
  const [centre,left,right]=body.children,main=centre.children.at(-1);
  const voice=vm.runInContext("voices["+id+"]",state);
  const step=speed=>{b.v=speed;state.updateInstruments(b,id,{w:true});update(true,b)};
  step(0);
  assert.equal(b.gear,0);
  step(voice.gears[0]+1);
  assert.equal(b.gear,1);
  step(voice.gears[0]-.1);
  assert.equal(b.gear,1);
  step(voice.gears[0]*.8);
  assert.equal(b.gear,0);
  b.nitro=.72;
  step(148/3.6);
  assert(b.rpm>voice.idle&&b.rpm<=voice.limit);
  const version=main.material.map.version;
  update(true,b);assert.equal(main.material.map.version,version);
  g.save();g.translate(20+id%2*570,15+Math.floor(id/2)*355);
  g.fillStyle="#111e2c";g.fillRect(0,0,550,340);
  g.fillStyle="#f5faff";g.font="bold 22px Arial";g.fillText(spec.brand+"   /   "+spec.name,20,36);
  for(const [i,m] of [left,right].entries()){
    g.save();g.translate(80+i*390,186);
    if(id){g.beginPath();g.arc(0,0,69,0,7);g.clip()}
    g.drawImage(m.material.map.image,-69,id?-69:-51,138,id?138:102);g.restore();
  }
  g.drawImage(main.material.map.image,151,62,248,248);
  g.restore();
  update(false,b);assert(body.children.every(c=>!c.visible));
  const model=id?state.sportsCar(T,spec.cockpit??id,null,art):state.loadItalia(T,null)(spec.paint,0);
  model.root.updateMatrixWorld(true);
  const eye=new T.Vector3(id?-.36:-.345,[1.045,.993,1.07,1.026,.993,1.07][id],id?-.035:-.023);
  const results=[centre,left,right].map(face=>{
    const dir=face.position.clone().sub(eye);
    const ray=new T.Raycaster(eye,dir.clone().normalize(),.08,dir.length()-.0001);
    return ray.intersectObject(model.root,true).filter(h=>!h.object.material.transparent)
      .slice(0,1).map(h=>[h.object.name||h.object.geometry.type,h.point.toArray().map(x=>x.toFixed(3))]);
  });
  console.log(spec.name,JSON.stringify(results));
  assert(results.every(h=>!h.length));
  hud.save();hud.translate(id*190+95,95);hud.scale(.68,.68);
  b.boosting=id===1;b.slip=id===2?.2:0;
  step([0,58,72,92,75,64][id]);
  assert(b.gear<voice.gears.length&&b.rpm<=voice.limit);
  state.drawInstrument(hud,b,id,true);hud.restore();
}
fs.writeFileSync(__dirname+"/hud.png",dash.toBuffer("image/png"));
fs.writeFileSync(__dirname+"/../instruments-preview.png",sheet.toBuffer("image/png"));
