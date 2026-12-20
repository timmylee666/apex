// Standalone CPU checks for the wet windshield and the exhaust geometry.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process"),path=require("node:path");
const T=require("../three.min.js"),{createCanvas}=require("@napi-rs/canvas");
const {fleet,fresh}=require("../sim.js");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f+".js"),"utf8");
const car=fresh(),button={setAttribute(){},blur(){}};
const state={car,fleet,world:true,selected:0,weather:{rain:0},W:960,H:540,
  quality:2,paused:false,garage:false,inMenu:false,viewMode:4,cockpitView:4,
  session:{done:false},document:{createElement:()=>createCanvas(300,150)},
  $:()=>button,clamp:(v,l,h)=>Math.max(l,Math.min(h,v))};
let seed=13;
state.Math=Object.create(Math);
state.Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const glass=state.windshield=vm.runInNewContext(read("windshield").replace("return {layer,toggle","return {drops,step,layer,toggle")+";createWindshield()",state);
glass.supported=true;
glass.update(0);
const bead=(x,y,r)=>({x,y,r,age:1,life:12,drift:0,pin:2,vx:0,vy:0,shape:0});
glass.drops.push(bead(0,150,3),bead(1,150,4),bead(50,150,1));
glass.step(.016);
assert.equal(glass.drops.length,2);
assert(Math.abs(glass.drops[0].r**3-91)<.001);
for(let i=0;i<30;i++)glass.step(1/60);
assert(glass.drops[0].y>155&&glass.drops[1].y===150);
car.v=55;
for(let i=0;i<30;i++)glass.step(1/60);
assert(glass.drops[0].y<150);
state.weather.rain=1;
for(let i=0;i<420;i++)glass.step(1/60);
let time=1000;
for(const selected of fleet.keys()){
  state.selected=selected;glass.update(time+=16);
  const data=glass.layer.getContext("2d").getImageData(0,0,glass.layer.width,glass.layer.height).data;
  assert(data.some((v,i)=>i%4===3&&v>190));
  assert(data.slice(-glass.layer.width*4*250).every(v=>v===0));
}
glass.toggle();state.weather.rain=0;
const before=glass.drops.length;
assert(before>300);
for(let i=0;i<60;i++)glass.step(1/60);
assert(glass.drops.length<before*.65);
console.log("Wipe",before,glass.drops.length);
state.quality=0;glass.update(time+=16);
assert.equal(glass.layer.height,420);
const scene=read("world");
const exhaust=vm.runInNewContext(scene.slice(scene.indexOf("  const outlets="),scene.indexOf("  const buildCar="))+";exhaustEffect",
  {T,art:{soft:()=>new T.Texture()}});
function validate(type,code){
  const file=path.join(__dirname,"test."+type);
  const prefix="#version 300 es\nprecision highp float;\n#define texture2D texture\n"+
    (type==="vert"?"#define varying out\nin vec3 position;in vec2 uv;uniform mat4 projectionMatrix,modelViewMatrix;\n":
     "#define varying in\nout vec4 frag;\n#define gl_FragColor frag\n");
  fs.writeFileSync(file,prefix+code.replace(/#include <colorspace_fragment>/g,""));
  try{execFileSync(path.join(__dirname,"node_modules/glslang-validator-prebuilt-predownloaded/bin/glslangValidator.exe"),[file])}
  catch(e){console.error(e.stdout.toString());throw e}
  finally{fs.unlinkSync(file)}
}
for(const id of fleet.keys()){
  const m={root:new T.Group()},update=exhaust(m,id);
  update(car,1,.8,true);
  const mount=m.root.children[0],flame=mount.children[0];
  assert(mount.visible&&flame.scale.z>.18&&flame.scale.z<.65);
  if(!id){
    validate("vert",flame.material.vertexShader);
    validate("frag",flame.material.fragmentShader);
  }
  update(car,0,1,false);
  assert(m.root.children.every(c=>!c.visible));
}
const code=read("cinema").split("const color=pass(`")[1].split("`,{glass")[0];
validate("frag","varying vec2 v;\n"+code);
console.log("Six windshields, exhaust mounts and GLSL checks passed");
