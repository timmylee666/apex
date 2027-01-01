"use strict";
const $=s=>document.querySelector(s);
const overlay=$("#pauseMenu"),panel=$("section"),nav=$("nav"),menu=$("main"),controls=$("#controls");
const heldPointers=new Map();
const drivingButtons=new Map([...nav.querySelectorAll("[data-key]")].map(b=>[b.dataset.key,b]));
const pressedKeys=new Map();
function syncDrivingButton(button){
  const key=button.dataset.key;
  const down=[...pressedKeys.values()].includes(key)||[...heldPointers.values()].includes(button);
  button.classList.toggle("held",down);
  input(key,down);
}
const memory={};
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??memory[key]??fallback}catch{return memory[key]??fallback}
}
function storeValue(key,value){memory[key]=value;try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
const driftRewards=createDriftRewards();
let quality=read("apex-graphics",matchMedia("(pointer:coarse)").matches?0:2);
let mobileScale=1,slowWindows=0,fastWindows=0;
const qualityNames=["流畅","均衡","极致","超清"];
if(!Number.isInteger(quality)||!qualityNames[quality])quality=1;
function refreshQuality(){
  $("#quality").textContent="画质 · "+qualityNames[quality]+"　Q";
}
function cycleQuality(){
  mobileScale=1;slowWindows=fastWindows=0;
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
const rewardId=fleet.findIndex(v=>v.brand==="Bugatti");
if(!fleet[selected]||selected===rewardId&&Number(read("apex-story-07-v1",0))<6)selected=0;
const views=[
  {name:"追车",fov:55,back:6.55,eye:2.45,aim:0.46,engine:1,wind:.16},
  {name:"远景",fov:57,back:9.4,eye:4.32,aim:0.31,engine:.76,wind:.13},
  {name:"引擎盖",fov:68,back:-0.96,eye:1.21,aim:0.884,engine:.83,wind:.23},
  {name:"前杠",fov:75,back:-2.53,eye:0.68,aim:0.61,engine:.62,wind:.27},
  {name:"驾驶位",engine:.72,wind:.09},
  {name:"摄影直升机",engine:.44,wind:.12}
];
const heliView=5;
let groundView=viewMode>=0&&viewMode<heliView?viewMode:0;
if(!Number.isInteger(viewMode)||!views[viewMode])viewMode=0;
const cockpitView=4;
const windshield=createWindshield();
let car=fresh(),bots=grid(selected),keys={},paused=true,garage=false,inMenu=true,best=0,record,world;
let mode=read("apex-mode","open"),difficulty=read("apex-difficulty",1);
if(!Object.hasOwn(modes,mode))mode="open";
if(!Number.isInteger(difficulty)||!difficulties[difficulty])difficulty=1;
let session=newEvent(mode),eventRecord,eventBest=0;
let lapTape=null,playback=null;
const lapKeys=["w","s","a","d"," ","shift"];
const lapSeek=$("#lapSeek");
function recordTrial(){
  const i=lapTape.length++;
  if(i%120===0){
    lapTape.blocks.push({car:structuredClone(car),climate:weather.elapsed,inputs:new Uint8Array(120)});
  }
  lapTape.blocks.at(-1).inputs[i%120]=lapKeys.reduce((bits,k,j)=>keys[k]?bits|(1<<j):bits,0);
}
function replayStep(){
  const i=playback.index++;
  const bits=lapTape.blocks[Math.floor(i/120)].inputs[i%120];
  lapKeys.forEach((k,j)=>keys[k]=!!(bits&(1<<j)));
  advanceClimate(dt);
  step(car,keys,dt);
  updateInstruments(car,selected,keys);
  session.elapsed=playback.index*dt;
}
function broadcastShot(){
  // Use recorded checkpoints so seeking and changing rate preserve the edit.
  const seconds=playback.index/120;
  const segment=Math.floor(seconds/4),phase=seconds%4;
  const block=lapTape.blocks[Math.min(segment*4+2,lapTape.blocks.length-1)].car;
  const curve=Math.sin(track.at(block.s+14).h-track.at(block.s-14).h);
  const side=Math.abs(curve)>.12?-Math.sign(curve):segment%2?1:-1;
  let kind=["低位追车","赛道旁","空中跟拍","车头反拍","侧后跟拍","赛道旁"][segment%6];
  if(kind==="赛道旁"){
    if(block.v<6)kind="高位俯拍";
    else if(Math.abs(phase-2)*block.v>38)kind=phase<2?"侧后跟拍":"低位追车";
  }
  if(kind==="车头反拍"&&Math.abs(curve)>.22)kind="弯道跟拍";
  return {kind,block,side,phase};
}
function toggleBroadcast(){
  if(!world||!playback)return;
  if(playback.tv){
    playback.tv=false;viewMode=playback.manualView;
  }else{
    playback.manualView=viewMode;playback.tv=true;viewMode=0;
  }
  refresh();invalidateFrame();
}
$("#lapTV").onclick=toggleBroadcast;
function replayUI(){
  const tv=$("#lapTV");
  tv.hidden=!world;
  const title=playback.tv?"● 电视转播　·　"+broadcastShot().kind+"　·　退出":"电视转播";
  if(tv.textContent!==title){
    tv.textContent=title;
    tv.setAttribute("aria-pressed",String(!!playback.tv));
  }
  lapSeek.value=playback.index;
  const elapsed=playback.index===lapTape.length?playback.result.elapsed:session.elapsed;
  $("#lapTime").textContent="单圈回放　"+(elapsed?format(elapsed):"00:00.000")+" / "+format(playback.result.elapsed);
  $("#lapToggle").textContent=playback.index===lapTape.length?"重播":paused?"继续":"暂停";
  $("#lapRate").textContent=playback.rate+"×";
}
function seekTrial(target){
  const n=Math.floor(Math.min(target,lapTape.length-1)/120),block=lapTape.blocks[n];
  car=structuredClone(block.car);
  weather.elapsed=block.climate;advanceClimate(0);
  playback.index=n*120;playback.credit=0;
  session.elapsed=n;keys={};
  while(playback.index<target)replayStep();
  replayUI();invalidateFrame();
}
function tickPlayback(){
  if(paused)return;
  playback.credit+=playback.rate;
  while(playback.credit>=1&&playback.index<lapTape.length){
    replayStep();playback.credit--;
  }
  if(playback.index===lapTape.length)pause(true);
}
$("#lapWatch").onclick=()=>{
  if(!session.done||!lapTape?.length)return;
  playback={result:session,finish:car,climate:weather.elapsed,rate:1,originalView:viewMode};
  session=newEvent("trial");lapSeek.max=lapTape.length;
  seekTrial(0);pause(false);
};
lapSeek.oninput=()=>seekTrial(+lapSeek.value);
$("#lapToggle").onclick=()=>{
  if(playback.index===lapTape.length){seekTrial(0);pause(false)}
  else pause(!paused);
};
$("#lapRate").onclick=()=>{
  playback.rate=playback.rate===2 ? 0.5 : playback.rate*2;
  replayUI();
};
$("#lapView").onclick=()=>cameraChange();
$("#lapHeli").onclick=()=>toggleHeli();
$("#lapExit").onclick=()=>{
  session=playback.result;car=playback.finish;
  viewMode=playback.originalView;
  weather.elapsed=playback.climate;advanceClimate(0);
  playback=null;pause(true);
};
for(const [key,m] of Object.entries(modes))$("#mode").add(new Option(m.name,key));
for(const [i,d] of difficulties.entries())$("#difficulty").add(new Option(d.name,i));
$("#difficulty").add(new Option("无对手","solo"));
$("#mode").onchange=e=>{
  const last=mode;
  mode=e.target.value;storeValue("apex-mode",mode);
  if(mode==="drag"||last==="drag"){
    route=mode==="drag"?4:read("apex-route",0);
    selectTrack(route);resetClimate();
  }
  refresh();
};
$("#difficulty").onchange=e=>{difficulty=Number(e.target.value);storeValue("apex-difficulty",difficulty);refresh()};
$("#policeOpen").onclick=()=>{
  mode="pursuit";refresh();start()
};
$("#retry").onclick=start;$("#backMenu").onclick=home;
let tune=setup(selected),drafts,backup;
function resetClimate(){
  setClimate(read("apex-weather-"+route,[0,0,2,3,0,0][route]));
}
if(mode==="drag")route=4;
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
  const scale=i===5?.53:i===2?.43:i===4?.5:1,center=i===5?-16:i===2?-33:i===4?25:210;
  const path=r.path.line.filter((_,i)=>i%7===0).map(p=>Math.round(210+(p.x-center)*scale)+","+Math.round(-p.z*scale)).join(" ");
  button.innerHTML='<svg viewBox="-30 -270 500 540"><polygon points="'+path+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="31"/></svg><div>'+r.name+'<span>'+(r.path.n/1000).toFixed(2)+' KM</span></div>';
  button.onclick=()=>{route=i;selectTrack(i);resetClimate();storeValue("apex-route",i);refresh()};
  $("#tracks").append(button);
}
const campaign=createCampaign();
// Free camera for local races. Pausing the simulation preserves the lap,
 // opponent positions and replay tape while the camera uses real frame time.
function createRaceDrone(){
  const ui=$("#droneUI"),pad=$("#flightPad"),stick=pad.firstElementChild;
  const held=new Set(),vertical=new Map(),points=new Map();
  let active=false,origin=null,padId=null,panX=0,panY=0,pinch=0;
  let x,y,z,yaw,pitch,fov,vx,vy,vz;
  function available(){
    return !!world&&!session.online&&!session.done&&!inMenu&&!garage&&!film&&!playback&&
      !driftRewards.demo&&$("#storyGoal").hidden&&!royale.active;
  }
  function clear(){
    held.clear();vertical.clear();points.clear();padId=null;pinch=panX=panY=0;
    stick.style.transform="";
  }
  function reset(){
    clear();origin=null;vx=vy=vz=0;fov=53;
  }
  function enter(){
    if(!available()||paused||raceLoading.mode)return;
    active=true;reset();ui.hidden=false;
    pause(true);
  }
  function leave(){
    if(!active)return;
    active=false;clear();ui.hidden=true;pause(false);
  }
  function key(k,down){
    if(down&&(k==="b"||k==="escape"||k==="p")){leave();return}
    if(down&&k===" "){reset();return}
    if(down&&k==="n"){toggleMute();return}
    if(down)held.add(k);else held.delete(k);
  }
  function update(dt){
    if(!origin)return;
    const axis=(a,b)=>Number(held.has(a))-Number(held.has(b));
    const right=axis("d","a")+panX,forward=axis("w","s")-panY;
    let climb=axis("e","q");
    for(const v of vertical.values())climb+=v;
    const rate=(held.has("shift")?55:16)/Math.max(1,Math.hypot(right,forward));
    const ease=1-Math.exp(-11*dt),sin=Math.sin(yaw),cos=Math.cos(yaw);
    vx+=((forward*sin+right*cos)*rate-vx)*ease;
    vz+=((right*sin-forward*cos)*rate-vz)*ease;
    vy+=(clamp(climb,-1,1)*(held.has("shift")?30:10)-vy)*ease;
    x+=vx*dt;z+=vz*dt;y=clamp(y+vy*dt,1.1,160);
    const dist=Math.hypot(x,z);
    if(dist>480){x*=480/dist;z*=480/dist}
    $("#flightData").textContent="高度 "+y.toFixed(1)+" m　距离 "+Math.round(Math.hypot(x,y,z))+" m";
  }
  function pose(camera,carPos,heading){
    if(!origin){
      origin=carPos.clone();yaw=heading;
      const back=W<H?19:13;
      x=-Math.sin(yaw)*back;z=Math.cos(yaw)*back;y=8;
      pitch=-Math.atan2(y-.8,back);
    }
    const cos=Math.cos(pitch);
    camera.position.set(origin.x+x,origin.y+y,origin.z+z);
    camera.lookAt(camera.position.x+Math.sin(yaw)*cos,camera.position.y+Math.sin(pitch),
      camera.position.z-Math.cos(yaw)*cos);
    camera.fov=fov;
  }
  function spread(){
    const [a,b]=points.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  function pan(e){
    const box=pad.getBoundingClientRect();
    const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2;
    const limit=box.width*.31,scale=Math.max(limit,Math.hypot(dx,dy));
    panX=dx/scale;panY=dy/scale;
    stick.style.transform="translate("+panX*limit+"px,"+panY*limit+"px)";
  }
  ui.onpointerdown=e=>{
    if(e.button!==0||e.target.closest("#droneExit,#droneHome"))return;
    e.preventDefault();ui.setPointerCapture(e.pointerId);
    if(pad.contains(e.target)){
      if(padId===null){padId=e.pointerId;pan(e)}
    }else if(e.target.closest("[data-lift]")){
      vertical.set(e.pointerId,Number(e.target.closest("[data-lift]").dataset.lift));
    }else{
      points.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(points.size===2)pinch=spread();
    }
  };
  ui.onpointermove=e=>{
    if(padId===e.pointerId){pan(e);return}
    const p=points.get(e.pointerId);
    if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    p.x=e.clientX;p.y=e.clientY;
    if(points.size===2){
      const d=spread();
      if(pinch>0&&d>0)fov=clamp(fov*pinch/d,20,85);
      pinch=d;
    }else{
      const speed=fov*.035/Math.max(300,Math.min(W,H));
      yaw+=dx*speed;pitch=clamp(pitch-dy*speed,-1.567,1.42);
    }
  };
  ui.onlostpointercapture=e=>{
    vertical.delete(e.pointerId);points.delete(e.pointerId);
    if(padId===e.pointerId){padId=null;panX=panY=0;stick.style.transform=""}
  };
  ui.addEventListener("wheel",e=>{
    e.preventDefault();fov=clamp(fov*Math.exp(e.deltaY*.001),20,85);
  },{passive:false});
  $("#droneOpen").onclick=enter;$("#droneHome").onclick=reset;$("#droneExit").onclick=leave;
  return {get active(){return active},available,enter,leave,key,update,pose,clear};
}
const raceDrone=createRaceDrone();
function refresh(){
  $("#brand").textContent=tune.brand.toUpperCase();
  $("#model").textContent=tune.name;$("#style").textContent=tune.style;
  const solo=!!modes[mode].solo;
  $("#mode").value=mode;
  $("#difficulty").disabled=solo;
  $("#difficulty").lastElementChild.hidden=!solo;
  $("#difficulty").lastElementChild.disabled=true;
  $("#difficulty").value=solo?"solo":difficulty;
  $("#rules").textContent=modes[mode].hint+(mode==="drag"?" 此模式固定赛道，切换比赛模式可选择其他地图。":"");
  $("#mapCredit").hidden=route!==2;
  const eventHint=hazard?hazard.name+" · 靠"+(hazard.side>0?"右":"左")+"避让":route===5?"滨河直道尽头提前刹车":route===4?"长直道尽头提前制动":"第二座桥断开 20 米，建议 90 km/h 以上直线起跳";
  const sprint=mode==="drag";
  nav.classList.toggle("sprint",sprint);
  $("#tracks").hidden=sprint;$("#tracks").previousElementSibling.hidden=sprint;
  for(const button of nav.querySelectorAll("[data-key]"))button.hidden=sprint&&["a","d"," "].includes(button.dataset.key);
  if(mode==="pursuit")$("#hint").textContent=routes[route].name+" · 警察追逐 · 甩开 180 米保持 5 秒，90 秒后限时 30 秒甩开 50 米保持 3 秒";
  else if(sprint)$("#hint").textContent="北京长安街　 /　 1 对 1　 /　 "+(touch?"按住氮气加速":"Shift 氮气加速");
  else $("#hint").textContent=routes[route].tag+"　 /　 "+(solo?"单人挑战":difficulty===3?"4 车竞速 · 对手满改":"4 车竞速")+"　 /　 "+eventHint;
  [...$("#climate").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===weather.mode)));
  $("#forecast").textContent=climates[weather.mode].hint;
  $("#droneOpen").hidden=!raceDrone.available();
  $("#angle").textContent=session.pursuit?(session.pursuit.rear?"前视":"后视"):views[viewMode].name;
  $("#lapHeli").hidden=!world;
  $("#lapHeli").textContent=viewMode===heliView?"退出航拍":"航拍";
  $("#lapHeli").setAttribute("aria-pressed",String(viewMode===heliView));
  [...$("#tracks").children].forEach((b,i)=>b.classList.toggle("active",i===route));
  panel.hidden=!garage;menu.hidden=!inMenu||garage;
  controls.hidden=nav.hidden=!!film||!!playback||paused||inMenu||garage||session.done;
  $("#lapWatch").hidden=!session.done||!lapTape?.length;
  $("#lapBar").hidden=!playback;
  if(playback)replayUI();
  $("#results").hidden=!!film||!session.done;
  const showPause=!raceDrone.active&&!playback&&paused&&!inMenu&&!garage&&!session.done;
  if(showPause&&!overlay.open)overlay.showModal();
  if(!showPause&&overlay.open)overlay.close();
}
function pause(value){
  if(typeof royale!=="undefined"&&royale.active){if(value)royale.pause();return}
  if(raceDrone.active)raceDrone.clear();
  paused=value;keys={};
  for(const b of drivingButtons.values())b.classList.remove("held");
  pressedKeys.clear();
  heldPointers.clear();
  refresh();dispatchEvent(new Event("apex-scene"));
}
function start(){
  if(session.online)return;
  if(inMenu&&!raceLoading.mode)raceLoading.show("race","正在准备 "+routes[route].name);
  campaign.begin();
  nav.classList.remove("driving");
  playback=null;lapTape=mode==="trial"?{length:0,blocks:[]}:null;
  inMenu=false;garage=false;
  session=newEvent(mode);
  car=fresh();bots=mode==="pursuit"?startPursuit(session,car,selected,difficulty):modes[mode].solo?[]:grid(selected,difficulty);Object.assign(config,tune);
  if(mode==="drag")stageSprint(session,car,bots,difficulty);
  setClimate(weather.mode);
  record="apex-best-"+(route===2?"shanghai3184":route)+"-"+selected+"-weather-"+weather.mode;best=read(record,0);
  eventRecord=record+"-"+mode+(modes[mode].solo?"":"-"+difficulty);
  eventBest=read(eventRecord,0);
  pause(false);
}
function finishEvent(){
  if(session.pursuit){
    $("#raceEarned").hidden=true;
    $("#resultMode").textContent=routes[route].name+"  /  警察追逐";
    $("#resultTitle").textContent=session.pursuit.result;
    $("#resultStats").textContent="坚持 "+session.elapsed.toFixed(1)+" 秒　·　出动 "+bots.length+" 辆警车";
    pause(true);return
  }
  campaign.finish();
  const drift=mode==="drift",ko=mode==="knockout";
  const value=drift?Math.floor(car.score):ko?session.place:session.elapsed;
  const improved=!session.dnf&&(drift?value>eventBest:!eventBest||value<eventBest);
  wildTitles.recordRace(session,car.score,mode==="trial"&&eventBest>0&&improved);
  const earned=$("#raceEarned");
  earned.hidden=!session.earnedTitles?.length;
  earned.textContent=earned.hidden?"":"新称号　"+session.earnedTitles.join(" · ");
  if(improved){eventBest=value;storeValue(eventRecord,value)}
  const display=n=>drift?n+" 分":ko?"第 "+n+" 名":format(n);
  $("#resultMode").textContent=routes[route].name+"  /  "+modes[mode].name+(modes[mode].solo?"":" · "+difficulties[difficulty].name);
  $("#resultTitle").textContent=modes[mode].solo?display(value):session.place===1?"冠军":"第 "+session.place+" 名";
  if(mode==="drag"){
    $("#resultTitle").textContent=session.dnf?"未完赛":session.place===1?"抢先冲线":"惜败";
    $("#resultStats").textContent=[
      session.dnf?"超出 30 秒时限":"402 米  "+format(value)+"  ·  "+car.trap.toFixed(1)+" km/h",
      "0–100 km/h  "+(car.zero100?car.zero100.toFixed(3)+" 秒":"—"),
      bots[0].spec.name+"  ·  "+(bots[0].finishTime?format(bots[0].finishTime):"尚未冲线"),
      (improved?"新纪录":"个人最佳")+"  "+format(eventBest)
    ].join("\n");
    pause(true);return;
  }
  $("#resultStats").textContent=[
    ko?(session.place===1?"最后幸存":"末位淘汰")+" · "+Math.round(session.elapsed)+" 秒":
    drift?"90 秒漂移挑战":mode==="trial"?tune.name:"三圈总用时  "+format(value),
    (improved?"新纪录":"个人最佳")+"  "+display(eventBest)
  ].join("\n");
  pause(true);
}
function tickRace(dt){
  if(film||session.online)return;
  if(playback){tickPlayback();return}
  if(mode==="drag"){
    if(paused||session.done)return;
    sprintTick(session,car,bots[0],keys,dt);
    campaign.radio();
    if(session.staged)advanceClimate(dt);
    updateInstruments(car,selected,keys);
    if(session.done)finishEvent();
    return;
  }
  if(paused||(!session.elapsed&&!keys.w&&!keys.shift&&!car.v))return;
  if(lapTape)recordTrial();
  advanceClimate(dt);
  const lap=step(car,keys,dt);
  if(session.pursuit){
    updateInstruments(car,selected,keys);
    tickPursuit(session,car,bots,dt);
    if(session.done)finishEvent();
    return
  }
  if(lap){
    if(mode==="open")wildTitles.recordRace(session);
    session.rewardText=driftRewards.completeLap();
    session.rewardUntil=session.elapsed+3;
  }
  updateInstruments(car,selected,keys);
  if(lap&&mode==="open"&&(!best||car.last<best)){best=car.last;storeValue(record,best)}
  if(bots.length)race(car,bots,dt);
  progressEvent(session,car,bots,dt);
  campaign.radio();
  if(session.done)finishEvent();
}
function home(){
  if(session.online&&roomsUI.racing){roomsUI.leave();return}
  campaign.leave();
  playback=lapTape=null;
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
$("#modelSelect").onchange=e=>{if(!e.target.selectedOptions[0]?.disabled){selected=Number(e.target.value);tune=drafts[selected]}fields()};
$("#enter").onclick=()=>edit(true);
$("#save").onclick=()=>edit(false,true);
$("#cancel").onclick=()=>edit(false);
$("#reset").onclick=()=>{tune=drafts[selected]={...fleet[selected]};fields()};
$("#start").onclick=start;$("#home").onclick=home;
$("#escape").onclick=()=>pause(true);
$("#resume").onclick=()=>pause(false);
$("#restart").onclick=start;
overlay.oncancel=e=>{e.preventDefault();pause(false)};
function cameraChange(next){
  if(session.pursuit&&!Number.isInteger(next)&&!inMenu){session.pursuit.rear=!session.pursuit.rear;refresh();return}
  if(playback?.tv)toggleBroadcast();
  if(viewMode!==heliView)groundView=viewMode;
  viewMode=Number.isInteger(next)?next:(viewMode+1)%(world?views.length:heliView);
  if(!playback)storeValue("apex-camera",viewMode);
  if(typeof royale==="undefined"||!royale.active)refresh();
  invalidateFrame();
}
function toggleHeli(){
  if(world)cameraChange(viewMode===heliView?groundView:heliView);
}
$("#angle").onclick=cameraChange;
function input(k,v){
  if(v&&raceLoading.mode)return;
  if(typeof royale!=="undefined"&&royale.active){royale.key(k,v);return}
  if(v&&k==="b"){raceDrone.enter();return}
  if(v&&k==="h"&&!inMenu&&!garage&&!session.done&&(!paused||playback)){toggleHeli();return}
  if(playback){
    if(v&&k==="t")toggleBroadcast();
    if(v&&k==="escape")$("#lapExit").click();
    if(v&&k==="c")cameraChange();
    if(v&&(k===" "||k==="p"))$("#lapToggle").click();
    if(v&&(k==="a"||k==="d"))seekTrial(clamp(playback.index+(k==="a"?-600:600),0,lapTape.length));
    return;
  }
  if(v&&k==="n"){toggleMute();return}
  if(v&&k==="q"){cycleQuality();return}
  if(v&&k==="f"){$("#fps").hidden=!$("#fps").hidden;return}
  if(session.done){
    if(v&&k==="enter"&&!$("#storyNext").hidden){$("#storyNext").click();return}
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
  if(film){
    if([" ","Escape","Enter"].includes(e.key)){
      e.preventDefault();
      if(event==="keydown"&&!e.repeat)endFilm();
    }
    return;
  }
  if($("#rooms").open||$("#titleDialog").open||$("#petsDialog").open||$("#musicPanel").open||$("#driftShop").open||$("#storyBook").open)return;
  if(inMenu&&e.target.tagName==="SELECT"&&["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))return;
  if(event==="keydown"&&(e.ctrlKey||e.metaKey||e.altKey))return;
  const k=e.key.toLowerCase();
  if(raceDrone.active){
    e.preventDefault();if(!e.repeat)raceDrone.key(arrows[k]||k,event==="keydown");return;
  }
  if(overlay.open&&(k==="enter"||k===" "))return;
  // Prevent the opening Escape from also cancelling the native dialog.
  if(k==="escape")e.preventDefault();
  if(!garage&&[" ","enter",...Object.keys(arrows)].includes(k))e.preventDefault();
  if(e.repeat)return;
  const key=arrows[k]||k,button=drivingButtons.get(key);
  if(button&&!inMenu&&!garage&&!session.done&&!paused&&!playback){
    if(event==="keydown")pressedKeys.set(e.code||k,key);
    else pressedKeys.delete(e.code||k);
    syncDrivingButton(button);
  }else input(key,event==="keydown");
});
for(const b of document.querySelectorAll("nav button")){
  b.onpointerdown=e=>{
    if(paused||e.button!==0)return;
    e.preventDefault();b.setPointerCapture(e.pointerId);
    heldPointers.set(e.pointerId,b);syncDrivingButton(b);
  };
  b.onpointermove=e=>{
    const held=heldPointers.get(e.pointerId);
    if(!held||e.pointerType==="mouse")return;
    const next=document.elementFromPoint(e.clientX,e.clientY)?.closest("nav button");
    if(!next||next===held||next.parentElement!==held.parentElement)return;
    heldPointers.set(e.pointerId,next);
    syncDrivingButton(held);syncDrivingButton(next);
  };
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{
    const held=heldPointers.get(e.pointerId);
    if(!held)return;
    heldPointers.delete(e.pointerId);syncDrivingButton(held);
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
document.addEventListener("visibilitychange",()=>{if(document.hidden&&!paused&&!film)pause(true)});
addEventListener("blur",()=>{if(!garage&&!inMenu&&!film)pause(true);keys={}});
addEventListener("resize",resize);resize();refresh();
try{world=makeWorld()}catch(e){console.warn("WebGL unavailable",e)}
if(!world&&viewMode===heliView)viewMode=0;
refresh();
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
    if(touch&&quality===0&&!paused&&!inMenu&&!garage&&!document.hidden){
      const fps=frames*1000/(now-lastMeasure);
      slowWindows=fps<37?slowWindows+1:0;
      fastWindows=fps>55?fastWindows+1:0;
      if(slowWindows>=2){mobileScale=Math.max(.75,mobileScale-.125);slowWindows=0}
      if(fastWindows>=5){mobileScale=Math.min(1,mobileScale+.125);fastWindows=0}
    }else{slowWindows=fastWindows=0}
    if(!fpsDisplay.hidden)fpsDisplay.textContent=qualityNames[quality]+" · "+Math.round(frames*1000/(now-lastMeasure))+" FPS";
    lastMeasure=now;frames=0;
  }
  const delta=raceLoading.mode?0:clamp((now-previous)/1000,0,.1);previous=now;
  if(raceLoading.mode==="boot"&&document.readyState==="loading"){requestAnimationFrame(frame);return}
  if(["wild","roam"].includes(raceLoading.mode)&&!royale.active){requestAnimationFrame(frame);return}
  if(raceLoading.mode==="race")raceLoading.progress(68,"正在绘制赛道");
  if(typeof royale!=="undefined"&&royale.active){left=0;royale.frame(delta);frames++;requestAnimationFrame(frame);return}
  if(raceDrone.active)raceDrone.update(delta);
  if(session.online)roomsUI.update();
  if(film){left=0;updateFilm(delta)}else left+=delta;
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
  if(!touch&&!nav.hidden&&session.elapsed>1.5&&!nav.classList.contains("driving"))nav.classList.add("driving");
  windshield.update(now);
  if(playback&&!paused)replayUI();
  // Keep audio and controls alive while a still frame remains on screen.
  const demo=driftRewards.demo;
  const still=raceDrone.active?false:demo?demo.paused:paused&&(garage?!orbit.auto:!inMenu);
  const key=still?[garage,quality,devicePixelRatio,viewMode,selected,tune.paint,garageLights,
    orbit.angle,orbit.height,orbit.zoom,orbit.dx,orbit.dy,orbit.full].join("/"):"";
  if(!still||frameDirty||windshield.dirty||key!==lastStill){
    lastStill=key;frameDirty=false;
    draw(demo);frames++;
    raceLoading.ready("boot");raceLoading.ready("race");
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

