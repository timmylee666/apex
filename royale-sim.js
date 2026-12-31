"use strict";
// World coordinates in metres. Both the rendered surface and traction sample this field.
const Wilds=(()=>{
 const {sin,cos,abs,hypot,atan2,PI}=Math,roamLimit=3200,limit=3840,cap=(n,l,h)=>Math.min(h,Math.max(l,n));
 const range=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const direction=(a,b)=>atan2(b.x-a.x,b.z-a.z);
 const bend=x=>78*sin(x/310)+32*sin(x/167);
 const road=(x,z)=>Math.min(abs(x-bend(z)-560*Math.round((x-bend(z))/560)),abs(z-bend(x)-560*Math.round((z-bend(x))/560)));
 // District edges follow the mountain basins rather than a longitude.
 const districts=[{name:"山谷",color:"#7ce8ad"},{name:"高速",color:"#ffcb5b"},{name:"城市",color:"#8ecaff"}];
 const towns=[[1420,-340,935,890],[-1560,-1530,845,675],[-1110,1030,665,585],
   [1010,1790,810,620],[-185,-2210,535,545],[-2470,80,495,710],[2520,790,510,720]];
 const expressRoutes=[[0,0],[0,-1680],[0,2240],[1,-1120],[1,1120]];
 function freewayDistance(x,z){
   const a=x-bend(z),b=z-bend(x);
   return Math.min(abs(a),abs(a+1680),abs(a-2240),abs(abs(b)-1120))
 }
 const streetHalfWidth=8;
 const express=(x,z)=>freewayDistance(x,z)<streetHalfWidth;
 const townSize=limit/10+1,roughSize=limit/64;
 const urbanGrid=new Uint8Array(townSize*townSize);
 for(let j=0;j<townSize;j++)for(let i=0;i<townSize;i++){
   const x=i*20-limit,z=j*20-limit;
   const u=x+66*sin(z*.006)+28*cos((x+z)*.012),v=z+56*sin(x*.008);
   let field=0;
   for(const [cx,cz,rx,rz] of towns){
     const r=((u-cx)/rx)**2+((v-cz)/rz)**2;
     field=Math.max(field,smooth((1.32-r)/.59))
   }
   urbanGrid[j*townSize+i]=Math.round(field*255)
 }
 function urban(x,z){
   const u=cap((x+limit)/20,0,townSize-1.001),v=cap((z+limit)/20,0,townSize-1.001);
   const i=u|0,j=v|0,k=j*townSize+i,a=u-i,b=v-j;
   return ((1-b)*((1-a)*urbanGrid[k]+a*urbanGrid[k+1])+b*((1-a)*urbanGrid[k+townSize]+a*urbanGrid[k+townSize+1]))/255
 }
 function district(x,z=0){
   const d=freewayDistance(x,z);
   return districts[d<18?1:urban(x,z)>.55?2:d<138?1:0]
 }
 const street=(x,z)=>urban(x,z)>.55&&Math.min(abs(x-100*Math.round(x/100)),abs(z-100*Math.round(z/100)))<streetHalfWidth;
 function isPaved(x,z){
   const d=road(x,z);
   if(d<streetHalfWidth)return true;
   if(urban(x,z)>.55)return street(x,z);
   return d<10.2&&freewayDistance(x,z)>10.2
 }
 function traceExpress(g){
   g.beginPath();
   for(const [axis,offset] of expressRoutes)for(let u=-limit;u<=limit;u+=40){
     const v=offset+bend(u);g[u===-limit?"moveTo":"lineTo"](axis?u:v,axis?v:u)
   }
 }
 // Broad passes and terraces share one continuous surface with the tyres.
 function smooth(t){t=cap(t,0,1);return t*t*(3-2*t)}
 // Keep paved lanes and shoulders level, including the vertices of coarse terrain tiles.
 const danger={x:-1340,z:2550,halfWidth:16,halfLength:240,lip:46};
 function runway(x,z,margin=0){
   return abs(x-danger.x)<=danger.halfWidth+margin&&abs(z-danger.z)<=danger.halfLength+margin
 }
 // The pass continues the northbound central highway beyond the original grid.
 const pass={north:-5200,base:-3400,width:820,radius:125,turns:6,rise:168,points:[]};
 function sweep(x){
   return smooth((abs(x)-90)/200)*smooth((820-abs(x))/180)*(44*sin(x*.006)+12*sin(x*.013))
 }
 function passRoad(x,z){
   const t=pass.base-z+sweep(x),side=abs(x)-pass.width;
   const entry=t<=0?abs(x-bend(z)):Infinity;
   if(side<=0){
     const row=cap(Math.round(t/250),x<0?1:0,pass.turns);
     return Math.min(entry,abs(t-row*250))
   }
   const first=x>0?125:375,mid=first+500*cap(Math.round((t-first)/500),0,2);
   const arc=abs(hypot(side,t-mid)-125);
   return x>0?Math.min(arc,Math.max(0,hypot(side,t-1500)-32)):arc
 }
 function passHeight(x,z){
   const t=pass.base-z+sweep(x),side=abs(x)-pass.width;
   if(t<=-120)return 3;
   const i=cap(Math.floor(t/250),0,6);
   // Almost constant climbing grade with level hairpins.
   function incline(u){
     u=cap(u,0,1);
     return u<.08?u*u/.1472:u>.92?1-(1-u)*(1-u)/.1472:(u-.04)/.92
   }
   function row(j){
     if(!j)return 3+84*incline((x-80)/740);
     const fraction=incline((1+(j%2?-x:x)/pass.width)*.5);
     return 87+pass.rise*(j-1+fraction)
   }
   if(t<0)return 3+(row(0)-3)*smooth((t+120)/84);
   const low=row(i),high=row(Math.min(6,i+1));
   const shelf=low+(high-low)*smooth((t-i*250-42)/166);
   const ridge=smooth((side-175)/820),summit=smooth((t-1550)/620);
   const texture=37*sin(x*.017+sin(z*.009))+18*cos(z*.033+x*.021)+9*sin(x*.055-z*.041);
   const mass=(1-(1-ridge)*(1-summit))*smooth(t/370);
   return shelf+mass*(420+180*sin(.004*x+.003*z)+texture)
     +smooth((passRoad(x,z)-32)/76)*smooth(t/230)*texture*.46
 }
 function passPoint(x,z,a){pass.points.push({x,z:z+sweep(x),a})}
 for(let z=-3200;z>=pass.base;z-=10)passPoint(bend(z),z,PI);
 for(let j=0;j<=pass.turns;j++){
   const sign=j%2?-1:1,z=pass.base-j*250;
   for(let i=j?-820:50;i<=820;i+=10)passPoint(i*sign,z,sign*PI/2);
   if(j===pass.turns)break;
   for(let k=1;k<40;k++){
     const a=k*PI/40;
     passPoint(sign*(820+125*sin(a)),z-125+125*cos(a),sign*(PI/2+a))
   }
 }
 for(let i=0;i<pass.points.length-1;i++)pass.points[i].a=direction(pass.points[i],pass.points[i+1]);
 function surface(x,z,roaming,baseRelief=false){
   if(roaming&&z< -roamLimit)return passHeight(x,z);
   const offset=abs(x-danger.x),along=abs(z-danger.z);
   if(offset<85&&along<danger.halfLength){
     const deck=7.6*smooth(1-along/danger.lip)*smooth((32-offset)/16);
     if(offset<=32&&along<195)return 3+deck
   }
   const distance=roaming?roamRoad(x,z):road(x,z);
   if(distance<=34)return 3;
   let blend=smooth((distance-34)/132);
   if(offset<85&&along<danger.halfLength)blend*=Math.max(smooth((offset-32)/53),smooth((along-195)/45));
   const elevation=roaming?roamLandscape(x,z):landscape(x,z);
   if(baseRelief)return 3+(elevation-3)*blend;
   if(roaming)return 3+(elevation-3)*blend*smooth((z+roamLimit)/160);
   const town=urban(x,z);
   const lake=basin(x,z);
   const dry=lake?smooth((hypot(x-lake.x,z-lake.z)-118)/108):1;
   const west=(1-smooth((x+570)/420))*dry;
   return 3+(elevation-3)*blend*(1+.32*west)*(1-town*dry)
 }
 const height=(x,z)=>surface(x,z,false);
 const roamHeight=(x,z)=>surface(x,z,true);
 function natural(x,z){
   const hills=sin(x*.0048)*cos(z*.0052)+.52*sin((x+z)*.008)+.16*cos((x-z)*.014);
   const highland=smooth(hypot(x,z)/2300);
   const ravine=abs(x-360-205*sin(z*.0031)-74*sin(z*.006));
   const valley=-49*(1-smooth((ravine-44)/226));
   const mesa=68*smooth((z-250+95*sin(x*.005))/415)*(1-smooth((z-1050+140*cos(x*.004))/375));
   const spine=abs(x+790+260*sin(z*.0028));
   const ridge=(82+28*cos(z*.007))*(1-smooth(spine/525));
   const folds=9*sin(x*.013+sin(z*.009))*cos(z*.0095);
   return (16+28*highland)*hills+valley+mesa+ridge+folds+1.25*sin(x*.025)*cos(z*.022);
 }
 // Place shallow, level basins away from the road grid. Match the bank to the hills outside the waterline.
 const lakes=[],basins=new Map();
 const region=(x,z)=>Math.floor(x/400)*100+Math.floor(z/400);
 function shore(a,l){return 1+.081*sin(3*a+l.seed)+.053*cos(5*a-l.seed)+.024*sin(8*a)}
 function radius(l,x,z){
   const u=(x-l.x)/l.rx,v=(z-l.z)/l.rz;
   return Math.sqrt(u*u+v*v)/shore(atan2(v,u),l)
 }
 for(const [i,j] of [[0,0],[-1,0],[0,-1],[-1,-1],[1,1],[-2,-2],[2,-2],[-3,2],[3,0],[-4,-1],[0,3],[-1,-4],[3,3],[-4,3],[3,-4],[-4,-4],[2,4],[-2,4],[4,-2],[-5,1]]){
   let x=560*i+280,z=560*j+280;
   for(let k=0;k<6;k++){x=560*i+280+bend(z);z=560*j+280+bend(x)}
   const seed=lakes.length*2.37;
   const l={x,z,seed,rx:79+12*cos(seed),rz:71+13*sin(seed),y:natural(x,z)};
   lakes.push(l);
   for(let u=Math.floor((x-232)/400);u<=Math.floor((x+232)/400);u++)
     for(let v=Math.floor((z-232)/400);v<=Math.floor((z+232)/400);v++){
       const key=u*100+v;if(!basins.has(key))basins.set(key,[]);basins.get(key).push(l)
     }
 }
 function basin(x,z){
   const list=basins.get(region(x,z));
   if(list)for(const l of list)if((l.x-x)**2+(l.z-z)**2<232*232)return l
 }
 function water(x,z){
   const l=basin(x,z);return l&&radius(l,x,z)<1?l:null
 }
 function landscape(x,z){
   const l=basin(x,z);
   if(!l)return natural(x,z);
   const r=radius(l,x,z);
   if(r<=1)return l.y-.39*smooth((1-r)*4.5);
   const bank=l.y+Math.min(1.25,5*(r-1));
   const d=hypot(x-l.x,z-l.z),edge=d/r+6;
   return bank+(natural(x,z)-bank)*smooth((d-edge)/(232-edge))
 }
 // One bounded patch per cell. Use a separate seed so loot and opponents
 // retain their own random sequence. Long axis is local u.
 const blocks=[],lots=new Map();
 const lotKey=(x,z)=>Math.floor(x/100)*100+Math.floor(z/100);
 for(let i=-32;i<32;i++)for(let j=-32;j<32;j++){
   const x=i*100+50,z=j*100+50;
   if(urban(x,z)<1||road(x,z)<58||basin(x,z)||runway(x,z,65))continue;
   if([[-40,0],[40,0],[0,-40],[0,40]].some(([u,v])=>urban(x+u,z+v)<.98||basin(x+u,z+v)))continue;
   let seed=Math.imul(i+79,73856093)^Math.imul(j+97,19349663);
   seed=Math.imul(seed^(seed>>>16),0x45d9f3b)>>>0;
   if(seed%19===0)continue;
   const downtown=Math.max(...towns.map(([cx,cz,rx,rz],k)=>
     (k===0?1:k===1||k===3?.62:.29)*(1-smooth(hypot((x-cx)/rx,(z-cz)/rz)))));
   const style=seed%7;
   const w=21+(seed>>>4)%12,d=20+(seed>>>11)%13;
   const floors=style===0?2:style===1?3+(seed>>>18)%4:style===2?5+(seed>>>17)%5:
     5+(seed>>>18)%8+Math.round(downtown*(8+(seed>>>9)%32));
   const h=5.6+3.55*(floors-1);
   const b={x,z,w,d,h,seed,style};
   blocks.push(b);lots.set(lotKey(x,z),b)
 }
 function building(x,z,margin=0){
   const b=lots.get(lotKey(x,z));
   return b&&abs(x-b.x)<b.w+margin&&abs(z-b.z)<b.d+margin?b:null
 }
 function contactBlock(c,px,pz,dt){
   const b=building(c.x,c.z,2.3);
   if(!b||c.lift>b.h){c.wall=null;return}
   const dx=c.x-b.x,dz=c.z-b.z;
   const across=abs(px-b.x)>=b.w+2.3||abs(pz-b.z)<b.d+2.3&&b.w-abs(dx)<b.d-abs(dz);
   if(across)c.x=b.x+(dx>=0?1:-1)*(b.w+2.31);
   else c.z=b.z+(dz>=0?1:-1)*(b.d+2.31);
   const a=c.a-c.slip;
   const normal=across?sin(a):cos(a);
   const tangent=across?cos(a):sin(a);
   // Deflect along the facade so a head-on impact can be steered out of.
   c.a+=(across?-1:1)*Math.sign(normal*(tangent||1))*Math.min(.32,abs(normal));
   // Keep a consistent slide direction until the corner clears. Otherwise
   // aiming at a point behind the wall repeatedly cancels lateral movement.
   if(c.wall!==b||c.wallAxis!==across){
     c.wall=b;c.wallAxis=across;c.wallSide=Math.sign(tangent*c.v)||1;
     c.v*=1-.56*abs(normal)
   }
   if(abs(tangent)>.55)c.wallSide=Math.sign(tangent*c.v)||c.wallSide;
   const slide=c.wallSide*abs(c.v)*dt*Math.max(.45,abs(tangent));
   if(across)c.z=pz+slide;else c.x=px+slide
 }
 // Preserve the obstacle seed sequence when the district relief changes.
 const originalHeight=(x,z)=>surface(x,z,false,true);
 const roughGrid=new Array(roughSize*roughSize).fill(null);
 let roughSeed=8571;
 function roughRoll(){roughSeed=(Math.imul(roughSeed,1664525)+1013904223)>>>0;return roughSeed/4294967296}
 // Visit the original cells first to preserve all existing rock and mud locations.
 for(const outer of [false,true])for(let i=0;i<roughGrid.length;i++){
   const edge=Math.min(i%roughSize,Math.floor(i/roughSize),roughSize-1-i%roughSize,roughSize-1-Math.floor(i/roughSize));
   if((edge<(limit-roamLimit)/128)!==outer)continue;
   const x=(i%roughSize)*128-limit+30+Math.floor(roughRoll()*69);
   const z=Math.floor(i/roughSize)*128-limit+30+Math.floor(roughRoll()*69);
   if(roughRoll()>.74||road(x,z)<49||runway(x,z,40)||water(x,z)||
      water(x-25,z)||water(x+25,z)||water(x,z-25)||water(x,z+25))continue;
   if(hypot(originalHeight(x+8,z)-originalHeight(x-8,z),originalHeight(x,z+8)-originalHeight(x,z-8))>5)continue;
   const patch={x,z,swap:roughRoll()<.5,kind:roughRoll()<.5?1:2};
   if(urban(x,z)<.08&&hypot(height(x+8,z)-height(x-8,z),height(x,z+8)-height(x,z-8))<=5)roughGrid[i]=patch
 }
 function roughAt(x,z,margin=0){
   if(abs(x)>=limit||abs(z)>=limit)return 0;
   const p=roughGrid[Math.floor((x+limit)/128)+roughSize*Math.floor((z+limit)/128)];
   if(!p)return 0;
   const u=p.swap?z-p.z:x-p.x,v=p.swap?x-p.x:z-p.z;
   if((u/(25+margin))**2+(v/(11+margin))**2>1)return 0;
   return p.kind===2&&abs(u)<4-margin?0:p.kind
 }
 const tiers=[1,2,3,4,5,6,7,8,9,10,7,9,8,9,6,4,10,10,4,9];
 // Preserve the original model indices and fill each tier to ten cars.
 for(let level=1;level<=10;level++){
   const existing=tiers.filter(t=>t===level).length;
   for(let i=existing;i<10;i++)tiers.push(level)
 }
 const trailStart=tiers.length;
 for(let i=0;i<50;i++)tiers.push(1+Math.floor(i/5));
 const isOffroad=model=>model>=trailStart&&model<tiers.length;
 const fieldSize=50,dropMin=300,dropMax=360,dropSpacing=95;
 // Open-world bypass around the garage. Keep the battle road grid unchanged.
 function bypass(u){return 76*Math.exp(-u*u/17600)}
 function avenue(u,lane,cross){
   return 560*lane+bend(u)+(lane?0:(cross?-1:1)*bypass(u))
 }
 function roamRoad(x,z){
   if(z< -roamLimit)return passRoad(x,z);
   const i=Math.round((x-bend(z))/560),j=Math.round((z-bend(x))/560);
   return Math.min(abs(x-avenue(z,i,false)),abs(z-avenue(x,j,true)))
 }
 function roamLandscape(x,z){
   const r=hypot(x,z);
   if(r<86)return 3;
   let h=landscape(x,z);
   if(r<205)return 3+(h-3)*smooth((r-86)/119);
   const l=basin(x,z),dry=l?smooth((hypot(x-l.x,z-l.z)-112)/112):1;
   if(!dry)return h;
   const city=smooth((930-hypot(x-2010,z+340))/340);
   h+=(3-h)*city*dry;
   const fields=smooth((z-970)/410)*smooth((abs(x)-400)/420);
   if(fields){
     const level=12+7*sin(x*.003)+6*cos(z*.004);
     const terrace=4*(Math.floor(level/4)+smooth((level%4+4)%4/4));
     h+=(terrace-h)*fields*dry*.94
   }
   if(z< -1260){
     const rim=z+2280-205*sin(x*.003)-62*sin(x*.011);
     const crest=1-smooth((rim+20)/43);
     const pass=smooth((roamRoad(x,z)-14)/98);
     h+=dry*(34+92*pass)*crest*smooth((z+3190)/360)*smooth((x+1400)/550)
   }
   return h
 }
 // Free-roam tyre and suspension model. Speeds are signed metres per second.
 const surfaces={
   asphalt:{grip:1,rolling:.5,drag:0,rough:0},
   gravel:{grip:.76,rolling:1.15,drag:.00065,rough:.011},
   dirt:{grip:.63,rolling:1.35,drag:.00145,rough:.022},
   field:{grip:.49,rolling:1.85,drag:.0029,rough:.029},
   lake:{grip:.37,rolling:2.15,drag:.007,rough:.012}
 };
 function surfaceAt(x,z){
   if(water(x,z))return "lake";
   const d=roamRoad(x,z);
   if(d<10.2||runway(x,z)||abs(x)<38&&abs(z+13)<40||abs(x)<9&&abs(z+53)<21)return "asphalt";
   if(d<13)return "gravel";
   return abs(x)>740&&z>1230?"field":"dirt"
 }
 function resetDynamics(c){
   Object.assign(c,{yaw:0,pathRate:0,wheelAngle:0,pedal:0,jet:0,braking:false,drifting:false,shoveX:0,shoveZ:0,
     bodyPitch:0,bodyRoll:0,heave:0,bodyPitchRate:0,bodyRollRate:0,heaveRate:0,
     tyrePath:[0,0,0,0],travel:0,reverseDelay:0,surface:surfaceAt(c.x,c.z)})
 }
 function suspension(c,dt,forward,lateral,bump){
   function spring(key,target,frequency,damping){
     const rate=key+"Rate";
     c[rate]+=((target-c[key])*frequency*frequency-2*damping*frequency*c[rate])*dt;
     c[key]+=c[rate]*dt
   }
   spring("bodyPitch",cap(forward*.00235,-.047,.032),15,.72);
   spring("bodyRoll",cap(-lateral*.0042,-.064,.064),12,.68);
   spring("heave",bump,23,.58)
 }
 function tyres(s,c,dt,steer,throttle,boost,slide,height){
   dt=Math.min(dt,.05);
   const speed=abs(c.v),sign=Math.sign(c.v),spec=s.handling;
   const ground=surfaces[c.surface=s.track?s.track.surface(c.x,c.z):surfaceAt(c.x,c.z)];
   const grip=spec.grip*ground.grip;
   const brake=throttle<0&&c.v>0||throttle>0&&c.v<0;
   c.braking=brake||slide;
   c.drifting=slide&&speed>5;
   const reversing=steer*c.steer<0;
   const responseSpeed=steer===0?26:reversing?32:(8+spec.steering*1.4)/(1+.007*speed);
   c.steer+=(steer-c.steer)*(1-Math.exp(-dt*responseSpeed));
   if(!steer&&abs(c.steer)<.002)c.steer=0;
   const dx=sin(c.a-c.slip),dz=cos(c.a-c.slip);
   const rise=(height(c.x+dx*1.5,c.z+dz*1.5)-height(c.x-dx*1.5,c.z-dz*1.5))/3;
   const grade=9.81*rise/Math.hypot(1,rise);
   const jet=boost&&c.boost>0&&c.v>4&&!brake;
   c.boost=cap(c.boost+dt*(jet?-.23:boost?0:.043),0,1);
   if(throttle>=0)c.reverseDelay=0;
   else if(brake)c.reverseDelay=.23;
   else c.reverseDelay=Math.max(0,c.reverseDelay-dt);
   const pedal=brake||c.reverseDelay?0:throttle;
   c.pedal+=(pedal-c.pedal)*(1-Math.exp(-dt*(pedal?18:28)));
   if((!pedal&&abs(c.pedal)<.01)||brake)c.pedal=0;
   c.jet=jet?1-(1-c.jet)*Math.exp(-dt*12):0;
   const torque=c.pedal*(c.pedal>0?s.roamAccel:5.4);
   const drive=brake?-sign*Math.min(spec.brake*ground.grip,grip*1.12):cap(torque,-grip,grip);
   // Braking and acceleration share the tyres' available grip with cornering.
   const load=Math.min(1,abs(drive)/grip);
   const lateralLimit=grip*Math.sqrt(1-(brake?.86:.48)*load*load)*(slide?.68:1);
   // Limit steering travel before applying input. Even at high speed a short
   // tap then uses only a fraction of the available cornering force.
   const limit=lateralLimit/Math.max(4,speed);
   const lock=Math.min(.51,Math.atan(spec.wheelbase*limit*1.14/Math.max(speed,1)));
   const input=c.steer*(.78+.22*abs(c.steer));
   c.wheelAngle=input*lock;
   const demand=c.v*Math.tan(c.wheelAngle)/spec.wheelbase;
   const turn=cap(demand,-limit,limit);
   const counter=sign*steer*c.slip<-.06;
   const driftAngle=sign*input*spec.slipGain*cap((speed-5)/10,0,1);
   // Turn the velocity vector with the tyres. Let the chassis rotate
   // relative to it so initiating a drift cannot steer the car backwards.
   const response=c.drifting?12:counter||turn*c.pathRate<0?32:steer?24:31;
   const previous=c.pathRate;
   c.pathRate+=(turn-previous)*(1-Math.exp(-dt*response*Math.sqrt(ground.grip)));
   c.pathRate=cap(c.pathRate,-limit,limit);
   const desiredSlip=c.drifting?driftAngle:c.pathRate*speed*.0028*(1.5-ground.grip*.5);
   const recovery=c.drifting?4.1:spec.recovery*(counter?1.45:1);
   const slipRate=cap((desiredSlip-c.slip)*recovery,-1.1,1.1);
   const yawTarget=c.pathRate+slipRate;
   c.yaw+=(yawTarget-c.yaw)*(1-Math.exp(-dt*(c.drifting?16:counter?31:26)));
   const rate=c.pathRate;
   c.slip=cap((c.slip+(c.yaw-rate)*dt)*Math.min(1,speed/3),-.96,.96);
   c.a+=c.yaw*dt;
   const resistance=ground.rolling+(ground.drag+s.roamAccel/(s.roamMax*s.roamMax))*speed*speed+
     (slide?4:0)+(throttle?0:.72)+abs(Math.sin(c.slip))*abs(rate*c.v)*.55;
   const before=c.v;
   const requested=drive+13*c.jet-grade;
   const next=before+dt*requested;
   c.v=cap(Math.sign(next)*Math.max(0,abs(next)-resistance*dt),-12,s.roamMax+22);
   if((brake&&before*c.v<=0)||(!throttle&&speed<.06&&abs(grade)<1.8))c.v=0;
   const bump=ground.rough*Math.min(1,speed/12)*(.62*sin(c.travel*1.4)+.38*sin(c.travel*3.2));
   suspension(c,dt,(c.v-before)/dt,rate*c.v,bump);
   for(let i=0;i<4;i++){
     const path=c.v*cos(c.slip)+(i%2?1:-1)*.79*c.yaw;
     if(i<2||!slide)c.tyrePath[i]+=dt*path/(i<2?cos(c.wheelAngle):1)
   }
 }
 // Resolve only the closing velocity along the impact normal. Sideways
 // momentum decays with tyre grip instead of reversing the whole vehicle.
 function contact(c,nx,nz,depth,vx=0,vz=0){
   c.x+=nx*depth;c.z+=nz*depth;
   const dx=sin(c.a-c.slip),dz=cos(c.a-c.slip);
   const closing=(c.v*dx+c.shoveX-vx)*nx+(c.v*dz+c.shoveZ-vz)*nz;
   if(closing>=0)return;
   const impulse=-closing*1.12,along=nx*dx+nz*dz,side=nx*dz-nz*dx;
   c.v+=impulse*along;
   c.shoveX+=impulse*(nx-along*dx);c.shoveZ+=impulse*(nz-along*dz);
   c.yaw+=cap(side*impulse*.023,-.66,.66);
   c.bodyRollRate+=cap(-side*impulse*.042,-.88,.88);
   c.bodyPitchRate+=cap(along*impulse*.032,-.82,.82)
 }
 function match(random=Math.random,roam=false){
   const rand=n=>n*random(),point=(c,r,a)=>({x:c.x+sin(a)*r,z:c.z+cos(a)*r});
   const center={x:0,z:0},cars=[],boxes=[],duels=[],finishers=[];
   const zone={...center,radius:3600,initial:3600,final:1320,delay:15,speed:19,grace:5};
   const radiusAt=t=>Math.max(zone.final,zone.initial-zone.speed*Math.max(0,t-zone.delay));
   const s={zone,cars,boxes,duels,finishers,phase:"hunt",time:0,alive:fieldSize,wins:0,notice:"",until:0,ready:0,view:0};
   function tell(text,t=3){s.notice=text;s.until=s.time+t}
   function equip(c,model){
     if(c===me&&c.model!==model)s.change={at:s.time,from:c.model,to:model};
     c.model=model;c.level=tiers[model]
   }
   const pick=list=>list[Math.floor(rand(list.length))];
   const models=Array.from({length:11},(_,n)=>tiers.flatMap((l,i)=>l===n?[i]:[]));
   function upgradeModel(c,opponent){
     const pool=models[Math.min(10,c.level+1)];
     const choices=pool.filter(id=>id!==opponent.model&&id!==c.model);
     return choices.length>1?pick(choices):choices[0]??pool[0]
   }
   function shuffle(list){
     for(let i=list.length-1;i>0;i--){
       const j=Math.floor(rand(i+1));[list[i],list[j]]=[list[j],list[i]]
     }
     return list
   }
   const starters=shuffle([...models[1]]);
   const roadPoint=(u,lane,swap,offset=0)=>{
     const v=bend(u)+560*lane+offset;
     return swap?{x:u,z:v}:{x:v,z:u}
   };
   const u=rand(1600)-800,lane=pick([-1,0,1]),swap=random()<.5,sign=pick([-1,1]);
   const ahead=(d,offset)=>roadPoint(u+sign*d,lane,swap,offset);
   const spawn=ahead(0);
   const hot=Array.from({length:3+Math.floor(rand(3))},(_,i)=>point(center,960+rand(1800),i*2.4+rand(1.6)));
   const roster=Array.from({length:roam?1:fieldSize},(_,i)=>starters[i%starters.length]);
   // Keep an opening rival near the default drop without changing the fleet.
   const nearby=roam?null:ahead(85+rand(60),pick([-6,6]));
   const nearSlot=nearby?roster.findIndex((id,i)=>i>0&&isOffroad(id)===(district(nearby.x,nearby.z)===districts[0])):-1;
   function landing(model){
     const trail=isOffroad(model),city=!trail&&random()<.5;
     function valid(p){
       return range(p,zone)<zone.initial-150&&range(p,spawn)>350&&
         !water(p.x,p.z)&&!roughAt(p.x,p.z,5)&&!building(p.x,p.z,7)&&!runway(p.x,p.z,10)&&
         cars.every(b=>range(b,p)>185)
     }
     for(let k=0;k<120;k++){
       let p=k<24&&random()<.4?point(pick(hot),100+rand(430),rand(2*PI)):
         point(center,360+rand(2850),rand(2*PI));
       if(trail){
         if(district(p.x,p.z)!==districts[0]||isPaved(p.x,p.z))continue;
         if(hypot(height(p.x+5,p.z)-height(p.x-5,p.z),height(p.x,p.z+5)-height(p.x,p.z-5))>4)continue
       }else if(city&&k<40){
         if(urban(p.x,p.z)<=.55){
           const [x,z,rx,rz]=pick(towns);
           p={x:x+(random()-.5)*rx*1.5,z:z+(random()-.5)*rz*1.5}
         }
         const axis=random()<.5?"x":"z";
         p[axis]=Math.round(p[axis]/100)*100;
         if(district(p.x,p.z)!==districts[2])continue
       }else{
         const [axis,offset]=pick(expressRoutes);
         p=roadPoint(axis?p.x:p.z,offset/560,axis,rand(8)-4)
       }
       if(valid(p))return p
     }
     // A crowded landing zone must never force an unsafe last sample.
     for(let x=-3000;x<=3000;x+=200)for(let z=-3000;z<=3000;z+=200){
       const p={x,z};
       if(valid(p)&&(district(x,z)===districts[0])===trail)return p
     }
     throw Error("No clear landing area")
   }
   for(let i=0;i<roster.length;i++){
     const p=i===0?spawn:i===nearSlot?nearby:landing(roster[i]);
     const style=pick(["猎手","搜集者","冲刺手","截击手","领航员","守圈手","机会派"]);
     const level=1;
     cars.push({...p,id:i,
       a:i===0?direction(spawn,ahead(45)):i===nearSlot?direction(p,ahead(240)):rand(2*PI),
       outside:0,v:0,level,model:roster[i],alive:true,duel:null,cd:i?8+rand(8):20,boost:1,
       style,skill:.84+rand(.145),search:(style==="搜集者"?395:style==="猎手"?165:250)+rand(75),
       launchSpeed:(style==="冲刺手"?5:10)+rand(9),steer:0,slip:0})
   }
   function ground(c){
     Object.assign(c,{lift:0,vy:0,airTime:0,airMetres:0,impact:0,landed:-10,pitch:0,bank:0})
   }
   cars.forEach(ground);
   const me=s.me=cars[0];
   if(roam){
     s.roamAccel=10;s.roamMax=78;s.handling={grip:14,brake:16,recovery:5,wheelbase:2.7,steering:4,slipGain:.58};
     s.roam=true;s.phase="roam";s.alive=1;
     s.relocate=({x,z,a})=>{
       ground(me);Object.assign(me,{x,z,a,v:0,steer:0,slip:0,boost:1});
       resetDynamics(me);s.ready=s.time;s.cameraMode=null
     };
     s.relocate({x:0,z:0,a:atan2(bend(10),10)})
   }
   // Reserve random high-tier rolls for later waves, never specific models.
   const waves=[[],[],[]];
   s.dropCap=4;
   function drop(p,level){
     if(level>4){
       waves[Math.floor((level-5)/2)].push(level);
       level=random()<.6?2:3
     }
     boxes.push({...p,level,model:pick(models[level]),used:false})
   }
   if(!roam){
     const p=ahead(37+rand(42),rand(7)-3.5);
     drop(p,pick([2,2,2,2,2,2,2,3,3,3,3,4]))
   }
   const count=roam?0:dropMin+Math.floor(rand(dropMax-dropMin+1));
   for(let k=0;boxes.length<count&&k<count*12;k++){
     const clustered=random()<.23;
     const p=clustered?point(pick(hot),rand(460),rand(2*PI)):
       random()<.55?roadPoint(rand(2*zone.initial)-zone.initial,Math.floor(rand(13))-6,random()<.5,rand(20)-10):
       {x:rand(2*zone.initial)-zone.initial,z:rand(2*zone.initial)-zone.initial};
     if(range(p,zone)>zone.initial-150||water(p.x,p.z)||runway(p.x,p.z,10)||roughAt(p.x,p.z,5)||building(p.x,p.z,7)||range(p,spawn)<185||
        boxes.some(b=>(p.x-b.x)**2+(p.z-b.z)**2<dropSpacing**2))continue;
     // Reserve 80% of random slots for low tiers. Rescale the rest to
     // preserve the existing hotspot advantage and relative tier weights.
     const lowShare=.8,roll=random(),rare=clustered?.06:.03;
     const tierRoll=(roll-lowShare)/(1-lowShare);
     let level;
     if(roll<lowShare)level=roll<lowShare*.6?2:3;
     else if(tierRoll<rare)level=tierRoll<rare*.08?10:tierRoll<rare*.33?9:8;
     else level=2+Math.floor(((tierRoll-rare)/(1-rare))**(clustered?1.45:2.15)*6);
     drop(p,level)
   }
   function unlockDrops(){
     while(s.dropCap<10){
       const wave=(s.dropCap-4)/2;
       if(s.time+1e-8<30*(wave+1))break;
       s.dropCap+=2;
       // Upgrade existing low-tier drops in place. Never respawn a claimed box.
       const slots=shuffle(boxes.slice(1).filter(b=>!b.used&&b.level<4&&range(b,zone)<zone.radius-26));
       for(const level of waves[wave]){
         const box=slots.pop();
         if(!box)break;
         box.level=level;box.model=pick(models[level])
       }
     }
   }
   function nearest(c,items,filter,r){
     let best;
     for(const b of items)if(filter(b)){const d=range(c,b);if(d<r){r=d;best=b}}
     return best;
   }
   const free=b=>b.alive&&!b.duel&&!b.lift;
   const eligible=c=>free(c)&&!(c===me&&s.reward)&&range(c,zone)<zone.radius-170;
   const open=()=>s.phase==="hunt"&&radiusAt(s.time+7)>zone.final;
   s.rival=()=>open()&&eligible(me)&&nearest(me,cars,b=>b!==me&&eligible(b),170);
   s.box=()=>s.phase==="hunt"&&!s.reward&&free(me)&&nearest(me,boxes,b=>!b.used,26);
   s.pick=()=>{
     const box=s.box();if(!box)return false;
     box.used=true;s.collected=(s.collected||0)+1;equip(me,box.model);tell("空投已领取  ·  Lv."+me.level,1.5);return true
   };
   // Use the same signed bearing for everyone, including computer drivers.
   // Keep navigation, AI route planning and scoring on the same simulation clock.
   const revealDelay=3;
   s.visibleGoal=(c=me)=>{
     const race=c.duel;
     return s.time+1e-8<(race?race.go:s.ready)?null:(race?.goal||s.goal||null)
   };
   function start(a,b){
     if(!open()||!eligible(a)||!eligible(b)||a===b)return;
     const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
     let angle=direction(a,b)+PI/2;
     if(random()<.5)angle+=PI;
     const r=640+rand(400);
     let goal=point(mid,r,angle);
     const inside=p=>range(p,zone)<radiusAt(s.time+27)-55;
     if(!inside(goal))goal=point(mid,r,angle+PI);
     if(!inside(goal))goal=point(mid,Math.min(r,range(mid,zone)+600),direction(mid,zone));
     if(roughAt(goal.x,goal.z,5)||building(goal.x,goal.z,9)){
       // Slide along the original bearing to preserve equal duel distances.
       for(const offset of [-36,36,-64,64,-105,105,-150,150]){
         const clear=point(goal,offset,direction(mid,goal));
         if(inside(clear)&&!water(clear.x,clear.z)&&!roughAt(clear.x,clear.z,5)&&!building(clear.x,clear.z,9)){goal=clear;break}
       }
     }
     const d={a,b,goal,go:s.time+revealDelay};
     a.duel=b.duel=d;duels.push(d);
     if(a===me||b===me){
       s.launch={at:s.time,go:d.go,incoming:b===me};s.until=0
     }
   }
   s.challenge=()=>{const b=s.rival();if(b)start(me,b);return !!b};
   function final(){
     if(s.reward)s.claim(false);
     s.feedUntil=0;s.phase="final";s.ready=s.time+revealDelay;
     duels.length=0;
     // A rolling finish beyond the old boundary, well inside the terrain.
     const angle=rand(2*PI),distance=zone.final+650+rand(550);
     for(let i=0;i<24;i++){
       const p=point(zone,distance,angle+i*PI/12);
       if(!water(p.x,p.z)&&!roughAt(p.x,p.z,5)&&!building(p.x,p.z,9)){s.goal=p;break}
     }
     if(!s.goal)s.goal={x:bend(distance),z:distance};
     for(const c of cars){c.duel=null;c.outside=0}
     s.launch={at:s.time,go:s.ready};s.until=0
   }
   function check(){
     if(s.phase==="hunt"&&s.alive===1){
       s.reward=null;me.rank=1;finishers.push(me);s.phase="over"
     }
   }
   function expire(c){
     const d=c.duel;
     if(d){
       d.a.duel=d.b.duel=null;
       duels.splice(duels.indexOf(d),1);
       const survivor=d.a===c?d.b:d.a;
       survivor.cd=s.time+4;
       if(survivor===me){s.launch=null;tell("对手出圈淘汰 · 单挑结束")}
     }
     c.alive=false;c.rank=s.alive--;c.out=true;
     s.feed={out:c.model};s.feedUntil=s.time+3;
     if(c===me){s.reward=null;s.phase="over"}
   }
   s.claim=swap=>{
     const reward=s.reward;
     if(!reward||s.phase!=="hunt"||!me.alive)return false;
     const keep=swap==="keep";
     if(!keep)equip(me,swap?reward.model:reward.upgrade);
     s.reward=null;
     me.cd=s.time+9;tell(keep?"已放弃换车  ·  保留当前座驾":"当前座驾  ·  Lv."+me.level,1.5);
     return true
   };
   function duelChoice(winner,loser){
     // Compare the same two offers a human would see, without rerolling the upgrade.
     const upgrade=upgradeModel(winner,loser);
     if(loser.level<winner.level||loser.model===winner.model)return upgrade;
     const bias=terrainBias(winner.x,winner.z);
     // A clear terrain match can outweigh one level, never two.
     const score=id=>tiers[id]+(isOffroad(id)?.7:-.7)*bias;
     return score(loser.model)>score(upgrade)?loser.model:upgrade
   }
   function resolve(d,w){
     const lost=w===d.a?d.b:d.a;
     lost.alive=false;lost.rank=s.alive--;lost.duel=w.duel=null;
     duels.splice(duels.indexOf(d),1);w.cd=s.time+4;
     if(lost===me){s.phase="over";s.defeat={model:w.model};equip(w,duelChoice(w,lost));return}
     if(w===me){
       s.wins++;s.launch=null;s.until=0;
       s.reward={model:lost.model,level:lost.level,upgrade:upgradeModel(me,lost),start:s.time,end:s.time+8};
       return
     }
     s.feed={winner:w.model,loser:lost.model};s.feedUntil=s.time+3;
     equip(w,duelChoice(w,lost));
   }
   // Estimate arrival from current heading and speed, without reading player inputs.
   function eta(c,p,dist){
     const turn=1-cos(direction(c,p)-c.a);
     return dist/(24+c.level*2.5+Math.max(0,c.v)*.25)+turn*1.7
   }
   // Read visible motion and terrain only. Never use an unrevealed finish.
   function opening(c,b,d){
     if(d>600)return "";
     if(c.style==="守圈手"&&zone.radius-range(b,zone)<640&&range(c,zone)+60<range(b,zone)
       &&b.v>9&&cos(direction(b,zone)-b.a+b.slip)>.55)return "卡圈";
     if(c.style==="机会派"&&d<400&&b.v<13&&(roughAt(b.x,b.z)||water(b.x,b.z)))return "趁隙追击";
     return ""
   }
   function clearLine(c,p){
     for(let i=1;i<=8;i++){
       const x=c.x+(p.x-c.x)*i/8,z=c.z+(p.z-c.z)*i/8;
       if(building(x,z,5)||water(x,z)||roughAt(x,z,2))return false
     }
     return true
   }
   // Keep the current district decisive, but soften the preference at its edges.
   function terrainBias(x,z){
     const vote=(u,v)=>district(u,v)===districts[0]?1:-1;
     return (5*vote(x,z)+vote(x+85,z)+vote(x-85,z)+vote(x,z+85)+vote(x,z-85))/9
   }
   function plan(){
     for(const c of cars){
       if(c===me||c.nextPlan>s.time||!free(c))continue;
       // Distribute the AI drivers' planning over a quarter second.
       c.nextPlan=s.time+(c.nextPlan===undefined?(1+c.id%15)/60:.25)-1e-8;
       const hunter=c.style==="猎手",collector=c.style==="搜集者",ambush=c.style==="截击手";
       const margin=zone.radius-range(c,zone);
       const retreat=margin<(c.tactic==="回圈"?450:240+Math.max(0,c.v)*2);
       if(retreat){
         c.target=zone;c.tactic="回圈";continue
       }
       const ready=open()&&c.cd<=s.time;
       const bias=terrainBias(c.x,c.z),preferTrail=bias>0;
       const trail=isOffroad(c.model);
       let threat,rival,loot,move,closest=330,bestCost=Infinity,bestLoot=0,rivalRisk=Infinity,edge=0;
       for(const b of cars){
         if(b===c||b.cd>s.time||!eligible(b))continue;
         const d=range(c,b),gap=b.level-c.level;
         // Compare both vehicles on local terrain, without looking at the future finish.
         const advantage=(Number(trail)-Number(isOffroad(b.model)))*bias;
         const risk=gap-2.6*advantage;
         const badMatch=advantage<-.5&&gap>0||advantage>.5&&gap>3;
         if((badMatch||risk>=(hunter?4:collector?2:3))&&d<closest){threat=b;closest=d}
         if(badMatch)continue;
         const opportunity=opening(c,b,d);
         const cost=eta(c,b,d)-(opportunity?4:0)+risk*(hunter?1.55:.82)+(b===c.mark?-1.8:0)
           +(range(b,zone)>zone.radius-350?4:0);
         if(cost<bestCost){
           bestCost=cost;rival=b;move=opportunity;rivalRisk=risk;edge=advantage
         }
       }
       c.mark=rival;
       const gap=rival?range(c,rival):Infinity;
       const radius=c.search+(collector?155:0);
       const needSwitch=isOffroad(c.model)!==preferTrail;
       for(const b of boxes){
         if(b.used||b.level<c.level||(b===boxes[0]&&s.time<8))continue;
         const dist2=(c.x-b.x)**2+(c.z-b.z)**2;
         if(dist2>radius*radius)continue;
         const match=isOffroad(b.model)===preferTrail;
         const gain=b.level-c.level;
         // A lateral swap is worthwhile only nearby, away from ambiguous district edges.
         if(!gain&&(!match||!needSwitch||abs(bias)<.5||dist2>180*180))continue;
         const dist=Math.sqrt(dist2),time=dist<26?0:eta(c,b,dist);
         if(range(b,zone)>radiusAt(s.time+time)-145)continue;
         const beaten=dist>=26&&cars.some(o=>o!==c&&free(o)&&o.level<b.level&&range(o,b)<dist*1.3
           &&eta(o,b,range(o,b))+.85<time&&cos(direction(o,b)-o.a)>.65);
         const fit=(match?1:-1)*abs(bias);
         const value=gain?gain*(1+.32*fit):.65;
         const score=value/(time+2)*(beaten?.12:1)*(c.target===b?1.28:1);
         if(score>bestLoot){bestLoot=score;loot=b}
       }
       if(loot&&range(c,loot)<26){
         loot.used=true;equip(c,loot.model);
         // Re-evaluate both cars after a swap before committing to a duel.
         c.nextPlan=s.time;c.target=null;c.mark=null;continue
       }
       const canChallenge=ready&&gap<(hunter||edge>.5?169:145);
       if(threat&&closest<290&&(!rival||s.time<95)&&!(canChallenge&&rivalRisk<=0)){
         // Blend the escape vector toward the safe side of the circle.
         const away=direction(threat,c),inward=direction(c,zone);
         const a=atan2(sin(away)+.65*sin(inward),cos(away)+.65*cos(inward));
         c.target=point(c,215,a);c.tactic="避战";continue
       }
       const upgrade=loot&&(collector||!ready||gap>260||bestLoot>(hunter?.85:.42));
       if(canChallenge&&(!upgrade||rivalRisk<=0)){
         start(c,rival);if(c.duel)continue
       }
       if(upgrade){c.target=loot;c.tactic="抢车包";continue}
       if(rival){
         if(ready&&move){
           const p=move==="卡圈"?point(rival,cap(rival.v*3.8,85,205),rival.a-rival.slip):{x:rival.x,z:rival.z};
           if(range(p,zone)<radiusAt(s.time+4)-160&&(move!=="卡圈"||clearLine(c,p))){
             c.target=p;c.tactic=move;continue
           }
         }
         const lead=Math.min(ambush?6:2.3,gap/(ambush?46:82))*Math.max(0,rival.v);
         const intercept=point(rival,lead,rival.a-rival.slip);
         c.target=range(intercept,zone)<radiusAt(s.time+3)-140?intercept:zone;
         c.tactic=c.target===zone?"回圈":ambush&&lead>40?"截击":"追猎"
       }else{c.target=center;c.tactic="巡航"}
     }
   }
   // Hold the passing side until clear. Do not swerve around a car at the finish.
   function overtake(c,goal,remaining){
     if(remaining<90||c.v<15)return;
     const a=direction(c,goal),ux=sin(a),uz=cos(a);
     let nearest=55,blocker;
     for(const b of cars){
       if(b===c||!b.alive||b.rank||b.lift||b.v>c.v-4)continue;
       const x=b.x-c.x,z=b.z-c.z,along=x*ux+z*uz;
       if(along<3||along>=nearest||abs(x*uz-z*ux)>4)continue;
       if(b.v>6&&cos(b.a-b.slip-a)<.7)continue;
       nearest=along;blocker=b
     }
     if(!blocker)return;
     const side=(blocker.x-c.x)*uz-(blocker.z-c.z)*ux>0?-1:1;
     for(const offset of [side*9,-side*9]){
       const p=point(c,Math.max(21,nearest),a);
       p.x+=uz*offset;p.z-=ux*offset;
       if(s.phase==="hunt"&&range(p,zone)>radiusAt(s.time+2)-60)continue;
       if(clearLine(c,p)&&!cars.some(b=>b!==c&&b.alive&&!b.rank&&range(b,p)<6))return p
     }
   }
   // Compare short two-leg paths. Keep a chosen line for several steering ticks.
   function raceLine(c,goal,remaining){
     if(c.passGoal===goal&&s.time<c.passUntil&&range(c,c.passPoint)>6
       &&cos(direction(c,c.passPoint)-direction(c,goal))>.28)return c.passPoint;
     if(c.passGoal!==goal||s.time>=c.scanAt){
       c.passGoal=goal;c.scanAt=s.time+.2;c.passUntil=0;
       const lane=overtake(c,goal,remaining);
       if(lane){
         c.tactic="变线超车";c.nextLine=0;c.passPoint=lane;c.passUntil=s.time+Math.min(1.4,range(c,lane)/c.v+.2);
         return lane
       }
     }
     return vehicleLine(c,goal,remaining,true)
   }
   // Compare routes over the same distance, including the cost of rejoining the target.
   function vehicleLine(c,goal,remaining,racing){
     if(remaining<(racing?110:85)){
       if(racing)c.tactic="冲线";
       c.nextLine=0;
       return goal
     }
     const bearing=direction(c,goal);
     if(c.nextLine>s.time&&c.routeModel===c.model&&c.racingLine===racing&&
        (racing?c.destination===goal:range(c.destination,goal)<85)&&
        range(c,c.waypoint)>28&&cos(direction(c,c.waypoint)-bearing)>.4)
       return c.waypoint===c.destination?goal:c.waypoint;
     const trail=isOffroad(c.model),span=Math.min(365,remaining),ahead=point(c,span,bearing);
     const navigator=c.style==="领航员",speedster=c.style==="冲刺手";
     const hunting=s.phase==="hunt",margin=zone.radius-range(c,zone);
     const urgent=hunting&&margin<330;
     let best=Infinity,line=goal,action="直攻";
     function compare(path,turn){
       let cost=turn*(speedster?31:16),paved=0,fast=0,valley=0,dirt=0;
       let a=c,prev=height(c.x,c.z),travel=0;
       for(const b of path){
         const length=range(a,b);
         if(length<.1)continue;
         const n=Math.ceil(length/(racing?27:38)),step=length/n;
         for(let i=1;i<=n;i++){
           const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
           const h=height(x,z),grade=(h-prev)/step;
           const surface=isPaved(x,z),highway=surface&&express(x,z);
           const basin=!surface&&district(x,z)===districts[0];
           if(surface)paved+=step;else dirt+=step;
           if(highway)fast+=step;
           if(basin)valley+=step;
           // Prefer fast asphalt for sports cars and open valley floors for 4x4s.
           const terrain=trail?(surface?1.19:basin?.79:.91):
             highway?.68:surface?(navigator?.76:.81):1.29;
           cost+=step*(terrain+(water(x,z)?1.3:0)+Math.max(0,grade-.14)*(trail?.42:.72)
             +Math.max(0,abs(grade)-.47)*.8);
           if(building(x,z,6))cost+=135;
           if(!surface&&roughAt(x,z,3))cost+=navigator?46:speedster?22:34;
           travel+=step;
           if(hunting&&hypot(x-zone.x,z-zone.z)>radiusAt(s.time+travel/42)-45)cost+=75;
           if(cost>=best)return;
           prev=h
         }
         a=b
       }
       if(cost<best){
         best=cost;line=path.length===1?goal:path[0];
         action=fast>span*.35?"高速":paved>span*.35?"公路":valley>dirt*.5?"山谷":"土路"
       }
     }
     compare([ahead],0);
     for(const offset of urgent?[-.25,.25]:[-.28,.28,-.54,.54]){
       compare([point(c,span*.47,bearing+offset),ahead],abs(offset))
     }
     // Follow the actual road centreline through bends instead of sampling only straight chords.
     if(!trail&&!urgent){
       for(const cross of [false,true]){
         const u=cross?c.x:c.z,v=cross?c.z:c.x;
         const delta=(cross?ahead.x:ahead.z)-u;
         if(abs(delta)<span*.56)continue;
         const sign=Math.sign(delta),lane=Math.round((v-bend(u))/560);
         const along=Math.min(abs(delta)*.8,span*.76);
         const pathAt=t=>roadPoint(u+sign*t,lane,cross);
         const join=Math.min(65,along*.55),entry=pathAt(join);
         if(range(c,entry)>span*.47||range(entry,goal)>remaining-15)continue;
         const path=[entry];
         for(let t=join+55;t<along-15;t+=55)path.push(pathAt(t));
         path.push(pathAt(along),ahead);
         compare(path,abs(Math.sin(direction(c,entry)-bearing)))
       }
     }
     c.destination=goal;c.routeModel=c.model;c.racingLine=racing;
     c.nextLine=s.time+(racing?.65:.9);c.waypoint=line;c.routeSurface=action;
     if(racing)c.tactic=action;
     return line
   }
   function drive(c,dt,keys){
     const height=s.track?.height||(roam?roamHeight:Wilds.height),road=s.track?.road||(roam?roamRoad:Wilds.road);
     const ai=c!==me,d=c.duel,goal=s.visibleGoal(c);
     if(c.rank||(roam&&s.time<s.ready))return;
     let steer=Number(!!keys.a)-Number(!!keys.d),throttle=keys.w?1:keys.s?-1:0,boost=keys.shift,slide=keys[" "];
     if(ai){
       const aim=goal||c.target||center;
       let target=goal?raceLine(c,goal,range(c,goal)):d||s.phase==="final"?aim:vehicleLine(c,aim,range(c,aim),false);
       if(!s.track&&urban(c.x,c.z)>.1){
         const a=direction(c,target),reach=Math.min(range(c,target),72);
         for(let r=5;r<reach;r+=7){
           const b=building(c.x+sin(a)*r,c.z+cos(a)*r,5);
           if(!b)continue;
           const dx=c.x-b.x,dz=c.z-b.z;
           const sx=Math.sign(target.x-b.x)||1,sz=Math.sign(target.z-b.z)||1;
           if(abs(dx)-b.w>abs(dz)-b.d)target={x:b.x+Math.sign(dx)*(b.w+10),z:b.z+sz*(b.d+12)};
           else target={x:b.x+sx*(b.w+12),z:b.z+Math.sign(dz)*(b.d+10)};
           break
         }
       }
       const da=direction(c,target)-c.a,err=atan2(sin(da),cos(da));
       const remaining=range(c,aim),angle=abs(err);
       const cornerSpeed=cap(48/(1+angle*4),9,48);
       steer=cap(err*3.6,-1,1);throttle=angle>.25&&c.v>cornerSpeed?-1:1;
       // Release the button between bursts so the shared tank can recharge.
       const escape=!goal&&(c.tactic==="回圈"||c.tactic==="避战");
       const sprint=goal&&remaining<Math.max(170,c.v*(c.style==="冲刺手"?6:4));
       const behind=goal&&d&&range(d.a===c?d.b:d.a,goal)+25<remaining;
       const reserve=escape||sprint||behind?0:goal?(c.style==="冲刺手"?.36:.17):.45;
       if(c.boost<=reserve)c.charging=true;
       if(c.boost>=reserve+.16||sprint||escape||behind)c.charging=false;
       // A trailing car can accelerate into a shallow paved bend at moderate speed.
       const catchUp=behind&&angle<.44&&c.v<36&&isPaved(c.x,c.z)&&isPaved(target.x,target.z);
       if(catchUp)throttle=1;
       boost=!c.charging&&c.boost>reserve&&(angle<.18||catchUp)&&c.v>c.launchSpeed
         &&(goal||escape||remaining>230||c.tactic==="截击"||c.tactic==="趁隙追击"||c.tactic==="卡圈");
       slide=false
     }
     const battle=!roam&&!s.track,fast=battle&&express(c.x,c.z);
     const on=(battle?fast||isPaved(c.x,c.z):road(c.x,c.z)<10.2)||runway(c.x,c.z),speed=abs(c.v);
     const trail=battle&&isOffroad(c.model),dirt=trail&&!on;
     const airborne=c.lift>0,base=height(c.x,c.z);
     if(roam){
       if(!airborne)tyres(s,c,dt,steer,throttle,boost,slide,height);
       else suspension(c,dt,0,0,0)
     }else if(!airborne){
     c.steer+=(steer-c.steer)*Math.min(1,dt*9);
     const balance=((c.model*7)%11-5)/100;
     const turn=(1-balance)*c.steer*(slide?2.4:1.85)/(1+speed*.025)*cap(speed/5,0,1)*Math.sign(c.v);
     c.a+=turn*dt;c.slip+=((slide?.43:.052)*c.steer-c.slip)*Math.min(1,dt*6);
     const dx=sin(c.a-c.slip),dz=cos(c.a-c.slip);
     const grade=(height(c.x+dx*3,c.z+dz*3)-height(c.x,c.z))/3;
     const jet=!!boost&&c.boost>0&&c.v>4;
     c.boost=cap(c.boost+dt*(jet?-.23:boost?0:.043),0,1);
     const max=(1+balance*.45)*(40+c.level*4.2)*(trail?(fast?.91:on?.84:.98):fast?1.12:on?1:.82)*(ai?(goal?c.skill:c.skill*.9):1);
     const accel=(1-balance)*(8+c.level*.97)*(ai?c.skill:1)*(trail?(on?.85:1.13):1);
     const push=throttle>0?accel:throttle<0?(c.v>0?-25:-6):0;
     // Low gear keeps both human and AI cars moving on steep valley exits.
     const resistance=battle&&throttle>0&&grade>0?Math.min(grade*(dirt?3.5:6),accel-4.5+speed*.73):grade*6;
     c.v+=dt*(push+(jet?15:0)-resistance-accel*c.v*speed/(max*max));
     const slow=(water(c.x,c.z)?5.5:on?.45:dirt?.68:1.6)+(slide?4:0)+(throttle?0:2);
     c.v=cap(Math.sign(c.v)*Math.max(0,abs(c.v)-dt*slow),-12,max+22);
     }
     // Rolling resistance acts on excess speed, never locks the wheels.
     if(!roam&&!s.track&&!airborne&&!on){
       const patch=roughAt(c.x,c.z);
       if(patch){
         const crawl=(patch===1?6:9)+(trail?4:0);
         const excess=Math.max(0,abs(c.v)-crawl);
         c.v-=Math.sign(c.v)*excess*(1-Math.exp(-dt*(trail?.62:1)*(patch===1?3.4:4.6)));
         if(!ai&&excess>6&&s.time>=s.until&&!s.reward)
           tell(patch===1?"陷入泥潭 · 绕开深色泥地":"碎石阻滞 · 从中间缺口穿过",1.4)
       }
     }
     // While airborne preserve horizontal momentum. The wheels cannot brake or steer the flight.
     const vx=sin(c.a-c.slip),vz=cos(c.a-c.slip);
     const step=c.v*dt,gravity=12;
     let takeoff=false;
     const ramp=abs(c.x-danger.x)<=danger.halfWidth&&abs(c.z-danger.z)<danger.lip;
     if(!s.track&&!ai&&!airborne&&s.time-c.landed>.14&&
        (ramp?c.v>30:(roam?c.v>8&&c.surface!=="lake":c.v>24&&road(c.x,c.z)>34&&!water(c.x,c.z))&&!runway(c.x,c.z))){
       const ahead=height(c.x+vx*1.5,c.z+vz*1.5);
       const behind=height(c.x-vx*1.5,c.z-vz*1.5);
       const curvature=(2*base-ahead-behind)/2.25;
       const rise=(ahead-behind)*c.v/3;
       let vertical=rise;
       if(curvature*c.v*c.v>gravity+.5){
         if(ramp){
           // Keep the stunt ramp's landing within its prepared strip.
           takeoff=rise>0&&rise<=Math.min(9,880/c.v)
         }else{
           // Project the incoming tangent across the lip, including flat cliff edges.
           // Ignore ripples the suspension can absorb.
           const t=.22, d=c.v*t;
           vertical=cap(Math.max(rise,(base-behind)*c.v/1.5),-c.v,10);
           const clearance=base+vertical*t-.5*gravity*t*t-height(c.x+vx*d,c.z+vz*d);
           takeoff=clearance>.16
         }
       }
       if(takeoff){
         c.vy=vertical;
         c.pitch=Math.atan(c.vy/c.v);
         c.bank=Math.atan((height(c.x+vz,c.z-vx)-height(c.x-vz,c.z+vx))*.5)
       }
     }
     const px=c.x,pz=c.z;
     c.travel=(c.travel||0)+step;c.x+=vx*step;c.z+=vz*step;
     if(roam){
       c.x+=c.shoveX*dt;c.z+=c.shoveZ*dt;
       const decay=Math.exp(-dt*5*surfaces[c.surface].grip);
       c.shoveX*=decay;c.shoveZ*=decay
     }
     const bound=roam?roamLimit:limit,north=roam?pass.north:-bound;
     if(abs(c.x)>bound||c.z<north||c.z>bound){
       c.x=cap(c.x,-bound,bound);c.z=cap(c.z,north,bound);c.v*=.4;
       if(ai)c.a=direction(c,center);else tell("地图边界 · 请掉头",1)
     }
     if(airborne||takeoff){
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
           if(roam){c.heaveRate=-1.75*c.impact;c.bodyPitchRate=-.44*c.impact}
           if(c===me)s.bestJump=Math.max(s.bestJump||0,c.airMetres);
           c.v*=1-.065*c.impact;
         }
         c.lift=c.vy=c.airTime=c.airMetres=0
       }
     }
     if(battle)contactBlock(c,px,pz,dt);
     if(s.hit&&speed>1)s.hit(c);
   }

   s.step=(dt,keys={})=>{
     if(s.phase==="over")return;
     s.time+=dt;
     if(roam){drive(me,dt,keys);s.explore?.();return}
     if(s.phase==="hunt"){
       zone.radius=radiusAt(s.time);
       if(zone.radius<=zone.final)final();else unlockDrops()
     }
     if(s.reward&&s.time>=s.reward.end-1e-8)s.claim(false);
     if(s.phase==="hunt")plan();
     const arrivals=[];
     for(const c of cars){
       if(!c.alive||c.rank)continue;
       const goal=s.visibleGoal(c),before=goal&&range(c,goal);
       drive(c,dt,keys);
       c.outside=s.phase==="hunt"&&range(c,zone)>zone.radius?c.outside+dt:0;
       if(goal){
         const after=range(c,goal);
         if(after<=20)arrivals.push([Math.max(0,before-20)/Math.max(.00001,before-after),c])
       }
     }
     for(const c of cars){
       if(s.phase==="hunt"&&c.alive&&!c.rank&&c.outside>=zone.grace-1e-8)expire(c);
       if(s.phase==="over")return;
     }
     for(const [,c] of arrivals.sort((a,b)=>a[0]-b[0])){
       if(!c.alive)continue;
       if(c.duel)resolve(c.duel,c);
       else if(s.phase==="final"){
         c.rank=finishers.push(c);c.v=0;

       }
       if(s.phase==="over")break
     }
     if(s.phase==="final"&&finishers.length===s.alive)s.phase="over";
     check()
   };
   return s
 }
 return {townSize,roughSize,roamLimit,isOffroad,towns,urbanGrid,urban,expressRoutes,freewayDistance,traceExpress,districts,district,blocks,building,express,street,streetHalfWidth,isPaved,roughGrid,roughAt,pass,surfaceAt,contact,danger,runway,roamHeight,roamRoad,avenue,fieldSize,dropMin,dropMax,dropSpacing,lakes,shore,water,match,tiers,bend,road,height,range,direction,limit}
})();
if(typeof module!=="undefined")module.exports=Wilds;