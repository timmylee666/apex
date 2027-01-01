"use strict";
// GRIP420's EC 135, adapted for patrol duty. See POLICE-CREDITS.md.
function createPatrolHelicopter(T,scene){
 const group=new T.Group(),hull=new T.Group();
 scene.add(group);group.add(hull);
 function unpack(s,Type){
   const raw=atob(s),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   return new Type(bytes.buffer);
 }
 const loader=new T.TextureLoader();
 const mats=[0x555960,0x19334b,0x29313c,0xffffff,0x26303d,0x505c60,0xffffff,0x151d25,0x18293a,0x191c20,0x19355a,0x11151a,0xc58e70].map((color,i)=>{
   const mat=new T.MeshPhongMaterial({color,side:T.DoubleSide,shininess:i===1?85:22});
   if(i===1)Object.assign(mat,{transparent:true,opacity:.68,depthWrite:false,side:T.FrontSide});
   if(patrolEC135.maps[i]){
     const tex=loader.load(patrolEC135.maps[i],map=>{if(i)patrolPaint(map,i)});
     tex.flipY=false;tex.colorSpace=T.SRGBColorSpace;
     tex.wrapS=tex.wrapT=T.RepeatWrapping;mat.map=tex;

   }
   return mat;
 });
 const [tail,rotor]=patrolEC135.parts.map(a=>{
   const g=new T.BufferGeometry(),p=Float32Array.from(unpack(a.p,Int16Array),v=>v/4000);
   g.setAttribute('position',new T.BufferAttribute(p,3));
   g.setAttribute('normal',new T.BufferAttribute(unpack(a.n,Int8Array),3,true));
   if(a.uv)g.setAttribute('uv',new T.BufferAttribute(unpack(a.uv,Float32Array),2));
   g.setIndex(new T.BufferAttribute(unpack(a.f,p.length/3>65535?Uint32Array:Uint16Array),1));
   const part=new T.Mesh(g,mats[a.m]);hull.add(part);return part;
 });
 tail.position.set(.118,.403,5.843);rotor.position.set(0,1.344,0);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(128,128,0,128,128,128);
 for(const [r,a] of [[0,1],[.18,.89],[.43,.52],[.7,.14],[.9,.015],[1,0]])grad.addColorStop(r,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=grad;ctx.fillRect(0,0,256,256);
 const soft={map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,blending:T.AdditiveBlending};
 function glow(color,x,y,z,size){
   const sprite=new T.Sprite(new T.SpriteMaterial({...soft,color}));
   sprite.position.set(x,y,z);sprite.scale.setScalar(size);hull.add(sprite);return sprite;
 }
 const red=glow(0xff1224,-1.43,.49,3.55,1.2),blue=glow(0x158fff,1.43,.49,3.55,1.2);
 const mount=new T.Mesh(new T.SphereGeometry(.205,24,16),mats[7]);
 hull.add(mount);mount.position.set(0,-1.09,-2.43);
 const lens=new T.Mesh(new T.CircleGeometry(.141,24),new T.MeshBasicMaterial({color:0xfff8e8}));
 mount.add(lens);lens.position.z=.154;
 const halo=glow(0xfff8df,0,0,0,1.35);mount.add(halo);halo.position.z=.23;
 const pool=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({...soft,color:0xfff5df}));
 const light=new T.SpotLight(0xfff6e1,1,0,.25,.9,2);
 group.add(pool,light);light.target=pool;
 return (air,t)=>{
   group.visible=!!air;
   if(!air)return;
   const at=track.at(air.s),spot=track.at(air.spot);
   hull.position.set(at.x+at.cos*air.side,air.height,-at.z+at.sin*air.side);
   hull.rotation.set(.055*Math.sin(t*1.4),-at.h+.62*Math.cos(t*.51),.112*Math.sin(t*.81),"YXZ");
   rotor.rotation.y=t*27;tail.rotation.x=t*89;
   red.material.opacity=Math.sin(11*t)>0?1:.08;blue.material.opacity=1.08-red.material.opacity;
   pool.position.set(spot.x+spot.cos*air.x,(route===2?deckHeight(air.spot):0)+.084,-spot.z+spot.sin*air.x);
   mount.lookAt(pool.position);lens.getWorldPosition(light.position);
   const d=light.position.distanceTo(pool.position),rise=Math.max(1,light.position.y-pool.position.y);
   const radius=4.8,incidence=rise/d;
   pool.rotation.set(-Math.PI/2,Math.atan2(light.position.x-pool.position.x,light.position.z-pool.position.z),0,'YXZ');
   pool.scale.set(radius,radius*Math.min(2,1/incidence),1);
   pool.material.opacity=(.24+.12*air.focus)*Math.sqrt(incidence);
   light.angle=Math.atan2(radius,d);light.distance=d+12;
   light.intensity=Math.min(900,d*d*(1.45+air.focus*.7));
 }
}

// Paint the original UV islands before mipmap generation so the markings
// follow the curved panels and don't float away from the fuselage.
function patrolPaint(map,index){
 const c=document.createElement('canvas'),img=map.image;
 c.width=img.width;c.height=img.height;
 const g=c.getContext('2d');g.drawImage(img,0,0);
 const px=g.getImageData(0,0,c.width,c.height),a=px.data;
 for(let j=0;j<a.length;j+=4){
   const r=a[j],b=a[j+2];
   if(r>b+18){
     const v=r/240;
     a[j]=v*34;a[j+1]=v*82;a[j+2]=v*149;
   }
 }
 g.putImageData(px,0,0);
 const size=index===6?530:450;
 g.scale(c.width/size,c.height/size);g.translate(-8,-8);
 function polygon(points){
   g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fill();
 }
 const navy='#225295';
 if(index===6){
   for(const flip of [false,true]){
     g.save();
     if(flip){g.translate(0,506);g.scale(1,-1)}
     g.fillStyle=navy;
     polygon([[311,34],[384,48],[454,92],[489,139],[462,188],[424,174],[390,145],[335,114],[307,104]]);
     g.fillRect(112,60,83,48);g.fillRect(189,10,48,50);g.fillRect(227,94,30,19);
     g.fillRect(290,222,57,14);
     g.translate(394,109);g.rotate(.53);g.scale(1,-1);
     if(flip)g.scale(-1,1);
     g.fillStyle='white';g.font='900 42px Arial';g.textAlign='center';g.textBaseline='middle';
     g.fillText('POLICE',0,0,157);
     g.restore();
   }
 }else{
   g.fillStyle=navy;
   for(const [x,y] of [[49,74],[330,273],[335,107],[198,172]]){
     g.beginPath();g.arc(x,y,9,0,7);g.fill();
   }
   g.fillRect(328,127,22,11);g.fillRect(184,194,23,11);
   g.fillStyle='#e9f4ff';
   polygon([[46,148],[158,148],[111,218],[8,222],[8,210]]);
   polygon([[222,347],[338,347],[377,421],[268,416]]);
 }
 map.image=c;map.needsUpdate=true;
}
