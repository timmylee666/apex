const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
 try{
 const p=await browser.newPage({viewport:{width:960,height:540}});
 p.on("pageerror",e=>{console.error(e);process.exitCode=1});
 p.on("console",m=>{if(m.type()==="error"){console.error(m.text().slice(0,1200));process.exitCode=1}});
 await p.addInitScript(()=>{
   localStorage.setItem("apex-muted","true");
   localStorage.setItem("apex-graphics","1");
   localStorage.setItem("apex-route","2");
   window.requestAnimationFrame=()=>1;
 });
 await p.goto(require("url").pathToFileURL("index.html").href);
 await p.evaluate(()=>{
   if(!world)throw Error("WebGL unavailable");
   mode="trial";start();setClimate(0);viewMode=1;car.s=2442;car.v=29;session.elapsed=85;draw();
 });
 await p.waitForTimeout(700);
 await p.evaluate(()=>draw());
 await p.screenshot({path:"bridge-ramp.png"});
 await p.evaluate(()=>{
   car.s=2455.9;for(let i=0;i<42;i++)tickRace(1/120);
   if(!car.flight)throw Error("flight");draw();
 });
 await p.screenshot({path:"bridge-jump.png"});
 await p.evaluate(()=>{
   for(let i=0;i<160;i++)tickRace(1/120);
   if(car.bridgeResult!==1)throw Error("landing");draw();
 });
 console.log("WebGL ramp, flight and landing passed");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
