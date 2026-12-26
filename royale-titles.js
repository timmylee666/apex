"use strict";
const wildTitles=(()=>{
 const key="apex-royale-titles-v1";
 const ranks=[["新锐","#83efdb"],["精英","#87bdff"],["大师","#daa4ff"],["传奇","#ffcf70"]];
 const mountain=[
  ["rookie","山路新秀",0,"初次加入山地大逃杀","start",1],
  ["crate","寻宝车手",0,"累计领取 5 个车包","drops",5],
  ["hunter","空投猎人",1,"累计领取 30 个车包","drops",30],
  ["first","初露锋芒",0,"赢下 1 场单挑","duels",1],
  ["ace","弯道猎手",1,"累计赢下 10 场单挑","duels",10],
  ["streak","以一敌三",2,"单局赢下 3 场单挑","best",3],
  ["legend","单挑之王",3,"累计赢下 50 场单挑","duels",50],
  ["max","巅峰座驾",1,"驾驶过 10 级车","level",10],
  ["air","凌空飞车",1,"单次飞跃 30 米后落地","jump",30],
  ["soar","飞越山巅",2,"单次飞跃 80 米后落地","jump",80],
  ["final","破圈而出",1,"进入 1 次决赛","finals",1],
  ["veteran","决赛常客",2,"累计进入 10 次决赛","finals",10],
  ["gold","山地冠军",2,"夺得 1 次冠军","wins",1],
  ["crown","山脊之王",3,"累计夺得 5 次冠军","wins",5],
  ["dynasty","不朽车神",3,"累计夺得 20 次冠军","wins",20],
  ["solo","孤胆车神",3,"单局赢下 3 场单挑并夺冠","solo",1]
 ].map(([id,name,tier,goal,stat,target])=>({id,name,tier,goal,stat,target}));
 const normal=[
  ["road","赛道新人",0,"进入普通模式称号页即可佩戴","start",1],
  ["tour","兜风达人",0,"自由竞速累计跑完 3 圈","freeLaps",3],
  ["endurance","长途旅人",2,"自由竞速累计跑完 30 圈","freeLaps",30],
  ["timer","争分夺秒",0,"完成 1 次单圈计时","trials",1],
  ["record","突破极限",2,"单圈计时刷新已有纪录 3 次","records",3],
  ["grid","方格旗手",1,"三圈竞速夺冠 1 次","circuits",1],
  ["sweep","赛道霸主",3,"三圈竞速累计夺冠 10 次","circuits",10],
  ["sprint","弹射起步",1,"直线加速赛夺冠 1 次","sprints",1],
  ["survivor","笑到最后",2,"末位淘汰赛夺冠 1 次","knockouts",1],
  ["slide","弯道舞者",1,"限时漂移单局达到 500 分","driftBest",500],
  ["smoke","烟幕大师",2,"限时漂移单局达到 2000 分","driftBest",2000],
  ["triple","三冠车王",3,"在三圈竞速、直线加速和末位淘汰各夺冠一次","disciplines",3]
 ].map(([id,name,tier,goal,stat,target])=>({id,name,tier,goal,stat,target}));
 const all=normal.concat(mountain);
 let racing=true;
 const saved=read(key,{})||{},stats={start:1};
 for(const {stat} of all){
   const value=saved.stats?.[stat];
   if(stat!=="start")stats[stat]=Number.isSafeInteger(value)&&value>0?value:0
 }
 stats.wins=Math.max(stats.wins,wildPets.coins+wildPets.hatched);
 const unlocked=t=>stats[t.stat]>=t.target;
 let current=saved.current===null?null:all.find(t=>t.id===saved.current&&unlocked(t))||mountain[0];
 let temporary=false;
 const dialog=$("#titleDialog"),entry=$("#titleEntry");
 function refresh(){
   const name=current?.name||"未佩戴",color=ranks[current?.tier??0][1];
   entry.querySelector("span").textContent=name+"　›";
   entry.style.setProperty("--accent",color);
   for(const button of document.querySelectorAll(".raceTitles")){
     button.textContent="车手称号　·　"+name;button.style.color=color
   }
   const panel=$("#titlePanel");
   if(panel)panel.textContent="车手称号　·　"+name
 }
 function save(){
   const data={current:current?.id??null,stats};
   storeValue(key,data);
   try{temporary=localStorage.getItem(key)!==JSON.stringify(data)}catch{temporary=true}
 }
 function update(s){
   const state=s.titleState??={duels:0,drops:0,finals:0,wins:0,earned:[]};
   const finals=Number(!!s.goal),wins=Number(s.me.rank===1&&s.finishers[0]===s.me);
   const drops=s.collected||0,jump=Math.floor(s.bestJump||0);
   if(state.duels===s.wins&&state.drops===drops&&state.finals===finals&&state.wins===wins&&
      s.me.level<=stats.level&&jump<=stats.jump)return;
   const locked=all.filter(t=>!unlocked(t));
   stats.duels+=s.wins-state.duels;stats.drops+=drops-state.drops;
   stats.wins+=wins-state.wins;stats.finals+=finals-state.finals;
   stats.level=Math.max(stats.level,s.me.level);stats.jump=Math.max(stats.jump,jump);
   stats.best=Math.max(stats.best,s.wins);
   if(wins&&s.wins>=3)stats.solo=1;
   Object.assign(state,{duels:s.wins,drops,finals,wins});
   const earned=locked.filter(unlocked);
   if(earned.length){
     state.earned.push(...earned.map(t=>t.name));
     state.until=s.time+3;
     state.note="解锁称号 · "+earned.map(t=>t.name).join(" / ")
   }
   save()
 }
 // Only the live race calls this. Replay seeks and result redraws must not award progress.
 function recordRace(event,score=0,pb=false){
   const free=event.mode==="open";
   if(!free&&(!event.done||event.dnf||event.titleRecorded))return;
   if(!free)event.titleRecorded=true;
   const locked=normal.filter(t=>!unlocked(t));
   if(free)stats.freeLaps++;
   else if(event.mode==="trial"){stats.trials++;if(pb)stats.records++}
   else if(event.mode==="drift")stats.driftBest=Math.max(stats.driftBest,Math.floor(score));
   else if(event.place===1){
     const stat={circuit:"circuits",drag:"sprints",knockout:"knockouts"}[event.mode];
     if(!stat)return;
     stats[stat]++;
     stats.disciplines=[stats.circuits,stats.sprints,stats.knockouts].filter(Boolean).length
   }else return;
   const earned=locked.filter(unlocked).map(t=>t.name);
   if(earned.length){
     (event.earnedTitles??=[]).push(...earned);
     event.titleNote="解锁 · "+earned.join(" / ");
     event.titleUntil=event.elapsed+3
   }
   save()
 }
 function render(){
   const page=racing?normal:mountain;
   const count=page.filter(unlocked).length;
   const summary=racing?"自由竞速 "+stats.freeLaps+" 圈　·　计时 "+stats.trials+" 次　·　夺冠 "+(stats.circuits+stats.sprints+stats.knockouts)+" 次":
     "单挑获胜 "+stats.duels+"　·　进入决赛 "+stats.finals+"　·　冠军 "+stats.wins;
   dialog.innerHTML='<div class="titleTop"><div><small>APEX　/　'+(current?"已佩戴 · "+current.name:"未佩戴")+'</small><div class="titleHeading">车手称号 <em>'+count+' / '+page.length+'</em></div></div><button aria-label="关闭称号" id="titleClose">×</button></div>'+
    '<div class="titleTabs"><button aria-pressed="'+racing+'">普通模式</button><button aria-pressed="'+!racing+'">山地大逃杀</button></div>'+
    '<div class="titleStats">'+summary+'</div>'+
    '<div class="titleGrid"></div><footer>'+(temporary?"无法保存，仅本次有效":"两种模式共用佩戴称号　·　点击已佩戴称号可卸下")+'</footer>';
   dialog.querySelectorAll(".titleTabs button").forEach((b,i)=>b.onclick=()=>{
     racing=i===0;render();dialog.scrollTop=0;
     dialog.querySelectorAll(".titleTabs button")[i].focus({preventScroll:true})
   });
   dialog.querySelector("#titleClose").onclick=()=>dialog.close();
   const grid=dialog.querySelector(".titleGrid");
   for(const t of page){
     const active=t===current,got=unlocked(t),[rank,color]=ranks[t.tier];
     const b=document.createElement("button");
     if(t.tier===3&&got)b.className="legendTitle";
     b.dataset.title=t.id;b.style.setProperty("--accent",color);
     b.setAttribute("aria-pressed",String(active));b.disabled=!got;
     const progress=Math.min(t.target,stats[t.stat]);
     b.innerHTML='<small>'+rank+'</small><span>'+(active?"✓ 已佩戴":got?"佩戴":progress+" / "+t.target)+'</span>'+
       '<b>'+t.name+'</b><div>'+t.goal+'</div><i style="width:'+100*progress/t.target+'%"></i>';
     b.onclick=()=>{
       current=active?null:t;save();refresh();
       const offset=dialog.scrollTop;render();dialog.scrollTop=offset;
       dialog.querySelector('[data-title="'+t.id+'"]').focus({preventScroll:true})
     };
     grid.append(b)
   }
 }
 function open(ordinary=false){racing=ordinary===true;render();dialog.showModal();dialog.scrollTop=0}
 entry.onclick=()=>open(true);
 for(const button of document.querySelectorAll(".raceTitles"))button.onclick=()=>open(true);
 refresh();
 const reduced=matchMedia("(prefers-reduced-motion: reduce)");
 function drawTop(){
   if(!current)return;
   const size=Math.min(17,Math.max(12,Math.min(W/40,H/44)));
   const x=W/2,y=Math.max(0,hudTop-50)+size+6,width=W*.43;
   const legend=current.tier===3,animate=legend&&!reduced.matches;
   g.save();g.translate(Math.round(x),Math.round(y));
   g.font="900 "+size+"px system-ui,sans-serif";
   g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
   const half=g.measureText(current.name).width/2;
   const edge=half+size*(legend?1.18:.64),h=size*.83,cut=size*.42;
   const fit=Math.min(1,(width-2)/(2*edge));
   if(fit<.78||x-edge*fit<4||x+edge*fit>W-4){g.restore();return}
   g.scale(fit,1);
   g.beginPath();
   g.moveTo(-edge+cut,-h);g.lineTo(edge-cut,-h);
   g.lineTo(edge,-h+cut);g.lineTo(edge,h-cut);
   g.lineTo(edge-cut,h);g.lineTo(-edge+cut,h);
   g.lineTo(-edge,h-cut);g.lineTo(-edge,-h+cut);g.closePath();
   g.fillStyle="rgba(6,15,29,.76)";g.fill();
   g.strokeStyle="rgba(3,9,17,.7)";g.lineWidth=2.4;g.stroke();
   g.strokeStyle=ranks[current.tier][1];g.lineWidth=legend?1.4:1;g.stroke();
   g.lineWidth=size*.29;g.strokeStyle="rgba(4,11,23,.85)";
   g.strokeText(current.name,0,0);
   g.fillStyle=ranks[current.tier][1];
   const t=performance.now()*.001;
   if(animate){
     const glint=g.createLinearGradient(-half,0,half,0);
     const k=(t%2.6)/1.55*1.5-.25;
     glint.addColorStop(0,"#ffc44b");
     for(const offset of [-.22,0,.22]){
       const p=k+offset;
       if(p>0&&p<1)glint.addColorStop(p,offset?"#ffca54":"#fffdeb")
     }
     glint.addColorStop(1,"#ffdf7d");
     g.strokeStyle=glint;g.lineWidth=1.35;g.stroke();
     g.fillStyle=glint;g.shadowBlur=size*.36;g.shadowColor="#ffb82f"
   }
   g.fillText(current.name,0,0);
   if(legend){
     for(const side of [-1,1]){
       const glow=animate?.5+.5*Math.sin(t*4.2+side*1.57):.55;
       const r=size*(.21+.30*glow),cx=side*(half+size*.62),cy=-side*size*.13;
       g.globalAlpha=.56+.44*glow;g.fillStyle="#fff3a2";g.beginPath();
       for(let i=0;i<8;i++){
         const a=i*Math.PI/4,d=i%2?r*.26:r;
         g.lineTo(cx+.82*d*Math.cos(a),cy+d*Math.sin(a))
       }
       g.closePath();g.fill()
     }
   }
   g.restore()
 }
 return {open,update,recordRace,drawTop,get worn(){return current?.name},get color(){return ranks[current?.tier??0][1]}}
})();