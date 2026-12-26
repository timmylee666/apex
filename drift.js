"use strict";
const driftStyles=[
  {name:"原厂胎烟",colors:["#97a9bc","#ffffff"]},
  {name:"熔岩火花",colors:["#ff3908","#ff9218","#ffda62"],glyph:"✦",fall:6,pattern:1},
  {name:"冰蓝星芒",colors:["#12a4ff","#63faff","#ecffff"],glyph:"✧",pattern:2},
  {name:"紫电流光",colors:["#842aff","#fa46ff","#cca7ff"],glyph:"ϟ",wave:1,pattern:3},
  {name:"翡翠极光",colors:["#00c79b","#84ff44","#29ffff"],glyph:"◇",wave:2,pattern:4},
  {name:"彩虹星尘",colors:["#ff175b","#ff9819","#ffee35","#23ff96","#258aff","#c241ff"],glyph:"★",pattern:5},
  {name:"樱花吹雪",colors:["#ff4089","#ff91ca","#fff0f7"],glyph:"✿",wave:1,pattern:4},
  {name:"黄金风暴",colors:["#ff9700","#ffcd21","#fff2a4"],glyph:"◆",fall:4,pattern:2},
  {name:"深海泡影",colors:["#026cff","#1de6ff","#affff4"],glyph:"○",wave:1,pattern:0},
  {name:"赤焰红心",colors:["#ff1337","#ff4985","#ffb69d"],glyph:"♥",pattern:1},
  {name:"极地冰晶",colors:["#478bff","#a2f8ff","#ffffff"],glyph:"❄",wave:1,pattern:2},
  {name:"赛博脉冲",colors:["#02faff","#ff1286","#833dff"],glyph:"+",pattern:3},
  {name:"月夜星河",colors:["#4936ff","#ba80ff","#ffe796"],glyph:"☾",wave:2,pattern:4},
  {name:"荧光矩阵",colors:["#26ff44","#a4ff19","#14ffbd"],glyph:"▣",fall:3,pattern:2},
  {name:"日耀流星",colors:["#ff5119","#ffb503","#fff8ab"],glyph:"✹",pattern:5}
];

function createDriftRewards(){
  const key="apex-drift-rewards-v1",saved=read(key,{});
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const owned=new Set([0]);
  if(Array.isArray(saved.owned))for(const id of saved.owned){
    if(Number.isInteger(id)&&driftStyles[id])owned.add(id);
  }
  let progress=count(saved.progress)%3,tickets=count(saved.tickets);
  let active=owned.has(saved.active)?saved.active:0;
  const shop=$("#driftShop"),status=$("#driftStatus"),draw=$("#drawDrift");
  const entries=document.querySelectorAll(".driftEntry");
  const cards=driftStyles.map(({name,colors,glyph},id)=>{
    const b=document.createElement("button");
    b.style.setProperty("--trail","linear-gradient(95deg,"+colors.join(",")+")");
    b.style.setProperty("--accent",colors[1]);
    b.innerHTML="<i></i><b>"+name+"</b><span></span>";
    b.firstElementChild.dataset.symbol=glyph||"";
    b.onclick=()=>{
      if(!owned.has(id))return;
      active=id;save("已装备 · "+name);
    };
    const card=document.createElement("div"),watch=document.createElement("button");
    watch.className="watchDrift";watch.textContent="▶ 演示";
    watch.setAttribute("aria-label","观看"+name+"实机演示");
    watch.onclick=()=>playDemo(id);
    card.append(b,watch);
    $("#driftGrid").append(card);
    return b;
  });
  function refresh(message){
    for(const b of entries)if(b.querySelector("span"))b.querySelector("span").textContent="抽奖 "+tickets+" 次";else b.textContent="漂移特效　 /　抽奖 "+tickets+" 次　›";
    $("#driftProgress").textContent="已收集 "+(owned.size-1)+" / "+(cards.length-1)+"　·　再跑 "+(3-progress)+" 圈可抽奖";
    [...$("#driftMeter").children].forEach((bar,i)=>bar.classList.toggle("filled",i<progress));
    cards.forEach((b,i)=>{
      b.disabled=!owned.has(i);
      b.setAttribute("aria-pressed",String(i===active));
      b.lastElementChild.textContent=i===active?"已装备":b.disabled?"未解锁":"点击装备";
    });
    const full=owned.size===cards.length;
    draw.disabled=!tickets||full;
    draw.textContent=(full?"已全部集齐":"抽取一次")+"　·　剩余 "+tickets+" 次";
    status.textContent=message||"当前装备 · "+driftStyles[active].name;
  }
  function save(message){
    storeValue(key,{progress,tickets,owned:[...owned],active});
    refresh(message);
  }
  draw.onclick=()=>{
    const pool=cards.map((_,id)=>id).filter(id=>!owned.has(id));
    if(!tickets||!pool.length)return;
    active=pool[Math.floor(Math.random()*pool.length)];
    owned.add(active);tickets--;
    save("抽中「"+driftStyles[active].name+"」并已装备");
    cards[active].parentElement.scrollIntoView({block:"nearest"});
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
      cards[active].animate?.([{transform:"scale(.92)",filter:"brightness(2)"},{transform:"scale(1)",filter:"brightness(1)"}],450);
    }
  };
  for(const b of entries)b.onclick=()=>{
    refresh();shop.showModal();cards[active].parentElement.scrollIntoView({block:"nearest"});
  };
  $("#closeDrift").onclick=()=>shop.close();
  const screen=$("#driftDemo"),grid=$("#driftGrid"),pauseButton=$("#demoPause");
  let demo=null,scroll=0,gridScroll=0;
  function playDemo(id){
    if(!demo){
      scroll=shop.scrollTop;gridScroll=grid.scrollTop;
      document.body.classList.add("watchingDrift");
      screen.hidden=false;
      shop.setAttribute("aria-labelledby","demoName");
      $("#demoExit").focus({preventScroll:true});
    }
    const style=driftStyles[id];
    demo={id,car:fresh(),bots:[],viewMode:1,inMenu:false,paused:false,
      effect:id?style:null,elapsed:0};
    demo.car.s=42;demo.car.v=23;
    $("#demoIndex").textContent="实机演示　"+String(id+1).padStart(2,"0")+" / "+cards.length;
    $("#demoName").textContent=style.name;
    screen.style.setProperty("--accent",style.colors[1]);
    pauseButton.textContent="暂停演示";
    invalidateFrame();
  }
  function stopDemo(){
    if(!demo)return;
    const id=demo.id;
    demo=null;screen.hidden=true;document.body.classList.remove("watchingDrift");
    shop.setAttribute("aria-labelledby","driftTitle");
    shop.scrollTop=scroll;grid.scrollTop=gridScroll;
    const card=cards[id].parentElement;
    card.lastElementChild.focus({preventScroll:true});
    card.scrollIntoView({block:"nearest"});
    invalidateFrame();
  }
  $("#demoExit").onclick=stopDemo;
  $("#demoPrev").onclick=()=>playDemo((demo.id+cards.length-1)%cards.length);
  $("#demoNext").onclick=()=>playDemo((demo.id+1)%cards.length);
  pauseButton.onclick=()=>{
    demo.paused=!demo.paused;
    pauseButton.textContent=demo.paused?"继续演示":"暂停演示";
    invalidateFrame();
  };
  shop.oncancel=e=>{if(demo){e.preventDefault();stopDemo()}};
  shop.onclose=stopDemo;
  shop.addEventListener("keydown",e=>{
    if(!demo)return;
    const action={ArrowLeft:"#demoPrev",ArrowRight:"#demoNext"," ":"#demoPause"}[e.key];
    if(action){e.preventDefault();if(!e.repeat)$(action).click()}
  });
  refresh();
  return {
    get demo(){return demo},
    get effect(){return active?driftStyles[active]:null},
    completeLap(){
      progress++;
      if(progress===3){tickets++;progress=0}
      save();
      return progress?"抽奖进度　"+progress+" / 3 圈":"漂移特效　抽奖 +1";
    }
  };
}

// A choreographed slalom on the current circuit. Only the demonstration car
// advances, so even passing the finish line cannot trigger timing or rewards.
function advanceDriftDemo(demo,dt){
  if(demo.paused)return;
  const b=demo.car,t=demo.elapsed+=dt;
  if(b.flight){flyBridge(b,dt,tune);return}
  const phase=t*1.48+.76,turn=Math.sin(phase);
  const speed=23+3*Math.cos(phase*2),curve=track.get(Math.floor(b.s)).curve;
  const old=b.v;
  b.v=speed;b.s=(b.s+speed*dt)%track.n;
  b.x=2.45*turn;
  b.angle=Math.atan2(3.626*Math.cos(phase),speed*(1-curve*b.x));
  b.slip=-.46*Math.tanh(2.4*turn);
  chassis(b,dt,old,curve*speed-.24*turn,tune,false,true);
  // Keep the rear wheels spinning under power throughout the slide.
  b.motion.travel[2]+=speed*dt*1.23;
  b.motion.travel[3]+=speed*dt*1.23;
  if(route===2&&bridgeGap(b.s))launchBridge(b,true);
}

// Two strips follow the rear contact patches. A gap in the drift starts a new
// strip so a straight or a restart never gets a line across it.
function driftRibbons(T){
  const limit=72,geo=new T.BufferGeometry(),indices=new Uint16Array(limit*12);
  const position=new T.BufferAttribute(new Float32Array(limit*12),3);
  const coords=new T.BufferAttribute(new Float32Array(limit*12),3);
  geo.setAttribute("position",position.setUsage(T.DynamicDrawUsage));
  geo.setAttribute("trail",coords.setUsage(T.DynamicDrawUsage));
  geo.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage));
  const uniforms={baseTint:{value:new T.Color()},edgeTint:{value:new T.Color()},clock:{value:0},pattern:{value:0}};
  const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 trail;
      varying vec3 vTrail;
      void main(){
        vTrail=trail;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 vTrail;
      uniform float clock,pattern;
      uniform vec3 baseTint,edgeTint;
      void main(){
        float x=vTrail.x,age=vTrail.y,s=vTrail.z;
        float phase=s*1.7-clock*8.;
        float pulse=.5+.5*sin(phase);
        float gain=1.;
        if(pattern==1.)x+=.16*sin(phase*2.)+.08*sin(s*9.);
        if(pattern==2.)gain=.32+.68*smoothstep(.0,.14,fract(phase*.17));
        if(pattern==3.)x+=.36*abs(fract(phase*.64)*2.-1.)-.18+.13*sin(s*11.+clock*14.);
        if(pattern==4.)x+=.33*sin(phase+age*6.);
        float d=abs(x);
        float halo=1.-smoothstep(.0,.94,d);
        float core=1.-smoothstep(.015,.115,d);
        float rails=1.-smoothstep(.0,.055,abs(d-.48-.08*sin(phase)));
        vec3 c=mix(baseTint,edgeTint,pulse);
        if(pattern==5.)c=mix(c,.5+.5*cos(phase*.45+vec3(0.,2.1,4.2)),.6);
        float fade=(1.-smoothstep(.03,1.,age))*(1.-smoothstep(.8,1.,abs(vTrail.x)));
        vec3 rgb=(c*(.55*halo+1.8*core+.95*rails)+vec3(.3*core))*gain*fade;
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.visible=false;mesh.frustumCulled=false;
  const samples=Array.from({length:limit},()=>({axle:[new T.Vector3(),new T.Vector3()]}));
  let start=0,count=0,time=0,distance=0,linked=false;
  function reset(){count=start=time=distance=0;linked=mesh.visible=false}
  function update(model,style,sliding,dt,strength){
    time+=dt;
    while(count&&time-samples[start].time>.85){start=(start+1)%limit;count--}
    if(!sliding)linked=false;
    if(sliding&&dt){
      // Keep the tip attached even above 90 Hz. Replace the newest sample
      // until the preceding interval is long enough to retain in history.
      const tip=samples[(start+count+limit-1)%limit];
      if(count>1&&linked&&tip.join&&time-samples[(start+count+limit-2)%limit].time<1/90){
        count--;
        distance=samples[(start+count-1)%limit].distance;
      }
      const prev=samples[(start+count+limit-1)%limit];
      {
        const item=samples[(start+count)%limit];
        item.time=time;
        for(let i=0;i<2;i++){
          const wheel=model.rear[i];
          model.root.localToWorld(item.axle[i].set(wheel.x,.085,wheel.z+.14));
        }
        const step=count?prev.axle[0].distanceTo(item.axle[0]):0;
        item.join=linked&&step<10;
        distance+=step;item.distance=distance;item.width=.26+.24*strength;
        linked=true;
        if(count===limit)start=(start+1)%limit;else count++;
      }
    }
    uniforms.clock.value=time;uniforms.pattern.value=style.pattern;
    uniforms.baseTint.value.set(style.colors[0]);uniforms.edgeTint.value.set(style.colors[1]);
    let n=0;
    for(let j=0;j<count;j++){
      const item=samples[(start+j)%limit],age=(time-item.time)/.85;
      const [a,b]=item.axle,width=item.width*(1+age*.58)/Math.max(.1,a.distanceTo(b));
      for(let side=0;side<2;side++){
        const p=item.axle[side],v=j*4+side*2;
        for(let k=0;k<2;k++){
          const d=(k*2-1)*width;
          position.setXYZ(v+k,p.x+(b.x-a.x)*d,p.y,p.z+(b.z-a.z)*d);
          coords.setXYZ(v+k,k*2-1,age,item.distance);
        }
        if(j&&item.join){
          indices[n++]=v-4;indices[n++]=v-3;indices[n++]=v;
          indices[n++]=v;indices[n++]=v-3;indices[n++]=v+1;
        }
      }
    }
    mesh.visible=n>0;geo.setDrawRange(0,n);
    if(n)position.needsUpdate=coords.needsUpdate=geo.index.needsUpdate=true;
  }
  return {mesh,reset,update};
}

// White masks are tinted in the shader. Reuse the same masks in the 2D renderer.
const driftMasks=new Map();
function driftMask(style){
  if(driftMasks.has(style))return driftMasks.get(style);
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext("2d");
  ctx.translate(48,48);
  ctx.font='60px "Segoe UI Symbol",sans-serif';
  ctx.fillStyle="#fff";ctx.shadowColor="#fff";ctx.shadowBlur=8;
  const m=ctx.measureText(style.glyph);
  ctx.fillText(style.glyph,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
    (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,76);
  driftMasks.set(style,canvas);
  return canvas;
}

// One fixed-size particle buffer for both rear wheels. Emit in world space
// so older sparks stay on the racing line as the car rotates away.
function createDriftTrail(T){
  const capacity=288,geometry=new T.BufferGeometry(),ribbons=driftRibbons(T);
  const contact=new T.Vector3(),flare=new T.Color();
  const group=new T.Group(),masks=new Map();
  const positions=new T.BufferAttribute(new Float32Array(capacity*3),3);
  const tint=new T.BufferAttribute(new Float32Array(capacity*3),3);
  const life=new T.BufferAttribute(new Float32Array(capacity),1);
  const spin=new T.BufferAttribute(new Float32Array(capacity*2),2);
  for(const [name,a] of Object.entries({position:positions,tint,life,spin})){
    geometry.setAttribute(name,a.setUsage(T.DynamicDrawUsage));
  }
  const uniforms={height:{value:1},symbol:{value:null}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 tint;attribute float life;
      attribute vec2 spin;uniform float height;varying vec3 glow,rotation;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(height*mix(.13,.39,spin.y)*sqrt(life)/max(.5,-p.z),1.,90.);
        glow=tint*life*(1.5+.45*sin(spin.x*4.));
        rotation=vec3(cos(spin.x),sin(spin.x),spin.y);
      }`,
    fragmentShader:`uniform sampler2D symbol;varying vec3 glow,rotation;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        vec2 p=abs(uv);
        float r=length(p);
        float core=1.-smoothstep(.0,.42,r);
        float rays=(1.-smoothstep(.0,.09,min(p.x,p.y)))*(1.-smoothstep(.1,1.,r));
        vec2 q=mat2(rotation.x,rotation.y,-rotation.y,rotation.x)*uv;
        float glyph=texture2D(symbol,.5+.5*q).a;
        float spark=mix(2.*core+rays,1.8*glyph,rotation.z);
        gl_FragColor=vec4(glow*(spark+.28*(1.-smoothstep(.0,1.,r))),1.);
        #include <colorspace_fragment>
      }`
  });
  const points=new T.Points(geometry,material);
  group.add(points,ribbons.mesh);
  points.frustumCulled=false;points.visible=false;
  const particles=Array.from({length:capacity-2},()=>({pos:new T.Vector3(),velocity:new T.Vector3(),color:new T.Color(),age:1}));
  let lastCar=null,next=0,budget=0;
  function update(model,driver,style,show,dt,height){
    if(show||!style){group.visible=false;lastCar=null;return}
    group.visible=true;
    if(lastCar!==driver){
      ribbons.reset();points.visible=false;
      if(!masks.has(style)){
        const tex=new T.CanvasTexture(driftMask(style));
        tex.flipY=false;masks.set(style,tex);
      }
      uniforms.symbol.value=masks.get(style);
      lastCar=driver;next=budget=0;
      for(const p of particles)p.age=1;
    }
    const sliding=driver.v>=4&&Math.abs(driver.slip)>.14;
    if(!sliding&&!points.visible&&!ribbons.mesh.visible)return;
    const strength=Math.min(1,Math.abs(driver.slip)*2.6)*Math.min(1,driver.v/22);
    ribbons.update(model,style,sliding,dt,strength);
    uniforms.height.value=height;
    if(sliding){
      budget+=dt*(quality===0?112:quality===1?190:280)*(.5+.5*strength);
      while(budget>=1){
        budget--;
        const index=next++,p=particles[index%particles.length],wheel=model.rear[index%2];
        const side=Math.sign(wheel.x);
        p.pos.set(wheel.x,.16,wheel.z+.18);
        model.root.localToWorld(p.pos);
        p.velocity.set(side*(.5+Math.random()*2),.7+Math.random()*(style.fall?2.4:1.3),1+Math.random()*3)
          .applyQuaternion(model.root.quaternion);
        p.age=0;p.phase=index*.61;p.icon=index%5===0;
        p.color.set(style.colors[Math.floor(index/2)%style.colors.length]);
      }
    }
    let n=0;
    if(sliding){
      flare.set(style.colors[1]).multiplyScalar(1.4+strength);
      for(const wheel of model.rear){
        model.root.localToWorld(contact.set(wheel.x,.115,wheel.z+.32));
        positions.setXYZ(n,contact.x,contact.y,contact.z);
        tint.setXYZ(n,flare.r,flare.g,flare.b);
        spin.setXY(n,.12*Math.sin(next*.1),0);
        life.setX(n++,1);
      }
    }
    for(const p of particles){
      if(p.age>=1)continue;
      p.age+=dt/(p.icon?1.08:.78);
      if(p.age>=1)continue;
      p.velocity.y-=dt*(style.fall||.65);
      p.pos.addScaledVector(p.velocity,dt);
      if(p.pos.y<.04){p.pos.y=.04;p.velocity.y=Math.abs(p.velocity.y)*.35}
      const wave=style.wave ? .2*Math.sin(p.age*12*style.wave+p.phase):0;
      positions.setXYZ(n,p.pos.x,p.pos.y+wave*p.age,p.pos.z);
      tint.setXYZ(n,p.color.r,p.color.g,p.color.b);
      spin.setXY(n,Math.sin(p.phase+p.age*5.)*(p.icon ? .65:3.),Number(p.icon));
      life.setX(n++,1-p.age);
    }
    points.visible=n>0;geometry.setDrawRange(0,n);
    if(n)positions.needsUpdate=tint.needsUpdate=life.needsUpdate=spin.needsUpdate=true;
  }
  return {group,update};
}
