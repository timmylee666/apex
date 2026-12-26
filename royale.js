"use strict";
const royale=(()=>{
 let game=null,loading=false,lastPanel="",accum=0,manual=false;
 const root=$("#wild"),card=$("#wildCard"),hud=$("#wildHud"),action=$("#wildAction"),counter=$("#wildCount");
 const {range,direction}=Wilds;
 function rankedCar(model){
   return "Lv."+Wilds.tiers[model]+"  "+royaleModels[model].name
 }
 function clear(){
   keys={};heldPointers.clear();pressedKeys.clear();for(const b of drivingButtons.values())b.classList.remove("held")
 }
 function quit(){
   sound?.stopGrid?.();lastStart=null;game=null;manual=false;clear();root.hidden=true;document.body.classList.remove("inWild");g.clearRect(0,0,W,H);home();invalidateFrame()
 }
 function begin(roam=false){
   sound?.stopGrid?.();lastStart=null;clear();manual=false;lastPanel="";accum=0;game=Wilds.match(Math.random,roam);
   root.classList.toggle("roam",roam);
   $("#wildPause").textContent=roam?"暂停试跑":"暂停";
   $("#wildView").textContent=roam?views[viewMode].name:"视角";
   if(!roam)game.opening={time:0,end:11.6};
   nav.classList.remove("sprint","driving");car=fresh();bots=[];session=newEvent("open");inMenu=false;
   if(roam)Workshop.attach(game);
   menu.hidden=true;controls.hidden=true;root.hidden=false;document.body.classList.add("inWild");
   for(const b of drivingButtons.values())b.hidden=false;
   game.notice=roam?"":"彩色烟雾标记车包，橙色标记是对手";game.until=roam?0:5;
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
   if(window.royaleModels?.length===100){begin(roam);return}
   const btn=$(entry),original=btn.innerHTML;loading=true;btn.textContent="正在加载山地车队…";
   try{
     window.apexFleetParts??=[];
     await Promise.all(Array.from({length:9},(_,i)=>loadCars("royale-data-"+i+".js?v=surface16")));
     const fleet=window.apexFleetParts.flat();
     if(fleet.length!==100||fleet.some(car=>!car?.pos))throw Error("Incomplete fleet");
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
     line("p","WASD 驾驶 · Shift 氮气 · 空格漂移 · C 视角\n靠近对手 170 米按 E 单挑，靠近空投 26 米按 F 换车。单挑和决赛中无法拾取。胜利后按 1 换对手的车，按 2 换高一级的车，满级换另一辆 10 级车。按 3 放弃换车。8 秒后自动选择第 2 项。\n连续出圈 5 秒淘汰，回圈重置计时。安全区半径缩至 1100 米，全员结束单挑进入决赛，最先冲线获胜。");
     button("继续比赛",pauseGame);
     const graphics=button("画质  ·  "+qualityNames[quality],()=>{cycleQuality();graphics.textContent="画质  ·  "+qualityNames[quality]});
     const tactics=document.createElement("details");
     tactics.innerHTML="<summary>对手战术</summary><p>猎手更喜欢挑战低级车，截击手会提前切入行驶路线。搜集者优先争抢高等级车包，领航员偏好公路，冲刺手会为最后一段保留氮气。</p>";
     card.append(tactics);
     const details=document.createElement("details");details.innerHTML="<summary>车辆等级表 · "+royaleModels.length+" 辆</summary>";for(let l=1;l<=10;l++)details.innerHTML+="<div>Lv."+l+"　"+royaleModels.filter((_,i)=>Wilds.tiers[i]===l).map(v=>v.name).join(" / ")+"</div>";card.append(details)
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
   if(game.opening){if(v&&k==="n")toggleMute();return}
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
 function radar(s,m,goal){
   const r=Math.min(86,Math.max(44,Math.min(W,H)*.127)),x=W-r-15,y=r+13+hudTop*(touch?.35:0),scale=r/(goal?Math.max(480,range(m,goal)*1.09):760);
   g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fillStyle="#081926ce";g.fill();g.lineWidth=1.7;g.strokeStyle="#efffff88";g.stroke();g.clip();
   g.rotate(m.a);g.scale(-scale,-scale);g.translate(-m.x,-m.z);
   function dot(b,color,size){g.beginPath();g.arc(b.x,b.z,size/scale,0,Math.PI*2);g.fillStyle=color;g.fill()}
   if(s.track)s.track.radar(g,scale);else{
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
   for(let i=-6;i<=6;i++)for(let j=0;j<2;j++)for(let a=-3400;a<=3400;a+=40){
     if(s.roam&&(Math.abs(i)>5||a< -3200||a>3200))continue;
     const b=s.roam?Wilds.avenue(a,i,j):560*i+Wilds.bend(a);g[a===(s.roam?-3200:-3400)?"moveTo":"lineTo"](j?a:b,j?b:a)
   }g.stroke();
   if(s.roam&&m.z-r/scale< -3150){
     g.beginPath();for(const p of Wilds.pass.points)g.lineTo(p.x,p.z);
     g.strokeStyle="#ffbf5e";g.lineWidth=2.4/scale;g.stroke()
   }
   if(!s.roam){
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
   }else for(const b of s.boxes)if(!b.used&&range(b,m)<820)dot(b,"#45ffda",2.6);
   for(const c of s.cars)if(c!==m&&c.alive&&!c.rank&&(!m.duel||c.duel===m.duel))dot(c,c.duel&&c.duel!==m.duel?"#889aab":"#ff7948",3.4);
   g.restore();g.fillStyle="#fff";g.beginPath();g.moveTo(x,y-8);g.lineTo(x+6,y+6);g.lineTo(x,y+3);g.lineTo(x-6,y+6);g.fill()
 }
 // Cue edges follow simulation time so pause/resume cannot skip or repeat a light.
 let lastStart=null,lastBeat=-1;
 const quiet=matchMedia("(prefers-reduced-motion: reduce)");
 function startBanner(s,goal,other){
   const cue=s.launch;
   if(!cue||!goal)return;
   const final=!!s.goal,t=cue.go-s.time,elapsed=s.time-cue.at;
   if(t<=-1.05)return;
   if(lastStart!==cue){lastStart=cue;lastBeat=-1}
   const beat=t>3?0:t>0?4-Math.ceil(t):4;
   if(lastBeat!==beat){
     lastBeat=beat;
     sound?.gridCue?.(beat,final)
   }
   const ease=x=>1-Math.pow(1-clamp(x,0,1),3);
   const accent=final?"#ffcf57":"#ff8744",go="#63ffbe";
   const short=H<470,narrow=W<560,reduced=quiet.matches;
   const cy=narrow?Math.max(175,H*.32):H*(short?.294:.272);
   const size=Math.min(1.16,Math.max(.73,H/690),W/440);
   g.save();
   g.translate(W/2,cy);
   if(!beat){
     const enter=ease(elapsed/.45),fade=ease((t-3)/.34);
     g.globalAlpha=enter*fade;
     const unit=Math.min(size,(W-26)/440);
     g.scale(unit,unit);
     const bg=g.createLinearGradient(-224,0,224,0);
     bg.addColorStop(0,"#071a2b00");bg.addColorStop(.16,"#071724dc");bg.addColorStop(.84,"#071724dc");bg.addColorStop(1,"#071a2b00");
     g.fillStyle=bg;g.fillRect(-224,-72,448,144);
     g.fillStyle=accent;
     const extent=184*(reduced?1:enter);
     g.fillRect(-extent,-72,extent*2,2);
     g.fillRect(-184,69,368*clamp((t-3)/(cue.go-cue.at-3),0,1),3);
     const slide=reduced?0:(1-enter)*90;
     label(final?"FINAL    /    "+s.alive:"HEAD TO HEAD    /    1 VS 1",-slide,-49,13,accent);
     label(final?"决赛圈":(cue.incoming?"收到单挑挑战":"发起单挑"),slide,-15,34);
     const metres=Math.round(range(s.me,goal));
     const detail=final?s.alive+" 辆车同距起跑　 ·　"+metres+" 米": rankedCar(other.model)+"　·　"+metres+" 米";
     label(detail,-slide,18,16,accent);
     label(final?"冲进金色终点圈，第一名夺冠":"抢先进入金色终点圈，败者淘汰",0,47,15);
   }else{
     const p=beat===4?-t:Math.ceil(t)-t;
     const burst=reduced?0:1-ease(p/.36);
     const fade=beat===4?clamp((1.05-p)/.48,0,1):1;
     g.globalAlpha=fade;g.scale(size,size);
     const ink=beat===4?go:accent;
     g.shadowColor="#061623aa";g.shadowBlur=14;
     g.fillStyle="#061422c9";g.beginPath();g.roundRect(-66,-61,132,25,13);g.fill();
     for(let j=0;j<3;j++){
       g.beginPath();g.arc((j-1)*39,-48,7,0,Math.PI*2);
       g.fillStyle=beat===4?go:j<beat?"#ff5136":"#394859";g.fill()
     }
     g.save();g.scale(1+burst*.42,1+burst*.42);
     label(beat===4?"出发！":4-beat,beat===4?8:0,7,beat===4?54:71,beat===4?go:"#fff");
     g.restore();
     if(beat<4){
         const turn=direction(s.me,goal)-s.me.a;
         const deg=Math.round(Math.atan2(Math.sin(turn),Math.cos(turn))*180/Math.PI);
         const hint=deg>0?"↖ 左转":"右转 ↗";
         label(hint+" "+Math.abs(deg)+"°  ·  "+(touch?"按住油门":deg>0?"W + A":"W + D"),0,62,18,"#ffdc65");
       }
     if(!reduced){
       g.strokeStyle=ink;g.lineWidth=3;g.globalAlpha*=1-ease(p/.63);
       for(const dir of [-1,1]){
         let x=dir*((beat===4?94:46)+p*95);
         g.beginPath();g.moveTo(x,-13);g.lineTo(x+dir*12,6);g.lineTo(x,25);g.stroke()
       }
     }
   }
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
   const s=game,m=s.me,d=m.duel,goal=d?.goal||s.goal,box=s.box(),enemy=s.rival();
   const other=d&&(d.a===m?d.b:d.a);
   const staging=goal&&s.launch&&s.time<s.launch.go+1.05;
   g.save();g.clearRect(0,0,W,H);g.textBaseline="middle";
   if(paused){g.restore();return}
   const compact=W<630||H<450;
   const stage=s.goal?"决赛圈":d?"单挑":"自由探索";
   counter.textContent=stage+"  /  "+s.alive+" 辆";
   $("#wildCar").textContent="Lv."+m.level+"   "+royaleModels[m.model].name;
   if(!touch&&s.time>2)nav.classList.add("driving");
   $("#wildSpeed").textContent=Math.round(Math.abs(m.v)*3.6)+" km/h  ·  "+(m.lift>.25?"腾空 "+m.lift.toFixed(1)+" m":"氮气 "+Math.round(m.boost*100)+"%");
   if(s.roam){
     action.hidden=rewardBar.hidden=true;
     counter.textContent=s.progress;
     $("#wildCar").textContent=s.vehicleName;
     radar(s,m,s.destination);wildTitles.drawTop();
     g.restore();return
   }
   rewardUI(s);action.hidden=!!goal||!!s.reward;const pickup=$("#wildDrop"),fight=$("#wildFight");
   pickup.disabled=!box;fight.disabled=!enemy;
   pickup.textContent=box?"F  换车 Lv."+box.level:"F  车包";
   fight.textContent="E  单挑";
   function carTag(b,x,y,active){
     const color=b.level>=8?"#ff65bb":b.level>=5?"#c49aff":"#50ffdd";
     const name=royaleModels[b.model].name;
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
       const text=ai?rankedCar(b.model):"空投  Lv."+b.level;
       const large=!ai&&range(m,b)<90;
       g.font="bold 13px Arial,sans-serif";
       const width=(large?g.measureText(royaleModels[b.model].name).width+85:g.measureText(text).width+10)/2;
       if(y<50||x<width||x>W-width||tags.some(t=>Math.abs(t.x-x)<t.width+width&&Math.abs(t.y-y)<(large||t.large?35:19)))continue;
       tags.push({x,y,width,large});
       if(ai)shown++;
       if(large)carTag(b,x,y,false);else label(text,x,y,13,ai?"#ffac6f":"#60ffe1")
     }
   }
   radar(s,m,goal);
   const z=s.zone,gap=z.radius-range(m,z),danger=m.outside>0;
   const top=W<560?137:60;
   const radius=Math.ceil(z.radius);
   const status=s.goal?"决赛安全区":s.time<z.delay?Math.ceil(z.delay-s.time)+" 秒后缩圈":"缩圈中";
   const bottom=26+2*Math.min(86,Math.max(44,Math.min(W,H)*.127))+hudTop*(touch?.35:0);
   label(status+" · "+radius+" m",W-12,bottom,12,"#ffe1e9","right");
   if(!m.rank&&(danger||gap<(goal?65:270))&&!staging){
     const y=W<560?H*.34:60;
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
   if(staging)startBanner(s,goal,other);
   if(s.change&&s.time-s.change.at<1.6&&!box&&!goal&&!s.reward&&gap>=270)changeTitle(s.change,s.time-s.change.at,compact);
   else if(s.titleState?.until>s.time&&!box&&!goal&&!s.reward&&gap>=270)label(s.titleState.note,W/2,W<560?H*.25:56,compact?13:16,"#ffdb82");
   else if(!box&&gap>=270&&s.time<s.until&&(!compact||!goal))label(s.notice,W/2,W<560?H*.25:goal?H*.23:56,compact?13:17);
   if(!staging&&s.feedUntil>s.time&&!compact){
     const f=s.feed;
     const message=f.out!==undefined?rankedCar(f.out)+" 在毒圈外被淘汰":rankedCar(f.winner)+" 淘汰了 "+rankedCar(f.loser);
     label(message,18,159,13,"#ffcd99","left")
   }
   if(box&&gap>=270)carTag(box,W/2,W<560?Math.max(165,H*.245):Math.max(62,H*.072),true);
   g.restore()
 }
 function openingTitles(shot){
   const t=shot.time;
   const ease=(a,b)=>{const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k)};
   const screen=1-ease(9.85,shot.end);
   const bar=Math.floor(H*(W<H?.065:.085)*screen);
   const unit=Math.min(W/720,H/455,1.55);
   const left=W*.067,bottom=H-bar-Math.max(22,H*.067);
   g.save();g.clearRect(0,0,W,H);
   const shade=g.createLinearGradient(0,H*.46,0,H-bar);
   shade.addColorStop(0,"rgba(5,13,25,0)");shade.addColorStop(1,"rgba(3,10,20,.78)");
   g.globalAlpha=screen;g.fillStyle=shade;g.fillRect(0,0,W,H);
   g.globalAlpha=1;g.fillStyle="#03070d";g.fillRect(0,0,W,bar);g.fillRect(0,H-bar,W,bar);
   function title(str,x,y,size,col,weight=750,align="left"){
     g.textAlign=align;g.textBaseline="alphabetic";g.fillStyle=col;
     g.font=weight+" "+Math.max(10,size*unit)+"px Arial,Microsoft YaHei,sans-serif";
     g.fillText(str,x,y)
   }
   const gold="#ffbe54";
   g.save();g.shadowColor="#071220ad";g.shadowBlur=9;
   if(t<4.1){
     const reveal=ease(.38,1.28);
     g.globalAlpha=reveal*(1-ease(3.25,4));g.translate(left,bottom);
     title("A P E X    /    M O U N T A I N    R O Y A L E",0,-92*unit,13,gold);
     g.fillStyle=gold;g.fillRect(0,-82*unit,284*unit*reveal,2.5*unit);
     g.beginPath();g.rect(-4,-79*unit,W,81*unit);g.clip();
     title("山地大逃杀",0,-14*unit+(1-reveal)*70*unit,54,"white",900)
   }else if(t<7.35){
     const k=ease(4.2,4.88);
     g.globalAlpha=k*(1-ease(6.65,7.25));
     const x=left-28*unit*(1-k);
     g.fillStyle=gold;g.fillRect(x,bottom-55*unit,4*unit,58*unit);
     title("01   /   起始座驾",x+15*unit,bottom-38*unit,14,gold);
     title(royaleModels[game.me.model].name,x+14*unit,bottom,31,"white",850)
   }else{
     g.globalAlpha=ease(7.55,8.12)*(1-ease(9.5,10.36));
     const y=bar+H*.12;
     title("50 辆车    /    出圈 5 秒淘汰    /    缩至 1100 米决赛",W/2,y,Math.min(21,W/25),"#fff",850,"center");
     g.fillStyle=gold;g.fillRect(W/2-42*unit,y+13*unit,84*unit,2)
   }
   g.restore();g.globalAlpha=screen;g.fillStyle=gold;g.fillRect(0,H-bar,W*t/shot.end,2);
   g.globalAlpha=Math.max(1-ease(0,.64),1-Math.abs(t-4.1)/.18,1-Math.abs(t-7.35)/.15);
   g.fillStyle="#03070d";g.fillRect(0,0,W,H);g.restore()
 }
 function frame(delta){
   if(document.hidden)return;
   if(game.opening){
     const shot=game.opening;
     shot.time+=Math.min(delta,.1);
     if(shot.time<shot.end){
       world({wild:game});openingTitles(shot);raceLoading.ready("wild");return
     }
     game.opening=null;clear();lastPanel="";panels();delta=0
   }
   if(!paused){
     const tick=game.track?dt:1/60;
     accum+=delta;while(accum>=tick){game.step(tick,keys);accum-=tick}

     const c=game.me;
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
     panels()
   }
   if(sound){try{sound.loadGrid?.();sound.update()}catch(err){console.warn(err);sound.silence();sound=null}}
   world({wild:game});draw();if(game.roam)raceLoading.ready('roam')
 }
 return {get active(){return !!game},get state(){return game},frame,key,pause:()=>{if(!paused)pauseGame()}}
})();