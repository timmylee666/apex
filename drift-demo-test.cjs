"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
 try{
 const p=await browser.newPage({viewport:{width:800,height:450},isMobile:true,hasTouch:true});
 p.on("pageerror",e=>{console.error(e);process.exitCode=1});
 p.on("console",m=>{if(m.type()==="error"){console.error(m.text().slice(0,500));process.exitCode=1}});
 await p.addInitScript(()=>{
   localStorage.setItem("apex-muted","true");
   localStorage.setItem("apex-graphics","0");
   window.requestAnimationFrame=()=>1;
 });
 await p.goto(require("url").pathToFileURL("index.html").href);
 const tap=async s=>{
   const b=await p.locator(s).boundingBox();assert(b,s);
   await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
 };
 const state=()=>p.evaluate(()=>JSON.stringify([car,bots,session,viewMode,paused,inMenu,localStorage]));
 const before=await state();
 await p.evaluate(()=>{
   if(!world)throw Error("WebGL unavailable");
   $("main .driftEntry").click();
   const buttons=document.querySelectorAll(".watchDrift");
   if(buttons.length!==driftStyles.length)throw Error("missing demos");
   for(const [id,b] of buttons.entries()){
     b.click();
     const d=driftRewards.demo;
     if(d.id!==id||d.effect!==(id?driftStyles[id]:null))throw Error("wrong effect");
     for(let i=0;i<120;i++)advanceDriftDemo(d,1/120);
     if(!(d.car.s>42&&Math.abs(d.car.slip)>.14&&d.car.motion.travel.every(Number.isFinite)))throw Error("car motion");
     $("#demoExit").click();
   }
   $("#driftGrid").scrollTop=0;
 });
 await tap("#driftGrid>div:nth-child(2) .watchDrift");
 await tap("#demoNext");await p.keyboard.press("ArrowRight");
 await p.evaluate(()=>draw(driftRewards.demo));
 await p.waitForTimeout(800);
 await p.evaluate(()=>{
   if(driftRewards.demo?.id!==3)throw Error("switch");
   let clock=performance.now();
   performance.now=()=>clock;
   for(let i=0;i<14;i++)frame(clock+=40);
 });
 await p.screenshot({path:"drift-demo-preview.png"});
 await tap("#demoPause");
 assert(await p.evaluate(()=>{const d=driftRewards.demo,old=d.elapsed;frame(performance.now()+100);return d.paused&&old===d.elapsed}));
 await tap("#demoPause");await tap("#demoPrev");
 await p.keyboard.press("Escape");
 assert(await p.evaluate(()=>$("#driftShop").open&&!driftRewards.demo));
 assert.equal(await state(),before);
 await p.keyboard.press("Escape");
 await p.setViewportSize({width:360,height:740});
 await p.evaluate(()=>{
   mode="trial";start();car.s=track.n-.01;car.v=24;tickRace(1/120);
   if(!session.done)throw Error("finish");
   $("#results .driftEntry").click();
 });
 const finished=await state();
 await tap("#driftGrid>div:first-child .watchDrift");
 await tap("#demoPrev");
 assert(await p.evaluate(()=>{frame(performance.now()+200);return driftRewards.demo.id===14}));
 await tap("#demoExit");await p.keyboard.press("Escape");
 await p.evaluate(()=>frame(performance.now()+300));
 assert.equal(await state(),finished);
 assert(await p.evaluate(()=>!$("#results").hidden&&!$("#driftShop").open));
 console.log("All 15 demos, locked styles, keyboard, touch, pause, results and saved state passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
