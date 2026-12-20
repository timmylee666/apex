"use strict";
// Screen space in units of a 540-high view, matching the fixed 66° driver camera.
function createWindshield(){
  const button=$("#wiper"),layer=document.createElement("canvas"),ctx=layer.getContext("2d");
  const bead=document.createElement("canvas");
  bead.width=bead.height=48;
  const b=bead.getContext("2d"),lens=b.createRadialGradient(24,25,1,24,24,23);
  for(const [p,c] of [[0,"#abb6c209"],[.55,"#afbbc526"],[.78,"#29374363"],[.9,"#08132171"],[1,"#14243800"]])lens.addColorStop(p,c);
  b.fillStyle=lens;b.fillRect(0,0,48,48);
  b.lineCap="round";
  for(const [a,z,r,w,c] of [[.45,2,17,3,"#d4ecff70"],[3.8,4.8,16,4,"#ffffff9a"],[4,4.24,13,4,"#ffffffce"]]){
    b.beginPath();b.arc(24,24,r,a,z);b.lineWidth=w;b.strokeStyle=c;b.stroke();
  }
  // Encode surface normal, lens thickness and edge coverage for the HDR pass.
  const lenses=Array.from({length:5},(_,variant)=>{
    const sprite=document.createElement("canvas");
    sprite.width=sprite.height=64;
    const pen=sprite.getContext("2d"),data=pen.createImageData(64,64);
    for(let j=0;j<64;j++)for(let i=0;i<64;i++){
      const x=(i-31.5)/30,y=(31.5-j)/30,theta=Math.atan2(y,x);
      const radius=1+.034*Math.sin(3*theta+variant)+.021*Math.cos(5*theta-variant);
      const r=Math.hypot(x,y)/radius,k=(64*j+i)*4;
      if(r>=1)continue;
      data.data[k]=128+116*x/radius;
      data.data[k+1]=128+116*y/radius;
      data.data[k+2]=155+99*Math.sqrt(1-r*r);
      data.data[k+3]=255*Math.min(1,(1-r)*7);
    }
    pen.putImageData(data,0,0);
    return sprite;
  });
  const drops=[],pivots=[88,379],grid=new Int32Array(64*28);
  let encoded=false;
  let mode=0,phase=0,wait=0,budget=0,lastCar,lastTime=0,wet=false,dirty=false;
  function toggle(){
    mode=(mode+1)%3;
    wait=0;
    button.textContent="雨刮"+["关","间歇","连续"][mode]+(touch?"":" · V");
    button.setAttribute("aria-pressed",String(mode!==0));
  }
  button.onclick=()=>{toggle();button.blur()};
  function angle(p){return .055+1.82*(1-Math.cos(p*2*Math.PI))/2}
  function swept(x,y,lo,hi){
    for(const pivot of pivots){
      const dx=pivot-x,dy=321-y,r2=dx*dx+dy*dy;
      if(r2<35*35||r2>281*281)continue;
      const a=Math.atan2(dy,dx);
      if(a>=lo-.036&&a<=hi+.036)return true;
    }
    return false;
  }
  function step(dt){
    const rain=weather.rain;
    const old=phase;
    wait=Math.max(0,wait-dt);
    if(phase>0||(mode&&wait===0)){
      phase=Math.min(1,phase+dt/.91);
      if(phase===1){phase=0;wait=mode===1?1.38:0}
    }
    const lo=Math.min(angle(old),angle(phase));
    const hi=old<.5&&phase>=.5?angle(.5):Math.max(angle(old),angle(phase));
    const speed=Math.min(1.5,car.v/55),wind=speed*speed;
    const cap=quality===0?560:1250;
    budget+=dt*rain*(116+speed*162)*(quality===0?.6:1);
    while(budget>=1){
      budget--;
      if(drops.length>=cap)continue;
      const r=.72+4.05*Math.random()**3.4;
      drops.push({x:Math.random()*840-340,y:Math.random()*300+12,r,age:0,life:5+Math.random()*7,
        drift:Math.random()*2-1,pin:1.6+Math.random()*2.7,vx:0,vy:0,shape:Math.floor(Math.random()*5)});
    }
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];
      d.age+=dt;
      // Small beads stick. Gravity and airflow compete on larger beads.
      const free=clamp((d.r*(1+.48*wind)-d.pin)*.55,0,1);
      const response=1-Math.exp(-dt*8);
      const air=(d.x/310-car.slip*1.7-car.motion.steering*.72)*wind;
      d.vx+=(free*(air*75+d.drift*8+4*Math.sin(d.y*.12))-d.vx)*response;
      d.vy+=(free*(22+3*d.r-wind*117)-d.vy)*response;
      d.x+=d.vx*dt;d.y+=d.vy*dt;
      if(d.age>d.life||d.y<0||d.y>330||d.x< -350||d.x>510||
          (old!==phase&&swept(d.x,d.y,lo,hi))){
        drops[i]=drops[drops.length-1];drops.pop();
      }
    }
    // One candidate per cell bounds the cost of coalescence in heavy rain.
    grid.fill(-1);
    for(let i=0;i<drops.length;i++){
      const d=drops[i],cell=65+Math.floor((d.x+350)/14)+64*Math.floor(d.y/14);
      let joined=false;
      for(let row=-1;row<=1&&!joined;row++)for(let col=-1;col<=1;col++){
        const j=grid[cell+row*64+col];
        if(j<0)continue;
        const p=drops[j],dx=d.x-p.x,dy=d.y-p.y;
        if(dx*dx+dy*dy>(p.r+d.r)**2*.7)continue;
        const volume=p.r**3+d.r**3,f=d.r**3/volume;
        p.x+=dx*f;p.y+=dy*f;p.r=Math.min(7,Math.cbrt(volume));
        p.vx+=(d.vx-p.vx)*f;p.vy+=(d.vy-p.vy)*f;
        p.age=Math.min(p.age,p.life-1.2);
        drops[i]=drops[drops.length-1];drops.pop();i--;
        joined=true;break;
      }
      if(!joined)grid[cell]=i;
    }
  }
  function paint(){
    const h=quality===0?420:quality===3?1080:810,w=Math.round(h*W/H);
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
    ctx.clearRect(0,0,w,h);
    ctx.save();ctx.translate(w/2,0);ctx.scale(h/540,h/540);
    const [left,top,base]=!world?[-310,36,350]:[[-340,62,305],[-299,131,305],[-346,45,314],[-308,114,310]][fleet[selected].cockpit??selected];
    ctx.beginPath();ctx.moveTo(left,top+35);ctx.quadraticCurveTo(left+60,top-12,175,top-13);
    ctx.lineTo(500,top-17);
    if(world&&selected===0){ctx.lineTo(320,99);ctx.lineTo(287,121);ctx.lineTo(295,204);ctx.lineTo(361,234);ctx.lineTo(500,234)}
    ctx.lineTo(500,base);ctx.lineTo(70,base);ctx.quadraticCurveTo(-50,base-13,-190,base+5);
    ctx.closePath();ctx.clip();
    for(const d of drops){
      const r=d.r*Math.min(1,.58+d.age*3,d.life-d.age+.01);
      const sprite=encoded?lenses[d.shape]:bead;
      const tail=Math.min(8,Math.floor(Math.hypot(d.vx,d.vy)/18));
      for(let j=tail;j>0;j--){
        const a=1-j/(tail+1),size=r*(.13+.7*a);
        ctx.globalAlpha=.12+.65*a;
        ctx.drawImage(sprite,d.x-d.vx*j*.009-size,d.y-d.vy*j*.009-size,2*size,2*size);
      }
      ctx.globalAlpha=1;
      ctx.drawImage(sprite,d.x-r,d.y-r,2*r,2*r*(1.05+.09*d.drift));
    }
    if(phase>0){
      for(const x of pivots){
        ctx.save();ctx.translate(x,321);ctx.rotate(angle(phase));
        ctx.lineCap="round";
        for(const [color,width] of [["#050910",8],["#39424c",4],["#151a22",2]]){
          ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
          ctx.moveTo(0,0);ctx.lineTo(-68,9);ctx.lineTo(-154,0);ctx.stroke();
          ctx.beginPath();ctx.moveTo(-38,0);ctx.quadraticCurveTo(-155,-4,-278,0);ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function update(now){
    const dt=paused?0:clamp((now-lastTime)/1000,0,.1);
    lastTime=now;
    const inside=!garage&&!inMenu&&!session.done&&viewMode===cockpitView;
    if(lastCar!==car||inMenu){
      lastCar=car;drops.length=0;budget=phase=wait=0;
    }
    wet=inside&&(weather.rain>.001||drops.length>0||phase>0);
    if(button.hidden===wet)button.hidden=!wet;
    dirty=false;
    if(!wet)return;
    if(dt>0)step(dt);
    const useNormals=!!world&&quality!==0&&windshield.supported;
    if(!paused||encoded!==useNormals||layer.height===150||layer.width!==Math.round(layer.height*W/H)){
      encoded=useNormals;paint();dirty=true;
    }
  }
  return {layer,toggle,update,get wet(){return wet},get dirty(){return dirty},composited:false};
}
