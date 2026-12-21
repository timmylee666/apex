"use strict";
const $=s=>document.querySelector(s);
const overlay=$("#pauseMenu"),panel=$("section"),nav=$("nav"),menu=$("main"),controls=$("#controls");
const heldPointers=new Map();
const memory={};
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??memory[key]??fallback}catch{return memory[key]??fallback}
}
function storeValue(key,value){memory[key]=value;try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const driftRewards=createDriftRewards();
let quality=read("apex-graphics",matchMedia("(pointer:coarse)").matches?1:2);
const qualityNames=["流畅","均衡","极致","超清"];
if(!Number.isInteger(quality)||!qualityNames[quality])quality=1;
function refreshQuality(){
  $("#quality").textContent="画质 · "+qualityNames[quality]+"　Q";
}
function cycleQuality(){
  quality=(quality+1)%qualityNames.length;storeValue("apex-graphics",quality);refreshQuality();
}
$("#quality").onclick=cycleQuality;refreshQuality();
const settings=["engine","brake","grip","recovery","paint"];
function setup(id){
  const t={...fleet[id]},saved=read("apex-build-"+id,id?{}:read("apex-tune",{}));
  for(const k of settings)if(saved[k]!=null)t[k]=saved[k];
  // Upgrade only the previous factory colours, preserving custom builds.
  if(id&&!saved.paintVersion&&t.paint===[null,"#b3eb18","#35a3ff","#ff8009"][id])t.paint=fleet[id].paint;
  return t;
}
let selected=read("apex-selected",0),route=read("apex-route",0),viewMode=read("apex-camera",0);
const views=[
  {name:"追车",engine:1,wind:.16},
  {name:"远景",engine:.76,wind:.13},
  {name:"引擎盖",engine:.83,wind:.23},
  {name:"前杠",engine:.62,wind:.27},
  {name:"驾驶位",engine:.72,wind:.09}
];
if(!Number.isInteger(viewMode)||!views[viewMode])viewMode=0;
const cockpitView=4;
const windshield=createWindshield();
let car=fresh(),bots=grid(selected),keys={},paused=true,garage=false,inMenu=true,best=0,record,world;
let mode=read("apex-mode","open"),difficulty=read("apex-difficulty",1);
if(!Object.hasOwn(modes,mode))mode="open";
if(!Number.isInteger(difficulty)||!difficulties[difficulty])difficulty=1;
let session=newEvent(mode),eventRecord,eventBest=0;
for(const [key,m] of Object.entries(modes))$("#mode").add(new Option(m.name,key));
for(const [i,d] of difficulties.entries())$("#difficulty").add(new Option(d.name,i));
$("#difficulty").add(new Option("无对手","solo"));
$("#mode").onchange=e=>{mode=e.target.value;storeValue("apex-mode",mode);refresh()};
$("#difficulty").onchange=e=>{difficulty=Number(e.target.value);storeValue("apex-difficulty",difficulty);refresh()};
$("#retry").onclick=start;$("#backMenu").onclick=home;
let tune=setup(selected),drafts,backup;
function resetClimate(){
  setClimate(read("apex-weather-"+route,[0,0,2,3][route]));
}
selectTrack(route);resetClimate();
for(const [i,c] of climates.entries()){
  const button=document.createElement("button");
  button.textContent=c.name;button.title=c.hint;
  button.onclick=()=>{setClimate(i);storeValue("apex-weather-"+route,i);refresh()};
  $("#climate").append(button);
}
for(const [i,f] of fleet.entries())$("#modelSelect").add(new Option(f.brand+" "+f.name,i));
for(const [i,r] of routes.entries()){
  const button=document.createElement("button");
  const scale=i===2?.43:1,center=i===2?-33:210;
  const path=r.path.line.filter((_,i)=>i%7===0).map(p=>Math.round(210+(p.x-center)*scale)+","+Math.round(-p.z*scale)).join(" ");
  button.innerHTML='<svg viewBox="-30 -270 500 540"><polygon points="'+path+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="31"/></svg><div>'+r.name+'<span>'+(r.path.n/1000).toFixed(2)+' KM</span></div>';
  button.onclick=()=>{route=i;selectTrack(i);resetClimate();storeValue("apex-route",i);refresh()};
  $("#tracks").append(button);
}
function refresh(){
  $("#brand").textContent=tune.brand.toUpperCase();
  $("#model").textContent=tune.name;$("#style").textContent=tune.style;
  const solo=!!modes[mode].solo;
  $("#mode").value=mode;
  $("#difficulty").disabled=solo;
  $("#difficulty").lastElementChild.hidden=!solo;
  $("#difficulty").lastElementChild.disabled=true;
  $("#difficulty").value=solo?"solo":difficulty;
  $("#rules").textContent=modes[mode].hint;
  $("#mapCredit").hidden=route!==2;
  const eventHint=hazard?hazard.name+" · 靠"+(hazard.side>0?"右":"左")+"避让":"第二座桥断开 20 米，建议 90 km/h 以上直线起跳";
  $("#hint").textContent=routes[route].tag+"　 /　 "+(solo?"单人挑战":difficulty===3?"4 车竞速 · 对手满改":"4 车竞速")+"　 /　 "+eventHint;
  [...$("#climate").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===weather.mode)));
  $("#forecast").textContent=climates[weather.mode].hint;
  $("#angle").textContent=views[viewMode].name+(touch?"":" · C");
  [...$("#tracks").children].forEach((b,i)=>b.classList.toggle("active",i===route));
  panel.hidden=!garage;menu.hidden=!inMenu||garage;
  controls.hidden=nav.hidden=paused||inMenu||garage||session.done;
  $("#results").hidden=!session.done;
  const showPause=paused&&!inMenu&&!garage&&!session.done;
  if(showPause&&!overlay.open)overlay.showModal();
  if(!showPause&&overlay.open)overlay.close();
}
function pause(value){
  paused=value;keys={};
  for(const b of heldPointers.values())b.classList.remove("held");
  heldPointers.clear();
  refresh();dispatchEvent(new Event("apex-scene"));
}
function start(){
  inMenu=false;garage=false;
  session=newEvent(mode);
  car=fresh();bots=modes[mode].solo?[]:grid(selected,difficulty);Object.assign(config,tune);
  setClimate(weather.mode);
  record="apex-best-"+(route===2?"shanghai3184":route)+"-"+selected+"-weather-"+weather.mode;best=read(record,0);
  eventRecord=record+"-"+mode+(modes[mode].solo?"":"-"+difficulty);
  eventBest=read(eventRecord,0);
  pause(false);
}
function finishEvent(){
  const drift=mode==="drift",ko=mode==="knockout";
  const value=drift?Math.floor(car.score):ko?session.place:session.elapsed;
  const improved=drift?value>eventBest:!eventBest||value<eventBest;
  if(improved){eventBest=value;storeValue(eventRecord,value)}
  const display=n=>drift?n+" 分":ko?"第 "+n+" 名":format(n);
  $("#resultMode").textContent=routes[route].name+"  /  "+modes[mode].name+(modes[mode].solo?"":" · "+difficulties[difficulty].name);
  $("#resultTitle").textContent=modes[mode].solo?display(value):session.place===1?"冠军":"第 "+session.place+" 名";
  $("#resultStats").textContent=[
    ko?(session.place===1?"最后幸存":"末位淘汰")+" · "+Math.round(session.elapsed)+" 秒":
    drift?"90 秒漂移挑战":mode==="trial"?tune.name:"三圈总用时  "+format(value),
    (improved?"新纪录":"个人最佳")+"  "+display(eventBest)
  ].join("\n");
  pause(true);
}
function tickRace(dt){
  if(paused||(!session.elapsed&&!keys.w&&!keys.shift&&!car.v))return;
  advanceClimate(dt);
  const lap=step(car,keys,dt);
  if(lap){
    session.rewardText=driftRewards.completeLap();
    session.rewardUntil=session.elapsed+3;
  }
  updateInstruments(car,selected,keys);
  if(lap&&mode==="open"&&(!best||car.last<best)){best=car.last;storeValue(record,best)}
  if(bots.length)race(car,bots,dt);
  progressEvent(session,car,bots,dt);
  if(session.done)finishEvent();
}
function home(){
  session=newEvent(mode);setClimate(weather.mode);inMenu=true;car=fresh();bots=grid(selected);pause(true);
}
let garageLights=1;
function previewLights(){
  garageLights=(garageLights+1)%3;
  $("#lampTest").textContent=["车灯关","近光灯","刹车灯"][garageLights];
  $("#lampTest").dataset.state=garageLights;
  if(garageLights!==0){
    Object.assign(orbit,{angle:garageLights===2?.65:2.32,height:1.49,auto:false,zoom:1,dx:0,dy:0});
    rotationUI();
  }
}
$("#lampTest").onclick=previewLights;
function rotationUI(){
  $("#turntable").textContent=orbit.auto?"停止旋转":"自动旋转";
}
$("#turntable").onclick=()=>{orbit.auto=!orbit.auto;rotationUI()};
for(const [name,hex] of Object.entries({"烈焰红":"#e20812","日落橙":"#ff780c","青柠绿":"#79c534","竞速蓝":"#1768c7","珍珠白":"#e4e6eb","钛灰":"#6a7381","曜石黑":"#16181e"})){
  const b=document.createElement("button");
  b.title=name;b.setAttribute("aria-label",name);b.dataset.color=hex;b.style.background=hex;
  b.onclick=()=>{$("#paint").value=hex;$("#paint").oninput()};
  $("#swatches").insertBefore(b,$("#paint"));
}
function fields(){soundUI();
  $("#carIndex").textContent=String(selected+1).padStart(2,"0")+" / "+String(fleet.length).padStart(2,"0");
  $("#modelSelect").value=selected;
  $("#spec").textContent=tune.style+" · 预计极速 "+Math.round(Math.sqrt((tune.engine-.55)/tune.drag)*3.6)+" km/h";
  for(const el of panel.querySelectorAll("input")){
    el.value=tune[el.id];
    el.oninput=()=>{
      if(el.type==="color"){
        tune.paint=el.value;
        $("#paintCode").textContent=el.value.toUpperCase();
        for(const b of $("#swatches").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.color===el.value));
      }
      else{
        tune[el.id]=Number(el.value);
        el.style.setProperty("--fill",100*(Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))+"%");
        el.previousElementSibling.textContent=el.value+(el.id==="recovery"?" /s":" m/s²");
        $("#spec").textContent=tune.style+" · 预计极速 "+Math.round(Math.sqrt((tune.engine-.55)/tune.drag)*3.6)+" km/h";
      }
    };
    el.oninput();
  }
}
function edit(value,save=false){
  garage=value;inspectBar.hidden=!value;inspectMode(false);if(value)$("#restore").click();
  if(value){
    backup={selected,tune,paused};drafts=fleet.map((_,i)=>setup(i));tune=drafts[selected];
    $("#save").textContent=inMenu?"保存并选用":"保存并重开";fields();pause(true);
  }else if(save){
    drafts.forEach((d,i)=>storeValue("apex-build-"+i,{...d,paintVersion:2}));
    storeValue("apex-selected",selected);if(inMenu)home();else start();
  }else{selected=backup.selected;tune=backup.tune;pause(backup.paused)}
}
$("#modelSelect").onchange=e=>{selected=Number(e.target.value);tune=drafts[selected];fields()};
$("#enter").onclick=()=>edit(true);
$("#save").onclick=()=>edit(false,true);
$("#cancel").onclick=()=>edit(false);
$("#reset").onclick=()=>{tune=drafts[selected]={...fleet[selected]};fields()};
$("#start").onclick=start;$("#home").onclick=home;
$("#escape").onclick=()=>pause(true);
$("#resume").onclick=()=>pause(false);
$("#restart").onclick=start;
overlay.oncancel=e=>{e.preventDefault();pause(false)};
function cameraChange(){viewMode=(viewMode+1)%views.length;storeValue("apex-camera",viewMode);refresh()}
$("#angle").onclick=cameraChange;
function input(k,v){
  if(v&&k==="n"){toggleMute();return}
  if(v&&k==="q"){cycleQuality();return}
  if(v&&k==="f"){$("#fps").hidden=!$("#fps").hidden;return}
  if(session.done){
    if(v&&(k==="r"||k==="enter"))start();
    if(v&&(k==="m"||k==="escape"))home();
    return;
  }
  if(v&&k==="g"&&(inMenu||garage)){edit(!garage);return}
  if(garage){if(v&&k==="l")previewLights();if(v&&k==="escape"){if(orbit.full)inspectMode(false);else edit(false)};return}
  if(inMenu){if(v&&k==="enter")start();return}
  if(v&&(k==="p"||k==="escape")){pause(!paused);return}
  if(v&&k==="r"){start();return}
  if(paused){if(v&&k==="m")home();return}
  if(k==="g"||k==="m")return;
  if(v&&k==="v"&&viewMode===cockpitView&&windshield.wet){windshield.toggle();return}
  if(v&&k==="c"){cameraChange();return}
  keys[k]=v;
}
const arrows={arrowup:"w",arrowdown:"s",arrowleft:"a",arrowright:"d"};
for(const event of ["keydown","keyup"])addEventListener(event,e=>{
  if($("#musicPanel").open||$("#driftShop").open)return;
  if(inMenu&&e.target.tagName==="SELECT"&&["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))return;
  if(event==="keydown"&&(e.ctrlKey||e.metaKey||e.altKey))return;
  const k=e.key.toLowerCase();
  if(overlay.open&&(k==="enter"||k===" "))return;
  // Prevent the opening Escape from also cancelling the native dialog.
  if(k==="escape")e.preventDefault();
  if(!garage&&[" ","enter",...Object.keys(arrows)].includes(k))e.preventDefault();
  if(!e.repeat)input(arrows[k]||k,event==="keydown");
});
for(const b of document.querySelectorAll("nav button")){
  b.onpointerdown=e=>{
    if(paused||e.button!==0)return;
    e.preventDefault();b.setPointerCapture(e.pointerId);
    heldPointers.set(e.pointerId,b);b.classList.add("held");input(b.dataset.key,true);
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
    if(!heldPointers.delete(e.pointerId))return;
    for(const other of heldPointers.values())if(other===b)return;
    b.classList.remove("held");input(b.dataset.key,false);
  };
}
// Driving uses pointer events only. Suppress native tap gestures without
// cancelling the clicks needed by menu buttons, sliders and selectors.
nav.addEventListener("touchstart",e=>{
  if(e.cancelable)e.preventDefault();
},{passive:false});
for(const event of ["selectstart","contextmenu","dblclick"]){
  document.addEventListener(event,e=>{
    if(e.target.closest?.("button,nav,canvas"))e.preventDefault();
  },true);
}
canvas.onclick=e=>{if(!garage&&!inMenu&&!session.done&&!paused&&(!touch||e.pointerType==="mouse"))pause(true)};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&!paused)pause(true)});
addEventListener("blur",()=>{if(!garage&&!inMenu)pause(true);keys={}});
addEventListener("resize",resize);resize();refresh();
try{world=makeWorld()}catch(e){console.warn("WebGL unavailable",e)}
let frameDirty=true;
function invalidateFrame(){frameDirty=true}
for(const event of ["resize","apex-scene","pageshow"])addEventListener(event,invalidateFrame);
document.addEventListener("visibilitychange",invalidateFrame);
$("#world").addEventListener("webglcontextrestored",invalidateFrame);
let lastStill="";
let previous=performance.now(),left=0;
const dt=1/120;
const fpsDisplay=$("#fps");
let lastMeasure=performance.now(),frames=0;
function frame(now){
  if(now-lastMeasure>=800){
    if(!fpsDisplay.hidden)fpsDisplay.textContent=qualityNames[quality]+" · "+Math.round(frames*1000/(now-lastMeasure))+" FPS";
    lastMeasure=now;frames=0;
  }
  left+=clamp((now-previous)/1000,0,.1);previous=now;
  while(left>=dt){
    if(driftRewards.demo)advanceDriftDemo(driftRewards.demo,dt);
    else tickRace(dt);
    left-=dt;
  }
  if(sound){
    try{sound.update()}
    catch(err){
      console.warn("Audio update failed",err);
      sound=null;
      audioCtx?.close().catch(()=>{});
      audioCtx=null;
      muted=true;
      soundUI();
    }
  }
  windshield.update(now);
  // Keep audio and controls alive while a still frame remains on screen.
  const demo=driftRewards.demo;
  const still=demo?demo.paused:paused&&(garage?!orbit.auto:!inMenu);
  const key=still?[garage,quality,devicePixelRatio,viewMode,selected,tune.paint,garageLights,
    orbit.angle,orbit.height,orbit.zoom,orbit.dx,orbit.dy,orbit.full].join("/"):"";
  if(!still||frameDirty||windshield.dirty||key!==lastStill){
    lastStill=key;frameDirty=false;
    draw(demo);frames++;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);


const orbit={angle:2.32,height:1.49,zoom:1,dx:0,dy:0,auto:false,full:false};
const inspectBar=$("#inspect");
function inspectMode(full){
  orbit.dx=orbit.dy=0;orbit.full=full;panel.hidden=full||!garage;
  $("#expand").textContent=full?"返回改装":"全屏赏车";
}
$("#expand").onclick=()=>inspectMode(!orbit.full);
$("#restore").onclick=()=>{Object.assign(orbit,{angle:garageLights===2?.65:2.32,height:1.49,zoom:1,dx:0,dy:0,auto:false});rotationUI()};
let drag=null;
canvas.addEventListener("pointerdown",e=>{
  if(!garage)return;
  canvas.setPointerCapture(e.pointerId);orbit.auto=false;rotationUI();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:orbit.angle,h:orbit.height};
});
canvas.addEventListener("pointermove",e=>{
  if(!garage||drag?.id!==e.pointerId)return;
  orbit.angle=drag.a+(e.clientX-drag.x)*.008;
  orbit.height=clamp(drag.h+(e.clientY-drag.y)*.013,.32,5.8);
});
canvas.addEventListener("lostpointercapture",()=>drag=null);
function magnify(scale,x=.5,y=.5){
  const prev=orbit.zoom;
  orbit.zoom=clamp(prev*scale,.85,3.6);orbit.auto=false;rotationUI();
  if(!orbit.full)return;
  const ratio=orbit.zoom/prev,limit=Math.max(0,(orbit.zoom-1)*.5);
  orbit.dx=clamp(orbit.dx*ratio+(x-.5)*(ratio-1),-limit,limit);
  orbit.dy=clamp(orbit.dy*ratio+(y-.5)*(ratio-1),-limit,limit);
}
canvas.addEventListener("wheel",e=>{if(garage){e.preventDefault();magnify(Math.exp(-e.deltaY*.001),e.clientX/innerWidth,e.clientY/innerHeight)}},{passive:false});
$("#closer").onclick=()=>magnify(1.22);
$("#wider").onclick=()=>magnify(1/1.22);
let muted=read("apex-muted",false),loudness=clamp(Number(read("apex-volume",.68)),0,1);
let audioCtx,sound;
function soundUI(){
  for(const b of document.querySelectorAll(".mute")){
    b.textContent=muted?"已静音":"声音开";
    b.setAttribute("aria-pressed",String(muted));
  }
  $("#loudness").value=Math.round(loudness*100);
  $("#listen").title="试听 "+voices[selected].label;
}
function unlockAudio(){
  if(muted||document.hidden)return;
  if(!audioCtx){
    try{
      audioCtx=new AudioContext({latencyHint:"interactive"});
      sound=createSound(audioCtx);
    }catch(err){
      console.warn("Audio unavailable",err);
      for(const b of document.querySelectorAll(".mute,#listen,#loudness")){b.disabled=true;b.title="此浏览器无法播放 Web Audio"}
      return;
    }
  }
  if(audioCtx.state==="suspended")audioCtx.resume().catch(()=>{});
}
function toggleMute(){
  muted=!muted;
  if(!muted&&!loudness){loudness=.68;storeValue("apex-volume",loudness)}
  storeValue("apex-muted",muted);soundUI();
  dispatchEvent(new Event("apex-volume"));
  if(muted)sound?.silence();else unlockAudio();
}
for(const b of document.querySelectorAll(".mute"))b.onclick=toggleMute;
$("#loudness").oninput=e=>{
  loudness=Number(e.target.value)/100;
  storeValue("apex-volume",loudness);
  if(muted!==(loudness===0))toggleMute();
  dispatchEvent(new Event("apex-volume"));
};
$("#listen").onclick=()=>{
  if(muted)toggleMute();
  unlockAudio();sound?.update();sound?.preview();
};
for(const event of ["pointerdown","keydown","click"])addEventListener(event,unlockAudio,{capture:true});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){sound?.silence();if(audioCtx?.state==="running")audioCtx.suspend().catch(()=>{})}
  else if(audioCtx)unlockAudio();
});
soundUI();

