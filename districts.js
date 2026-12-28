"use strict";
// Battle-royale scenery. All dimensions are world metres; local +Z is the shop front.
function createDistricts(T,group,plantTree){
 const dummy=new T.Object3D(),color=new T.Color(),box=new T.BoxGeometry(),pi=Math.PI;
 const lit=new T.MeshLambertMaterial(),flat=new T.MeshBasicMaterial();
 function batch(geometry,material,n){
   const mesh=new T.InstancedMesh(geometry,material,n);
   mesh.count=0;mesh.frustumCulled=false;group.add(mesh);return mesh
 }
 function put(mesh,x,y,z,w,h,d,tint,yaw=0,roll=0,pitch=0){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(pitch,yaw,roll,"YXZ");
   dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);
   if(tint!=null)mesh.setColorAt(mesh.count,color.set(tint));
   mesh.count++
 }
 function texture(w,h,draw){
   const c=document.createElement("canvas");c.width=w;c.height=h;
   draw(c.getContext("2d"));
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 // Window reveals, brick courses, sun shades, masonry and metal mullions.
 const facade=new T.MeshLambertMaterial();
 facade.onBeforeCompile=shader=>{
   shader.vertexShader="attribute float kind; varying vec3 wall; varying float style; varying vec3 axis;\n"+shader.vertexShader.replace("#include <begin_vertex>",
     "#include <begin_vertex>\nwall=(instanceMatrix*vec4(position,1.)).xyz;style=kind;axis=normal;");
   shader.fragmentShader="varying vec3 wall; varying float style; varying vec3 axis;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
     #include <color_fragment>
     if(abs(axis.y)<.5){
       float u=abs(axis.x)>.5?wall.z:wall.x;
       float y=wall.y-8.6;
       float span=style<1.5?3.7:style<2.5?5.3:style<3.5?1.85:style<4.5?2.8:4.2;
       vec2 t=vec2(u/span,y/3.55),b=fract(t);
       float fade=1.-smoothstep(.17,.72,length(fwidth(t)));
       float r=fract(sin(dot(floor(t),vec2(51.34,85.71)))*15297.6);
       float edge=abs(b.x-.5);
       bool brick=style<1.5;
       float side=brick?.286:style<2.5?.368:style<3.5?.473:style<4.5?.31:.419;
       float sill=brick?.29:style<2.5?.205:style<3.5?.04:style<4.5?.15:.27;
       float top=brick?.842:style<3.5?.949:.89;
       if(style<.5)top-=.165*pow(edge/.29,2.);
       float pane=step(edge,side)*step(sill,b.y)*step(b.y,top);
       vec3 base=diffuseColor.rgb;
       if(brick){
         vec2 course=fract(vec2(u*2.+.5*floor(y*4.8),y*4.8));
         base*=.84+.16*step(.067,min(course.x,course.y));
       }
       float sky=smoothstep(2.,100.,wall.y+sin(u*.11)*8.);
       vec3 windowTint=mix(vec3(.022,.047,.072),vec3(.284,.47,.62),sky);
       if(style>4.5)windowTint*=vec3(.63,1.04,1.01);
       windowTint*=.72+.44*r+.18*b.y;
       if(r>.948)windowTint=vec3(.82,.54,.21)*(.72+.26*b.y);
       if(r<.12&&style<2.5)windowTint=mix(windowTint,vec3(.48,.46,.38),.58);
       if(edge<.014||abs(b.y-.684)<.014)windowTint*=.35;
       if(b.y>top-.06)windowTint*=.61;
       if(b.y<sill&&b.y>sill-.045&&edge<side+.03)base*=1.45;
       if(b.y<.057)base*=.54;
       diffuseColor.rgb=mix(mix(base,windowTint,side*1.3),mix(base,windowTint,pane),fade);
       if(y<0.)diffuseColor.rgb=vec3(.034,.05,.067)*(1.+.45*step(.85,fract(u*.31)));
     }
   `)
 };
 const n=Wilds.blocks.length;
 const shell=box.clone(),kinds=new T.InstancedBufferAttribute(new Float32Array(n*4),1);
 shell.setAttribute("kind",kinds);
 const walls=batch(shell,facade,n*4),trim=batch(box,lit,n*15);
 const roofs=batch(new T.CylinderGeometry(.001,1,1,4,1,false,pi/4),lit,n);
 const waterTanks=batch(new T.CylinderGeometry(1,1,1,12),lit,n);
 walls.castShadow=walls.receiveShadow=true;
 const palette=[[0x994a30,0xd0a472],[0x9f5745,0x805843],[0xe6dbbe,0xb0bcb6],
   [0x426581,0x7798a9],[0xe4d9c7,0xa9b2bb],[0x536b76,0x364956],[0xa19484,0xcac3af]];
 for(const b of Wilds.blocks){
   const {x,z,w,d,h,seed,style:k}=b,c=palette[k][seed>>>12&1],top=3+h;
   function floor(y,dy,sw=1,sd=1,offset=0){
     kinds.setX(walls.count,k);put(walls,x+offset,y+dy/2,z,2*w*sw,dy,2*d*sd,c)
   }
   function cap(y,sw,sd,colour=0x425160){
     put(trim,x,y,z,2*w*sw+.76,.56,2*d*sd+.76,colour)
   }
   if(k===0||k===1){
     floor(2,h+1);cap(top,1,1,0xe2c5a2);
     put(roofs,x,top+2.8,z,1.49*w,5.6,1.49*d,k===0?0x8f3925:0x414651);
     put(trim,x+w*.56,top+3,z+d*.15,2.2,6,2.2,0x734436)
   }else if(k===3||k===6){
     const first=5.6+3.55*Math.floor((h-5.6)*.5/3.55),second=3.55*Math.floor((h-first)*.57/3.55);
     floor(2,first+1);cap(3+first,1,1);
     floor(3+first,second,.8,.84);cap(3+first+second,.8,.84);
     floor(3+first+second,h-first-second,.62,.63);cap(top,.62,.63);
     put(trim,x,top+2,z,w*.71,4,d*.67,0x415463);
     if(h>60)put(trim,x,top+10,z,.5,15,.5,0xbac8ce)
   }else if(k===5){
     floor(2,6.6);cap(8.6,1,1);
     for(const side of [-1,1])floor(8.6,(h-5.6)*(side===1?.75:1),.43,.86,side*w*.49);
     put(trim,x,8.6+(h-5.6)*.58,z,w*.53,4,d*.81,0x435666)
   }else{
     floor(2,h+1);cap(top,1,1);
     if(k===2){
       for(let y=8.6;y<top;y+=3.55)cap(y,1.035,1.035,0xd5c9b3);
       put(waterTanks,x,top+2.1,z,3,4.2,3,0x808989)
     }else{
       for(const side of [-1,1])for(const face of [-1,1])
         put(trim,x+side*w,3+h*.5,z+face*d,1.3,h+1,1.3,0xd9d1bd);
       put(trim,x,top+1.75,z,w*.88,3.5,d*.72,0x7e8990)
     }
   }
   cap(8.38,1,1,0x374046)
 }
 // Bake a strip of different shop fronts, each with its own interior display.
 const stores=[["山野咖啡","ROASTERS", "#16594c"],["弯道汽修","MOTOR WORKS","#b53821"],
   ["谷仓面包","BAKERY","#9c5427"],["便利店","OPEN 24 H","#13649c"],
   ["霓虹唱片","RECORDS","#5c3879"],["山城书店","BOOKS","#28436b"],
   ["风速单车","CYCLES","#bd5219"],["街角花房","FLOWERS","#52754a"],
   ["手作拉面","NOODLES","#97282b"],["赛道装备","RACING","#20252f"],
   ["云端酒店","HOTEL","#303641"],["北岸相机","CAMERA","#345561"]];
 const shopMap=texture(2048,1536,g=>{
   stores.forEach(([name,sub,bg],i)=>{
     g.save();g.translate(i%3*680,Math.floor(i/3)*384);
     g.fillStyle="#29303a";g.fillRect(0,0,680,384);
     for(let j=0;j<6;j++){
       const x=10+j*111;
       const grad=g.createLinearGradient(0,109,0,355);
       grad.addColorStop(0,"#233341");grad.addColorStop(.45,"#515957");grad.addColorStop(1,"#142532");
       g.fillStyle=grad;g.fillRect(x,102,104,263);
       g.fillStyle="#ffde99";g.fillRect(x+16,127,72,5);
       if(j===2||j===3){
         g.fillStyle="#a9b7bf";g.fillRect(x+(j===2?88:10),211,4,54)
       }else if(i===1||i===5||i===8||i===11){
         g.fillStyle="#141e25";g.fillRect(x,148,104,137);
         g.fillStyle=i===1?"#eab046":i===8?"#dc4630":"#d2c29a";
         g.beginPath();g.arc(x+52,209,33,0,Math.PI*2);g.fill();
         g.fillStyle="#1b2830";g.beginPath();g.arc(x+52,209,21,0,Math.PI*2);g.fill()
       }else if(i===0||i===2||i===10){
         g.fillStyle="#cb8b52";g.fillRect(x+4,267,96,11);g.fillRect(x+46,278,9,72);
         g.fillStyle="#ffe09d";g.fillRect(x+50,121,3,57);
         g.beginPath();g.arc(x+52,187,14,0,Math.PI*2);g.fill()
       }else for(let r=0;r<3;r++){
         for(let a=0;a<6;a++){
           g.fillStyle=["#c4854a","#8b4640","#b5b499","#315849","#dcc887"][(j+a*3+r+i)%5];
           g.fillRect(x+6+a*16,208+r*48-(a*7+j*3+i)%18,12,15+(a*7+j*3+i)%18)
         }
         g.fillStyle="#252a2b";g.fillRect(x,224+r*48,104,7)
       }
       g.fillStyle="#9fd6f72b";g.beginPath();g.moveTo(x,130);g.lineTo(x+103,185);g.lineTo(x+103,262);g.lineTo(x,207);g.fill()
     }
     g.fillStyle=bg;g.fillRect(0,0,680,103);
     g.fillStyle="#fff2d8";g.font="900 65px sans-serif";g.fillText(name,34,76);
     g.font="bold 34px Arial";g.textAlign="right";g.fillText(sub,650,68);
     g.fillStyle="#111a22";g.fillRect(0,101,680,10);g.restore()
   })
 });
 const storefronts=stores.map((_,i)=>{
   const plane=new T.PlaneGeometry(),uv=plane.attributes.uv;
   for(let j=0;j<4;j++)uv.setXY(j,((i%3)*680+2+uv.getX(j)*676)/2048,1-(Math.floor(i/3)*384+2+(1-uv.getY(j))*380)/1536);
   return batch(plane,new T.MeshBasicMaterial({map:shopMap}),256)
 });
 const signMap=texture(1024,192,g=>{
   g.fillStyle="#075a50";g.fillRect(0,0,1024,192);g.strokeStyle="#edf8ff";g.lineWidth=6;
   g.strokeRect(6,6,1012,180);g.textAlign="center";g.fillStyle="white";
   g.font="bold 78px sans-serif";g.fillText("↑  高速公路  ↑",512,95);
   g.font="bold 42px Arial";g.fillText("APEX    /    EXPRESSWAY",512,154)
 });
 const panels=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:signMap}),256);
 const frames=batch(box,lit,400);
 for(const [cross,offset] of Wilds.expressRoutes)for(let u=-3080;u<3200;u+=280){
   const v=offset+Wilds.bend(u),x=cross?u:v,z=cross?v:u;
   const across=u-Wilds.bend(v);
   if(Math.abs(across-560*Math.round(across/560))<43||Wilds.runway(x,z,30))continue;
   for(const sign of [-1,1]){
     put(frames,x+(cross?0:sign*10.6),8.1,z+(cross?sign*10.6:0),.36,10.4,.36,0x808997);
     put(panels,x+(cross?sign*.34:0),12.7,z+(cross?0:sign*.34),18,3.375,1,null,(cross?pi/2:0)+(sign<0?pi:0))
   }
   put(frames,x,12.7,z,cross?.44:21.6,.44,cross?21.6:.44,0x828e96)
 }
 const objects=batch(box,lit,9000),lights=batch(box,flat,2100);
 const signals=batch(new T.SphereGeometry(1,9,7),flat,1800);
 const shrubs=batch(new T.DodecahedronGeometry(1,0),lit,2000);
 // Curb, turf and trees share the same block coordinates. Leave an opening
 // at mid-block for pedestrians, and clear sight lines at both crossings.
 const beds=new Map();
 for(let i=-32;i<=32;i++)for(let j=-32;j<=32;j++){
   const x=i*100,z=j*100;
   for(const alongX of [false,true])for(const side of [-1,1])for(const mid of [32,68]){
     const bx=x+(alongX?mid:side*11.8),bz=z+(alongX?side*11.8:mid);
     if(Wilds.urban(bx,bz)<.95)continue;
     let clear=true;
     for(let offset=-14;offset<=14;offset+=4){
       const u=bx+(alongX?offset:0),v=bz+(alongX?0:offset);
       if(Wilds.urban(u,v)<.91||Wilds.road(u,v)<16||Wilds.freewayDistance(u,v)<21||
          Wilds.water(u,v)||Wilds.runway(u,v,10)||Math.abs(Wilds.height(u,v)-3)>.045){
         clear=false;break
       }
     }
     if(!clear)continue;
     const key=i*100+j;
     if(!beds.has(key))beds.set(key,[]);
     beds.get(key).push({x:bx,z:bz,alongX});
     for(const offset of [-7,7])plantTree(bx+(alongX?offset:0),bz+(alongX?0:offset))
   }
 }
 // 11 by 11 visible cells, up to eight strips per cell.
 const curbs=batch(box,lit,11*11*8*2);
 const hedgeMap=texture(256,128,g=>{
   let seed=631;
   function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
   g.fillStyle="#233d19";g.fillRect(0,0,256,128);
   const leaves=["#264b25","#416523","#53832f","#719c40","#3c732f","#264e1c"];
   for(let i=0;i<4900;i++){
     g.fillStyle=leaves[Math.floor(rand()*leaves.length)];
     g.beginPath();g.ellipse(rand()*256,rand()*128,2+rand()*3,1+rand()*1.4,rand()*Math.PI,0,2*Math.PI);g.fill()
   }
 });
 const hedges=batch(box,new T.MeshLambertMaterial({map:hedgeMap}),11*11*8*3);
 // Flower drifts line both sides of each hedge. Two sloping strips per
 // bed keep the blossoms visible from the road and during the parachute drop.
 const flowerMap=texture(768,128,g=>{
   let seed=308;
   function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
   for(let i=0;i<1600;i++){
     const x=random()*768,y=45+random()*88;
     g.fillStyle=i%2?"#4a852d":"#71a542";
     g.beginPath();g.ellipse(x,y,4,13,random()*3,0,Math.PI*2);g.fill()
   }
   for(let i=0;i<250;i++){
     const x=random()*768,y=15+random()*88,r=3+random()*4;
     g.fillStyle=random()<.12?"#fffad7":"#ffffff";
     for(let j=0;j<6;j++){
       const a=j*Math.PI/3,dx=Math.cos(a)*r,dy=Math.sin(a)*r;
       g.beginPath();g.ellipse(x+dx,y+dy,r*.94,r*.65,a,0,Math.PI*2);g.fill()
     }
     g.fillStyle="#ffac26";g.beginPath();g.arc(x,y,r*.58,0,Math.PI*2);g.fill()
   }
 });
 const petals=[0xff4874,0xffc623,0xff7040,0xfff6da,0xd693ff];
 const blossoms=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:flowerMap,alphaTest:.36,side:T.DoubleSide}),5*5*8*9);

 function greenbelt({x,z,alongX},near){
   const yaw=alongX?pi/2:0;
   put(curbs,x,3.045,z,2.62,.29,27.6,0xc0bdb1,yaw);
   put(curbs,x,3.178,z,2.33,.117,27.28,0x62933f,yaw);
   for(const d of [-11,0,11]){
     const u=x+(alongX?d:0),v=z+(alongX?0:d);
     if(near){
       const tint=petals[Math.abs(Math.round(x*.07+z*.13)+(d?1:0))%petals.length];
       put(blossoms,u,3.66,v,d?3.76:6.88,1.46,1,tint,alongX?0:pi/2,0,-pi/2);
       for(const side of [-1,1]){
         const offset=side*.91;
         put(blossoms,u+(alongX?0:offset),3.59,v+(alongX?offset:0),d?3.85:6.96,.68,1,tint,
           alongX?(side>0?0:pi):(side>0?pi/2:-pi/2),0,-.79)
       }
     }
     put(hedges,u,3.42,v,1.57,.45,d?3.7:6.8,d?0xe0efc2:0xfaffed,yaw)
   }
 }
 const moving=[objects,lights,signals,shrubs,curbs,hedges,blossoms,...storefronts];
 const lenses=[];
 const steel=0x344354,concrete=0x9fa8ae;
 function lamp(x,z,dx,dz){
   put(objects,x,3.32,z,.42,.65,.42,steel);
   put(objects,x,6.76,z,.159,7.45,.159,steel);
   put(objects,x+dx*1.03,10.43,z+dz*1.03,dx?2.28:.14,.16,dx?.14:2.28,steel);
   put(objects,x+dx*2.11,10.39,z+dz*2.11,dx?1.13:.43,.24,dx?.43:1.13,steel);
   put(lights,x+dx*2.11,10.245,z+dz*2.11,dx?.95:.32,.068,dx?.32:.95,0xffedc3)
 }
 function intersection(x,z){
   const phase=Math.abs(x/100+z/50)%12;
   for(let j=0;j<4;j++){
     const yaw=j*pi/2,dx=Math.round(Math.sin(yaw)),dz=Math.round(Math.cos(yaw));
     const a=x+dz*9.55-dx*11.8,b=z-dx*9.55-dz*11.8;
     put(objects,a,6.12,b,.22,6.32,.22,steel);
     put(objects,a,3.35,b,.44,.74,.44,concrete);
     put(objects,a-dz*3.05,9.2,b+dx*3.05,6.3,.2,.2,steel,yaw);
     const u=a-dz*5.7,v=b+dx*5.7;
     put(objects,u,8.48,v,.76,1.86,.4,0x19232c,yaw);
     put(objects,u,8.48,v,.82,1.94,.21,0xffac2d,yaw);
     for(let k=0;k<3;k++){
       const y=9.02-k*.54;
       put(objects,u+dx*.32,y+.228,v+dz*.32,.52,.075,.41,0x12181a,yaw);
       lenses.push({phase,axis:j%2,k});
       put(signals,u+dx*.23,y,v+dz*.23,.213,.213,.103,0x13161a,yaw)
     }
   }
 }
 function shops(b){
   const {x,z,w,d,seed}=b;
   for(let face=0;face<4;face++){
     const yaw=face*pi/2,dx=Math.round(Math.sin(yaw)),dz=Math.round(Math.cos(yaw));
     const length=face%2?d:w,depth=face%2?w:d;
     const count=Math.round(length/6.4),span=2*length/count;
     for(let i=0;i<count;i++){
       const id=((seed>>>7)+face*5+i*(seed%2?7:5)+i*i*2)%stores.length;
       const u=-length+span*(i+.5),px=x+dx*(depth+.05)+dz*u,pz=z+dz*(depth+.05)-dx*u;
       put(storefronts[id],px,5.6,pz,span-.14,5.06,1,null,yaw);
       if(i%2===0){
         const a=px+dx*4.1+dz*span*.26,b=pz+dz*4.1-dx*span*.26;
         put(objects,a,3.31,b,3.75,.65,1.28,0x9d9589,yaw);
         for(let k=-1;k<=1;k++)put(shrubs,a+dz*k*1.17,3.92,b-dx*k*1.17,.87,.66,.76,k?0x466633:0x648439,yaw)
       }
       if(id%3!==1){
         put(objects,px+dx*.78,6.57,pz+dz*.78,span-.21,.16,1.59,stores[id][2],yaw,0,.18);
         put(objects,px+dx*1.53,6.29,pz+dz*1.53,span-.22,.28,.11,stores[id][2],yaw);
         put(lights,px+dx*1.59,6.37,pz+dz*1.59,span-.27,.052,.045,0xffdfad,yaw)
       }
     }
   }
 }
 let previous="",lastSecond=-1;
 return function streamDistricts(m,time){
   const cx=Math.round(m.x/100),cz=Math.round(m.z/100),key=cx+":"+cz;
   if(previous!==key){
     previous=key;lastSecond=-1;lenses.length=0;
     for(const mesh of moving)mesh.count=0;
     for(let i=cx-5;i<=cx+5;i++)for(let j=cz-5;j<=cz+5;j++){
       const strips=beds.get(i*100+j);
       if(strips)for(const strip of strips)greenbelt(strip,Math.abs(i-cx)<=2&&Math.abs(j-cz)<=2)
     }
     for(const b of Wilds.blocks)if(Math.hypot(cx*100-b.x,cz*100-b.z)<366)shops(b);
     for(let i=cx-4;i<=cx+4;i++)for(let j=cz-4;j<=cz+4;j++){
       const x=i*100,z=j*100;
       if(Wilds.urban(x,z)<.92||Math.abs(Wilds.height(x,z)-3)>.24||Wilds.water(x,z))continue;
       if(Wilds.road(x,z)>29)intersection(x,z);
       for(const d of [20,80])for(const side of [-1,1]){
         const a=x+side*10,b=z+side*10;
         if(Wilds.road(a,z+d)>18&&Math.abs(Wilds.height(a,z+d)-3)<.25)lamp(a,z+d,-side,0);
         if(Wilds.road(x+d,b)>18&&Math.abs(Wilds.height(x+d,b)-3)<.25)lamp(x+d,b,0,-side)
       }
     }
     for(const mesh of moving){
       mesh.instanceMatrix.needsUpdate=true;
       if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
     }
   }
   const second=Math.floor(time);
   if(lastSecond!==second&&lenses.length){
     lastSecond=second;
     for(let i=0;i<lenses.length;i++){
       const {phase,axis,k}=lenses[i],t=(second+phase+axis*13)%26;
       const active=t<10?2:t<12?1:0;
       signals.setColorAt(i,color.set(k===active?[0xff1628,0xffbd00,0x00ff86][k]:0x17212a))
     }
     signals.instanceColor.needsUpdate=true
   }
 }
}

