"use strict";
const royale=(()=>{
 let game=null,loading=false,lastPanel="",accum=0,manual=false;
 const root=$("#wild"),card=$("#wildCard"),hud=$("#wildHud"),action=$("#wildAction"),counter=$("#wildCount");
 const {range,direction}=Wilds;
 function clear(){
   keys={};heldPointers.clear();pressedKeys.clear();for(const b of drivingButtons.values())b.classList.remove("held")
 }
 function quit(){
   sound?.stopGrid?.();lastStart=null;game=null;manual=false;clear();root.hidden=true;document.body.classList.remove("inWild");g.clearRect(0,0,W,H);home();invalidateFrame()
 }
 function begin(){
   sound?.stopGrid?.();lastStart=null;clear();manual=false;lastPanel="";accum=0;game=Wilds.match();game.opening={time:0,end:11.6};nav.classList.remove("sprint","driving");car=fresh();bots=[];session=newEvent("open");inMenu=false;
   menu.hidden=true;controls.hidden=true;root.hidden=false;document.body.classList.add("inWild");
   for(const b of drivingButtons.values())b.hidden=false;
   game.notice="彩色光柱是空投，橙色标记是对手";game.until=5;
   panels()
 }
 function open(){
   if(loading||game)return;
   sound?.loadGrid?.();
   if(!world){$("#wildOpen").textContent="大逃杀需要 WebGL 支持";return}
   if(window.royaleModels){begin();return}
   const btn=$("#wildOpen");loading=true;btn.textContent="正在加载山地车队…";
   window.apexFleetParts=[];
   Promise.allSettled([0,1,2,3].map(i=>new Promise((resolve,reject)=>{
     const script=document.createElement("script");
     script.src="royale-data-"+i+".js?v=20";
     script.onload=()=>{script.remove();resolve()};
     script.onerror=()=>{script.remove();reject()};
     document.head.append(script)
   }))).then(results=>{
     loading=false;
     const cars=window.apexFleetParts.flat();delete window.apexFleetParts;
     if(results.some(r=>r.status!=="fulfilled")||cars.length!==Wilds.tiers.length){
       btn.textContent="车队加载失败 · 点此重试";return
     }
     window.royaleModels=cars;btn.textContent="山地大逃杀　 ·　15 车";
     if(inMenu&&!garage&&!$("#storyBook").open)begin()
   })
 }
 $("#wildOpen").onclick=open;
 function pauseGame(){if(!game||game.opening||["reward","over"].includes(game.phase))return;manual=!manual;panels()}
 function panels(){
   const s=game,me=s.me,mode=manual?"pause":s.phase;
   if(mode===lastPanel)return;lastPanel=mode;
   const stop=["reward","over","pause"].includes(mode);paused=stop;
   nav.hidden=hud.hidden=stop||!!s.opening;card.hidden=!stop;
   if(!stop){card.replaceChildren();return}
   sound?.stopGrid?.();clear();card.replaceChildren();
   function line(tag,str){const el=document.createElement(tag);el.textContent=str;card.append(el);return el}
   function button(text,fn){const b=line("button",text);b.onclick=fn;return b}
   line("small","APEX    /    山地大逃杀     •     "+s.wins+" 胜");
   if(mode==="reward"){
     line("h2","单挑获胜");line("p",s.alive===5?"选择车辆后开启五强决赛":"还剩 "+s.alive+" 辆车 · 选择本次奖励");
     button("1　换取  Lv."+s.prize+"  "+royaleModels[s.prizeModel].name,()=>claim(true));
     button(me.level===10?"2　保留满级座驾":"2　升级至  Lv."+(me.level+1)+"  "+royaleModels[me.model].name,()=>claim(false));return
   }
   if(mode==="over"){
     line("h2",me.rank===1?"冠军  /  01":"第 "+me.rank+" 名  /  15");
     if(me.rank===1)line("p","冠军奖励　＋1 枚逃杀币"+(wildPets.temporary?"（仅本次有效）":""));
     line("p",s.defeat?"单挑败给了 "+s.defeat+"，本局结束":"五强决赛 · 冲线顺序");
     if(!s.defeat)for(const b of s.finishers)line("div",b.rank+"　"+b.name+"　·　"+royaleModels[b.model].name).classList.toggle("self",b===me);
   }else{
     line("h2","已暂停");
     line("p","WASD 驾驶 · Shift 氮气 · 空格漂移 · C 视角\n靠近对手 170 米按 E 单挑，靠近空投 26 米按 F 换车。单挑和决赛中无法拾取。\n最先进入金色终点圈的车获胜。");
     button("继续比赛",pauseGame);
     const graphics=button("画质  ·  "+qualityNames[quality],()=>{cycleQuality();graphics.textContent="画质  ·  "+qualityNames[quality]});
     const details=document.createElement("details");details.innerHTML="<summary>车辆等级表 · "+royaleModels.length+" 辆</summary>";for(let l=1;l<=10;l++)details.innerHTML+="<div>Lv."+l+"　"+royaleModels.filter((_,i)=>Wilds.tiers[i]===l).map(v=>v.name).join(" / ")+"</div>";card.append(details)
   }
   const petsButton=button("",()=>{
     wildPets.open();
     $("#petsDialog").addEventListener("close",refreshPets,{once:true})
   });
   function refreshPets(){petsButton.textContent="车尾伙伴 · 宠物蛋　 /　"+wildPets.coins+" 枚逃杀币"}
   refreshPets();
   button("重新开局",begin);button("返回主菜单",quit)
 }
 function claim(swap){game.claim(swap);clear();panels()}
 function key(k,v){
   if(!game)return;
   if(game.opening){if(v&&k==="n")toggleMute();return}
   if(k==="escape"||k==="p"){if(v)pauseGame();return}
   if(game.phase==="reward"){if(v&&["1","2"].includes(k))claim(k==="1");return}
   if(paused)return;
   if(k==="f"){if(v)game.pick();return}
   if(k==="e"){if(v)game.challenge();return}
   if(k==="c"){if(v)game.view=1-game.view;return}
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
   g.strokeStyle="#73959a";g.lineWidth=2/scale;g.beginPath();
   for(let i=-6;i<=6;i++)for(let j=0;j<2;j++)for(let a=-3400;a<=3400;a+=80){
     const b=560*i+Wilds.bend(a);g[a===-3400?"moveTo":"lineTo"](j?a:b,j?b:a)
   }g.stroke();
   function dot(b,color,size){g.beginPath();g.arc(b.x,b.z,size/scale,0,Math.PI*2);g.fillStyle=color;g.fill()}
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
     label(final?"FINAL FIVE    /    05":"HEAD TO HEAD    /    1 VS 1",-slide,-49,13,accent);
     label(final?"五强决赛":other.name+(cue.incoming?" 向你发起单挑":"  ·  单挑"),slide,-15,34);
     const metres=Math.round(range(s.me,goal));
     const detail=final?"五车同距起跑　 ·　"+metres+" 米": other.style+"  ·  Lv."+other.level+"　"+royaleModels[other.model].name+"　·　"+metres+" 米";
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
   action.hidden=!!goal;const pickup=$("#wildDrop"),fight=$("#wildFight");
   pickup.disabled=!box;fight.disabled=!enemy;
   pickup.textContent=box?"F  换车 Lv."+box.level:"F  空投";
   fight.textContent=enemy?"E  单挑 Lv."+enemy.level:"E  单挑";
   const tags=[];
   for(const b of [...s.cars,...(goal?[]:s.boxes)]){
     const ai=b.id!==undefined;
     if(staging||b===m||b.used||ai&&(!b.alive||b.rank||d&&b!==other)||range(m,b)>260)continue;
     const p=s.project(b,ai?3.1:5);if(p.z>1||p.z<0||Math.abs(p.x)>.92||Math.abs(p.y)>.7)continue;
     const x=(1+p.x)*W/2;
     let y=(1-p.y)*H/2;
     while(tags.some(t=>Math.abs(t.x-x)<82&&Math.abs(t.y-y)<19))y-=19;
     if(y<50)continue;
     tags.push({x,y});
     label((ai?b.name:"空投")+"  Lv."+b.level,x,y,ai?"#ffac6f":"#60ffe1")
   }
   radar(s,m,goal);
   const top=W<560?137:32;
   if(goal&&!staging){
     const err=direction(m,goal)-m.a;
     g.save();g.translate(W*.5,top);g.rotate(-err);g.fillStyle="#ffdc49";g.beginPath();g.moveTo(0,-15);g.lineTo(11,11);g.lineTo(0,5);g.lineTo(-11,11);g.fill();g.restore();
     label("终点 "+Math.round(range(m,goal))+" m",W/2,top+29,16,"#ffdf76");
     const diff=other?Math.round(range(other,goal)-range(m,goal)):0;
     label(other?other.name+"  ·  "+(diff>=0?"领先 ":"落后 ")+Math.abs(diff)+" m":"已冲线 "+s.finishers.length+" / 5",W/2,top+51,13);

   }
   if(staging)startBanner(s,goal,other);
   if(s.time<s.until&&(!compact||!goal))label(s.notice,W/2,W<560?H*.25:compact?26:goal?H*.23:45,compact?13:17);
   if(!staging&&s.feedUntil>s.time&&!compact)label(s.feed,18,159,13,"#ffcd99","left");
   if(box)label("Lv."+box.level+"  "+royaleModels[box.model].name,W/2,H*.47,16,"#70ffda");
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
     title("15 辆车    /    5 强决赛    /    1 位冠军",W/2,y,21,"#fff",850,"center");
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
       world({wild:game});openingTitles(shot);return
     }
     game.opening=null;clear();lastPanel="";panels();delta=0
   }
   if(!paused){
     accum+=delta;while(accum>=1/60){game.step(1/60,keys);accum-=1/60}
     const c=game.me;
     if(c.rank===1)wildPets.award(game);
     if(c.rank&&game.phase==="final"){
       // After the player crosses, simulate the remaining finishers in race order.
       for(let i=0;i<600&&game.phase==="final";i++)game.step(1/60,{})
     }
     car.v=Math.abs(c.v);car.slip=c.slip;car.off=Wilds.road(c.x,c.z)>10;car.boostFx=!c.lift&&keys.shift&&c.boost>0?1:0;session.elapsed=game.time;
     panels()
   }
   if(sound){try{sound.loadGrid?.();sound.update()}catch(err){console.warn(err);sound.silence();sound=null}}
   world({wild:game});draw()
 }
 return {get active(){return !!game},get state(){return game},frame,key,pause:()=>{if(!paused)pauseGame()}}
})();