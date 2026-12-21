"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 p.on("pageerror",e=>{console.error(e);process.exitCode=1});
 p.on("console",m=>{if(m.type()==="error"){console.error(m.text().slice(0,600));process.exitCode=1}});
 await p.addInitScript(()=>{
   localStorage.setItem("apex-muted","true");
   localStorage.setItem("apex-graphics","0");
   window.requestAnimationFrame=()=>1;
 });
 await p.goto(require("url").pathToFileURL("index.html").href);
 const state=()=>p.evaluate(()=>read("apex-drift-rewards-v1",{}));
 const cross=()=>p.evaluate(()=>{
   car.s=track.n-.01;car.v=24;car.angle=car.slip=0;car.x=0;
   tickRace(1/120);
 });
 const tap=async selector=>{
   const b=await p.locator(selector).boundingBox();assert(b,selector);
   await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
 };
 await p.evaluate(()=>{mode="trial";start()});await cross();
 assert.equal((await state()).progress,1);
 await p.evaluate(()=>{mode="open";start()});await cross();
 assert.equal((await state()).tickets,0);
 await p.reload();
 assert.equal((await state()).progress,2);
 await p.evaluate(()=>{mode="circuit";start()});
 await cross();assert.equal((await state()).tickets,1);
 await cross();await cross();
 assert(await p.evaluate(()=>session.done&&paused));
 await tap("#results .driftEntry");await tap("#drawDrift");
 const first=await state();
 assert.equal(first.tickets,0);assert(first.active>0);assert.equal(first.progress,2);
 await p.keyboard.press("Escape");
 assert(await p.evaluate(()=>session.done&&!$("#driftShop").open));
 await p.reload();
 assert.deepEqual(await state(),first);
 await p.evaluate(()=>{mode="open";start()});
 const total=await p.evaluate(()=>driftStyles.length);
 assert.equal(total,15);
 for(let i=0;i<3*(total-1)-2;i++)await cross();
 assert.equal((await state()).tickets,total-1);
 await p.evaluate(()=>{home();$("main .driftEntry").click();for(let j=0;j<driftStyles.length;j++)$("#drawDrift").click()});
 const full=await state();
 assert.equal(new Set(full.owned).size,total);assert.equal(full.tickets,1);
 await p.evaluate(()=>{
   const T=THREE,fx=createDriftTrail(T),root=new T.Group();
   const model={root,rear:[new T.Vector3(-.8,0,1),new T.Vector3(.8,0,1)]};
   const [sparks,ribbons]=fx.group.children;
   for(const style of driftStyles.slice(1)){
     const driver={v:32,slip:.4};
     for(let j=0;j<130;j++){
       root.position.set(3*Math.sin(j*.04),0,-j*.45);
       fx.update(model,driver,style,false,1/60,600);
     }
     for(const mesh of [sparks,ribbons]){
       if(!mesh.visible||!mesh.geometry.drawRange.count)throw Error(style.name+" inactive");
       for(const a of Object.values(mesh.geometry.attributes)){
         if(!a.array.every(Number.isFinite))throw Error(style.name+" invalid geometry");
       }
     }
     const before=ribbons.geometry.attributes.position.array.slice();
     fx.update(model,driver,style,false,0,600);
     if(!before.every((v,i)=>v===ribbons.geometry.attributes.position.array[i]))throw Error("paused trail moved");
     driver.slip=0;
     for(let j=0;j<80;j++)fx.update(model,driver,style,false,1/60,600);
     if(sparks.visible||ribbons.visible)throw Error(style.name+" failed to fade");
   }
 });
 for(const [width,height] of [[320,568],[568,320],[844,390],[1280,720]]){
   await p.setViewportSize({width,height});
   assert(await p.evaluate(()=>{
     const d=$("#driftShop"),grid=$("#driftGrid");
     grid.lastElementChild.scrollIntoView({block:"nearest"});
     const r=grid.lastElementChild.getBoundingClientRect();
     return d.scrollWidth<=d.clientWidth+1&&d.open&&r.bottom<=innerHeight+1&&r.right<=innerWidth;
   }));
 }
 await p.setViewportSize({width:640,height:360});
 await p.evaluate(()=>{
   if(!world)throw Error("WebGL unavailable");
   $("#closeDrift").click();start();car.v=35;car.slip=.34;draw();
 });
 await p.waitForTimeout(100);
 await p.evaluate(()=>{draw();home();$("main .driftEntry").click();$("#driftGrid button").click()});
 assert.equal((await state()).active,0);
 console.log("Cross-mode progress, finish, reload, unique draws, inventory, mobile layout and render passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
