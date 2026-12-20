const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
try{
const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
p.on("pageerror",e=>{console.error(e);process.exitCode=1});
await p.addInitScript(()=>{localStorage.setItem("apex-muted","true");localStorage.setItem("apex-graphics","0");window.requestAnimationFrame=()=>1});
await p.goto(require("url").pathToFileURL("index.html").href);
await p.evaluate(()=>{if(!world)throw Error("world");start();frame(performance.now())});
const tap=async s=>{const b=await p.locator(s).boundingBox();assert(b,s);await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)};
const check=async()=>{
 const state=await p.evaluate(()=>{
   const b=overlay.getBoundingClientRect();
   return [paused,overlay.open,nav.hidden,controls.hidden,Math.abs(b.x+b.width/2-innerWidth/2),Math.abs(b.y+b.height/2-innerHeight/2)];
 });
 assert(state.slice(0,4).every(Boolean)&&state[4]<2&&state[5]<2,JSON.stringify(state));
};
const cdp=await p.context().newCDPSession(p);
const points=await p.evaluate(()=>["a","w"].map((key,id)=>{const r=document.querySelector('[data-key="'+key+'"]').getBoundingClientRect();return {id,x:r.x+10,y:r.y+10}}));
await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:points});
assert(await p.evaluate(()=>{tickRace(1/120);return keys.a&&keys.w&&session.elapsed>0}));
await p.keyboard.press("Escape");await check();
await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
assert(await p.evaluate(()=>{const before=session.elapsed;tickRace(1/120);return session.elapsed===before&&!keys.w&&!keys.a}));
await p.keyboard.press("Escape");assert(await p.evaluate(()=>!paused));
await tap("#escape");await check();await tap("#restart");assert(await p.evaluate(()=>!paused&&!session.elapsed));
for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1024,768]]){
 await p.setViewportSize({width,height});
 const ok=await p.evaluate(()=>{resize();document.querySelector("#wiper").hidden=false;const rs=[...document.querySelectorAll("nav button,#controls button")].map(b=>b.getBoundingClientRect());return rs.every((r,i)=>r.width>=44&&r.height>=44&&r.x>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&rs.every((b,j)=>i===j||b.right<=r.left||b.left>=r.right||b.bottom<=r.top||b.top>=r.bottom))});
 assert(ok,width+"x"+height);await tap("#escape");await check();await tap("#resume");console.log(width,height,"OK");
}
await p.keyboard.press("g");await p.keyboard.press("m");assert(await p.evaluate(()=>!garage&&!inMenu&&!paused));
await tap("#escape");await tap("#home");assert(await p.evaluate(()=>inMenu&&!overlay.open));
await p.keyboard.press("g");assert(await p.evaluate(()=>garage));
console.log("pause, resume, restart, home, garage, multitouch OK");
const desktop=await browser.newPage({viewport:{width:1280,height:720}});
await desktop.addInitScript(()=>{
  localStorage.setItem("apex-muted","true");
  window.requestAnimationFrame=()=>1;
});
await desktop.goto(p.url());
await desktop.keyboard.press("Enter");
await desktop.keyboard.press("Escape");
assert(await desktop.evaluate(()=>paused&&overlay.open&&document.activeElement.id==="resume"));
await desktop.keyboard.press("Tab");
await desktop.keyboard.press("Enter");
assert(await desktop.evaluate(()=>!paused&&!overlay.open&&!inMenu));
await desktop.keyboard.press("Escape");
await desktop.keyboard.press("m");
assert(await desktop.evaluate(()=>inMenu&&!overlay.open));
console.log("desktop keyboard OK");
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
