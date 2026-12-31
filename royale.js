"use strict";
const royale=(()=>{
 let game=null,loading=false,lastPanel="",accum=0,manual=false;
 const root=$("#wild"),card=$("#wildCard"),hud=$("#wildHud"),action=$("#wildAction"),counter=$("#wildCount");
 const {range,direction}=Wilds;
 function rankedCar(model){
   return "Lv."+Wilds.tiers[model]+(Wilds.isOffroad(model)?" 越野 · ":" 赛车 · ")+royaleModels[model].name
 }
 function clear(){
   keys={};heldPointers.clear();pressedKeys.clear();for(const b of drivingButtons.values())b.classList.remove("held")
 }
 function quit(){
   AirDrop.hide();
   sound?.stopAir();sound?.stopGrid?.();sound?.stopOutcome?.();lastStart=null;game=null;manual=false;clear();root.hidden=true;document.body.classList.remove("inWild");g.clearRect(0,0,W,H);home();invalidateFrame()
 }
 function begin(roam=false){
   sound?.stopAir();sound?.stopGrid?.();sound?.stopOutcome?.();lastStart=null;clear();manual=false;lastPanel="";accum=0;game=Wilds.match(Math.random,roam);
   root.classList.toggle("roam",roam);
   $("#wildPause").textContent=roam?"暂停试跑":"暂停";
   $("#wildView").textContent=roam?views[viewMode].name:"视角";
   if(!roam)AirDrop.show(game,quit);
   nav.classList.remove("sprint","driving");car=fresh();bots=[];session=newEvent("open");inMenu=false;
   if(roam)Workshop.attach(game);
   menu.hidden=true;controls.hidden=true;root.hidden=false;document.body.classList.add("inWild");
   for(const b of drivingButtons.values())b.hidden=false;
   game.notice=roam?"":"高速冲过山脊可腾空 · 彩烟标记车包";game.until=roam?0:5;
   raceLoading.progress(84,roam?"正在铺设自制赛道":"正在生成山地与空投");
   panels()
 }
 const downloads=new Map();
 function loadCars(file){
   if(!downloads.has(file))downloads.set(file,new Promise((resolve,reject)=>{
     const script=document.createElement("script");
     script.src=file;
     script.onload=resolve;
     script.onerror=()=>{downloads.delete(file);script.remove();reject(Error(file))};
     document.head.append(script)
   }));
   return downloads.get(file)
 }
 async function open(roam=false){
   const entry=roam?'#roamOpen':'#wildOpen';
   if(loading||game)return;
   sound?.loadGrid?.();
   if(!world){$(entry).textContent="大逃杀需要 WebGL 支持";return}
   raceLoading.show(roam?"roam":"wild",roam?"正在载入自制地图":"正在载入山地车队");
   if(window.royaleModels?.length===Wilds.tiers.length){begin(roam);return}
   const btn=$(entry),original=btn.innerHTML;loading=true;btn.textContent="正在加载山地车队…";
   try{
     window.apexFleetParts??=[];
     await Promise.all(Array.from({length:14},(_,i)=>loadCars("royale-data-"+i+".js?v=apex150satin")));
     const fleet=window.apexFleetParts.flat();
     if(fleet.length!==Wilds.tiers.length||fleet.some(car=>!car?.pos))throw Error("Incomplete fleet");
     window.royaleModels=fleet
   }catch(err){
     console.warn(err);loading=false;btn.innerHTML=original;
     raceLoading.fail("山地车队加载失败",()=>open(roam));return
   }
   loading=false;btn.innerHTML=original;begin(roam)
 }
 $("#wildOpen").onclick=()=>open(false);$("#roamOpen").onclick=()=>Workshop.show(()=>open(true));
 function pauseGame(){if(!game||game.opening||game.phase==="over")return;manual=!manual;panels()}
 function panels(){
   const s=game,me=s.me,mode=manual?"pause":s.phase;
   if(mode===lastPanel)return;lastPanel=mode;
   const stop=["over","pause"].includes(mode);paused=stop;
   nav.hidden=hud.hidden=stop||!!s.opening;card.hidden=!stop;
   if(!stop){card.replaceChildren();return}
   if(manual)sound?.stopOutcome?.();
   sound?.stopGrid?.();clear();card.replaceChildren();
   function line(tag,str){const el=document.createElement(tag);el.textContent=str;card.append(el);return el}
   function button(text,fn){const b=line("button",text);b.onclick=fn;return b}
   if(s.track){
     line("small","地图工坊  /  试跑");line("h2",s.track.name);
     button("继续驾驶",pauseGame);
     button("回到起点",()=>{s.restart();pauseGame()});
     button("返回编辑",()=>{quit();Workshop.show(()=>open(true))});
     button("主菜单",quit);return
   }
   line("small","APEX    /    山地大逃杀     •     "+s.wins+" 胜");
   if(s.titleState?.earned.length)line("div","本局解锁　"+s.titleState.earned.join(" · ")).className="titleEarned";
   button("车手称号　·　"+(wildTitles.worn||"未佩戴"),wildTitles.open).id="titlePanel";
   if(mode==="over"){
     line("h2",me.rank===1?"冠军  /  01":"第 "+me.rank+" 名  /  "+s.cars.length);
     if(me.rank===1)line("p","冠军奖励　＋1 枚逃杀币"+(wildPets.temporary?"（仅本次有效）":""));
     line("p",me.out?"连续在毒圈外停留 5 秒，已淘汰":s.defeat?"单挑败给了 "+rankedCar(s.defeat.model)+"，本局结束":s.goal?"决赛 · 冲线顺序":"最后一名幸存者");
     if(!s.defeat)for(const b of s.finishers)line("div",b.rank+"　"+(b===me?"你　·　":"")+rankedCar(b.model)).classList.toggle("self",b===me);
   }else{
     line("h2","已暂停");
     line("p","赛车在公路和高速上更快，越野车在土路、山谷上坡和泥地更有优势。\nWASD 驾驶 · Shift 氮气 · 空格漂移 · C 视角\n靠近对手 170 米按 E 单挑，靠近空投 26 米按 F 换车。车包开局最高 4 级，30、60、90 秒后上限分别为 6、8、10 级。单挑和决赛中无法拾取。胜利后按 1 换对手的车，按 2 换高一级的车，满级换另一辆 10 级车。按 3 放弃换车。8 秒后自动选择第 2 项。\n连续出圈 5 秒淘汰，回圈重置计时。单挑和决赛均从当前位置继续驾驶，3 秒后公布终点。安全区缩至 "+s.zone.final+" 米时进入决赛，毒圈消失，终点在原圈外，最先冲线获胜。");
     button("继续比赛",pauseGame);
     const graphics=button("画质  ·  "+qualityNames[quality],()=>{cycleQuality();graphics.textContent="画质  ·  "+qualityNames[quality]});
     const tactics=document.createElement("details");
     tactics.innerHTML="<summary>对手战术</summary><p>山谷里的越野车敢挑战高出自己最多 3 级的赛车，城市和高速附近则是赛车敢越级挑战越野车。地形交界处，这种偏好会减弱。</p><p>猎手更喜欢挑战低级车，截击手会提前切入行驶路线。搜集者优先争抢高等级车包，领航员偏好公路，冲刺手会为最后一段保留氮气。</p><p>开局空投时，越野车优先落在山谷，赛车优先落在城市街道和高速沿线。对手在山谷里优先抢越野车，在城市和高速附近优先抢赛车。车型不合适时，也会就近换同级车。单挑获胜后，对手会根据冲线地点的地形和两辆车的等级，决定换走败者的车还是升级。选路时，越野车偏好山谷和土路，赛车优先走高速和公路。换车后会重新规划。</p><p>守圈手会从安全区内侧拦截回圈车辆。机会派会追击陷在泥地、乱石或水里的慢车。单挑和决赛中，遇到前方慢车时，对手会寻找空隙变线超车。</p>";
     card.append(tactics);
     const details=document.createElement("details");details.innerHTML="<summary>车辆等级表 · "+royaleModels.length+" 辆</summary>";for(let l=1;l<=10;l++)details.innerHTML+="<div>Lv."+l+"　"+royaleModels.filter((_,i)=>Wilds.tiers[i]===l).map(v=>(v.offroad?"[越野] ":"")+v.name).join(" / ")+"</div>";card.append(details)
   }
   const petsButton=button("",()=>{
     wildPets.open();
     $("#petsDialog").addEventListener("close",refreshPets,{once:true})
   });
   function refreshPets(){petsButton.textContent="车尾伙伴 · 宠物蛋　 /　"+wildPets.coins+" 枚逃杀币"}
   refreshPets();
   button("重新开局",()=>begin(false));button("返回主菜单",quit)
 }
 const rewardBar=$("#wildReward"),swapButton=$("#wildSwap"),upgradeButton=$("#wildUpgrade");
 let lastReward;
 function rewardUI(s){
   const r=s.reward,m=s.me;
   rewardBar.hidden=!r;
   if(!r)return;
   if(lastReward!==r){
     lastReward=r;
     swapButton.querySelector("b").textContent=rankedCar(r.model);
     upgradeButton.querySelector("span").textContent=m.level===10?"同级换车":"换车升级";
     upgradeButton.querySelector("b").textContent=rankedCar(r.upgrade);
   }
   const left=Math.max(0,r.end-s.time);
   rewardBar.querySelector(".winTitle span").textContent=Math.ceil(left)+" 秒后自动"+(m.level===10?"同级换车":"换车升级");
   rewardBar.querySelector(".winTime div").style.transform="scaleX("+left/(r.end-r.start)+")"
 }
 function claim(swap){
   if(!paused&&game?.claim(swap))rewardBar.hidden=true
 }
 swapButton.onclick=()=>claim(true);
 upgradeButton.onclick=()=>claim(false);
 $("#wildKeep").onclick=()=>claim("keep");
 function key(k,v){
   if(!game)return;
   if(game.opening){if(v&&k==="n")toggleMute();else if(v)AirDrop.key(game,k,quit);return}
   if(k==="escape"||k==="p"||game.roam&&k==="m"){if(v)pauseGame();return}
   if(v&&game.reward&&["1","2","3"].includes(k)){claim(k==="3"?"keep":k==="1");return}
   if(paused)return;
   if(game.track&&k==="r"&&v){game.restart();return}
   if(k==="f"){if(v)game.pick();return}
   if(k==="e"){if(v)game.challenge();return}
   if(k==="c"&&v){
     if(game.roam){cameraChange();$("#wildView").textContent=views[viewMode].name}
     else game.view=1-game.view;
     return
   }
   if(k==="n"){if(v)toggleMute();return}
   keys[k]=v
 }
 $("#wildPause").onclick=pauseGame;$("#wildView").onclick=()=>key("c",true);
 $("#wildFight").onclick=()=>key("e",true);$("#wildDrop").onclick=()=>key("f",true);
 function label(str,x,y,size,col="#fff",align="center"){
   g.textAlign=align;g.font="bold "+size+"px Arial,sans-serif";g.lineWidth=4;g.strokeStyle="#081427b0";g.strokeText(str,x,y);g.fillStyle=col;g.fillText(str,x,y)
 }
 let districtMap;
 function districtLayer(){
   if(districtMap)return districtMap;
   const c=document.createElement("canvas");c.width=c.height=320;
   const ctx=c.getContext("2d");
   for(let j=0;j<320;j++)for(let i=0;i<320;i++){
     ctx.fillStyle=Wilds.district((i-159.5)*Wilds.limit/160,(j-159.5)*Wilds.limit/160).color+"38";
     ctx.fillRect(i,j,1,1)
   }
   return districtMap=c
 }
 function radar(s,m,goal){
   const r=Math.min(86,Math.max(44,Math.min(W,H)*.127)),x=W-r-15,y=r+13+hudTop*(touch?.35:0),scale=r/(goal?Math.max(480,range(m,goal)*1.09):760);
   g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle="#081926ce";g.fill();g.lineWidth=1.7;g.strokeStyle="#efffff88";g.stroke();g.clip();
   g.rotate(m.a);g.scale(-scale,-scale);g.translate(-m.x,-m.z);
   function dot(b,color,size){g.beginPath();g.arc(b.x,b.z,size/scale,0,Math.PI*2);g.fillStyle=color;g.fill()}
   if(s.track)s.track.radar(g,scale);else{
   if(!s.roam){
     g.drawImage(districtLayer(),-Wilds.limit,-Wilds.limit,2*Wilds.limit,2*Wilds.limit);
     g.fillStyle="#accded9c";
     for(const b of Wilds.blocks)
       if(Math.abs(b.x-m.x)<r/scale+32&&Math.abs(b.z-m.z)<r/scale+32)
         g.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2)
   }
   for(const lake of Wilds.lakes){
     if(range(m,lake)>r/scale+120)continue;
     g.beginPath();
     for(let j=0;j<40;j++){
       const a=j*Math.PI/20,d=Wilds.shore(a,lake);
       g.lineTo(lake.x+Math.cos(a)*lake.rx*d,lake.z+Math.sin(a)*lake.rz*d)
     }
     g.closePath();g.fillStyle="#299bc3";g.fill();g.strokeStyle="#85e6f7";g.lineWidth=.8/scale;g.stroke()
   }
   g.strokeStyle="#73959a";g.lineWidth=2/scale;g.beginPath();
   for(let i=-6;i<=6;i++)for(let j=0;j<2;j++)for(let a=-Wilds.limit;a<=Wilds.limit;a+=40){
     if(s.roam&&(Math.abs(i)>5||a< -3200||a>3200))continue;
     const b=s.roam?Wilds.avenue(a,i,j):560*i+Wilds.bend(a);g[a===(s.roam?-3200:-Wilds.limit)?"moveTo":"lineTo"](j?a:b,j?b:a)
   }g.stroke();
   if(!s.roam){
     Wilds.traceExpress(g);
     g.lineWidth=3/scale;g.strokeStyle="#ffcb5b";g.stroke()
   }
   if(s.roam&&m.z-r/scale< -3150){
     g.beginPath();for(const p of Wilds.pass.points)g.lineTo(p.x,p.z);
     g.strokeStyle="#ffbf5e";g.lineWidth=2.4/scale;g.stroke()
   }
   if(s.phase==="hunt"&&!s.roam){
   const z=s.zone;
   g.beginPath();g.rect(m.x-r/scale,m.z-r/scale,2*r/scale,2*r/scale);
   g.moveTo(z.x+z.radius,z.z);g.arc(z.x,z.z,z.radius,0,Math.PI*2);
   g.fillStyle="#ed33686b";g.fill("evenodd");
   g.beginPath();g.arc(z.x,z.z,z.radius,0,Math.PI*2);g.strokeStyle="#ff7392";g.lineWidth=2/scale;g.stroke();
   if(m.outside>0){
     g.beginPath();g.moveTo(m.x,m.z);g.lineTo(z.x,z.z);g.strokeStyle="#74ffcb";g.stroke()
   }
   }
   const hazard=Wilds.danger;
   if(range(m,hazard)<r/scale+250){
     g.fillStyle="#ff5d2f99";g.fillRect(hazard.x-60,hazard.z-hazard.halfLength,120,2*hazard.halfLength)
   }
   }
   if(goal){
     g.strokeStyle="#ffda5d";g.lineWidth=1.8/scale;g.beginPath();g.moveTo(m.x,m.z);g.lineTo(goal.x,goal.z);g.stroke();dot(goal,"#ffcf33",5)
   }else if(!m.duel&&!s.goal)for(const b of s.boxes)if(!b.used&&b.level!==4&&range(b,m)<820)dot(b,"#45ffda",2.6);
   for(const c of s.cars)if(c!==m&&c.alive&&!c.rank&&(!m.duel||c.duel===m.duel))dot(c,c.duel&&c.duel!==m.duel?"#889aab":"#ff7948",3.4);
   g.restore();
   if(!s.roam&&!s.track){
     const d=Wilds.district(m.x,m.z);
     const name=d.name+(Wilds.express(m.x,m.z)?" · 主线":"");
     g.save();g.fillStyle="#081421c9";g.fillRect(x-43,y+r+2,86,22);
     label(name,x,y+r+13,touch?13:15,d.color);g.restore()
   }
   g.fillStyle="#fff";g.beginPath();g.moveTo(x,y-8);g.lineTo(x+6,y+6);g.lineTo(x,y+3);g.lineTo(x-6,y+6);g.fill()
 }
 const reducedTitles=matchMedia("(prefers-reduced-motion: reduce)");
 function bannerY(){return H*(W<560&&H>W?.26:.195)}
 let lastStart,lastBeat;
 function launchAudio(s,goal){
   const cue=s.launch;
   if(!cue)return;
   const beat=goal?4:4-Math.ceil(cue.go-s.time-1e-8);
   if(lastStart===cue&&lastBeat===beat)return;
   lastStart=cue;lastBeat=beat;
   sound?.gridCue?.(beat,!!s.goal)
 }
 function revealBanner(s){
   const cue=s.launch,seconds=Math.ceil(cue.go-s.time-1e-8);
   const final=!!s.goal,age=s.time-cue.at;
   const accent=final?"#ffca32":"#bb60ff",light=final?"#fff09b":"#efceff";
   const size=Math.min(108,W*.20,H*.135);
   const zoom=reducedTitles.matches?1:1+.25*Math.pow(Math.max(0,1-age/.28),3);
   g.save();g.translate(W/2,bannerY());
   g.save();
   g.globalAlpha*=clamp((2.65-age)/.5,0,1);
   g.scale(size*zoom,size*zoom);
   for(const side of [-1,1]){
     g.save();g.scale(side,1);
     const streak=g.createLinearGradient(1.14,0,2.35,0);
     streak.addColorStop(0,accent);streak.addColorStop(1,"transparent");
     g.fillStyle=streak;g.fillRect(1.14,-.025,1.21,.05);
     g.fillRect(1.25,.07,.76,.016);g.restore()
   }
   g.transform(1,0,-.12,1,0,0);
   g.font='900 1px "Microsoft YaHei",system-ui,sans-serif';
   g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
   const title=final?"决赛":"单挑";
   const paint=g.createLinearGradient(0,-.5,0,.5);
   paint.addColorStop(0,light);paint.addColorStop(.5,accent);
   paint.addColorStop(1,final?"#ff9e0c":"#9436ff");
   g.shadowColor="#050319";g.shadowBlur=size*.14;g.shadowOffsetY=size*.045;
   g.strokeStyle="#0a0924";g.lineWidth=.08;g.strokeText(title,0,0);
   g.shadowColor="transparent";g.fillStyle=paint;g.fillText(title,0,0);
   g.restore();
   const note=final?"毒圈已消失":cue.incoming?"收到挑战":"发起挑战";
   const scale=Math.min(1,(W-16)/294,H/440);
   g.translate(0,size*.65+17*scale);g.scale(scale,scale);
   g.fillStyle="#071724e8";g.fillRect(-147,-16,294,32);
   label(note+"  ·  "+seconds+" 秒后公布终点",0,0,16,light);
   g.restore()
 }
 let lastChange;
 function changeTitle(change,age,compact){
   if(change!==lastChange){
     lastChange=change;
     sound?.gridCue?.(0,false)
   }
   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
   const k=reduced?1:1-Math.pow(1-Math.min(1,age/.32),3);
   const tint=Wilds.tiers[change.to]===10?"#ffcf57":"#60ffe1";
   g.save();
   const w=Math.min(318,W*.79),y=W<560?H*.25:compact?59:66;
   g.translate(W/2+(1-k)*46,y);g.globalAlpha=k*Math.min(1,(1.6-age)/.35);
   g.fillStyle="#07162be8";g.fillRect(-w/2,-17,w,34);
   g.fillStyle=tint;g.fillRect(-w/2,-17,5,34);g.fillRect(-w/2,16,w*(1-age/1.6),2);
   g.font="italic 900 16px Arial";g.textAlign="center";
   g.fillText(rankedCar(change.to),0,0,w-22);
   g.restore()
 }
 function draw(){
   const s=game,m=s.me,d=m.duel,goal=s.visibleGoal(m),box=s.box(),enemy=s.rival();
   const other=d&&(d.a===m?d.b:d.a);
   const racing=!!(d||s.goal),staging=racing&&!goal;
   g.save();g.clearRect(0,0,W,H);g.textBaseline="middle";
   if(paused){g.restore();return}
   const compact=W<630||H<450;
   const stage=s.goal?"决赛圈":d?"单挑":"自由探索";
   counter.textContent=stage+"  /  "+s.alive+" 辆";
   $("#wildCar").textContent=rankedCar(m.model);
   if(!touch&&s.time>2)nav.classList.add("driving");
   $("#wildSpeed").textContent=Math.round(Math.abs(m.v)*3.6)+" km/h  ·  "+(m.lift>.25?"腾空 "+m.lift.toFixed(1)+" m":"氮气 "+Math.round(m.boost*100)+"%");
   if(s.roam){
     action.hidden=rewardBar.hidden=true;
     counter.textContent=s.progress;
     $("#wildCar").textContent=s.vehicleName;
     radar(s,m,s.destination);wildTitles.drawTop();
     g.restore();return
   }
   rewardUI(s);action.hidden=racing||!!s.reward;const pickup=$("#wildDrop"),fight=$("#wildFight");
   pickup.disabled=!box;fight.disabled=!enemy;
   pickup.textContent=box?"F  换车 Lv."+box.level:"F  车包";
   fight.textContent="E  单挑";
   function carTag(b,x,y,active){
     const color=b.level>=8?"#ff65bb":b.level>=5?"#c49aff":"#50ffdd";
     const name=(Wilds.isOffroad(b.model)?"越野 · ":"赛车 · ")+royaleModels[b.model].name;
     g.save();g.translate(x,y);g.font="italic 900 14px Arial";
     const w=Math.min(W*.68,Math.max(142,g.measureText(name).width+74));
     g.fillStyle="#0b1026eb";g.fillRect(-w/2,-16,w,32);
     g.fillStyle=color;g.fillRect(-w/2,-16,43,32);g.fillRect(-w/2,15,w,2);
     g.textAlign="center";g.fillStyle="#10132a";g.font="italic 900 22px Arial";
     g.fillText(String(b.level).padStart(2,"0"),-w/2+21,0);
     g.font="italic 900 14px Arial";g.fillStyle="#fff";g.fillText(name,21,0,w-55);
     if(active){
       g.fillStyle=color;g.fillRect(-52,17,104,21);g.fillStyle="#12162c";g.font="bold 13px Arial";
       g.fillText(touch?"下方换车":"F  /  换车",0,27)
     }
     g.restore()
   }
   if(!staging&&!s.reward&&m.alive&&!m.rank)wildTitles.drawTop();
   const tags=[];
   if(!staging){
     const nearby=s.cars.filter(c=>c!==m&&c.alive&&!c.rank&&(!d||c===other)&&range(m,c)<260);
     nearby.sort((a,b)=>range(m,a)-range(m,b));
     let shown=0;
     for(const b of goal?nearby:nearby.concat(s.boxes)){
       const ai=b.id!==undefined;
       if(ai?shown>=(compact?4:8):b===box||b.used||range(m,b)>260)continue;
       const p=s.project(b,ai?3.1:6.9);
       if(p.z>1||p.z<0||Math.abs(p.y)>.7)continue;
       const x=(1+p.x)*W/2,y=(1-p.y)*H/2;
       const text=ai?rankedCar(b.model):"空投  Lv."+b.level+(Wilds.isOffroad(b.model)?" 越野":" 赛车");
       const large=!ai&&range(m,b)<90;
       g.font="bold 13px Arial,sans-serif";
       const width=(large?g.measureText(royaleModels[b.model].name).width+124:g.measureText(text).width+10)/2;
       if(y<50||x<width||x>W-width||tags.some(t=>Math.abs(t.x-x)<t.width+width&&Math.abs(t.y-y)<(large||t.large?35:19)))continue;
       tags.push({x,y,width,large});
       if(ai)shown++;
       if(large)carTag(b,x,y,false);else label(text,x,y,13,ai?"#ffac6f":"#60ffe1")
     }
   }
   radar(s,m,goal);
   const z=s.zone,gap=s.goal?Infinity:z.radius-range(m,z),danger=!s.goal&&m.outside>0;
   const top=W<560?137:60;
   const radius=Math.ceil(z.radius);
   const status=s.time<z.delay?Math.ceil(z.delay-s.time)+" 秒后缩圈":"缩圈中";
   const bottom=(s.track?26:46)+2*Math.min(86,Math.max(44,Math.min(W,H)*.127))+hudTop*(touch?.35:0);
   if(!s.goal)label(status+" · "+radius+" m",W-12,bottom,12,"#ffe1e9","right");
   if(!m.rank&&(danger||gap<(racing?65:270))){
     const y=staging?bannerY()+Math.min(108,W*.20,H*.135)*.65+58:W<560?H*.34:60;
     const tint=danger?"#ff5278":"#ffcf73";
     if(danger){
       g.strokeStyle=tint;g.lineWidth=8;g.strokeRect(0,0,W,H);
     }
     g.fillStyle="#101826e8";g.fillRect(W/2-106,y-17,212,34);
     g.save();g.translate(W/2-85,y);g.rotate(m.a-direction(m,z));
     g.fillStyle=tint;g.beginPath();g.moveTo(0,-11);g.lineTo(8,8);g.lineTo(0,4);g.lineTo(-8,8);g.fill();g.restore();
     label(danger?"回圈 "+Math.ceil(-gap)+" m  ·  "+(Math.ceil((z.grace-m.outside)*10)/10).toFixed(1)+" 秒淘汰":"距毒圈 "+Math.ceil(gap)+" m  ·  向内行驶",W/2+11,y,14,tint);
   }
   if(goal&&!staging&&gap>=65){
     const err=direction(m,goal)-m.a;
     g.save();g.translate(W*.5,top);g.rotate(-err);g.fillStyle="#ffdc49";g.beginPath();g.moveTo(0,-15);g.lineTo(11,11);g.lineTo(0,5);g.lineTo(-11,11);g.fill();g.restore();
     label("终点 "+Math.round(range(m,goal))+" m",W/2,top+29,16,"#ffdf76");
     const diff=other?Math.round(range(other,goal)-range(m,goal)):0;
     label(other?rankedCar(other.model)+"  ·  "+(diff>=0?"领先 ":"落后 ")+Math.abs(diff)+" m":"已冲线 "+s.finishers.length+" / "+s.alive,W/2,top+51,13);

   }
   if(racing)launchAudio(s,goal);
   if(staging)revealBanner(s);
   if(s.change&&s.time-s.change.at<1.6&&!box&&!racing&&!s.reward&&gap>=270)changeTitle(s.change,s.time-s.change.at,compact);
   else if(s.titleState?.until>s.time&&!box&&!racing&&!s.reward&&gap>=270)label(s.titleState.note,W/2,W<560?H*.25:56,compact?13:16,"#ffdb82");
   else if(!staging&&!box&&gap>=270&&s.time<s.until&&(!compact||!goal))label(s.notice,W/2,W<560?H*.25:goal?H*.23:56,compact?13:17);
   if(!staging&&s.feedUntil>s.time&&!compact){
     const f=s.feed;
     const message=f.out!==undefined?rankedCar(f.out)+" 在毒圈外被淘汰":rankedCar(f.winner)+" 淘汰了 "+rankedCar(f.loser);
     label(message,18,159,13,"#ffcd99","left")
   }
   if(box&&gap>=270)carTag(box,W/2,W<560?Math.max(165,H*.245):Math.max(62,H*.072),true);
   g.restore()
 }
 function frame(delta){
   if(document.hidden)return;
   if(game.opening){
     const before=game.opening.time;
     AirDrop.advance(game,Math.min(delta,.1));
     if(game.opening){
       const snap=AirDrop.canopyStart+AirDrop.canopyDuration*.64;
       sound?.flightSound(game.opening,before<snap&&game.opening.time>=snap);
       world({wild:game});raceLoading.ready("wild");
       g.clearRect(0,0,W,H);
       if(!game.opening.selecting){
         const o=game.opening,m=AirDrop.flight(game).me;
         g.save();g.textBaseline="middle";
         const y=H*.12;
         g.fillStyle="#061525de";g.fillRect(W/2-123,y-20,246,40);
         label((o.time<1.2?"空投出舱":o.time<6.4?"开伞滑翔":"准备着陆")+"   /   高度 "+Math.ceil(m.lift)+" m",W/2,y,16,"#adffe5");
         g.fillStyle="#63ffbe";g.fillRect(W/2-123,y+18,246*o.time/o.end,3);g.restore()
       }
       return
     }
     clear();lastPanel="";panels();delta=0;
     sound?.touchdown(game.me.impact)
   }
   if(!paused){
     const lastLanding=game.me.landed,previousWins=game.wins,previousRank=game.me.rank;
     const tick=game.track?dt:1/60;
     accum+=delta;while(accum>=tick){game.step(tick,keys);accum-=tick}

     const c=game.me;
     if(!game.roam&&c.landed>lastLanding&&c.impact>.14)sound?.touchdown(c.impact);
     if(!game.roam)wildTitles.update(game);
     if(c.rank===1)wildPets.award(game);
     if(c.rank&&game.phase==="final"){
       // After the player crosses, simulate the remaining finishers in race order.
       for(let i=0;i<600&&game.phase==="final";i++)game.step(1/60,{})
     }
     if(game.track)updateInstruments(car,selected,keys);
     else{
       car.v=Math.abs(c.v);car.slip=c.slip;car.off=!Wilds.runway(c.x,c.z)&&Wilds.road(c.x,c.z)>10;
       car.boostFx=c.lift?0:keys.shift&&c.boost>0?1:0
     }
     session.elapsed=game.time;
     panels();
     if(!game.roam&&!previousRank){
       const result=c.rank===1?"champion":game.defeat?"loss":game.wins>previousWins?"win":null;
       if(result){
         sound?.stopGrid?.();
         sound?.outcomeCue?.(result)
       }
     }
   }
   if(sound){try{sound.loadGrid?.();sound.update()}catch(err){console.warn(err);sound.silence();sound=null}}
   world({wild:game});draw();if(game.roam)raceLoading.ready('roam')
 }
 return {get active(){return !!game},get state(){return game},frame,key,pause:()=>{if(!paused)pauseGame()}}
})();