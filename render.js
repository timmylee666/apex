"use strict";
const canvas=document.querySelector("#view"),g=canvas.getContext("2d");
let W,H,F,Y,U;
const touch=matchMedia("(any-pointer:coarse)").matches;
let hudLeft=0,hudTop=0,hudRight=0,hudBottom=0;
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;
  if(touch){
    const style=getComputedStyle(document.documentElement);
    const inset=side=>parseFloat(style.getPropertyValue("--"+side))||0;
    hudLeft=inset("left");hudRight=inset("right");hudTop=inset("top")+50;
    const unit=Math.min(W,H);
    hudBottom=inset("bottom")+Math.ceil(clamp(unit*.16,56,80)+clamp(unit*.12,44,60)+clamp(W*.011,6,12))+16;
  }
  const r=Math.min(devicePixelRatio,touch?1.5:2);
  canvas.width=W*r;canvas.height=H*r;g.setTransform(r,0,0,r,0,0);
  U=Math.min(W/1080,H/680);F=Math.min(W*.86,H*1.34);Y=H*.385;
}
function poly(color,...v){
  g.fillStyle=color;g.beginPath();g.moveTo(v[0],v[1]);
  for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
  g.closePath();g.fill();
}
function box(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function label(t,x,y,size,c="#fff",align="left",font="Arial"){
  g.font="bold "+size+"px "+font;g.fillStyle=c;g.textAlign=align;g.fillText(t,x,y);
}
function gradient(a,b,...colors){
  const grad=g.createLinearGradient(0,a,0,b);
  colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad;
}
const noise=i=>.5+.5*Math.sin(i*783.31+Math.cos(i)*25);
function sky(h){
  box(gradient(0,Y,"#4695c9","#aadbe9","#fff3ce"),0,0,W,Y+1);
  const sun=W*.69-Math.sin(h)*W*.42;
  const glow=g.createRadialGradient(sun,Y*.53,2,sun,Y*.53,H*.32);
  glow.addColorStop(0,"#fffde1");glow.addColorStop(.11,"#fff5c9");glow.addColorStop(1,"#ffeead00");
  box(glow,0,0,W,Y);
  ["#96b5c6","#658da1","#396a76","#244f50"].forEach((c,j)=>{
    const v=[0,Y+1],offset=h*F*.62;
    for(let x=-12;x<W+12;x+=6){
      const a=(x+offset)/H+j*4;
      const height=(.21-.05*j)*(.85+.29*Math.sin(11*a)+.23*Math.sin(19*a)+.07*Math.cos(66*a)+.07*Math.sin(173*a));
      v.push(x,Y-height*H);
    }
    poly(c,...v,W,Y+1);
  });
  box("#869855",0,Y,W,H-Y);
}
function tree(x,y,w,i){
  if(x+w<0||x-w>W)return;
  box("#403934",x-w*.044,y,w*.088,-w*.46);
  for(let j=0;j<3;j++){
    const a=y-w*(.12+j*.19),b=w*(.29-j*.052);
    poly(["#123d36","#1b5042","#285f4c"][j],x-b,a,x,a-w*.52,x+b,a);
    poly("#ffffff15",x-b,a,x,a-w*.52,x-.04*w,a-.05*w);
  }
}
function road(car,inside){
  const p=track.at(car.s),s=p.sin,c=p.cos;
  sky(p.h);
  const pts=[];
  for(let i=Math.floor(car.s/2)*2-6;i<car.s+310;i+=2){
    const a=track.get(i),dx=a.x-p.x,dz=a.z-p.z;
    const depth=dx*s+dz*c+(inside?0:7.6);
    if(depth<.5)continue;
    if(pts.length&&depth<=pts[pts.length-1].depth)break;
    const k=F/depth;
    pts.push({i:(i+track.n)%track.n,depth,k,x:W/2+k*(dx*c-dz*s-car.x+(inside?.36:0)),y:Y+(inside?1.05:2.65)*k});
  }
  const r=config.width/2;
  for(let j=pts.length-2;j>=0;j--){
    const a=pts[j],b=pts[j+1],{x,y,k,i}=a;
    if(b.y>H)continue;
    if(route===2&&bridgeGap(i)){
      box("#174964",0,b.y,W,y-b.y+1);
      box("#7ed1e1",x-6*k,b.y,5*k,1);
      continue;
    }
    const alt=i%8<4;
    function strip(color,l,h,up=0,top=up){
      poly(color,x+l*k,y-up*k+1.2,x+h*k,y-top*k+1.2,b.x+h*b.k,b.y-top*b.k,b.x+l*b.k,b.y-up*b.k);
    }
    strip(i%16<8?"#899e55":"#829751",-45,45);
    strip(route===2&&i>=bridge.ramp&&i<bridge.lip?(alt?"#bd4a14":"#ffa329"):alt?"#45494d":"#474b4f",-r,r);
    if(hazard&&!inMenu&&!garage&&!driftRewards.demo&&i>=hazard.s&&i<=hazard.s+hazard.length){
      const tree=hazard.kind==="tree",snow=hazard.kind==="snow";
      const x0=x-hazard.side*4*k;
      const u=clamp(Math.max((car.hazardAge||0)/1.55,(96-hazard.s+car.s)/66),0,1);
      const rise=(1-u)*9*k;
      box("#29ffc9",x+hazard.side*4*k-k,y-k*.15,2*k,.16*k);
      if(hazard.kind==="cargo"){
        const base=y-cargoHeight(cargoTime(car,hazard))*k;
        box("#a73617",x0-4.6*k,base-2.8*k,9.2*k,2.8*k);
        for(let j=-8;j<=8;j++)box("#682411",x0+j*k*.5,base-2.7*k,.1*k,2.6*k);
      }else if(tree){
        g.save();g.translate(x-8.9*k,y);g.rotate(-1.49*u);
        box("#754423",-.56*k,-9.4*k,1.12*k,9.4*k);
        poly("#20542d",-1.7*k,-5*k,0,-9.4*k,1.7*k,-5*k);g.restore();
      }else for(let m=0;m<4;m++){
        const cx=x0+k*(m-1.5)*2.2;
        g.fillStyle=snow?"#def4ff":"#a3613e";g.beginPath();
        g.arc(cx,y-rise-k,1.48*k,0,Math.PI*2);g.fill();
      }
    }
    for(const d of [-1,1]){
      strip("#393e42",d*1.3,d*2);
      strip("#393e42",d*3.6,d*4.2);
      strip("#f6f2da",d*(r-.2),d*r);
      strip(alt?"#eb432d":"#fff6df",d*r,d*(r+.64));
      if(i%12<3)strip("#ffffff87",d*3,d*3.07);
      const edge=r+3;
      if(i%4<2)tree(x+d*k*(edge+3+noise(i+d)*9),y,k*(5+noise(i-d)*8),i);
      for(let m=0;m<3;m++)strip(["#344347","#b4c2c1","#788887"][m],d*edge,d*edge,m*.28,(m+1)*.28);
      if(i%16<2)box("#fddc78",x+d*k*edge,y-k,.14*k,.24*k);
    }
    if(i===0||i===1){
      for(let m=0;m<26;m++)strip(m%2?"white":"#17191d",-r+m*.5,-r+(m+1)*.5);
    }
    if(i===30||i===31){
      for(const d of [-1,1])box("#132635",x+d*7.8*k-.19*k,y,.38*k,-6.1*k);
      box("#102332",x-8*k,y-6.6*k,16*k,1.65*k);
      box("#ff572b",x-8*k,y-5.08*k,16*k,.13*k);
      label("A P E X    /    0 1",x,y-5.43*k,k,"white","center");
    }
    if(a.depth>46)box("rgba(190,216,217,"+Math.min(.65,(a.depth-46)/230)+")",0,b.y,W,y-b.y);
  }
}
// Draw in dial-local coordinates, with the origin at the centre of the face.
// All dials use a 256-unit face; the cockpit textures are supersampled.
const gaugeStyles=[
  {accent:"#ffd039",name:"458",segments:false},
  {accent:"#acfa49",name:"SVJ",segments:true},
  {accent:"#ff5545",name:"GT3 RS",segments:false},
  {accent:"#ff932f",name:"P1",segments:true},
  {accent:"#5dceff",name:"R8",segments:true},
  {accent:"#ffb24a",name:"RX-7",segments:false},
  {accent:"#43ebca",name:"AMG",segments:true},
  {accent:"#54bcff",name:"W16",segments:false},
  {accent:"#ff4858",name:"GT-R",segments:true}
];
function gaugeArc(ctx,r,a,b,color,width){
  ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function gaugeText(ctx,text,x,y,size,color,maxWidth,italic=false){
  ctx.font=(italic?"italic ":"")+"900 "+size+"px Arial, sans-serif";
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=color;
  ctx.fillText(text,x,y,maxWidth);
}
function drawInstrument(ctx,b,id,hud=false){
  const style=gaugeStyles[id],yellow=!id&&!hud;
  const ink=yellow?"#171820":"#f6fbff",muted=yellow?"#584116":"#aec3d6";
  const accent=yellow?"#171820":style.accent,red=yellow?"#bc210e":"#ff4046";
  const spec=voices[id],rpm=b.rpm??spec.idle;
  const max=Math.ceil(spec.limit/1000)*1000,ratio=rpm/max;
  const start=.72*Math.PI,span=1.56*Math.PI;
  const angle=f=>start+span*f,redline=spec.limit*.92/max;
  const warning=rpm>=spec.limit*.94;
  ctx.save();
  const face=ctx.createRadialGradient(-22,-60,5,0,0,135);
  face.addColorStop(0,yellow?"#ffe783":"#233448");
  face.addColorStop(.65,yellow?"#ffc92e":"#0b1520");
  face.addColorStop(1,yellow?"#d88c08":"#040910");
  ctx.beginPath();ctx.arc(0,0,128,0,Math.PI*2);ctx.fillStyle=face;ctx.fill();
  gaugeArc(ctx,126,0,Math.PI*2,"#8c9eac",2);
  gaugeArc(ctx,122,0,Math.PI*2,"#0008",3);
  gaugeArc(ctx,116,start,angle(1),yellow?"#201d1535":"#465567",8);
  gaugeArc(ctx,116,angle(redline),angle(1),red,8);
  gaugeArc(ctx,116,start,angle(Math.min(redline,ratio)),accent,8);
  if(ratio>redline)gaugeArc(ctx,116,angle(redline),angle(ratio),"#ff7161",8);
  const steps=max/200;
  for(let i=0;i<=steps;i++){
    const f=i/steps,a=angle(f),major=i%5===0;
    ctx.save();ctx.rotate(a);
    if(style.segments&&i<steps){ctx.fillStyle="#07101c";ctx.fillRect(111,-1,10,2)}
    ctx.fillStyle=f>=redline?red:major?ink:muted;
    ctx.fillRect(major?95:102,major?-1.85:-.8,major?14:7,major?3.7:1.6);
    ctx.restore();
    if(major)gaugeText(ctx,i/5,85*Math.cos(a),85*Math.sin(a)+1,16,f>=redline?red:ink,i===50?16:21);
  }
  // A perimeter pointer keeps the digital readout clear.
  ctx.save();ctx.rotate(angle(ratio));
  ctx.fillStyle=yellow?"#d31d0a":"#fff";
  ctx.beginPath();ctx.moveTo(94,0);ctx.lineTo(121,-5);ctx.lineTo(121,5);ctx.fill();ctx.restore();
  for(let j=0;j<7;j++){
    const lit=rpm/spec.limit>.68+j*.042;
    ctx.fillStyle=lit?(j<4?accent:red):yellow?"#92600077":"#354153";
    ctx.fillRect(-34+j*10,-60,8,5);
  }
  gaugeText(ctx,Math.round(b.v*3.6),0,-8,hud?72:79,ink,137,style.segments);
  gaugeText(ctx,"km/h",0,33,21,muted,76);
  if(hud){
    ctx.fillStyle=warning?red:accent;
    ctx.fillRect(-46,52,34,35);
    gaugeText(ctx,(b.gear??0)+1,-29,71,30,"#08121a",30);
    gaugeText(ctx,Math.round(rpm/10)*10,17,66,20,ink,46);
    gaugeText(ctx,"RPM",17,83,13,muted,46);
    gaugeText(ctx,b.boosting?"NITRO":b.off?"OFF ROAD":Math.abs(b.slip)>.14?"DRIFT":style.name,0,105,15,accent,112);
  }else{
    gaugeText(ctx,style.name,0,69,20,accent,72,true);
    gaugeText(ctx,"RPM ×1000",0,97,13,muted,116);
  }
  ctx.restore();
}
function drawAuxiliary(ctx,b,id,nitro){
  const color=nitro?"#52ebff":gaugeStyles[id].accent;
  const rpm=b.rpm??voices[id].idle;
  const fraction=nitro?b.nitro:rpm/voices[id].limit;
  ctx.save();
  ctx.fillStyle="#060e17";ctx.fillRect(-128,-128,256,256);
  if(id){
    for(let i=0;i<32;i++){
      const a=(.75+i*1.5/32)*Math.PI;
      gaugeArc(ctx,109,a,a+.119,i/32<fraction?(!nitro&&i>=29?"#ff4238":color):"#273744",13);
    }
  }else{
    for(let i=0;i<15;i++){
      ctx.fillStyle=i/15<fraction?color:"#273744";
      ctx.fillRect(-112+15*i,-111,12,19);
    }
  }
  gaugeText(ctx,nitro?"N₂O":"GEAR",0,-55,28,color,122);
  gaugeText(ctx,nitro?Math.round(b.nitro*100)+"%":(b.gear??0)+1,0,3,nitro?68:92,"white",166);
  gaugeText(ctx,nitro?(b.boosting?"BOOST":"NITRO"):Math.round(rpm/10)*10+" RPM",0,67,25,color,163);
  ctx.restore();
}
// Keep both grips clear of the dial at full steering lock.
function wheelTurn(steering){return -.88*Math.tanh(steering*2.85)}
function fallbackCockpit(){
  const r=Math.min(.29*H,.33*W);
  g.save();
  for(const d of [-1,1]){
    const edge=d<0?0:W;
    poly("#171a21",edge,0,edge-d*.18*W,0,edge-d*.03*W,.7*H,edge,.7*H);
  }
  box("#11151d",0,0,W,.065*H);
  box(tune.paint,0,H*.68,W,H*.08);
  box(gradient(.71*H,H,"#424856","#090c12"),0,.71*H,W,.29*H);
  g.translate(W/2,H*.94);
  g.save();
  g.translate(0,-.62*r);
  g.scale(r/420,r/420);
  drawInstrument(g,car,selected,true);
  g.restore();
  g.rotate(-wheelTurn(car.motion.steering));
  g.strokeStyle="#14161b";g.lineWidth=r*.17;
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
  box("#262b32",-r,-.08*r,2*r,.16*r);
  box("#fb5322",-.055*r,-1.09*r,.11*r,.18*r);
  g.fillStyle="#101319";g.beginPath();g.arc(0,0,r*.34,0,Math.PI*2);g.fill();
  label("APEX",0,.05*r,.15*r,"white","center");
  for(const side of [-1,1]){
    g.save();g.scale(side*r,r);g.translate(1,-.1);
    const patch=(color,x,y,w,h,angle=0)=>{
      g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);g.fillStyle=color;g.fill();
    };
    patch("#141922",.12,.39,.16,.46,-.32);
    for(let j=0;j<4;j++)patch("#ddd9cf",.083,j*.12-.18,.12,.055,-.18);
    patch("#20242b",0,.01,.166,.257);
    patch("#e4e0d5",.077,-.012,.093,.209);
    patch("#d22c19",.056,-.01,.023,.204);
    patch("#ea3321",.045,.204,.15,.037,-.21);
    patch("#17191c",-.12,-.1,.083,.17,-.42);
    patch("#e4e0d5",-.161,-.17,.069,.107,-.42);
    g.restore();
  }
  g.restore();
}
function vehicle(braking,car,effect,elapsed){
  g.save();g.translate(W/2,Y+F*2.65/7.6);
  if(car.flight){g.translate(0,-car.flight.height*F/25);effect=null}
  g.scale(F/750,F/750);
  if(effect&&car.v>=4&&Math.abs(car.slip)>.14){
    g.save();
    g.globalCompositeOperation="lighter";
    for(const side of [-1,1]){
      const ribbon=g.createLinearGradient(0,0,0,138);
      ribbon.addColorStop(0,effect.colors[0]);ribbon.addColorStop(.55,effect.colors[1]);ribbon.addColorStop(1,"transparent");
      g.strokeStyle=ribbon;g.shadowColor=effect.colors[0];g.shadowBlur=11;
      for(const offset of [-9,0,9]){
        g.lineWidth=offset?2:6;g.beginPath();
        for(let j=0;j<=28;j++){
          const t=j/28,wave=effect.wave?Math.sin(t*16-elapsed*7)*t*12:0;
          g.lineTo(side*(88+t*40)+offset-car.slip*t*155+wave,t*138);
        }
        g.stroke();
      }
    }
    g.shadowBlur=0;
    for(const side of [-1,1])for(let i=0;i<24;i++){
      const t=(elapsed*1.6+i/24)%1;
      g.globalAlpha=(1-t)*.82;
      g.fillStyle=effect.colors[i%effect.colors.length];
      g.beginPath();
      const x=side*(88+t*(50+36*Math.sin(i*13)))-car.slip*t*155;
      if(i%5===0){g.drawImage(driftMask(effect),x-14,t*107-14,28,28);continue}
      g.arc(x,t*107,3+8*t,0,Math.PI*2);
      g.fill();
    }
    g.restore();
  }
  g.fillStyle="#0008";g.beginPath();g.ellipse(0,0,131,14,0,0,7);g.fill();
  g.transform(1,0,(car.angle+car.slip)*.5,1,0,0);
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    box("#10151b",72,-44,36,47);
    poly("#212934",73,-63,110,-76,122,-74,119,-65,85,-60);
    box("#ff5920",102,-76,18,5);g.restore();
  }
  poly(gradient(-110,0,"#ffbc62",tune.paint,"#ad230b","#ff6522","#992107"),-108,-7,-113,-48,-104,-63,-84,-69,-58,-99,-40,-104,40,-104,58,-99,84,-69,104,-63,113,-48,108,-7);
  poly(gradient(-100,-60,"#668398","#172632","#101722"),-74,-66,-54,-95,-39,-99,39,-99,54,-95,74,-66);
  for(let i=0;i<4;i++)box("#0006",-54-i*4,-86+i*5,108+i*8,2);
  poly("#ff9750",-105,-61,-72,-69,72,-69,105,-61,78,-56,-78,-56);
  poly("#131924",-108,-52,108,-52,97,-32,63,-29,-63,-29,-97,-32);
  poly("#171c23",-107,-21,-68,-21,-55,-30,55,-30,68,-21,107,-21,102,-4,0,1,-102,-4);
  for(const d of [-1,1]){
    g.save();g.scale(d,1);
    g.shadowColor="#ff1800";g.shadowBlur=braking?24:5;
    poly(braking?"#fff3bd":"#ff293a",15,-46,102,-49,96,-41,33,-39);
    g.shadowBlur=0;
    box("#141a22",55,-65,5,10);
    box("#899099",73,-19,22,11);box("#06090b",75,-17,18,7);
    for(let i=0;i<3;i++)box("#06090c",13+i*16,-18,4,16);
    g.restore();
  }
  box("#101822",-107,-69,214,6);
  box("#667583",-107,-69,214,1);
  box("#edf2ed",-21,-32,42,14);label("APEX",0,-21,12,"#152537","center");
  if(braking)box("#ff3941",-26,-94,52,3);
  g.restore();
}
function format(t){
  if(!t)return "--:--.---";
  const ms=Math.floor(t*1000);
  return [Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,"0")).join(":")+"."+String(ms%1000).padStart(3,"0");
}
function speedDial(w,h){
  if(touch&&H<420){
    const scale=(W-hudLeft-hudRight)/w;
    g.save();g.translate(w,h);g.scale(.65/scale,.65/scale);
    const x=-165,y=-61;
    box("#071628e8",x,y,146,54);
    box("#ff743b",x,y,4,54);
    label(String(Math.round(car.v*3.6)),x+73,y+38,35,"white","right");
    label("km/h",x+84,y+35,17,"#c7deef");
    g.restore();
    return;
  }
  g.save();g.translate(w-109,h-103);
  const shade=g.createRadialGradient(0,0,75,0,0,101);
  shade.addColorStop(0,"#01050ace");shade.addColorStop(1,"#01050a00");
  box(shade,-102,-102,204,204);
  g.scale(.68,.68);
  drawInstrument(g,car,selected,true);
  g.restore();
}
function nitroHud(){
  const active=car.boosting,cyan=active?"#adfbff":"#43defb";
  const status=active?"喷射中":car.boostEmpty?"松开重按":touch?"按住氮气":"SHIFT";
  g.save();g.translate(0,204);
  poly("#051526e8",0,0,207,0,195,47,0,47);
  box(cyan,0,0,4,47);
  label("氮气",15,19,14,cyan);
  label(status,59,19,12,active?"white":"#b1cedf");
  label(Math.round(car.nitro*100)+"%",186,19,14,"white","right");
  g.transform(1,0,-.26,1,22,27);
  if(active){g.shadowColor=cyan;g.shadowBlur=9}
  for(let i=0;i<10;i++){
    box("#25455b",i*17,0,14,10);
    const fill=clamp(car.nitro*10-i,0,1);
    if(fill)box(cyan,i*17,0,14*fill,10);
  }
  g.restore();
}
let mapTrack,mapPath;
function hud(){
  const dark="#0a1b2cec",accent="#ff632d";
  const width=W-hudLeft-hudRight,height=H-hudTop-hudBottom;
  const scale=touch?Math.max(.35,Math.min(width/570,height/420,1)):Math.max(U,Math.min(.65,W/570));
  g.save();g.translate(hudLeft,hudTop);g.scale(scale,scale);
  const w=width/scale,h=height/scale;
  const rank=session.netRank||positionInRace(car,bots,session);
  const ko=mode==="knockout",drift=mode==="drift",solo=modes[mode].solo;
  const remaining=(ko?session.cut:90)-session.elapsed;
  const timer=session.pursuit||ko||drift?Math.max(0,remaining):mode==="open"?car.time:session.elapsed;
  const sub=session.pursuit?(session.pursuit.finalPush?"最后突围":"警察追逐"):session.online?"好友竞速":mode==="drag"?"直线加速":ko?"下次淘汰":drift?"剩余时间":mode==="circuit"?"第 "+Math.min(3,car.lap)+" / 3 圈":mode==="trial"?"单圈计时":"LAP "+car.lap;
  const personal=session.online?"单圈冲线":mode==="open"?format(best):drift?eventBest+" 分":ko?(eventBest?"第 "+eventBest+" 名":"—"):format(eventBest);
  const fade=g.createLinearGradient(0,0,310,0);
  fade.addColorStop(0,"#051120ec");fade.addColorStop(.69,"#071320cf");fade.addColorStop(1,"#07132000");
  box(fade,0,21,310,106);box(accent,0,21,5,106);
  nitroHud();
  const climateName=climates[weather.current].name;
  const transition=weather.mode===4?(weather.blend>0?" → "+climates[weather.next].name:" · 动态"):"";
  box(dark,0,170,weather.mode===4?142:70,28);
  label(climateName+transition,23,189,14,"#e8f5ff");
  if(typeof wildTitles!=="undefined"&&!playback){
    const text=session.titleUntil>session.elapsed?session.titleNote:null;
    if(text){
      const x=weather.mode===4?145:73;
      box(dark,x,170,142,28);
      label(text,x+10,189,14,"#ffcf70")
    }
  }
  label(routes[route].name+"   /   "+sub,23,46,15);
  label(session.pursuit?.finalPush?format(Math.max(0,session.pursuit.duration+30-session.elapsed)):timer?format(timer):"00:00.000",21,84,34,(drift||ko)&&timer<10?accent:"white","left","monospace");
  label(session.pursuit?bots.length+" 辆警车 · 最近 "+Math.round(session.pursuit.nearest)+" m":session.online?personal:"最佳    "+personal,23,110,14,"#c1d8e5","left","monospace");
  poly(accent,0,132,79,132,70,165,0,165);
  poly(dark,84,132,208,132,199,165,75,165);
  if(mode==="drag"){
    label("P"+rank+" / 2",14,155,17);
    label("剩 "+Math.ceil(Math.max(0,dragEnd-car.s))+" m",93,154,16);
    const cx=w/2,y=w<820?138:30;
    const ready=!session.staged,lights=Math.ceil(session.countdown);
    if(lights||timer<.8){
      const cy=h*.37;
      box("#07131df0",cx-122,cy-48,244,96);
      for(let i=0;i<3;i++){
        g.fillStyle=!lights?"#46ff9c":!ready&&i<=3-lights?"#ff432e":"#354655";
        g.beginPath();g.arc(cx+(i-1)*48,cy-20,14,0,7);g.fill();
      }
      label(ready?(touch?"按住油门准备":"按住 W 或 ↑ 准备"):lights?"保持油门  ·  "+lights:"出发！",cx,cy+26,20,"white","center");
    }else{
      const x=w-208;
      if(session.storyRadio&&session.noticeUntil>session.elapsed){
        box(dark,w/2-140,h*.32,280,38);
        label(session.notice,w/2,h*.32+25,16,"white","center");
      }
      box(dark,x,24,202,79);
      const rival=bots[0];
      for(const [i,b] of [car,rival].entries()){
        const line=54+i*31;
        label(i?"对手":"自己",x+10,line,14);
        box("#415162",x+54,line-9,134,6);
        box(i?"#70d4ff":accent,x+54,line-9,134*clamp((b.s-dragStart)/dragLength,0,1),6);
      }
      if(car.zero100||timer>=25){
        const text=timer>=25?"倒计时  "+Math.ceil(30-timer)+" s":"零百  "+car.zero100.toFixed(3)+" s";
        box(dark,cx-86,y,172,35);label(text,cx,y+23,16,"#86ffce","center");
      }
    }
    if(viewMode!==cockpitView)speedDial(w,h);
    g.restore();return;
  }
  if(session.pursuit){
    const p=session.pursuit,warning=p.arrest>0;
    label(warning?"被围堵":p.air.holding?"甩脱暂停":p.escape?"甩脱中":"追击中",10,155,16);
    label(warning?Math.min(100,Math.floor(p.arrest/3*100))+"% 抓捕":p.escape?Math.max(0,p.hold-p.escape).toFixed(1)+" 秒逃脱":"拉开 "+p.clearance+" 米",89,155,16);
    box(warning?"#ff3459":"#37dcff",0,165,200*(warning?p.arrest/3:p.escape?p.escape/p.hold:Math.min(1,p.nearest/p.clearance)),4);
    const air=p.air;
    box(dark,w-210,178,190,28);
    const alert=air.locked&&!p.finalPush;
    const status=p.finalPush?"最后突围 · 锁定失效":alert?"空中锁定 · 警车加速围堵":
      air.evaded&&session.elapsed<air.searchUntil?"已摆脱照射 · 加速甩脱":"警用直升机 · "+(air.focus?"追踪中":"搜索中");
    label(status,w-199,197,14,alert?"#ff7766":"#a2deff");
    if(alert){
      box("#781920e8",w/2-119,64,238,32);
      label((air.holding?"甩脱暂停":"空中锁定")+"  ·  快速变线摆脱",w/2,86,17,"#fff","center");
    }
    if(!p.finalPush)box(air.locked?"#ff5348":"#7bdcff",w-210,204,190*air.focus/1.2,3);
    if(p.trap||p.feedbackUntil>session.elapsed){
      const trap=p.trap,ready=trap&&car.x*trap.safe>=1.8;
      const color=ready?"#62ffbe":"#ffb341";
      box(dark,0,258,225,trap?64:36);
      if(trap){
        label((trap.kind==="spikes"?"破胎钉带":"警方路障")+" · "+Math.ceil(trap.distance)+" m",12,282,17,color);
        label((trap.safe>0?"靠右  ▶▶":"◀◀  靠左")+(ready?"  保持车道":"  立即避让"),12,307,17,color)
      }else label(p.feedback,12,282,16,"white")
    }else if(p.warningUntil>session.elapsed||p.finalPush&&session.elapsed<95){
      box(dark,0,260,224,36);
      label(p.finalPush?"拉开 50 米保持 3 秒":"前方警车拦截 · 变线避让",10,284,16,"#ffae47")
    }
  }else{
  label(solo?(drift?"漂移":"计时"):"P"+rank+" / "+(session.netCount||(ko?bots.length+1:4)),14,155,17);
  label(session.online||mode==="trial"?Math.floor(car.s/track.n*100)+"% 完成":"漂移   "+Math.floor(car.score),93,154,15,Math.abs(car.slip)>.14?accent:"white");
  }
  g.save();g.translate(w-115,102);g.scale(.28,-.28);
  const mapScale=route===5?.53:route===2?.43:route===4?.5:1,center=route===5?-16:route===2?-33:route===4?25:210;
  if(mapTrack!==track){
    mapTrack=track;mapPath=new Path2D();
    for(let i=0;i<track.n;i+=5){
      const p=track.get(i);mapPath.lineTo((p.x-center)*mapScale,p.z*mapScale);
    }
    mapPath.closePath();
  }
  g.lineJoin="round";g.strokeStyle=dark;g.lineWidth=30;g.stroke(mapPath);
  g.strokeStyle="white";g.lineWidth=12;g.stroke(mapPath);
  if(session.pursuit?.air){
    const a=track.at(session.pursuit.air.s);
    g.save();g.translate((a.x-center)*mapScale,a.z*mapScale);
    g.strokeStyle="#112039";g.lineWidth=22;g.beginPath();g.moveTo(-29,0);g.lineTo(29,0);g.moveTo(0,-29);g.lineTo(0,29);g.stroke();
    g.strokeStyle="#7be4ff";g.lineWidth=11;g.stroke();g.restore()
  }
  if(session.pursuit?.trap){
    const a=track.at(session.pursuit.trap.s);
    g.fillStyle="#ffb341";g.fillRect((a.x-center)*mapScale-21,a.z*mapScale-21,42,42)
  }
  for(const b of bots){
    const a=track.at(b.s);g.beginPath();g.arc((a.x-center)*mapScale,a.z*mapScale,19,0,7);
    g.fillStyle=b.police?(Math.sin(session.elapsed*11)>0?"#ff3151":"#348aff"):b.color;g.fill();g.lineWidth=5;g.strokeStyle=dark;g.stroke();
  }
  g.strokeStyle="white";
  const p=track.at(car.s);
  g.beginPath();g.arc((p.x-center)*mapScale,p.z*mapScale,23,0,7);g.fillStyle=accent;g.fill();g.lineWidth=6;g.stroke();g.restore();
  if(viewMode!==cockpitView)speedDial(w,h);
  if(hazard){
    const distance=hazard.s-car.s,finished=car.hazardTimer>0;
    if(finished||distance<=180&&distance>=-hazard.length-2){
      const ready=car.x*hazard.side>=1.8;
      const color=(finished?!car.hazardHit:ready)?"#6affde":"#ffae47";
      const title=finished?(car.hazardHit?hazard.impact:"成功避让"):
        hazard.name+"　"+Math.max(0,Math.ceil(distance))+" m";
      const direction=hazard.side===1?"向右避让  ▶▶":"◀◀  向左避让";
      const hint=finished?(car.hazardHit?(hazard.kind==="snow"?"抓地力暂时降低":"碰撞减速 · 重新加速"):"已通过危险路段"):direction;
      const y=w<870?269:91;
      box("#041323eb",w/2-123,y,246,65);box(color,w/2-123,y,246,3);
      label(title,w/2,y+28,19,"white","center");label(hint,w/2,y+53,17,color,"center");
    }
  }
  if(route===2&&(car.flight||car.bridgeTimer>0||car.s>=bridge.lip-180&&car.s<bridge.lip)){
    const distance=Math.ceil(bridge.lip-car.s);
    const failed=car.bridgeTimer>0&&car.bridgeResult<0;
    const ready=car.v*Math.cos(car.angle)>=25&&Math.abs(car.x+car.v*Math.sin(car.angle))<7;
    const color=failed?"#ff8652":car.flight||car.bridgeTimer>0||ready?"#60f6e6":"#ffb349";
    const title=car.flight?"飞跃中　"+Math.max(0,Math.floor(car.s-bridge.lip))+" m":
      car.bridgeTimer>0?(failed?"飞跃失败 · 重新助跑":"飞跃成功"):"前方断桥　"+distance+" m";
    const msg=car.flight?"飞跃高度 "+car.flight.height.toFixed(1)+" m":
      car.bridgeTimer>0&&!failed?"已安全落地":"对准桥面 · 建议 90 km/h 以上";
    const y=w<870?269:91;
    box("#041323ea",w/2-135,y,270,65);box(color,w/2-135,y,270,3);
    label(title,w/2,y+29,21,color,"center");label(msg,w/2,y+53,15,"white","center");
  }
  if(session.rewardUntil>session.elapsed){
    box(dark,0,258,210,36);
    label(session.rewardText,14,282,16,"#ffb17a");
  }
  if(session.netText||car.hit||car.off||(!session.elapsed&&w>810)||session.noticeUntil>session.elapsed||ko&&remaining<6||mode==="open"&&car.last&&car.time<4){
    const msg=session.netText?session.netText:car.hit?"碰撞减速":car.off?"驶离赛道":session.noticeUntil>session.elapsed?session.notice:ko&&remaining<6?(rank>bots.length?"末位危险 · ":"淘汰倒计时 ")+Math.ceil(remaining):car.last?"上一圈  "+format(car.last):touch?"按住油门起步":"按 W 或 ↑ 起步";
    const y=touch&&w<810?262:!touch&&wildTitles.worn?Math.max(32,44/scale):32;
    const noticeWidth=session.storyRadio&&session.noticeUntil>session.elapsed?290:210;
    box(dark,(w-noticeWidth)/2,y,noticeWidth,42);label(msg,w/2,y+27,17,"white","center");
  }
  g.restore();
}
let fallbackTime=0;
function fallbackClimate(){
  if(garage)return;
  if(!paused||inMenu)fallbackTime=performance.now()*.001;
  const {snow,rain,fog}=weather;
  const haze=rain*.36+snow*.48+fog*.8;
  if(!haze)return;
  g.save();g.globalAlpha=haze;
  box(gradient(0,H,"#98afbe","#d4e0e9","#cfdce300"),0,0,W,H);
  for(let i=0;i<300;i++){
    const x=noise(i)*W,y=((noise(i+380)+fallbackTime*(.09+noise(i)*.12))%1)*H;
    if(snow){g.globalAlpha=snow*.9;box("#fff",x,y,2,2)}
    if(rain){g.globalAlpha=rain*.62;box("#bdd5ec",x,(y*7)%H,1,10)}
  }
  g.restore();
}
function draw(demo=null){
  g.clearRect(0,0,W,H);
  if(world)world(demo);
  else if(demo){
    road(demo.car,false);
    vehicle(false,demo.car,demo.effect,demo.elapsed);
  }
  else{
    const inside=!inMenu&&!garage&&viewMode===cockpitView;
    road(car,inside);
    bots.map(b=>[b,gap(car,b)]).filter(([,d])=>d>0&&d<100).sort((a,b)=>b[1]-a[1]).forEach(([b,d])=>{
      const p=track.at(car.s),a=track.at(b.s),k=F/(d+(inside?0:7.6));
      const x=W/2+k*((a.x-p.x)*p.cos-(a.z-p.z)*p.sin+b.x-car.x+(inside?.36:0));
      box(b.color,x-k,Y+k*(inside?.05:1.6),k*2,k);
    });
    fallbackClimate();
    if(inside)fallbackCockpit();
    else vehicle(keys.s||keys[" "],car,garage||inMenu?null:driftRewards.effect,session.elapsed);
    label("兼容模式 · WebGL 不可用",18,H-4,12);
  }
  if(demo||film||raceDrone.active)return;
  if(windshield.wet&&!windshield.composited)g.drawImage(windshield.layer,0,0,W,H);
  if(!garage&&!inMenu&&!session.done&&!playback&&!paused)wildTitles.drawTop();
  if(!garage&&!inMenu&&!session.done&&!(playback&&(playback.tv||viewMode===heliView)))hud();
}






