"use strict";
// World coordinates in metres. Both the rendered surface and traction sample this field.
const Wilds=(()=>{
 const {sin,cos,abs,hypot,atan2,PI}=Math,limit=3200,cap=(n,l,h)=>Math.min(h,Math.max(l,n));
 const range=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const direction=(a,b)=>atan2(b.x-a.x,b.z-a.z);
 const bend=x=>78*sin(x/310)+32*sin(x/167);
 const road=(x,z)=>Math.min(abs(x-bend(z)-560*Math.round((x-bend(z))/560)),abs(z-bend(x)-560*Math.round((z-bend(x))/560)));
 // Broad passes and terraces share one continuous surface with the tyres.
 function smooth(t){t=cap(t,0,1);return t*t*(3-2*t)}
 // Rounded crests across both highway networks, tapering into the verge.
 function ramp(u,v){
   const d=abs(u-300-600*Math.round((u-300)/600));
   if(d>46)return 0;
   const t=v-bend(u),side=abs(t-560*Math.round(t/560));
   if(side>=82)return 0;
   return 7.6*smooth(1-d/46)*smooth((82-side)/59)
 }
 function height(x,z){
   const hills=sin(x*.0048)*cos(z*.0052)+.52*sin((x+z)*.008)+.16*cos((x-z)*.014);
   const highland=smooth(hypot(x,z)/2300);
   const ravine=abs(x-360-205*sin(z*.0031)-74*sin(z*.006));
   const valley=-49*(1-smooth((ravine-44)/226));
   const mesa=68*smooth((z-250+95*sin(x*.005))/415)*(1-smooth((z-1050+140*cos(x*.004))/375));
   const spine=abs(x+790+260*sin(z*.0028));
   const ridge=(82+28*cos(z*.007))*(1-smooth(spine/525));
   const folds=9*sin(x*.013+sin(z*.009))*cos(z*.0095);
   return Math.max(ramp(z,x),ramp(x,z))+(16+28*highland)*hills+valley+mesa+ridge+folds+1.25*sin(x*.025)*cos(z*.022);
 }
 const tiers=[1,2,3,4,5,6,7,8,9,10,7,9,8,9,6,4,10,10,4,9];
 const names=["你","阿澈","星野","灰狼","洛川","风铃","老秦","小满","山雀","森","北辰","柚子","怀特","阿青","小河","凌云","阿夏","疾风","乔伊","夜鹰","夏洛","流星","阿泽","七月","海盐","赤狐","雷鸣"];
 function match(random=Math.random){
   const rand=n=>n*random(),point=(c,r,a)=>({x:c.x+sin(a)*r,z:c.z+cos(a)*r});
   const center={x:0,z:0},cars=[],boxes=[],duels=[],finishers=[];
   const s={cars,boxes,duels,finishers,phase:"hunt",time:0,alive:15,wins:0,notice:"",until:0,ready:0,view:0};
   function tell(text,t=3){s.notice=text;s.until=s.time+t}
   function equip(c,level,model=c.model){c.level=cap(level,1,10);c.model=model}
   const pick=list=>list[Math.floor(rand(list.length))];
   const models=Array.from({length:11},(_,n)=>tiers.flatMap((l,i)=>l===n?[i]:[]));
   const roadPoint=(u,lane,swap,offset=0)=>{
     const v=bend(u)+560*lane+offset;
     return swap?{x:u,z:v}:{x:v,z:u}
   };
   const u=rand(1600)-800,lane=pick([-1,0,1]),swap=random()<.5,sign=pick([-1,1]);
   const ahead=(d,offset)=>roadPoint(u+sign*d,lane,swap,offset);
   const spawn=ahead(0),pool=names.slice(1);
   const hot=Array.from({length:3+Math.floor(rand(3))},(_,i)=>point(center,800+rand(1500),i*2.4+rand(1.6)));
   for(let i=0;i<15;i++){
     let p=spawn;
     if(i===1)p=ahead(85+rand(60),pick([-6,6]));
     if(i>1)for(let k=0;k<36;k++){
       p=random()<.4?point(pick(hot),100+rand(430),rand(2*PI)):point(center,300+rand(1880),rand(2*PI));
       if(range(p,spawn)>350&&cars.every(b=>range(b,p)>235))break
     }
     const style=pick(["猎手","搜集者","冲刺手"]);
     const level=1;
     cars.push({...p,id:i,name:i?pool.splice(Math.floor(rand(pool.length)),1)[0]:names[0],
       a:i===0?direction(spawn,ahead(45)):i===1?direction(p,ahead(240)):rand(2*PI),
       v:0,level,model:pick(models[level]),alive:true,duel:null,cd:i?8+rand(8):20,boost:1,
       style,skill:.84+rand(.145),search:(style==="搜集者"?395:style==="猎手"?165:250)+rand(75),
       launchSpeed:(style==="冲刺手"?5:10)+rand(9),steer:0,slip:0})
   }
   function ground(c){
     Object.assign(c,{lift:0,vy:0,airTime:0,airMetres:0,impact:0,landed:-10,pitch:0,bank:0})
   }
   cars.forEach(ground);
   const me=s.me=cars[0];
   function drop(p,level){
     boxes.push({...p,level,model:pick(models[level]),used:false})
   }
   drop(ahead(37+rand(42),rand(7)-3.5),2+Math.floor(rand(3)));
   const count=125+Math.floor(rand(35));
   for(let k=0;boxes.length<count&&k<800;k++){
     const clustered=random()<.23;
     const p=clustered?point(pick(hot),rand(460),rand(2*PI)):
       random()<.55?roadPoint(rand(5800)-2900,Math.floor(rand(11))-5,random()<.5,rand(20)-10):
       {x:rand(5800)-2900,z:rand(5800)-2900};
     if(range(p,spawn)<185||boxes.some(b=>range(p,b)<95))continue;
     drop(p,2+Math.floor(random()**(clustered?1.45:2.15)*9))
   }
   function nearest(c,items,filter,r){
     let best;
     for(const b of items)if(filter(b)){const d=range(c,b);if(d<r){r=d;best=b}}
     return best;
   }
   const free=b=>b.alive&&!b.duel&&!b.lift;
   const open=()=>s.phase==="hunt"&&s.alive-duels.length>5;
   s.rival=()=>open()&&free(me)&&nearest(me,cars,b=>b!==me&&free(b),170);
   s.box=()=>s.phase==="hunt"&&free(me)&&nearest(me,boxes,b=>!b.used,26);
   s.pick=()=>{
     const box=s.box();if(!box)return false;
     box.used=true;equip(me,box.level,box.model);tell("空投已领取  ·  Lv."+me.level,1.5);return true
   };
   // Use the same signed bearing for everyone, including computer drivers.
   const bearing=()=>pick([-1,1])*pick([12+rand(19),32+rand(28),61+rand(29)])*PI/180;
   function start(a,b){
     if(!open()||!free(a)||!free(b)||a===b)return;
     const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
     let angle=direction(a,b)+PI/2;
     if(random()<.5)angle+=PI;
     const r=640+rand(400),offset=bearing();
     let goal=point(mid,r,angle);
     const inside=p=>Math.max(abs(p.x),abs(p.z))<limit-65;
     if(!inside(goal))goal=point(mid,r,angle+PI);
     if(!inside(goal))goal=point(mid,r,direction(mid,center));
     const d={a,b,goal,go:s.time+6};
     a.duel=b.duel=d;duels.push(d);
     for(const c of [a,b]){ground(c);c.v=0;c.a=direction(c,goal)-offset;c.boost=1;c.slip=0;c.steer=0}
     if(a===me||b===me){
       s.launch={at:s.time,go:d.go,incoming:b===me};s.until=0
     }
   }
   s.challenge=()=>{const b=s.rival();if(b)start(me,b);return !!b};
   function final(){
     s.feedUntil=0;s.phase="final";s.ready=s.time+8;
     const a=rand(PI*2),goal=s.goal=point(center,1080,a);
     const lanes=[0,-1,1,-2,2],offset=bearing(),distance=1880+rand(710);
     for(const c of cars.filter(c=>c.alive)){
       ground(c);
       const p=point(goal,distance,a+PI+lanes.shift()*9/distance);
       Object.assign(c,p,{a:direction(p,goal)-offset,v:0,boost:1,slip:0,steer:0,duel:null})
     }
     s.launch={at:s.time,go:s.ready};s.until=0
   }
   function check(){if(s.alive===5&&s.phase==="hunt")final()}
   s.claim=swap=>{
     if(s.phase!=="reward")return;
     if(swap)equip(me,s.prize,s.prizeModel);else equip(me,me.level+1);s.phase="hunt";s.prize=null;
     me.cd=s.time+9;tell("当前座驾  ·  Lv."+me.level);check()
   };
   function resolve(d,w){
     const lost=w===d.a?d.b:d.a;
     lost.alive=false;lost.rank=s.alive--;lost.duel=w.duel=null;
     duels.splice(duels.indexOf(d),1);w.cd=s.time+4;
     if(lost===me){s.phase="over";s.defeat=w.name;return}
     if(w===me){s.wins++;s.prizeModel=lost.model;s.prize=lost.level;s.phase="reward";return}
     if(lost.level>w.level+1)equip(w,lost.level,lost.model);else equip(w,w.level+1);
     s.feed=w.name+" 淘汰了 "+lost.name;s.feedUntil=s.time+3;
     check()
   }
   function plan(){
     for(const c of cars.slice(1)){
       if(!free(c))continue;
       const rival=nearest(c,cars,b=>b!==c&&free(b)&&b.cd<=s.time,Infinity);
       const gap=rival?range(c,rival):Infinity;
       const ready=open()&&c.cd<=s.time;
       if(ready&&gap<(c.style==="猎手"?165:142)){
         start(c,rival);continue
       }
       // Value an upgrade against the extra travel time and the closing field.
       let best=0,loot;
       const radius=Math.min(c.search,s.time>75?140:Infinity,ready?gap*.7:Infinity);
       for(const box of boxes){
         if(box.used||box.level<=c.level||(box===boxes[0]&&s.time<8))continue;
         const dist=range(c,box);
         const score=(box.level-c.level)/(60+dist);
         if(dist<radius&&score>best){best=score;loot=box}
       }
       if(loot&&range(c,loot)<26){
         loot.used=true;equip(c,loot.level,loot.model);loot=null
       }
       if(loot)c.target=loot;
       else if(rival){
         const lead=Math.min(2.4,gap/85)*Math.max(0,rival.v);
         c.target=point(rival,lead,rival.a-rival.slip)
       }else c.target=center
     }
   }
   function drive(c,dt,keys){
     const ai=c!==me,d=c.duel,goal=d?.goal||s.goal;
     if((d&&s.time<d.go)||s.time<s.ready||c.rank)return;
     let steer=Number(!!keys.a)-Number(!!keys.d),throttle=keys.w?1:keys.s?-1:0,boost=keys.shift,slide=keys[" "];
     if(ai){
       const target=goal||c.target||center,da=direction(c,target)-c.a,err=atan2(sin(da),cos(da));
       const remaining=range(c,target),angle=abs(err);
       const cornerSpeed=cap(48/(1+angle*4),9,48);
       steer=cap(err*3.6,-1,1);throttle=angle>.25&&c.v>cornerSpeed?-1:1;
       // Release the button between bursts so the shared tank can recharge.
       if(c.boost<.01)c.charging=true;
       if(c.boost>.32||remaining<155)c.charging=false;
       boost=!c.charging&&angle<.16&&c.v>c.launchSpeed&&(goal||remaining>230);
       slide=false
     }
     const on=road(c.x,c.z)<10.2,speed=abs(c.v);
     const airborne=c.lift>0,base=height(c.x,c.z);
     if(!airborne){
     c.steer+=(steer-c.steer)*Math.min(1,dt*9);
     const turn=c.steer*(slide?2.4:1.85)/(1+speed*.025)*cap(speed/5,0,1)*Math.sign(c.v);
     c.a+=turn*dt;c.slip+=((slide?.43:.052)*c.steer-c.slip)*Math.min(1,dt*6);
     const dx=sin(c.a-c.slip),dz=cos(c.a-c.slip);
     const grade=(height(c.x+dx*3,c.z+dz*3)-height(c.x,c.z))/3;
     const jet=!!boost&&c.boost>0&&c.v>4;
     c.boost=cap(c.boost+dt*(jet?-.23:boost?0:.043),0,1);
     const max=(40+c.level*4.2)*(on?1:.82)*(ai?(goal?c.skill:c.skill*.9):1);
     const accel=(8+c.level*.97)*(ai?c.skill:1);
     const push=throttle>0?accel:throttle<0?(c.v>0?-25:-6):0;
     c.v+=dt*(push+(jet?15:0)-grade*6-accel*c.v*speed/(max*max));
     const slow=(on?.45:1.6)+(slide?4:0)+(throttle?0:2);
     c.v=cap(Math.sign(c.v)*Math.max(0,abs(c.v)-dt*slow),-12,max+22);
     }
     // While airborne preserve horizontal momentum. The wheels cannot brake or steer the flight.
     const vx=sin(c.a-c.slip),vz=cos(c.a-c.slip);
     const step=c.v*dt,gravity=12;
     if(!airborne&&c.v>14&&s.time-c.landed>.14){
       const ahead=height(c.x+vx*1.5,c.z+vz*1.5);
       const behind=height(c.x-vx*1.5,c.z-vz*1.5);
       // Contact is lost when following the surface would require more than gravity.
       if((2*base-ahead-behind)*c.v*c.v>2.25*(gravity+.5)){
         c.vy=(ahead-behind)*c.v/3;
         c.pitch=Math.atan(c.vy/c.v);
         c.bank=Math.atan((height(c.x+vz,c.z-vx)-height(c.x-vz,c.z+vx))*.5)
       }
     }
     c.travel=(c.travel||0)+step;c.x+=vx*step;c.z+=vz*step;
     if(Math.max(abs(c.x),abs(c.z))>limit){
       c.x=cap(c.x,-limit,limit);c.z=cap(c.z,-limit,limit);c.v*=.4;
       if(ai)c.a=direction(c,center);else tell("地图边界 · 请掉头",1)
     }
     if(airborne||c.vy!==0){
       const floor=height(c.x,c.z);
       const gap=base+c.lift+c.vy*dt-.5*gravity*dt*dt-floor;
       c.vy-=gravity*dt;
       if(gap>0){
         c.lift=gap;c.airTime+=dt;c.airMetres+=abs(step);
         const flightAngle=atan2(c.vy,Math.max(1,c.v));
         c.pitch+=(flightAngle-c.pitch)*Math.min(1,dt*5);
         c.bank*=Math.exp(-dt*1.6)
       }else{
         if(airborne){
           const slope=(floor-base)/dt;
           c.impact=cap((slope-c.vy)/18,0,1);
           c.landed=s.time;
           c.v*=1-.065*c.impact;
           if(c===me&&c.airTime>.38&&!c.duel&&!s.goal)tell("飞跃 "+Math.round(c.airMetres)+" 米  ·  滞空 "+c.airTime.toFixed(1)+" 秒",1.8)
         }
         c.lift=c.vy=c.airTime=c.airMetres=0
       }
     }
     if(s.hit&&speed>1)s.hit(c);
   }
   let next=0;
   s.step=(dt,keys={})=>{
     if(s.phase==="reward"||s.phase==="over")return;
     s.time+=dt;
     if(s.phase==="hunt"&&s.time>=next){plan();next=s.time+.25}
     const arrivals=[];
     for(const c of cars){
       if(!c.alive||c.rank)continue;
       const goal=c.duel?.goal||s.goal,before=goal&&range(c,goal);
       drive(c,dt,keys);
       if(goal){
         const after=range(c,goal);
         if(after<=20&&s.time>=(c.duel?.go||s.ready))arrivals.push([Math.max(0,before-20)/Math.max(.00001,before-after),c])
       }
     }
     for(const [,c] of arrivals.sort((a,b)=>a[0]-b[0])){
       if(!c.alive)continue;
       if(c.duel)resolve(c.duel,c);
       else if(s.phase==="final"&&s.time>=s.ready){
         c.rank=finishers.push(c);c.v=0;
         if(finishers.length===5)s.phase="over"
       }
       if(s.phase==="over"||s.phase==="reward")break
     }
   };
   return s
 }
 return {match,tiers,bend,road,height,range,direction,limit}
})();
if(typeof module!=="undefined")module.exports=Wilds;