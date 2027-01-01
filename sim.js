"use strict";
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const config={width:13,driftTurn:1.8,driftSteerRate:7.5,recovery:4,engine:8.8,brake:13,grip:12,drag:.00155,wheelbase:2.7};
// Closed Catmull-Rom spline resampled at approximately one metre intervals.
function circuit(points){
  const raw=[];
  let length=0, last;
  for(let i=0;i<points.length;i++){
    const [a,b,c,d]=[-1,0,1,2].map(j=>points[(i+j+points.length)%points.length]);
    for(let k=0;k<500;k++){
      const t=k/500;
      const [x,z]=[0,1].map(j=>b[j]+.5*t*(c[j]-a[j]+t*(2*a[j]-5*b[j]+4*c[j]-d[j]+t*(3*(b[j]-c[j])+d[j]-a[j]))));
      if(last)length+=Math.hypot(x-last.x,z-last.z);
      raw.push(last={x,z,s:length});
    }
  }
  length+=Math.hypot(last.x-raw[0].x,last.z-raw[0].z);
  raw.push({...raw[0],s:length});
  return sampleCourse(raw,length,true);
}
function sampleCourse(raw,length,loop){
  const line=[];
  const count=2*Math.round(length/2);
  for(let j=0,i=1;j<count+Number(!loop);j++){
    const s=j===count?length:j*length/count;
    while(raw[i].s<s)i++;
    const a=raw[i-1],b=raw[i],f=(s-a.s)/(b.s-a.s);
    line.push({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f});
  }
  const n=line.length, get=i=>line[loop?(i%n+n)%n:clamp(i,0,n-1)];
  line.forEach((p,i)=>{
    const a=get(i-2),b=get(i+2),h=Math.atan2(b.x-a.x,b.z-a.z);
    Object.assign(p,{h,sin:Math.sin(h),cos:Math.cos(h)});
  });
  line.forEach((p,i)=>{
    const delta=get(i+2).h-get(i-2).h;
    p.curve=Math.atan2(Math.sin(delta),Math.cos(delta))/4;
  });
  // A racing line rounds off short curvature spikes in the centreline.
  // Blend the local turn with the heading change across a 20 m arc.
  line.forEach((p,i)=>{
    const delta=get(i+10).h-get(i-10).h;
    p.arc=Math.atan2(Math.sin(delta),Math.cos(delta))/20;
  });
  // Join nearby same-direction apexes and taper the drift on both sides.
  // Circular indexing also covers bends that straddle the finish line.
  line.forEach((p,i)=>{
    const k=Math.abs(p.arc);
    const shallow=clamp((k-.0016)/.002,0,1);
    const angle=.235+.21*clamp((k-.004)/.026,0,1);
    p.drift=Math.sign(p.arc)*angle*shallow*shallow*(3-2*shallow);
  });
  function at(s){
    const i=Math.floor(s),a=get(i),b=get(i+1),t=s-i;
    const h=a.h+t*Math.sin(b.h-a.h);
    return {x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z),h,sin:Math.sin(h),cos:Math.cos(h),curve:a.curve};
  }
  // Scenery uses sparse centreline samples in world coordinates (Z reversed).
  function nearRoad(x,z,stride,radiusSquared){
    for(let i=0;i<n;i+=stride){
      const p=line[i],dx=p.x-x;
      if(dx*dx<radiusSquared&&dx*dx+(p.z+z)**2<radiusSquared)return true;
    }
    return false;
  }
  return {line,n:count,get,at,nearRoad};
}
const routes=[
  {name:"松岭环道",tag:"松林 · 综合弯道",surface:1,path:circuit([[0,0],[0,115],[96,225],[290,250],[385,160],[330,25],[425,-125],[355,-230],[210,-205],[152,-85],[60,-160],[0,-105]])},
  {name:"赤岩峡谷",tag:"荒漠 · 高速长直道",surface:.98,path:circuit([[0,0],[0,190],[65,244],[354,234],[430,152],[339,79],[198,44],[178,-39],[401,-102],[385,-201],[82,-225],[0,-165]])},
  {name:"上海夜赛",tag:"外滩 · 陆家嘴双桥环线",surface:1.03,path:circuit([[-480,110],[-392,124],[-303,140],[-226,161],[-150,199],[-118,247],[-57,301],[21,362],[72,353],[127,307],[209,339],[289,356],[369,344],[399,301],[415,244],[454,188],[458,143],[403,105],[330,72],[260,45],[215,25],[190,-9],[162,-33],[111,-48],[9,-61],[-50,-68],[-105,-30],[-158,6],[-205,-1],[-222,-42],[-186,-94],[-110,-152],[-42,-211],[5,-277],[-14,-325],[-102,-361],[-198,-363],[-264,-318],[-336,-242],[-414,-163],[-477,-98],[-509,-36],[-520,43]])},
  {name:"冰湖雪径",tag:"雪原 · 低抓地发卡弯",surface:.77,path:circuit([[0,0],[0,118],[70,199],[157,139],[260,222],[406,182],[391,106],[257,31],[360,-41],[424,-158],[323,-223],[225,-145],[224,-43],[130,-32],[75,-171],[0,-123]])},
  {name:"北京长安街",tag:"天安门 · 国贸环线",surface:1.01,path:circuit([[-272,130],[-130,130],[45,130],[225,130],[341,130],[420,100],[459,34],[449,-47],[384,-97],[285,-101],[223,-160],[132,-189],[34,-154],[-32,-85],[-104,-90],[-185,-169],[-286,-157],[-354,-97],[-404,-24],[-399,64],[-353,116]])}
];
routes.push({name:"纽约曼哈顿",tag:"时代广场 · 哈德逊河",surface:1.02,path:circuit([
  [-120,-155],[-120,-45],[-120,62],[-98,116],[-36,135],[85,135],[146,98],
  [161,20],[216,-12],[298,4],[337,73],[336,176],[287,239],[177,254],
  [78,230],[-2,271],[-97,312],[-213,299],[-309,259],[-363,186],[-370,78],
  [-370,-54],[-369,-185],[-338,-265],[-247,-304],[-164,-283],[-126,-228]
])});
// Shared by the street meshes and the fixed-step simulation, including replays.
const nyStreets=[],nySigns=[],nyLights=[],nyGates=[
  [95,"7 AVE","TIMES SQUARE"],[380,"5 AVE","MIDTOWN"],[860,"59 ST","CENTRAL PARK"],
  [1400,"WEST SIDE","HUDSON RIVER"],[1900,"42 ST","MIDTOWN"],[2330,"BROADWAY","TIMES SQUARE"]
];
const nyPath=routes[5].path,nyBins=Array.from({length:nyPath.n},()=>[]);
function nyObstacle(s,x,v,width,length){
  const p=nyPath.get(s);
  const item={x:p.x+p.cos*x+p.sin*v,z:p.z-p.sin*x+p.cos*v,h:p.h,
    halfW:width/2,halfL:length/2,side:Math.sign(x)};
  // Include both sides of the lap seam and allow for inside bends.
  for(let i=s-15;i<=s+15;i++)nyBins[(i+nyPath.n)%nyPath.n].push(item);
}
for(let s=8;s<nyPath.n;s+=26){
  const d=s%52===8?-1:1,park=s>990&&s<1710,port=s>1710&&s<2180;
  nyStreets.push({s,d,park,port});
  if(!port)nyObstacle(s,d*8.24,0,1.26,3.5);
  if(!park&&!port){
    nyObstacle(s,d*8.24,5,.68,.45);
    for(let j=0;j<2;j++)nyObstacle(s,d*8.24,-5+j*.95,.72,.82);
  }
}
for(let s=0;s<nyPath.n;s+=14){
  const arc=nyPath.get(s).arc;
  if(Math.abs(arc)<.012)continue;
  const side=-Math.sign(arc);
  nySigns.push({s,side});nyObstacle(s,side*9,0,.13,.13);
}
for(let s=12;s<nyPath.n;s+=42){
  const side=s%84===12?1:-1;
  nyLights.push({s,side});nyObstacle(s,side*9.2,0,.15,.15);
}
for(const d of [-1,1]){
  nyObstacle(36,d*8,0,.4,.45);
  for(const [s] of nyGates)nyObstacle(s,d*8.8,0,.25,.25);
}
function streetContact(b){
  if(track!==nyPath||Math.abs(b.x)<4.7)return;
  const items=nyBins[Math.floor(b.s)%track.n];
  if(!items?.length)return;
  const road=track.at(b.s),heading=road.h+b.angle+b.slip;
  const cx=road.x+road.cos*b.x,cz=road.z-road.sin*b.x;
  let correction=0;
  for(const o of items){
    if(o.side*b.x<0)continue;
    const dx=o.x-cx,dz=o.z-cz;
    // Separating axes of the vehicle and the kerbside object. Resolve
    // toward the road, keeping the car's progress and lap clock intact.
    let push=Infinity;
    for(const a of [o.h,o.h+Math.PI/2,heading,heading+Math.PI/2]){
      const distance=dx*Math.cos(a)-dz*Math.sin(a);
      const radius=.98*Math.abs(Math.cos(heading-a))+2.26*Math.abs(Math.sin(heading-a))
        +o.halfW*Math.abs(Math.cos(o.h-a))+o.halfL*Math.abs(Math.sin(o.h-a));
      if(Math.abs(distance)>=radius){push=0;break}
      const normal=o.side*Math.cos(road.h-a);
      if(Math.abs(normal)>.00001)push=Math.min(push,(radius-Math.sign(normal)*distance)/Math.abs(normal));
    }
    correction=Math.max(correction,push);
  }
  if(!correction)return;
  const side=Math.sign(b.x);
  b.x-=side*(correction+.04);
  if(!b.hit)b.v*=correction>.4 ? .55 : .79;
  const rotated=b.slip!==0||b.angle!==-side*.11;
  b.hit=.34;b.slip=0;b.angle=-side*.11;
  if(b.spec)b.lateral=-side*1.5;
  // Check the new nose position once after the deflection.
  if(rotated)streetContact(b);
}
const fleet=[
  {brand:"Ferrari",name:"458 Spider",style:"均衡灵活，容易起漂",paint:"#e20812",engine:8.8,brake:13,grip:12,recovery:4,drag:.00155,wheelbase:2.7,steering:4,driftTurn:1.8,slipGain:.68},
  {brand:"Lamborghini",name:"Aventador SVJ",style:"起步强劲，高速沉稳",paint:"#79c534",engine:11.8,brake:14,grip:13,recovery:6.5,drag:.00162,wheelbase:2.7,steering:3.25,driftTurn:1.52,slipGain:.49},
  {brand:"Porsche",name:"911 GT3 RS",style:"转向敏捷，制动与抓地出色",paint:"#e4e6eb",engine:9.4,brake:17,grip:16,recovery:5,drag:.00185,wheelbase:2.46,steering:5.7,driftTurn:1.66,slipGain:.58},
  {brand:"McLaren",name:"P1",style:"极速高，甩尾幅度大",paint:"#ff780c",engine:11,brake:15,grip:12.5,recovery:3,drag:.00128,wheelbase:2.67,steering:4.7,driftTurn:1.98,slipGain:.78},
  {brand:"Audi",name:"R8 V10",style:"出弯牵引强，高速转向稳定",paint:"#1462dc",engine:10.2,brake:16,grip:15,recovery:6,drag:.00149,wheelbase:2.63,steering:3.9,driftTurn:1.59,slipGain:.53,cockpit:1},
  {brand:"Mazda",name:"RX-7",style:"短轴灵活，适合连续漂移",paint:"#ffbf14",engine:8.2,brake:12.5,grip:11,recovery:3.5,drag:.00176,wheelbase:2.45,steering:5.1,driftTurn:2.08,slipGain:.85,cockpit:2},
  {brand:"Mercedes-AMG",name:"C 63 S Coupé",style:"双涡轮 V8 后驱，低扭充沛，适合长弯漂移",paint:"#a4abb4",engine:9.9,brake:15.5,grip:13.6,recovery:4.3,drag:.00159,wheelbase:2.847,steering:3.7,driftTurn:1.93,slipGain:.74,cockpit:2},
  {brand:"Bugatti",name:"Chiron",style:"主线奖励 · 四涡轮 W16，高速稳定",paint:"#126bea",engine:13,brake:18,grip:16,recovery:6,drag:.000915,wheelbase:2.711,steering:3.55,driftTurn:1.48,slipGain:.46,cockpit:3},
  {brand:"Nissan",name:"GT-R R35",style:"宽体改装 · 双涡轮 V6，四驱出弯稳定",paint:"#344357",engine:10.9,brake:16,grip:15.6,recovery:6,drag:.00138,wheelbase:2.7725,steering:3.85,driftTurn:1.62,slipGain:.54,cockpit:2}
];
let track=routes[0].path;
// Conditions are interpolated on the physics clock, independently of rendering.
const climates=[
  {name:"晴天",hint:"干燥路面，抓地稳定",grip:1,braking:1,drive:1,returnRate:1,slide:1,rain:0,snow:0,fog:0},
  {name:"浓雾",hint:"湿冷路面，视距缩短",grip:.91,braking:.9,drive:.96,returnRate:.87,slide:1.07,rain:0,snow:0,fog:1},
  {name:"雨天",hint:"高速易滑，提前制动",grip:.78,braking:.74,drive:.86,returnRate:.68,slide:1.2,rain:1,snow:0,fog:0},
  {name:"雪天",hint:"低附着，轻踩油门，缓打方向",grip:.57,braking:.54,drive:.66,returnRate:.46,slide:1.37,rain:0,snow:1,fog:0},
  {name:"动态",hint:"晴 → 雾 → 雨 → 雪，每 40 秒变化"}
];
const weather={};
const factors=["grip","braking","drive","returnRate","slide","rain","snow","fog"];
function setClimate(mode){
  weather.mode=Number.isInteger(mode)&&climates[mode]?mode:0;
  weather.elapsed=0;
  advanceClimate(0);
}
function advanceClimate(dt){
  if(dt&&weather.mode!==4)return;
  weather.elapsed=(weather.elapsed+dt)%160;
  const phase=weather.elapsed/40;
  const i=weather.mode===4?Math.floor(phase):weather.mode,j=(i+1)%4;
  const k=clamp((phase%1-.7)/.3,0,1),t=k*k*(3-2*k);
  weather.current=i;weather.next=j;weather.blend=t;
  for(const key of factors)weather[key]=climates[i][key]*(1-t)+climates[j][key]*t;
}
setClimate(0);
function roadGrip(speed){
  // Additional loss of lateral grip as a wet tire builds speed.
  return weather.grip-.105*weather.rain*clamp((speed-22)/38,0,1);
}
// side is the open half of the road, in track-local coordinates.
const hazards=[
  {s:390,length:2,side:1,name:"倒树拦路",impact:"撞上树干",kind:"tree"},
  {s:440,length:12,side:-1,name:"峡谷落石",impact:"撞上落石",kind:"rock"},
  null,
  {s:1020,length:20,side:1,name:"雪崩来袭",impact:"陷入积雪",kind:"snow"},
  null,
  {s:1933,length:2.5,side:-1,name:"码头吊箱坠落",impact:"撞上集装箱",kind:"cargo"}
];
function cargoTime(b,event){
  return Math.max(b.hazardAge||0,(b.s-event.s+148)/84);
}
function cargoHeight(t){
  const elapsed=Math.max(0,t-.18);
  const after=elapsed-Math.sqrt(20/9.81);
  return after<0?10-4.905*elapsed*elapsed:Math.max(0,1.45*after-4.905*after*after);
}
let hazard=hazards[0];
function selectTrack(i){
  hazard=hazards[i];
  track=routes[i].path;config.surface=routes[i].surface;
}
function encounter(b,dt){
  if(!hazard)return;
  if(b.hazardTimer>0)b.hazardTimer-=dt;
  const d=hazard.s-b.s;
  if(hazard.kind==="cargo"){
    b.cargoCue=d>180||d< -45?0:cargoTime(b,hazard)>=.18+Math.sqrt(20/9.81)?2:1;
    if(b.hazardLap===b.lap&&b.hazardHit&&d<=2&&d>=-hazard.length-2&&b.x> -1.8){
      b.x=-1.85;b.angle=Math.min(0,b.angle);b.slip=0;
    }
  }
  if(d>190||d< -hazard.length-45){b.hazardAge=0;return}
  if(d<(hazard.kind==="cargo"?148:96))b.hazardAge=Math.min(4,(b.hazardAge||0)+dt);
  if(b.hazardLap===b.lap||d>2)return;
  if(d< -hazard.length-2){
    b.hazardLap=b.lap;b.hazardTimer=1.35;b.hazardHit=false;
    return;
  }
  if(b.x*hazard.side>=1.8)return;
  b.hazardLap=b.lap;b.hazardTimer=1.8;b.hazardHit=true;
  b.slip=0;b.boosting=false;b.boostFx=0;
  if(hazard.kind==="snow"){
    b.v*=.52;b.hit=.3;
  }else{
    b.v*=.29;b.hit=.57;
    // Recover on the clear side without awarding any forward distance.
    if(!b.spec||hazard.kind==="cargo"){
      b.s=hazard.s-9;b.x=hazard.side*3.8;
      b.angle=b.steer=0;b.off=false;
    }
  }
}
Object.assign(config,fleet[0],{surface:1});
// Secondary motion uses the same 120 Hz clock as the driving model.
// Distances are integrated per wheel so they stay continuous across the finish line.
function chassis(b,dt,oldSpeed,yaw,spec,braking,hand){
  const m=b.motion;
  const accel=clamp((b.v-oldSpeed)/dt,-21,14),lat=clamp(yaw*b.v,-18,18);
  const stiffness=spec.steering/4;
  function spring(axis,goal,frequency){
    const rate=axis+"Rate";
    m[rate]+=dt*(frequency*frequency*(goal-m[axis])-1.48*frequency*m[rate]);
    m[axis]+=m[rate]*dt;
  }
  const edge=(spec.width??config.width)/2;
  const kerb=Math.abs(b.x)>edge-.96&&Math.abs(b.x)<edge+1.55;
  const bump=Math.min(1,b.v/8)*(kerb?.009*Math.sin(b.s*6.28):b.off?.005*Math.sin(b.s*10):0);
  spring("pitch",accel*.00113/stiffness,15+stiffness*3);
  spring("roll",lat*.00164/stiffness+bump*Math.sign(b.x),14+stiffness*3);
  spring("lift",bump-.008*Math.min(1,b.v*b.v/4300),29);
  m.braking=!!braking;
  const target=Math.atan(spec.wheelbase*yaw/Math.max(b.v,2))-b.slip*.48;
  m.steering+=(clamp(target,-.5,.5)-m.steering)*(1-Math.exp(-dt*18));
  const distance=b.v*dt,forward=Math.cos(b.slip),sideways=distance*Math.sin(m.steering);
  for(let i=0;i<4;i++){
    const front=i<2,side=i%2?1:-1;
    const path=distance*(forward-side*.86*yaw/Math.max(b.v,2));
    m.travel[i]+=front?Math.hypot(path,sideways):hand?0:path;
  }
}
function fresh(){
  return {nitro:1,boosting:false,boostFx:0,refillDelay:0,boostEmpty:false,motion:{pitch:0,pitchRate:0,roll:0,rollRate:0,lift:0,liftRate:0,steering:0,travel:[0,0,0,0],braking:false},slip:0,score:0,s:0,x:0,v:0,angle:0,steer:0,time:0,lap:1,last:0,off:false,hit:0};
}
// One tank lasts four seconds. A dry tank requires a fresh press so
// regeneration cannot cause repeated one-frame bursts.
function nitrous(car,key,dt){
  if(!key.shift)car.boostEmpty=false;
  const allowed=!car.off&&!car.hit&&!key.s&&!key[" "];
  car.boosting=!!key.shift&&allowed&&!car.boostEmpty&&car.nitro>0;
  let thrust=0;
  if(car.boosting){
    const burn=Math.min(car.nitro,dt/4);
    car.nitro-=burn;
    if(car.nitro<1e-9){car.nitro=0;car.boostEmpty=true}
    car.refillDelay=2;
    thrust=12*burn*4/dt;
  }else{
    car.refillDelay=Math.max(0,car.refillDelay-dt);
    if(car.v>4&&!car.off&&!car.hit){
      const slide=clamp((Math.abs(car.slip)-.14)*3,0,1)*clamp(car.v/15,0,1);
      car.nitro=Math.min(1,car.nitro+dt*((car.refillDelay===0?.04:0)+slide*.21));
    }
  }
  car.boostFx+=(Number(car.boosting)-car.boostFx)*(1-Math.exp(-dt*(car.boosting?10:6)));
  return thrust;
}
// Shanghai's second crossing. Distances and elevations are in metres.
const bridge={ramp:2424,lip:2456,end:2476,flat:2536,retry:2366};
function bridgeGap(s){return s>=bridge.lip&&s<bridge.end}
function deckHeight(s){
  if(s<bridge.ramp||s>bridge.flat)return 0;
  if(s<=bridge.lip)return 3.2*((s-bridge.ramp)/32)**2;
  if(s<bridge.end)return 0;
  return 2*((bridge.flat-s)/60)**2;
}
function bridgePose(b){
  if(b.flight)return b.flight;
  const s=b.s;
  if(s<bridge.ramp||s>bridge.flat)return null;
  const slope=s<=bridge.lip?(s-bridge.ramp)/160:(s-bridge.flat)/900;
  return {height:deckHeight(s),pitch:Math.atan(slope)};
}
function launchBridge(b,auto=false){
  // Rivals use a launch assist to avoid a deadlock behind slow traffic.
  if(auto)b.v=Math.max(b.v,25);
  const speed=Math.max(.01,b.v*Math.cos(b.angle));
  b.flight={height:3.2,pitch:Math.atan(.2),speed,vy:Math.min(7,speed*.2),
    lateral:auto?0:b.v*Math.sin(b.angle),time:0};
  b.steer=0;
}
function flyBridge(b,dt,spec){
  const f=b.flight;
  f.time+=dt;
  b.s+=f.speed*dt;
  b.x+=f.lateral*dt;
  f.height=3.2+f.vy*f.time-6*f.time*f.time;
  f.pitch=clamp(Math.atan2(f.vy-12*f.time,f.speed),-.27,.2);
  b.boosting=false;b.boostFx*=Math.exp(-6*dt);
  b.slip*=Math.exp(-3*dt);
  chassis(b,dt,b.v,0,spec,false,false);
  if(b.s>=bridge.end&&f.height>=deckHeight(b.s))f.cleared=true;
  if(f.cleared&&f.height<=deckHeight(b.s)&&Math.abs(b.x)<=8.25){
    b.flight=null;b.motion.liftRate=-1.55;b.motion.pitchRate=-.34;
    b.angle*=.38;b.bridgeResult=1;b.bridgeTimer=1.45;
  }else if(f.height<=0||b.s>=bridge.end&&!f.cleared){
    // Never reset the lap clock or count a crossing on a failed attempt.
    b.flight=null;b.s=bridge.retry;b.v=16;b.x=0;b.angle=b.steer=b.slip=0;
    b.off=false;b.hit=0;b.bridgeResult=-1;b.bridgeTimer=2;
  }
}
// Frenet coordinates. Distances in metres, angles in radians, time in seconds.
function step(car,key,dt,spec=config){
  if(car.bridgeTimer>0)car.bridgeTimer-=dt;
  if(car.flight){
    car.time+=dt;flyBridge(car,dt,config);return false;
  }
  const buried=hazard?.kind==="snow"&&car.hazardHit&&car.hazardTimer>0;
  driveCourse(car,key,dt,spec,track,buried);
  streetContact(car);
  encounter(car,dt);
  if(track===routes[2].path&&bridgeGap(car.s))launchBridge(car);
  if(car.s>=track.n){
    car.s-=track.n;car.last=car.time;car.time=0;car.lap++;
    return true;
  }
  return false;
}
// Shared circuit dynamics in road coordinates, independent of race events.
function driveCourse(car,key,dt,c,course,buried=false){
  const oldSpeed=car.v,p=course.get(Math.floor(car.s));
  car.off=Math.abs(car.x)>c.width/2;
  const target=Number(!!key.d)-Number(!!key.a);

  const brake=key.s;
  const hand=key[" "];
  const drift=hand ? clamp((car.v-6)/10,0,1) : 0;
  const steerStep=(c.steering+(c.driftSteerRate-c.steering)*drift)*dt;
  car.steer+=clamp(target-car.steer,-steerStep,steerStep);
  // Body yaw relative to the velocity vector. Rear grip recovers on release.
  const lateral=roadGrip(car.v);
  const loose=clamp((car.v-9)/27,0,1)*(1-lateral);
  const slide=car.steer*(drift*c.slipGain*weather.slide+(1-drift)*loose*(brake?.49:.29));
  car.slip+=(slide-car.slip)*(1-Math.exp(-dt*(hand?8:c.recovery*weather.returnRate)));
  if(Math.abs(car.slip)>.14&&!car.off&&!car.hit)car.score+=Math.abs(car.slip)*car.v*dt*5;
  const boost=nitrous(car,key,dt);
  const accel=brake?-c.brake*weather.braking:(key.w||key.shift)?c.engine*weather.drive+boost:0;
  car.v=Math.max(0,car.v+dt*(accel-(hand?6*weather.braking:0)-Math.abs(car.slip)*3-.55-c.drag*car.v**2-(car.off?3+car.v*.25:0)));
  const grip=c.grip*c.surface*lateral*(car.off?.58:1)*(brake?.8:1)*(buried?.64:1);
  // Increase path rotation independently of visual body slip.
  const turn=car.steer*(1+(c.driftTurn-1)*drift)+car.slip*(hand?.28:.58);
  const yaw=turn*Math.min(car.v*.45/c.wheelbase,grip/Math.max(1,car.v));
  const ds=car.v*Math.cos(car.angle)*dt/Math.max(.5,1-p.curve*car.x);
  car.angle=clamp(car.angle+yaw*dt-p.curve*ds,-1.2,1.2);
  car.x+=car.v*Math.sin(car.angle)*dt;
  const limit=c.width/2+2;
  car.hit=Math.max(0,car.hit-dt);
  if(Math.abs(car.x)>limit){
    car.x=Math.sign(car.x)*(limit-.05);
    car.angle=-Math.sign(car.x)*.09;
    car.v*=.55;
    car.slip=0;car.hit=.45;
  }
  chassis(car,dt,oldSpeed,yaw,c,brake,hand);
  if(car.v||car.time)car.time+=dt;
  car.s+=ds;
}
if(typeof module!=="undefined")module.exports={track,step,fresh};


const difficulties=[
  {name:"新手",pace:.68,brake:.58,shift:2.6,margin:10,tune:0,arc:0,attack:.18,react:.075},
  {name:"进阶",pace:.97,brake:.88,shift:4.5,margin:7,tune:.20,arc:.35,attack:.67,react:.055},
  {name:"专家",pace:.995,brake:.96,shift:5.3,margin:6.4,tune:.55,arc:.62,attack:.86,react:.04},
  {name:"冠军",pace:1,brake:.99,shift:6,margin:5.8,tune:1,arc:.84,attack:1,react:.032}
];
function grid(selected=0,level=1,count=3){
  return Array.from({length:count},(_,i)=>{
    const offset=i+1;
    let id=selected;
    for(let step=0;step<offset;step++)do{id=(id+1)%fleet.length}while(fleet[id].brand==="Bugatti");
    const stock=fleet[id],lane=i%2?2.3:-2.3;
    const skill=difficulties[level];
    // Fixed garage builds, independent of the player's speed or race position.
    const upgrade=(value,max)=>value+(max-value)*skill.tune;
    const spec={...stock,engine:upgrade(stock.engine,13),
      brake:upgrade(stock.brake,20),grip:upgrade(stock.grip,18)};
    return {...fresh(),id,spec,s:7+i*7,x:lane,color:spec.paint,lane,skill,
      pace:skill.pace*[.99,1,.965][i%3],burst:0,boostWait:0,lateral:0,driftDir:0,handTime:0,planIn:0,passing:null};
  });
}
function gap(a,b){
  let d=b.s-a.s;
  return d-track.n*Math.round(d/track.n);
}
// Plan braking distance and the entry, apex and exit of upcoming corners.
function planLine(b){
  const {skill,spec,pace}=b;
  const grip=spec.grip*config.surface*roadGrip(b.v)*pace*(1-.12*weather.fog);
  const decel=spec.brake*weather.braking*skill.brake;
  // Arcade drift assist: carry more speed through the bend. Taper the
  // allowance on slippery roads and leave straight-line speed unchanged.
  const attack=skill.attack*roadGrip(b.v)*config.surface;
  const hold=attack*.92;
  let speed2=(spec.engine*weather.drive-.55)/spec.drag*(pace*(1-.16*weather.fog))**2;
  let near=0,far=0;
  const entry=clamp(b.v*.6,9,26);
  const limit=Math.max(150,b.v*b.v/(2*decel)+12+25*hold);
  const start=Math.floor(b.s),reaction=b.v*(skill.react+.015),coastLimit=clamp(b.v*.55,12,25);
  for(let i=0;i<=limit;i+=4){
    const point=track.get(start+i);
    const k=point.curve+(point.arc-point.curve)*skill.arc;
    const radius=1/Math.max(.0001,Math.abs(k));
    const drift=clamp(Math.abs(point.drift)/.22,0,1);
    const lineRadius=Math.max(4,radius-b.x*Math.sign(k)*(1-skill.arc));
    const cornerLimit=grip*(lineRadius+drift*attack*(24+.14*lineRadius));
    // Finish the bulk of braking before turn-in. Ease off the brakes
    // over the last half-second so the driven wheels can hold the slide.
    const room=Math.max(0,i-reaction);
    const coast=Math.min(room,coastLimit)*drift*hold;
    speed2=Math.min(speed2,cornerLimit+2*decel*(room-coast));
    if(i<=entry)near+=k*4;
    else if(i<=entry*3)far+=k*4;
  }
  b.targetSpeed=Math.sqrt(speed2);
  const line=clamp(near*5.6-far*1.65,-1,1);
  b.targetLane=clamp(b.lane*.36+line*3.1*pace,-4,4);
}
function planPass(b,all,leader){
  const edge=config.width/2-1.25;
  let bestCost=Infinity;
  const separation=gap(b,leader);
  const leadTime=clamp(separation/Math.max(1,b.v-leader.v),0,.65);
  const drift=leader.lateral??leader.v*Math.sin(leader.angle);
  const projected=leader.x+clamp(drift*leadTime,-.85,.85)*b.skill.arc;
  for(const sign of [-1,1]){
    if(separation<7.5&&sign*(b.x-leader.x)<0)continue;
    if(leader.v<2&&separation<16&&Math.abs(b.x-leader.x)>2&&sign*(b.x-leader.x)<0)continue;
    const lane=clamp(projected+sign*(3.15+.22*b.skill.arc),-edge,edge);
    if(Math.abs(lane-leader.x)<2.55)continue;
    const duration=Math.min(1.6,Math.abs(lane-b.x)/b.skill.shift+.22);
    const blocked=all.some(o=>{
      if(o===b||o===leader)return false;
      const now=gap(b,o),then=now+(o.v-b.v)*duration;
      const across=(o.x-b.x)*(o.x-lane)<=0||Math.abs(o.x-lane)<2.35;
      return across&&Math.min(now,then)<8&&Math.max(now,then)>-7;
    });
    if(blocked)continue;
    // Prefer an unobstructed exit, especially when passing into a bend.
    const traffic=all.some(o=>o!==b&&o!==leader&&gap(leader,o)>0&&
      gap(leader,o)<24&&Math.abs(o.x-lane)<2.4&&o.v<b.targetSpeed);
    const cost=Math.abs(lane-b.x)+(.52+.4*b.skill.arc)*Math.abs(lane-b.targetLane)
      +(traffic?6*b.skill.arc:0);
    if(cost<bestCost){bestCost=cost;b.passLane=lane;b.passing=leader}
  }
}
// Lead the steering response by roughly one time constant. Interpolate
// across samples so a linked left/right sequence crosses zero smoothly.
function driftCorner(b,clear,dt){
  const look=b.s+b.v*(.115-.025*b.skill.arc);
  const i=Math.floor(look),a=track.get(i).drift;
  const profile=a+(track.get(i+1).drift-a)*(look-i);
  const dir=Math.sign(profile);
  const moving=clamp((b.v-1.5)/4.5,0,1);
  const gain=.94+.16*(b.spec.slipGain-.49)+.06*b.skill.arc;
  const limit=Math.abs(b.x)>4.7?.18:clear?.46:.215;
  const target=dir*Math.min(limit,Math.abs(profile)*gain*Math.sqrt(weather.slide))*moving;
  if(Math.abs(target)<.055){
    b.driftDir=0;
    b.handTime=0;
  }else if(Math.abs(target)>.15&&dir!==b.driftDir){
    b.driftDir=dir;
    b.handTime=clear&&b.v>10?.075-.05*b.skill.attack:0;
  }
  if(!clear||moving<1)b.handTime=0;
  const rate=target*b.slip<0?16:clear?9+b.skill.arc*3:14;
  b.slip+=(target-b.slip)*(1-Math.exp(-rate*dt));
  const hand=b.handTime>0;
  b.handTime=Math.max(0,b.handTime-dt);
  return hand;
}
// Choose a burst only when both the braking plan and the passing lane
// leave room to accelerate. Release between bursts, just like a Shift press.
function rivalNitrous(b,speed,blocked,hand,dt,ahead){
  const attack=b.skill.attack;
  b.boostWait=Math.max(0,b.boostWait-dt);
  const margin=speed-b.v;
  const open=!blocked&&!hand&&!b.hit&&b.v>8&&Math.abs(b.slip)<.27&&
    Math.abs(b.x)<4.95&&margin>1.2;
  if(b.airSupport&&open&&!b.boostWait&&ahead>15&&b.nitro>.05)b.burst=Math.max(b.burst,.35);
  if(!b.burst&&open&&!b.boostWait&&!b.boostEmpty){
    const passing=b.passing&&gap(b,b.passing)>0;
    const reserve=passing?.09:.26-.12*attack;
    if(b.nitro>=reserve&&margin>(passing?4:9-3*attack)){
      b.burst=.58+.85*attack+(passing?.38:0);
    }
  }
  const thrust=nitrous(b,{shift:open&&b.burst>0,s:speed<b.v," ":hand},dt);
  if(b.burst>0){
    b.burst=Math.max(0,b.burst-dt);
    if(!open||!b.nitro||!b.burst){
      b.burst=0;
      b.boostWait=1.65-attack;
    }
  }
  return thrust;
}
function race(player,bots,dt){
  const all=[player,...bots];
  for(const b of bots){
    b.hit=Math.max(0,b.hit-dt);
    if(b.flight){flyBridge(b,dt,b.spec);continue}
    b.planIn-=dt;
    if(b.planIn<=0){
      planLine(b);
      b.planIn=b.skill.react;
      if(b.passing){
        const g=gap(b,b.passing);
        const crossing=g>0&&g<7.5&&(b.x-b.passing.x)*(b.passLane-b.passing.x)<0;
        if(crossing||!all.includes(b.passing)||g< -7||g>50||Math.abs(b.passLane-b.passing.x)<2.2)b.passing=null;
      }
      // A slower car in the chosen gap takes priority over the original pass.
      {
        let leader=null,closest=b.passing?Math.min(35,Math.max(12,gap(b,b.passing))):clamp(16+b.v*(.6+.47*b.skill.arc+.26*b.skill.attack),22,64);
        for(const o of all){
          const g=gap(b,o);
          const inPath=Math.abs(o.x-b.x)<(o===player?2.95:2.55)||Math.abs(o.x-(b.passing?b.passLane:b.targetLane))<2.45;
          if(g>0&&g<closest&&inPath&&o!==b.passing&&
             (b.passing?o.v+3<b.v||o.v<4:b.targetSpeed>o.v+1.5-b.skill.arc-.5*b.skill.attack||b.v>o.v+2)){
            leader=o;closest=g;
          }
        }
        // A stopped player takes priority over passing a queued rival.
        if(player.v<2&&b.v<3&&gap(b,player)>0&&gap(b,player)<16)leader=player;
        if(leader){b.passing=null;planPass(b,all,leader)}
      }
    }
    let lane=b.passing?b.passLane:b.targetLane;
    // Keep lateral clearance as the player turns across a passing line.
    const ahead=gap(b,player),side=b.x-player.x;
    // Start moving aside before a high-speed overtake on the avenue.
    const fastPass=track===routes[4].path&&b.v-player.v>12;
    if(ahead>-6&&ahead<(fastPass?(b.v-player.v)*1.3:12)&&Math.abs(side)>(fastPass?.5:1.2)&&Math.abs(side)<3.1){
      lane=player.x+Math.sign(side)*Math.max(3.1,Math.sign(side)*(lane-player.x));
    }
    // Clear the nearest side of a stopped car even if a queued rival
    // occupies the next lane behind us.
    if(player.v<2&&b.v<3&&ahead>0&&ahead<16&&Math.abs(side)>2){
      lane=player.x+Math.sign(side)*3.35;
    }
    // Leave a stopped teammate a route around a parked car. A queued
    // passer can move out to the road edge without crossing its leader.
    if(b.v<2&&b.passing&&b.passing!==player&&b.passing.v<2&&
       gap(b,b.passing)>0&&gap(b,b.passing)<8&&Math.abs(b.x)>Math.abs(b.passing.x)){
      lane=Math.sign(b.x)*5.2;
    }
    let speed=b.targetSpeed,clear=true,blocked=false;
    if(hazard&&b.s>=hazard.s-135&&b.s<=hazard.s+hazard.length+9){
      // Leave room to merge instead of trying to pass through the obstacle.
      const side=hazard.side;
      const merge=clamp((b.s-hazard.s+135)/70,0,1);
      lane+=(side*clamp(side*lane,3.3,4.8)-lane)*merge;
      if(b.s>hazard.s-65)speed=Math.min(speed,40);
    }
    if(b.police&&!player.flight){
      // Only the lead interceptor blocks. Support cars stagger on either flank.
      const side=b.lane>0?1:-1;
      const predicted=player.x+clamp(player.v*Math.sin(player.angle)*(b.airSupport?.83:.45),-3,3);
      if(ahead>0&&ahead<(b.airSupport?130:95)){
        lane=clamp(predicted+(b.role==="tail"?0:side*2.65),-5,5);
        if(ahead<13&&player.v<6)speed=Math.min(speed,player.v+Math.max(0,ahead-6))
      }else if(ahead<=0&&ahead> -130){
        if(b.role==="block"){
          if(ahead< (b.airSupport?-17:-28))b.blockLane=clamp(predicted,-4,4);
          lane=b.blockLane??player.x;
          speed=Math.min(speed,Math.max(0,player.v*.68))
        }else{
          lane=clamp(player.x+side*2.65,-5,5);
          speed=Math.min(speed,player.v+clamp((ahead+6)*.65,-12,3))
        }
      }
    }
    if(b.trap){
      const dist=gap(b,b.trap);
      if(dist>0&&dist<125)lane=b.trap.safe*3.9
    }
    const shiftLimit=Math.min(Math.max((b.passing||(ahead>0&&ahead<12))?1.5:0,b.v*.23),b.skill.shift*weather.grip);
    // Steer into the slide to hold the planned line instead of drifting wide.
    const correction=b.slip*b.v*.12;
    const desired=clamp((lane-b.x)*(2.7+b.skill.arc)+correction,-shiftLimit,shiftLimit);
    const lateralStep=(9+4*b.skill.arc)*weather.grip*dt;
    b.lateral+=clamp(desired-b.lateral,-lateralStep,lateralStep);
    for(const other of all){
      if(other===b)continue;
      const distance=gap(b,other),dx=other.x-b.x;
      const futureDx=dx+(other.v*Math.sin(other.angle)-b.lateral)*.32;
      const overlap=Math.min(Math.abs(dx),Math.abs(futureDx));
      if(Math.abs(distance)<12&&overlap<4.1)clear=false;
      if(Math.abs(distance)<7.5&&Math.abs(dx)<2.45&&dx*(b.lateral-correction)>0)b.lateral=correction;
      const closing=Math.max(0,b.v-other.v);
      if(distance>0&&distance<12+closing*.7&&overlap<2.65)blocked=true;
      const brakeRange=closing*(b.v+other.v)/(1.8*b.spec.brake*weather.braking)+15;
      const clearance=other.v<2&&b.v<12?2.35:2.95;
      const merging=hazard&&b.s>hazard.s-135&&b.s<hazard.s+hazard.length+5&&
        Math.abs(other.x-lane)<2.85&&Math.abs(other.x-b.x)<5;
      if(distance>0&&distance<Math.max(65,brakeRange)&&(merging||(other===player?overlap<clearance:Math.abs(dx)<2.22))){
        const room=Math.max(0,distance-b.skill.margin-(other===player?2.5:0));
        speed=Math.min(speed,Math.sqrt(other.v**2+1.8*b.spec.brake*weather.braking*room));
      }
    }
    const hand=driftCorner(b,clear,dt);
    const oldV=b.v,oldAngle=b.angle;
    // The line controller has to recover the outward motion of a slide.
    const lateral=b.lateral-b.slip*b.v*.12;
    b.x=clamp(b.x+lateral*dt,-5.25,5.25);
    b.angle=Math.atan2(lateral,Math.max(5,b.v));
    const boost=rivalNitrous(b,speed,blocked,hand,dt,ahead);
    const drive=b.spec.engine*weather.drive*b.pace+boost-.55-b.spec.drag*b.v**2;
    // Feed throttle through the slide instead of charging a second speed
    // penalty after the controller has already reached its braking target.
    const scrub=(1-.9*b.skill.attack)*(3*Math.abs(b.slip)+(hand?6*weather.braking:0));
    b.v+=clamp(speed-b.v,-b.spec.brake*weather.braking*dt,(Math.max(0,drive)-scrub)*dt);
    b.v=Math.max(0,b.v);
    const curve=track.get(Math.floor(b.s)).curve;
    const forward=b.v*Math.cos(b.angle)/Math.max(.5,1-curve*b.x);
    const yaw=curve*forward+clamp((b.angle-oldAngle)/dt,-.38,.38);
    chassis(b,dt,oldV,yaw,b.spec,oldV-b.v>dt*2,hand);
    b.s+=forward*dt;
    encounter(b,dt);
    if(track===routes[2].path&&bridgeGap(b.s))launchBridge(b,true);
    if(b.s>=track.n){b.s-=track.n;b.lap++}
  }
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
    const a=all[i],b=all[j],d=gap(a,b),dx=b.x-a.x;
    if(a.flight||b.flight)continue;
    if(Math.abs(d)>=4.55||Math.abs(dx)>=2.06)continue;
    if(Math.abs(d)>3.6){
      const [back,front]=d>0?[a,b]:[b,a];
      if(back.v>front.v){
        if(back.v-front.v>3)a.hit=b.hit=.3;
        back.v=front.v*.94;
      }
    }else{
      const push=(2.07-Math.abs(dx))/2*Math.sign(dx||1);
      a.x-=push;b.x+=push;
      if(a===player)player.angle*=.85;
    }
  }
  if(track===nyPath)for(const b of all)streetContact(b);
}
if(typeof module!=="undefined")Object.assign(module.exports,{grid,race,config,routes,fleet,selectTrack,weather,climates,setClimate,advanceClimate,roadGrip,bridge,deckHeight,bridgePose});




// Quarter-mile sprint on the level Chang'an Avenue straight.
const dragStart=112,dragLength=402.336,dragEnd=dragStart+dragLength;
function stageSprint(event,player,bots,level){
  const rival=bots[0];
  bots.length=1;
  player.s=rival.s=dragStart;
  player.x=-3.25;rival.x=3.25;
  event.countdown=3;event.staged=false;
  event.reaction=[.68,.39,.21,.12][level];
  event.boostAt=[Infinity,3.4,1.65,.55][level];
  event.opponent={...config,...rival.spec,engine:rival.spec.engine*[.81,.93,.98,1][level]};
}
function sprintTick(event,player,rival,input,dt){
  if(event.done)return;
  if(!event.staged){
    if(!input.w&&!input.shift)return;
    event.staged=true;
  }
  if(event.countdown>0){
    event.countdown-=dt;
    if(event.countdown<1e-7)event.countdown=0;
    return;
  }
  const t=event.elapsed;
  const run=(b,controls,spec)=>{
    const v=b.v,s=b.s,x=b.x;
    step(b,controls,dt,spec);
    // Both lanes cover the same distance, independent of spline rounding.
    b.angle=0;b.x=x;b.s=s+b.v*dt;
    if(!b.zero100&&v<100/3.6&&b.v>=100/3.6)b.zero100=t+dt*(100/3.6-v)/(b.v-v);
    if(!b.finishTime&&b.s>=dragEnd){
      const f=(dragEnd-s)/(b.s-s);
      b.finishTime=t+dt*f;b.trap=(v+(b.v-v)*f)*3.6;
    }
  };
  run(player,{w:input.w,s:input.s,shift:input.shift},config);
  run(rival,rival.finishTime?{s:true}:{w:t>=event.reaction,shift:t>=event.boostAt},event.opponent);
  event.elapsed=player.finishTime??(t+dt);
  if(player.finishTime||event.elapsed>=30){
    event.done=true;
    event.dnf=!player.finishTime;
    event.place=event.dnf||rival.finishTime<player.finishTime?2:1;
    if(!event.dnf)player.s=dragEnd;
  }
}
function startPursuit(event,player,selected,difficulty){
  const squad=grid(selected,difficulty,6);
  const pressure=[0,.45,.75,1][difficulty];
  for(const [i,b] of squad.entries()){
    b.police=true;b.color=i%2?"#e5edf5":"#172438";
    b.role=i===0?"tail":"flank";
    b.pace=Math.max(.9,b.pace)+pressure*.045;
    b.spec.engine=Math.max(b.spec.engine,11.5+pressure*2);
    b.spec.grip=Math.max(b.spec.grip,14+pressure*3);
    b.s=track.n-26-i*12;b.v=20;
  }
  player.v=20;
  event.pursuit={air:{x:0,focus:0,locked:false,searchUntil:0,callAfter:0,s:43,spot:7,side:6,height:14},deployAt:3,deployments:0,nearest:26,escape:0,arrest:0,duration:90,next:12-4*pressure,
    interval:17-6*pressure,pressure,clearance:180,hold:5,reserve:squad.splice(difficulty===0?2:3),rear:false};
  return squad
}
// A single deployment blocks one side. Keep the opposite lane clear through the pass.
function policeTrap(event,player,bots,dt){
  const p=event.pursuit,t=event.elapsed;
  if(p.flatUntil>t)player.v*=Math.exp(-.38*dt);
  if(!p.trap&&t>=p.deployAt&&!player.flight&&player.v>9&&!p.finalPush){
    const lead=clamp(player.v*3.4+55,155,315);
    for(let d=lead;d<=lead+160;d+=20){
      const s=(player.s+d)%track.n;
      if(hazard&&Math.abs(gap({s},hazard))<220+hazard.length)continue;
      if(track===routes[2].path&&s>bridge.retry-200&&s<bridge.flat+175)continue;
      if(Math.abs(track.get(Math.floor(s)).curve)>.016||bots.some(b=>Math.abs(gap(b,{s}))<14))continue;
      const safe=player.x>0?-1:1;
      p.trap={s,safe,kind:p.deployments++%2?"barrier":"spikes",distance:d};
      break
    }
    p.deployAt=t+.4
  }
  const trap=p.trap;
  if(!trap)return;
  const distance=gap(player,trap);
  trap.distance=distance;
  for(const b of bots)b.trap=trap;
  if(distance>1.9)return;
  const clear=player.flight||player.x*trap.safe>=1.8;
  if(!clear){
    player.boostFx=0;player.boosting=false;
    if(trap.kind==="spikes"){
      player.v*=.74;p.flatUntil=t+2.5;player.hit=2.5
    }else{
      player.v*=.42;player.slip=0;player.hit=.85
    }
  }
  p.feedback=clear?"成功避开陷阱":trap.kind==="spikes"?"压中钉带 · 轮胎受损":"撞上路障 · 车速骤降";
  p.feedbackUntil=t+(clear?1.25:trap.kind==="spikes"?2.5:1.7);
  p.trap=null;p.deployAt=t+10-p.pressure*5;
  for(const b of bots)b.trap=null
}
function patrolFlight(event,player,bots,dt){
  const t=event.elapsed,a=event.pursuit.air;
  const wave=Math.cos(t*.296);
  const lead=53*wave;
  a.s=(player.s+lead+track.n)%track.n;
  a.side=3.9*Math.cos(t*.58);
  a.height=12.8+1.55*Math.sin(t*.91)+4*(1-wave*wave)+(track===routes[2].path?deckHeight(a.s):0);
  // The searchlight sweeps the road, then follows with a lag that can be outrun.
  const p=event.pursuit,wasLocked=a.locked;
  // While locked the gimbal lags a lane change. Breaking contact buys a full escape window.
  const scan=t<a.searchUntil?1:wasLocked?0:clamp((Math.cos(t*.77)+.25)*1.6,0,1);
  a.x+=((player.x*(1-scan)+5*Math.sin(t*2.15)*scan)-a.x)*(1-Math.exp(-dt*(wasLocked?.52:2.6)));
  a.scan=wasLocked?0:Math.min(scan,(a.scan??1)+dt*3);
  const offset=8*a.scan;
  a.spot=(player.s+offset)%track.n;
  const lit=!player.flight&&Math.hypot(offset,a.x-player.x)<(wasLocked?2.45:3.35);
  a.focus=clamp(a.focus+(lit?dt:-3*dt),0,1.2);
  a.locked=lit&&a.focus>=1.19;
  if(wasLocked&&(!lit||t>=a.releaseAt)){
    a.locked=false;a.focus=0;
    a.evaded=!lit;
    a.searchUntil=t+(a.evaded?4.2:2.1);
  }
  if(a.locked&&!wasLocked){
    a.releaseAt=t+3.6;
    if(t<p.duration){
      // Bring forward one scheduled interceptor, with spacing between callouts.
      if(p.reserve.length&&t>=(a.callAfter||0)){
        p.next=Math.min(p.next,t+.65);
        a.callAfter=t+14;
      }
      for(const b of bots)if(gap(b,player)>15){
        b.boostWait=0;
        b.nitro=Math.min(1,b.nitro+.45);
      }
    }
  }
  for(const b of bots)b.airSupport=a.locked&&t<p.duration
}
function tickPursuit(event,player,bots,dt){
  const p=event.pursuit;
  event.elapsed+=dt;
  if(p.reserve.length&&event.elapsed>=p.next){
    const b=p.reserve[0];
    b.s=(player.s+clamp(player.v*2.35,100,210))%track.n;
    if(p.trap&&Math.abs(gap(b,p.trap))<=40)b.s=(p.trap.s+60)%track.n;
    if(!bots.some(o=>Math.abs(gap(b,o))<10)&&!(track===routes[2].path&&bridgeGap(b.s))){
      for(const old of bots)if(old.role==="block")old.role="flank";
      b.role="block";b.blockLane=clamp(player.x,-4,4);b.x=b.blockLane;
      b.v=clamp(player.v*.55,12,38);bots.push(p.reserve.shift());p.next=event.elapsed+p.interval;
      p.warningUntil=event.elapsed+2.5
    }
  }
  patrolFlight(event,player,bots,dt);
  policeTrap(event,player,bots,dt);
  race(player,bots,dt);
  const distances=bots.filter(b=>!b.flight).map(b=>Math.hypot(gap(player,b),player.x-b.x));
  p.nearest=Math.min(track.n,...distances);
  if(!p.finalPush&&event.elapsed>=p.duration-1e-8){
    p.finalPush=true;p.clearance=50;p.hold=3;
    // Pursuers running low on boost leave a window to break away.
    for(const b of bots){b.pace*=.88;b.boostWait=1e6}
  }
  p.air.holding=p.air.locked&&!p.finalPush&&p.nearest>=p.clearance;
  if(!player.flight){
    if(p.nearest<p.clearance)p.escape=0;
    else if(!p.air.holding)p.escape+=dt;
  }
  const boxed=distances.filter(d=>d<=16).length>=2;
  const trapped=!player.flight&&p.nearest<=14&&Math.abs(player.v)<(boxed?13+4*p.pressure:7);
  p.arrest=trapped?p.arrest+dt*(boxed?1.4:1):Math.max(0,p.arrest-dt*2);
  if(p.arrest>=3-1e-8||p.escape>=p.hold-1e-8||event.elapsed>=p.duration+30-1e-8){
    p.result=p.arrest>=3-1e-8?"被捕":p.escape<p.hold-1e-8?"突围超时":p.finalPush?"突围成功":"成功甩脱";
    event.done=true;event.place=(p.result==="被捕"||p.result==="突围超时")?2:1
  }
}
if(typeof module!=="undefined")Object.assign(module.exports,{startPursuit,tickPursuit});
const modes={
  pursuit:{name:"警察追逐",hint:"甩开 180 米保持 5 秒。90 秒后须在最后 30 秒内甩开 50 米保持 3 秒。空中锁定会暂停甩脱并呼叫拦截，快速变线摆脱。最后突围不受锁定影响。按箭头避开破胎钉带和路障，低速被围堵时抓捕更快。"},
  open:{name:"自由竞速",hint:"四车同场，不限圈数，刷新最佳单圈。"},
  drag:{name:"直线加速赛",hint:"长安街 · 402 米双车对决。按住油门开始倒计时，绿灯起跑，自动保持车道。30 秒内冲线。"},
  circuit:{name:"三圈竞速",hint:"四车跑满三圈，按冲线顺序排名。"},
  knockout:{name:"末位淘汰",hint:"每 45 秒淘汰最后一名，留到最后获胜。"},
  trial:{name:"单圈计时",solo:true,hint:"独自跑完一圈，挑战个人最快纪录。"},
  drift:{name:"限时漂移",solo:true,hint:"90 秒内漂移得分，碰撞或出界时不计分。"}
};
function newEvent(mode){
  return {mode,elapsed:0,cut:45,finishers:0,done:false,place:0,notice:"",noticeUntil:0};
}
function positionInRace(player,bots,event){
  return 1+event.finishers+bots.filter(b=>b.lap>player.lap||b.lap===player.lap&&b.s>player.s).length;
}
function progressEvent(event,player,bots,dt){
  if(event.done)return;
  event.elapsed+=dt;
  if(event.mode==="circuit"){
    for(let i=bots.length-1;i>=0;i--)if(bots[i].lap>3){
      if(player.lap<=3||bots[i].s>player.s)event.finishers++;
      bots.splice(i,1);
    }
    if(player.lap>3){event.done=true;event.place=event.finishers+1}
  }else if(event.mode==="knockout"&&event.elapsed+1e-7>=event.cut){
    const last=[player,...bots].sort((a,b)=>a.lap-b.lap||a.s-b.s)[0];
    if(last===player){event.done=true;event.place=bots.length+1}
    else{
      bots.splice(bots.indexOf(last),1);
      event.notice=last.spec.name+" 已淘汰";event.noticeUntil=event.elapsed+3;
      event.cut+=45;
      if(!bots.length){event.done=true;event.place=1}
    }
  }else if(event.mode==="trial")event.done=player.lap>1;
  else if(event.mode==="drift")event.done=event.elapsed+1e-7>=90;
}
if(typeof module!=="undefined")Object.assign(module.exports,{difficulties,modes,newEvent,positionInRace,progressEvent,hazards});
