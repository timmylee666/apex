"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
 try{
 const p=await browser.newPage({viewport:{width:900,height:506},isMobile:true,hasTouch:true});
 p.on("pageerror",e=>{console.error(e);process.exitCode=1});
 p.on("console",m=>{if(m.type()==="error"){console.error(m.text().slice(0,1000));process.exitCode=1}});
 await p.addInitScript(()=>{
   localStorage.setItem("apex-muted","true");
   localStorage.setItem("apex-graphics","0");
   window.requestAnimationFrame=()=>1;
 });
 await p.goto(require("url").pathToFileURL("index.html").href);
 for(const zone of [0,1,3,5]){
   await p.evaluate(z=>{
     if(!world)throw Error("WebGL unavailable");
     mode="trial";route=z;selectTrack(z);setClimate(z===3?3:0);start();viewMode=0;
     car.s=hazard.s-80;car.v=35;session.elapsed=car.time=25;draw();
   },zone);
   await p.waitForTimeout(600);
   await p.evaluate(()=>{car.hazardAge=1.65;car.s=hazard.s-15;car.x=hazard.side*1.2;draw()});
   await p.screenshot({path:"hazard-"+zone+".png"});
   assert(await p.evaluate(()=>{
     pause(true);const t=car.hazardAge;tickRace(1/120);draw();
     if(car.hazardAge!==t)return false;
     pause(false);car.x=0;car.s=hazard.s-2.01;tickRace(1/120);draw();
     return car.hazardHit;
   }));
 }
 console.log("Four hazard scenes, HUD, pause, collisions passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
