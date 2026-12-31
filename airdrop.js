"use strict";
// Coordinates on the map and the flight path use the same world metres as Wilds.
const AirDrop=(()=>{
 const edge=Wilds.limit,scale=320/edge;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const end=7.2,canopyStart=1.18,canopyDuration=.87;
 function clearApproach(x,z){

   // Keep the canopy, chase camera and the first second of driving clear.
   for(let back=-12;back<=184;back+=7)
     if(Wilds.building(x,z-back,15))return false;
   return true
 }
 function choose(s,x,z){
   const d=Math.hypot(x,z),r=s.zone.radius-36;
   if(d>r){x*=r/d;z*=r/d}
   const valid=(x,z)=>Math.hypot(x,z)<=r+.01&&!Wilds.water(x,z)&&clearApproach(x,z)&&
     !s.cars.some(c=>c!==s.me&&Wilds.range(c,{x,z})<8)&&!s.blockedLanding?.(x,z);
   if(valid(x,z))return {x,z};
   for(let a=4;a<=160;a+=4)for(let i=0;i<32;i++){
     const u=x+a*Math.sin(i*Math.PI/16),v=z+a*Math.cos(i*Math.PI/16);
     if(valid(u,v))return {x:u,z:v}
   }
   return {x:0,z:0}
 }
 function begin(s){
   const {x,z}=s.me;
   s.opening={time:0,end,selecting:true,target:{x,z},clock:0};
   return s.opening
 }
 function launch(s){
   const o=s.opening;
   if(!o?.selecting)return;
   o.target=choose(s,o.target.x,o.target.z);
   o.plans=planFlights(s,o);
   o.selecting=false;o.time=0
 }
 function advance(s,dt){
   const o=s.opening;
   o.clock+=dt;
   if(o.selecting)return;
   o.time=Math.min(end,o.time+dt);
   if(o.time<end)return;
   const m=s.me;
   Object.assign(m,o.target,{a:0,v:12,landed:0,impact:.6,lift:0,vy:0,bank:0,pitch:0});
   s.opening=null
 }
 // Each transport follows a parallel track. Close drops share a visible formation.
 function planFlights(s,o){
   const {x,z}=o.target,run=12*end+1.6*end*end;
   const order=s.cars.slice(1).sort((a,b)=>Wilds.range(a,o.target)-Wilds.range(b,o.target));
   const plans=[];
   for(const [i,c] of order.entries()){
     const distance=Wilds.range(c,o.target),near=i<4&&distance<490;
     const side=(i%2?1:-1)*(order[0].x>x?-1:1);
     const dx=near?x+side*(39+14*Math.floor(i/2))-c.x:0;
     const dz=near?z+54+Math.floor(i/2)*66-c.z:0;
     const floor=Wilds.height(c.x,c.z),base=near?Wilds.height(x,z):floor;
     const start=Math.max(floor+162,base+202)+(c.id%5-2)*3;
     const plan=plans[c.id]={dx,dz,floor,start,run,delay:(c.id%7-3)*.105,clearance:0};
     // Cross tall rooftops before the last vertical descent. Ease the entire
     // approach instead of snapping the car upward on entering a building.
     for(let j=0;j<100;j++){
       const t=j*6.15/100,{x:px,z:pz}=glidePoint(c,plan,t);
       const roof=Wilds.building(px,pz,6);
       if(!roof)continue;
       const required=Wilds.height(px,pz)+roof.h+9;
       const normal=start+(floor-start)*fallDistance(t)/202;
       plan.clearance=Math.max(plan.clearance,(required-normal)/clearanceWeight(t))
     }
   }
   return plans
 }
 function fallDistance(t){
   const left=end-t,speed=(202-32-1.2*2)/4.6;
   return t<2?8*t*t:t<6?32+(t-2)*speed:202-left*(4+(speed-4)*left/2.4)
 }
 function clearanceWeight(t){
   return 1-smooth((t-5.6)/1.6)
 }
 function glidePoint(c,{dx,dz,run},t){
   const drift=1-smooth((t-1.1)/5.05),u=Math.max(0,1-t/6.15);
   return {x:c.x+dx*drift,z:c.z+dz*drift-run*u**1.45}
 }
 function airborne(c,plan,t){
   const {dx,dz,floor,start,run,delay}=plan;
   const {x,z}=glidePoint(c,plan,t);
   const ground=Wilds.height(x,z);
   const descent=fallDistance(t);
   const y=start+(floor-start)*descent/202+plan.clearance*clearanceWeight(t);
   const yaw=Math.atan2(-dx,run*.63-dz)*smooth(t/2);
   const a=yaw+Math.atan2(Math.sin(c.a-yaw),Math.cos(c.a-yaw))*smooth((t-4.4)/2.8);
   const sway=Math.sin(t*2.5+c.id)*smooth((t-1)/.9)*(1-smooth((t-5)/2));
   return {...c,x,z,a,lift:Math.max(0,y-ground,Math.min(18,(end-t)*6)),
     bank:.09*sway,pitch:-.12*Math.sin(t*1.65)*smooth(t/.45)*(1-smooth(t/5)),
     transport:{x:c.x+dx,y:start+plan.clearance+5.4,z:c.z+dz-run+42*t},
     canopy:smooth((t-canopyStart-delay)/canopyDuration)*(1-smooth((t-6.42)/.7))}
 }
 function flight(s){
   const o=s.opening,t=o.time,{x,z}=o.target;
   const floor=Wilds.height(x,z),start=floor+202;
   // A decelerating glide ends at 12 m/s, tangent to the ground run.
   const left=end-t,forward=12*left+1.6*left*left;
   const runIn=o.selecting?42*(o.clock%16-8):0;
   const pz=z-forward+runIn,ground=Wilds.height(x,pz);
   // The canopy flares over the last 1.2 seconds to soften touchdown.
   const fall=fallDistance(t);
   const altitude=Math.max(0,202-fall);
   const blend=smooth((t-3)/4.2);
   const y=o.selecting?start:Math.max(ground+Math.min(altitude,20),start-fall+(ground-floor)*blend);
   const m={...s.me,x,z:pz,a:0,v:12+3.2*left,lift:Math.max(0,y-ground),
     pitch:-.15*Math.sin(t*1.55)*smooth(t/.5)*(1-smooth(t/5)),bank:.045*Math.sin(t*2)*smooth(t)*(1-blend)};
   const cars=o.selecting?[m]:s.cars.map(c=>c===s.me?m:airborne(c,o.plans[c.id],t));
   return {...s,me:m,cars,flightY:y,planeY:start+5.4,planeZ:z-12*end-1.6*end*end+42*t+runIn}
 }
 let panel,map,readout,base;
 function mapLayer(s){
   const c=document.createElement("canvas");c.width=c.height=640;
   const g=c.getContext("2d"),img=g.createImageData(320,320);
   for(let j=0;j<320;j++)for(let i=0;i<320;i++){
     const x=(i-160)*2/scale,z=(j-160)*2/scale,h=Wilds.height(x,z);
     const k=clamp((h+35)/170+(Wilds.height(x+10,z+10)-h)*.023,0,1);
     const rgb=Wilds.water(x,z)?[49,141,191]:Wilds.urban(x,z)>.55?[48,91,137]:
       Wilds.freewayDistance(x,z)<138?[116,100,54]:[18+93*k,69+77*k,58+35*k];
     img.data.set([...rgb,255],(j*320+i)*4)
   }
   g.putImageData(img,0,0);g.drawImage(c,0,0,320,320,0,0,640,640);
   g.translate(320,320);g.scale(scale,scale);
   g.fillStyle="#aed9ff85";
   for(const b of Wilds.blocks)g.fillRect(b.x-b.w,b.z-b.d,b.w*2,b.d*2);
   g.lineWidth=15;g.strokeStyle="#c6e6d788";g.beginPath();
   for(let i=-6;i<=6;i++)for(let cross=0;cross<2;cross++)for(let u=-edge;u<=edge;u+=40){
     const v=i*560+Wilds.bend(u);g[u===-edge?"moveTo":"lineTo"](cross?u:v,cross?v:u)
   }
   g.stroke();
   Wilds.traceExpress(g);
   g.strokeStyle="#ffc952";g.lineWidth=34;g.stroke();
   for(const b of s.boxes){
     if(b.level===4)continue;
     g.fillStyle="#73ffe1";
     g.beginPath();g.arc(b.x,b.z,25,0,Math.PI*2);g.fill()
   }
   g.beginPath();g.rect(-edge,-edge,2*edge,2*edge);g.arc(s.zone.x,s.zone.z,s.zone.radius,0,2*Math.PI);
   g.fillStyle="#070d20bf";g.fill("evenodd");
   g.beginPath();g.arc(s.zone.x,s.zone.z,s.zone.radius,0,2*Math.PI);g.strokeStyle="#ff7995";g.lineWidth=12;g.stroke();
   g.fillStyle="#ff7f41";g.fillRect(Wilds.danger.x-32,Wilds.danger.z-185,64,370);
   g.textAlign="center";g.textBaseline="middle";g.font="900 270px sans-serif";
   for(const [id,u,v] of [[2,-1530,-1520],[2,1490,-410],[2,-1030,815],[2,1000,1770],[0,-820,-410],[0,560,595],[0,-750,2060],[1,90,-1140],[1,-1700,90],[1,2230,1150]]){
     const d=Wilds.districts[id];
     g.font="900 212px sans-serif";g.lineWidth=55;g.strokeStyle="#071628";g.strokeText(d.name,u,v);
     g.fillStyle=d.color;g.fillText(d.name,u,v)
   }
   return c
 }
 function paint(s){
   const {x,z}=s.opening.target,g=map.getContext("2d");
   g.drawImage(base,0,0);g.save();g.translate(320+x*scale,320+z*scale);
   g.lineWidth=5;g.strokeStyle="#fff";g.shadowColor="#000";g.shadowBlur=8;
   g.beginPath();g.arc(0,0,17,0,2*Math.PI);g.stroke();
   for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.fillStyle="#fff";g.fillRect(-2,11,4,17)}
   g.fillStyle="#ff652d";g.beginPath();g.arc(0,0,7,0,2*Math.PI);g.fill();g.restore();

   const distance=Math.round(Math.min(...s.boxes.filter(b=>b.level!==4).map(b=>Wilds.range(b,{x,z}))));
   const type=Wilds.runway(x,z)?"跳台":Wilds.express(x,z)?"主线":Wilds.street(x,z)?"街道":Wilds.road(x,z)<10?"公路":Wilds.height(x,z)>35?"山脊":"";
   readout.textContent=Wilds.district(x,z).name+(type?" · "+type:"")+(Number.isFinite(distance)?"　·　最近车包 "+distance+" m":"")
 }
 function show(s,quit){
   begin(s);
   if(!panel){
     panel=document.createElement("div");panel.id="dropPlan";
     panel.innerHTML='<div><small>APEX　 /　 AIR DROP</small><h2>选择降落点</h2><p>点击或拖动地图选点</p><strong></strong><p><i>●</i> 车包　<em>▰</em> 跳台</p><button id="deployCar">确认空投　›</button><button id="cancelDrop">返回主菜单</button></div><canvas width="640" height="640" aria-label="空投选点地图"></canvas>';
     document.querySelector("#wild").append(panel);
     map=panel.querySelector("canvas");readout=panel.querySelector("strong")
   }
   panel.hidden=false;base=mapLayer(s);paint(s);
   function select(e){
     const r=map.getBoundingClientRect();
     s.opening.target=choose(s,2*edge*((e.clientX-r.left)/r.width-.5),2*edge*((e.clientY-r.top)/r.height-.5));
     paint(s)
   }
   map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);select(e)};
   map.onpointermove=e=>{if(map.hasPointerCapture(e.pointerId))select(e)};
   panel.querySelector("#deployCar").onclick=()=>{launch(s);hide()};
   panel.querySelector("#cancelDrop").onclick=quit
 }
 function hide(){if(panel)panel.hidden=true}
 function key(s,k,quit){
   const o=s.opening;
   if(k==="escape"){quit();return}
   if(!o.selecting)return;
   if(k==="enter"||k===" "){launch(s);hide();return}
   if(!["a","d","w","s"].includes(k))return;
   const {x,z}=o.target;
   o.target=choose(s,x+60*((k==="d")-(k==="a")),z+60*((k==="s")-(k==="w")));paint(s)
 }
 return {show,hide,key,begin,launch,advance,flight,choose,smooth,canopyStart,canopyDuration}
})();
if(typeof module!=="undefined")module.exports=AirDrop;

// Local +Z points along the flight path. The car hangs below the cargo cradle.
function createAirRig(T,scene,camera){
 const plane=new T.Group(),chute=new T.Group(),rotors=[];
 scene.add(plane,chute);
 const navy=0x18304a,white=0xe6edf1,orange=0xff5819,glass=0x092337;
 const mats=new Map();
 function mesh(parent,geo,color,x,y,z){
   if(!mats.has(color))mats.set(color,new T.MeshPhongMaterial({color,side:T.DoubleSide,shininess:32}));
   const m=new T.Mesh(geo,mats.get(color));parent.add(m);m.position.set(x,y,z);return m
 }
 const box=(x,y,z,w,h,d,c)=>mesh(plane,new T.BoxGeometry(w,h,d),c,x,y,z);
 function tube(z1,z2,r1,r2,c,x=0,y=0){
   const m=mesh(plane,new T.CylinderGeometry(r2,r1,z2-z1,28),c,x,y,(z1+z2)/2);
   m.rotation.x=Math.PI/2;return m
 }
 tube(-16,-6,.72,2.55,navy);tube(-6,6,2.55,2.55,white);
 tube(6,7,2.55,2.48,orange);tube(7,10,2.48,2.12,white);
 tube(10,12,2.12,1.5,glass);tube(12,13.5,1.5,.75,navy);
 mesh(plane,new T.SphereGeometry(.76,20,12),navy,0,0,13.48);
 box(0,-2.28,0,2.85,.56,11,navy);
 box(0,3.2,-13, .44,7,4,navy).rotation.x=-.43;
 box(0,6.3,-14.4,.52,.8,4.15,orange);
 box(0,5.65,-14,13,.32,2.6,white);
 for(const side of [-1,1]){
   box(side*9.3,1.65,.25,17.6,.58,4.1,white).rotation.y=.13*side;
   box(side*16.7,1.65,-.73,2.7,.63,4.18,orange).rotation.y=.13*side;
   box(side*18,2,-.85,.22,1.05,4.18,navy);
   box(side*6,5.65,-14,1.1,.38,2.68,orange);
   box(side*2.48,.15,0,.18,.7,11.98,navy);
   for(let i=0;i<6;i++)box(side*2.5,.77,4.5-i*1.76,.18,.43,.69,glass);
   for(const d of [5,11]){
     const x=d*side,z=3-d*.12;
     tube(z-5,z-4,.55,1,navy,x,.48);tube(z-4,z,1,1,navy,x,.48);
     tube(z,z+.48,1,1,orange,x,.48);tube(z+.48,z+1,1,.35,glass,x,.48);
     const rotor=new T.Group();rotor.position.set(x,.48,z+1.1);plane.add(rotor);rotors.push(rotor);
     for(let j=0;j<3;j++)mesh(rotor,new T.BoxGeometry(.16,4.6,.08),navy,0,0,0).rotation.z=j*Math.PI/3;
     mesh(rotor,new T.SphereGeometry(.39,12,10),white,0,0,0)
   }
 }
 const cables=[];
 function cable(parent,c){
   const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:c}));
   line.frustumCulled=false;parent.add(line);return line
 }
 for(let i=0;i<20;i++){
   const a=i*Math.PI/10;
   mesh(chute,new T.SphereGeometry(5.5,5,10,a,Math.PI/10,0,1.38),i%5===0?navy:i%2?orange:white,0,0,0).scale.y=.51;
   cables.push(cable(chute,navy))
 }
 const slings=[];
 for(const x of [-1,1])for(const z of [-1,1]){
   const line=cable(plane,navy),p=line.geometry.attributes.position;
   p.setXYZ(0,x,-2.5,2*z);p.setXYZ(1,x*.84,-5,1.64*z);slings.push(line)
 }
 // One shared striped shell and one set of suspension lines per visible rival.
 const rivals=[],palette=[0x18bfdb,0xffbc18,0xe85383,0x40d89e];
 const cloth=new T.SphereGeometry(6,32,10,0,2*Math.PI,0,1.41).toNonIndexed();
 cloth.scale(1,.52,1);
 const colors=[],uv=cloth.attributes.uv;
 for(let j=0;j<uv.count;j+=3){
   const u=(uv.getX(j)+uv.getX(j+1)+uv.getX(j+2))/3;
   const k=Math.floor(u*12)%2;
   colors.push(k,k,k,k,k,k,k,k,k)
 }
 cloth.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 const cords=[];
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=Math.cos(a),z=Math.sin(a);
   cords.push(5.92*x,.5,5.92*z,Math.sign(x)*.84,-7.28,Math.sign(z)*1.48)
 }
 const lines=new T.BufferGeometry();
 lines.setAttribute("position",new T.Float32BufferAttribute(cords,3));
 const rope=new T.LineBasicMaterial({color:navy});
 function rivalRig(index){
   if(rivals[index])return rivals[index];
   const transport=plane.clone(),sail=new T.Group();
   const fabric=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide});
   const geo=cloth.clone(),tint=new T.Color(palette[index%4]),light=new T.Color(white);
   for(let i=0;i<geo.attributes.color.count;i++){
     const rgb=geo.attributes.color.getX(i)?light:tint;
     geo.attributes.color.setXYZ(i,rgb.r,rgb.g,rgb.b)
   }
   const shell=new T.Mesh(geo,fabric);
   sail.add(shell,new T.LineSegments(lines,rope));
   scene.add(transport,sail);
   const props=rotors.map(r=>transport.children[plane.children.indexOf(r)]);
   const straps=slings.map(r=>transport.children[plane.children.indexOf(r)]);
   return rivals[index]={transport,sail,props,straps}
 }
 function dropRivals(s,o){
   for(const r of rivals)r.transport.visible=r.sail.visible=false;
   if(!o||o.selecting)return;
   let index=0;
   for(const c of s.cars){
     if(c===s.me||!c.transport||Wilds.range(s.me,c)>=440)continue;
     const {transport,sail,props,straps}=rivalRig(index++);
     transport.visible=o.time<3;
     if(transport.visible){
       transport.position.copy(c.transport);
       for(const p of props)p.rotation.z=o.clock*24;
       for(const p of straps)p.visible=o.time<.05
     }
     const open=c.canopy;
     sail.visible=open>.002;
     if(sail.visible){
       sail.position.set(c.x,Wilds.height(c.x,c.z)+c.lift+1.6+6.4*open,c.z);
       sail.scale.setScalar(open);sail.rotation.set(0,c.a,-c.bank*.55,"YXZ")
     }
   }
 }
 const ease=AirDrop.smooth;
 return s=>{
   const o=s.opening;
   plane.visible=chute.visible=false;
   dropRivals(s,o);
   if(!o)return;
   const m=s.me,t=o.time,alt=s.flightY;
   plane.visible=t<3;plane.position.set(m.x,s.planeY,s.planeZ);
   for(const r of rotors)r.rotation.z=o.clock*24;
   for(const line of slings)line.visible=o.selecting||t<.05;
   const open=ease((t-AirDrop.canopyStart)/AirDrop.canopyDuration)*(1-ease((t-6.42)/.7));
   chute.visible=open>.002;
   if(chute.visible){
     chute.position.set(m.x,alt+1.6+6.4*open,m.z);chute.scale.set(open,open,open);
     cables.forEach((line,i)=>{
       const a=i*Math.PI/10,x=-Math.cos(a),z=Math.sin(a),p=line.geometry.attributes.position;
       p.setXYZ(0,x*5.39,.53,z*5.39);p.setXYZ(1,Math.sign(x)*.84/open,-6.4-.88/open,Math.sign(z)*1.48/open);p.needsUpdate=true
     })
   }
   const portrait=W<H,small=H<=520&&!portrait;
   if(o.selecting){
     const a=.78+.22*Math.sin(o.clock*.31),d=portrait?59:small?52:42;
     camera.position.set(m.x+Math.sin(a)*d,s.planeY+12,s.planeZ-Math.cos(a)*d);
     camera.lookAt(m.x,s.planeY-1,s.planeZ);
     camera.rotateY(portrait?0:small?-.52:-.32);
     camera.rotateX(portrait?-.38:0);
     camera.fov=portrait?74:57
   }else{
     const enter=ease(t/2.15),exit=ease((t-5.45)/1.75),glide=enter*(1-exit);
     const d=(portrait?35:25)*(1-enter)+(portrait?22:17)*glide+(portrait?9.75:7.55)*exit;
     camera.position.set(m.x+(1-enter)*16+glide*3,alt+10*(1-enter)+glide*8+exit*2.65,m.z-d);
     camera.lookAt(m.x,alt+4*(1-enter)+glide*3+exit*.81,m.z+3*glide+5*exit);
     camera.fov=(portrait?73:60)+glide*9
   }
 }
}
