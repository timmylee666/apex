const {chromium}=require("playwright");
const {pathToFileURL}=require("url");
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
 try{
 const page=await browser.newPage({viewport:{width:640,height:360}});
 page.on("pageerror",e=>{console.error(e);process.exitCode=1});
 page.on("console",m=>{if(m.type()==="error"){console.error(m.text().slice(0,500));process.exitCode=1}});
 await page.addInitScript(()=>{
 localStorage.setItem("apex-graphics","0");
 window.requestAnimationFrame=()=>1;
 });
 await page.goto(pathToFileURL("index.html").href,{timeout:90000});
 console.log(await page.evaluate(()=>{
 if(!world)throw Error("No WebGL");
 const result={ready:Math.round(performance.now()),heapMB:Math.round(performance.memory.usedJSHeapSize/1e6)};
 const measure=(name,fn)=>{const t=performance.now();fn();result[name]=Math.round((performance.now()-t)*10)/10};
 measure("menu",draw);
 start();measure("start",draw);
 measure("hud100",()=>{for(let i=0;i<100;i++)hud()});
 pause(true);let calls=0;const render=world;world=()=>{calls++;render()};
 for(let i=0;i<6;i++)frame(performance.now());
 result.pausedDraws=calls;
 if(calls!==1)throw Error("paused redraw");
 cameraChange();frame(performance.now());
 if(calls!==2)throw Error("camera refresh");
 edit(true);frame(performance.now());frame(performance.now());
 if(calls!==3)throw Error("garage redraw");
 tune.paint="#abcdef";frame(performance.now());
 if(calls!==4)throw Error("paint refresh");
 edit(false);pause(false);viewMode=4;quality=1;
 for(const climate of [2,3]){
   setClimate(climate);frame(performance.now());
 }
 route=2;selectTrack(route);selected=4;tune=setup(selected);start();viewMode=0;frame(performance.now());viewMode=4;frame(performance.now());
 quality=2;frame(performance.now());
 const ctx=new OfflineAudioContext(2,48000,48000);
 const audio=createSound(ctx);
 audio.update();audio.update();audio.silence();audio.update();
 return result;
 }));
 await page.waitForFunction(()=>terrainLoads.size===0,null,{polling:100});
 await page.evaluate(()=>{quality=3;frame(performance.now())});
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


