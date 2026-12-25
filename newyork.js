"use strict";
// A fictional Manhattan street race. Coordinates below use Three.js world Z.
function buildNewYork(T,group,point){
  let seed=1931;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const box=new T.BoxGeometry(),plane=new T.PlaneGeometry(),tree=new T.IcosahedronGeometry(.5,1);
  const tank=new T.CylinderGeometry(.5,.5,1,12),cap=new T.ConeGeometry(.5,1,12);
  const concrete=new T.MeshStandardMaterial({roughness:.8});
  const detail=new T.Group(),simple=new T.Group(),extra=new Map(),low=new Map();
  group.add(detail,simple);
  group.userData.nyDetail=q=>{detail.visible=q>=1;simple.visible=!detail.visible};
  let layer;
  const glow=new T.MeshBasicMaterial(),batches=new Map(),obj=new T.Object3D();
  function put(x,y,z,w,h,d,c,ry=0,m=concrete,g=box,rz=0){
    const target=layer||batches;
    if(!target.has(g))target.set(g,new Map());
    const mats=target.get(g);
    if(!mats.has(m))mats.set(m,[]);
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz,"YXZ");obj.updateMatrix();
    mats.get(m).push([obj.matrix.clone(),new T.Color(c)]);
  }
  function texture(w,h,paint){
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    paint(canvas.getContext("2d"),w,h);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return map;
  }
  let state=34567;
  const noise=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const facades=["#875443","#525d69","#baa68c","#466c83","#656679"].map((wall,i)=>{
    const map=texture(512,1024,(ctx,w,h)=>{
      ctx.fillStyle=wall;ctx.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){
        const inset=i>2?1:5,span=32-inset*2;
        ctx.fillStyle="#151e27";ctx.fillRect(x+inset,y+2,span,26);
        const warm=noise()<.085,l=17+noise()*12+23*(1-y/h);
        ctx.fillStyle=warm?"#ffda91":"hsl(207,23%,"+l+"%)";
        ctx.fillRect(x+inset+1,y+4,span-2,22);
        ctx.fillStyle="#efe3ce69";ctx.fillRect(x+inset+1,y+4,span-2,noise()**3*17);
        ctx.fillStyle="#121c29af";ctx.fillRect(x+15,y+2,2,25);ctx.fillRect(x+inset,y+15,span,1);
        ctx.fillStyle="#ffe3bf88";ctx.fillRect(x+inset-1,y+28,span+2,1);
        ctx.fillStyle="#15172266";ctx.fillRect(x,y+29,32,2);
      }
    });
    return new T.MeshStandardMaterial({map,roughness:.39,emissiveMap:map,emissive:0x535353});
  });
  const steelTrim=0x424953,glass=new T.MeshStandardMaterial({color:0x33506a,roughness:.15,metalness:.36});
  function streetFront(x,z,w,h,d,style){
    layer=extra;
    const trim=[0x985e46,0x76828a,0xd1c099,0x8faab8,0x817672][style];
    // Facade relief, storefront mullions and weather canopies.
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2,span=k%2?d:w,depth=k%2?w:d;
      const front=(u,y,v,b,t,f,c,m)=>put(x+u*Math.cos(a)+(depth/2+v)*Math.sin(a),y,
        z-u*Math.sin(a)+(depth/2+v)*Math.cos(a),b,t,f,c,a,m);
      for(let j=0;j<=16;j++){
        const u=span*(j/16-.5);
        front(u,h*.5,.085,j%4?.115:.36,h,.26,trim);
        front(u,2.6,.39,.13,5.2,.27,steelTrim);
      }
      for(let j=1;j<16;j++)front(0,h*j/16,.11,span,.16,.37,trim);
      front(0,2.6,.18,span,5,.23,0xffffff,glass);
      front(0,5.4,.54,span+.3,.54,1.4,steelTrim);
      front(0,5.15,.91,span,.076,.16,0xffdfaa,glow);
      for(let j=-1;j<=1;j++){
        front(j*span*.32,3.58,.97,span*.26,.2,1.9,steelTrim);
        front(j*span*.32,3.4,1.86,span*.26,.36,.16,style===0?0x732b25:0x193647);
      }
    }
    for(let i=-1;i<=1;i++){
      put(x+i*5,h+5,z,4,2,4,0x9b9b95);
      for(let j=0;j<5;j++)put(x+i*5,h+4.4+j*.29,z+2,.15+3.4,.115,.12,0x3b4147);
    }
    layer=null;
  }
  function tower(x,z,w,h,d,style){
    const levels=Math.ceil(h/88);
    for(let k=0;k<levels;k++)put(x,(k+.5)*h/levels,z,w,h/levels,d,0xffffff,0,facades[style]);
    put(x,h,z,w+.65,1,d+.65,0x454650);
    put(x,h+2,z,w*.42,4,d*.46,0x868181);
    if(track.nearRoad(x,z,9,86**2))streetFront(x,z,w,h,d,style);
    if(style===0){
      put(x+6,h+6,z,4.8,7,4.8,0x653927,0,concrete,tank);
      layer=extra;
      for(let i=0;i<6;i++)put(x+6,h+3+i*1.18,z,4.92,.12,4.92,steelTrim,0,concrete,tank);
      layer=null;
      put(x+6,h+11,z,6,3,6,0x303844,0,concrete,cap);
    }
  }
  // Setback limestone tower and tiered illuminated spire at the avenue's end.
  for(const [w,y,h] of [[48,0,47],[38,47,35],[28,82,72],[21,154,16],[14,170,12],[8,182,14]]){
    put(-121,y+h/2,-195,w,h,w,0xffffff,0,facades[2]);
    for(let j=-2;j<=2;j++)put(-121+j*w*.18,y+h/2,-195+w*.5,.75,h,.8,0xd2b891);
    put(-121,y+h,-195,w+1,1,w+1,0xffce80,0,glow);
  }
  put(-121,213,-195,1.6,38,1.6,0xf8e4c3);
  put(-121,232,-195,1,2,1,0xff3020,0,glow);
  for(let x=-340;x<650;x+=48)for(let z=-540;z<550;z+=48){
    if(track.nearRoad(x,z,5,39**2)||Math.hypot(x+121,z+195)<49||z< -165&&Math.abs(x)<320||x< -285&&Math.abs(z-90)<35)continue;
    const w=29+random()*12;
    tower(x,z,w,32+random()**2*147,31+random()*10,Math.floor(random()*5));
  }
  const signs=new Map();
  function sign(x,y,z,w,h,rot,title,bg,sub=""){
    const key=title+bg;
    if(!signs.has(key)){
      const map=texture(512,256,(ctx,W,H)=>{
        ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
        if(sub&&!bg.startsWith("#006")){
          const gradient=ctx.createLinearGradient(0,0,512,256);
          gradient.addColorStop(0,"#030822b0");gradient.addColorStop(.65,"#00000000");gradient.addColorStop(1,"#ff943e66");
          ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
          for(let j=0;j<32;j++){
            ctx.fillStyle="#ffffff20";ctx.fillRect(16*j,256-noise()*103,14,108);
          }
        }
        ctx.fillStyle="white";ctx.textAlign="center";ctx.font="italic 1000 108px Arial";
        ctx.fillText(title,256,sub?145:165,455);
        if(sub){ctx.font="bold 36px Arial";ctx.fillText(sub,256,209,450)}
        ctx.fillStyle="#00000020";for(let i=0;i<256;i+=4)ctx.fillRect(0,i,W,1);
      });
      signs.set(key,new T.MeshBasicMaterial({map}));
    }
    put(x,y,z,w,h,1,0xffffff,rot,signs.get(key),plane);
    put(x-.22*Math.sin(rot),y,z-.22*Math.cos(rot),w+.38,h+.38,.35,0x171c26,rot);
  }
  const ads=[["NYC","#dc213d","TIMES  SQUARE"],["APEX","#0f2848","MOTORSPORT"],["BROADWAY","#8220b4","LIVE  ON  STAGE"],["24/7","#1464ca","MANHATTAN"],["FAST","#ed491b","NEW  YORK"],["RUSH","#00897b","CITY  SERIES"],["JAZZ","#122345","WEST  46TH  STREET"],["STUDIO","#cb346b","NIGHT  SESSIONS"],["METRO","#006dac","NEW YORK CITY"]];
  for(const side of [-1,1])for(let i=0;i<9;i++){
    const z=153-i*23,x=-120+side*22;
    put(x,21,z,16,42,21,0xffffff,0,facades[(i+2)%5]);
    streetFront(x,z,16,42,21,(i+2)%5);
    for(let j=0;j<3;j++)sign(-120+side*13,9+j*9,z,13,8.4,-side*1.02,...ads[(i+2*j+(side+1)/2)%ads.length]);
    // Theater cornices and illuminated satin-brass marquees.
    const face=-120+side*11.7;
    put(face,4.16,z,3.7,.48,18,0x292530);
    put(face-side*1.88,4.25,z,.11,.15,18,0xffbf59,0,glow);
    layer=extra;
    for(let k=-22;k<=22;k++)put(face-side*1.95,4.01,z+k*.39,.12,.12,.14,0xffe4a3,0,glow);
    for(let k=-3;k<=3;k++)put(face,3.87,z+k*2.5,3.35,.055,.1,0xffcd82,0,glow);
    if(i%3===1){
      // Steel fire escape with alternating stair flights.
      for(let level=0;level<5;level++){
        const y=7+level*4;
        put(face+side*1.25,y,z+8,2,.17,5,0x252c32);
        for(const dy of [.5,1.12])put(face+side*.28,y+dy,z+8,.07,.06,5,0x252c32);
        for(let k=0;k<=10;k++)put(face+side*.28,y+.55,z+5.5+k*.5,.05,1.1,.05,0x252c32);
        if(level<4)for(let j=0;j<16;j++)put(face+side*1.1,y+j*.25,z+8+(j-8)*.25*(level%2?1:-1),1.3,.07,.29,0x242d36);
      }
    }
    layer=null;
  }
  // Park lawns and autumn canopy.
  const foliage=texture(256,256,ctx=>{
    for(let i=0;i<165;i++){
      const a=noise()*Math.PI*2,r=Math.sqrt(noise())*102;
      const cx=128+Math.cos(a)*r,cy=128+Math.sin(a)*r;
      ctx.fillStyle="hsl(70,12%,"+(35+noise()*50)+"%)";
      for(let j=0;j<55;j++)ctx.fillRect(cx+noise()*34-17,cy+noise()*34-17,2+noise()*5,2+noise()*4);
    }
  });
  const leaves=new T.MeshBasicMaterial({map:foliage,alphaTest:.38,side:T.DoubleSide});
  const trunk=new T.CylinderGeometry(.24,.55,1,9);
  const shadePlane=new T.PlaneGeometry();shadePlane.rotateX(-Math.PI/2);
  const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(64,64,ctx=>{
    const fade=ctx.createRadialGradient(32,32,0,32,32,32);
    fade.addColorStop(0,"#161709ac");fade.addColorStop(1,"#16170900");
    ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  })});
  const grass=texture(512,512,ctx=>{
    ctx.fillStyle="#697339";ctx.fillRect(0,0,512,512);
    for(let i=0;i<26000;i++){
      const size=i<800?26:3;
      ctx.fillStyle=i%3?"#28361330":"#d5aa5a50";
      ctx.fillRect(noise()*512,noise()*512,size,noise()*size);
    }
  });
  grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set(39,26);
  put(0,-.054,-375,637,.04,422,0xffffff,0,new T.MeshStandardMaterial({map:grass}));
  for(let i=0;i<530;i++){
    const x=random()*612-306,z=-176-random()*260;
    if(track.nearRoad(x,z,4,16**2)||Math.hypot(x+121,z+195)<30)continue;
    const h=5+random()*7;
    layer=low;
    put(x,h*.36,z,.52,h*.72,.52,0x4b3626);
    const leaf=[0x697c2c,0xb85321,0x365f35,0xcc8721][i%4];
    put(x,h*.82,z,7,h*.84,7,leaf,0,concrete,tree);
    put(x+2,h*.72,z-1,5,h*.56,6,leaf,.5,concrete,tree);
    layer=extra;
    put(x,-.018,z,9,1,8,0xffffff,0,shade,shadePlane);
    put(x,h*.35,z,.64,h*.7,.64,0x4b3626,0,concrete,trunk);
    for(let j=0;j<5;j++){
      const a=j*2.4,r=1.7+noise(),y=h*(.61+noise()*.33);
      const bx=x+Math.cos(a)*r,bz=z+Math.sin(a)*r;
      const dy=y-h*.33;
      put((x+bx)/2,y-dy/2,(z+bz)/2,.27,Math.hypot(r,dy),.27,0x584533,-a,concrete,trunk,-Math.atan2(r,dy));
      for(let k=0;k<2;k++)put(bx,y,bz,6,6.2,1,leaf,a+k*1.57,leaves,plane);
    }
    layer=null;
  }
  // Hudson, piers, moored ferries and the skyline across the water.
  const river=texture(512,512,ctx=>{
    ctx.fillStyle="#376181";ctx.fillRect(0,0,512,512);
    for(let i=0;i<4300;i++){
      ctx.fillStyle=i%2?"#d1e5ef55":"#20436080";
      ctx.fillRect(random()*512,random()*512,random()*17,1);
    }
  });
  river.wrapS=river.wrapT=T.RepeatWrapping;river.repeat.set(7,18);
  put(-565,-.048,0,358,.05,1300,0xffffff,0,new T.MeshStandardMaterial({map:river,roughness:.34}));
  for(let z=-520;z<520;z+=45)tower(-781,z,38,45+random()*140,36,Math.floor(random()*5));
  for(let x=-600;x< -220;x+=42)tower(x,440+random()*52,32,40+random()*100,33,3);
  // Steel suspension crossing above the west-side straight.
  const steel=0x556674;
  layer=extra;
  for(const z of [80,100]){
    for(let i=0;i<93;i++){
      const x=-780+i*5;
      put(x,19,z,6.4,.29,.36,steel,0,concrete,box,i%2?.675:-.675);
      put(x,17,z,5.03,.45,.6,steel);
      put(x,24,z,.12,1.7,.12,steel);
      if(i%3===0&&z===80)put(x,20,90,.4,1.3,20,steel);
    }
  }
  for(const x of [-435,-675])for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      for(const dir of [-1,1])put(x+side*2.48,29+i*9,90,23.8,.53,.57,steel,Math.PI/2,concrete,box,dir*.39);
    }
  }
  layer=null;
  put(-550,22,90,465,2.5,22,steel);
  for(const x of [-435,-675]){
    for(const z of [79,101]){
      put(x,42,z,5,84,4,steel);
      put(x,84,z,1,1,1,0xff4220,0,glow);
    }
    for(const y of [18,55,77])put(x,y,90,5,4,22,steel);
  }
  for(const z of [80,100]){
    put(-550,24, z,465,.6,.5,0xc4d2dc);
    for(const [start,end,outer] of [[-775,-675,-1],[-675,-435,0],[-435,-325,1]]){
      const steps=outer?16:36,dx=(end-start)/steps;
      const cable=t=>27+54*(outer<0?t:outer>0?1-t:2*t-1)**2;
      for(let i=0;i<steps;i++){
        const y=cable(i/steps),dy=cable((i+1)/steps)-y,x=start+i*dx;
        put(x+dx/2,y+dy/2,z,Math.hypot(dx,dy)+.15,.62,.62,steel,0,concrete,box,Math.atan2(dy,dx));
        put(x,(y+24)/2,z,.16,y-24,.16,steel);
      }
    }
  }
  for(const z of [-134,12,151]){
    put(-418,.64,z,66,1.35,9,0x78685d);
    put(-457,1.6,z,11,3.2,35,0xfe8a1b);
    put(-457,4,z,10,2,30,0xeee6d7);
    put(-457,5,z,10.2,1.1,29,0x263748);
    put(-457,6,z,10.3,.8,31,0xf8ebca);
    layer=extra;
    for(const side of [-1,1]){
      for(let i=-13;i<=13;i++){
        put(-457+side*5.1,4.72,z+i,.18,1.62,.13,0xffe2b2);
        put(-457+side*5.12,6.97,z+i,.08,1.16,.08,0xe9e6df);
        put(-457+side*5.53,1.93,z+i,.15,1.07,.65,0x283340);
      }
      put(-457+side*5.12,7.48,z,.13,.12,26,0xe9e6df);
      put(-457,7.64,z+side*9,7,2.5,5,0xf3eae0);
      put(-457,8.15,z+side*9,7.12,1.1,5.1,0x274361);
      put(-457,9,z+side*9,7.8,.25,5.8,0xffa024);
      put(-457+side*2,8,z,1.65,4,1.65,0xe96122,0,concrete,tank);
      put(-457+side*2,10,z,1.72,.9,1.72,0x273440,0,concrete,tank);
      for(let i=0;i<10;i++)put(-387-i*6,.88,z+side*4.4,.55,2.6,.55,0x534941,0,concrete,tank);
    }
    layer=null;
  }
  const at=(s,x,y,w,h,d,color,m)=>put(...point(s,x,y),w,h,d,color,-track.get(s).h,m);
  const tire=new T.CylinderGeometry(.5,.5,1,24);tire.rotateZ(Math.PI/2);
  function taxi(s,x){
    const angle=-track.get(s).h;
    const part=(u,y,v,w,h,d,c,m,g)=>put(...point(s,x+u,y).map((n,i)=>n+(i===0?Math.sin(angle)*v:i===2?Math.cos(angle)*v:0)),w,h,d,c,angle,m,g);
    const yellow=0xffae00;
    part(0,.66,0,1.92,.65,4.72,yellow);
    part(0,1.04,.14,1.84,.26,3.15,yellow);
    part(0,1.39,.18,1.71,.57,2.6,0xffffff,glass);
    part(0,1.69,.18,1.77,.11,2.63,yellow);
    part(0,1.93,0,.93,.38,.57,0xffedbd,glow);
    for(const side of [-1,1]){
      for(const v of [-1.07,.14,1.43])part(side*.85,1.38,v,.07,.61,.09,0x202327);
      part(side*.99,1.23,-.94,.25,.13,.19,yellow);
      part(side*.65,.79,2.37,.48,.2,.06,0xbb2013);
      part(side*.65,.78,-2.37,.51,.22,.07,0xfff4d8,glow);
      for(let j=0;j<24;j++)part(side*.97,.84+j%2*.1,(j-12)*.12,.03,.1,.12,0x111318);
      for(const v of [-1.52,1.49]){
        part(side*.9,.38,v,.74,.26,.74,0x17191c,concrete,tire);
        part(side*1.04,.38,v,.48,.035,.48,0x92969a,concrete,tire);
      }
    }
  }
  for(const {s,side} of nySigns){
    const p=track.get(s);
    at(s,side*9,1.85,.13,2.3,.13,0x3b4246);
    sign(...point(s,side*9,2.4),3.8,1.5,-p.h-side*.62,side>0?"<<<":">>>","#d75509");
  }
  for(const {s,side} of nyLights){
    at(s,side*9.2,4,.15,8,.15,0x37404a);
    at(s,side*7.8,8,3,.15,.16,0x394353);
    at(s,side*6.6,7.9,1.3,.16,.42,0xffe7aa,glow);
    if(s%126===54){
      at(s,0,6.3,18.6,.18,.18,0x30313c);
      for(const x of [-5,5]){
        at(s,x,5.45,.62,1.65,.56,0xf5a916);
        at(s,x,5,.42,.37,.62,0x12ff84,glow);
      }
    }
    if(s%168===12&&Math.abs(track.get(s).curve)<.006&&track.get(s).x> -345){
      const x=side*11.8;
      layer=low;
      at(s,x,.74,2,1,4.7,0xffac00);at(s,x,1.5,1.78,.72,2.7,0x293642);
      at(s,x,1.88,1.81,.12,2.75,0xffbb00);at(s,x,2.1,.92,.34,.54,0xffeeab);
      for(const j of [-1,1])at((s+j*2+track.n)%track.n,x,.38,2.06,.68,.76,0x15181e);
      layer=extra;taxi(s,x);layer=null;
    }
  }
  for(const [s,title,sub] of nyGates){
    for(const d of [-1,1])at(s,d*8.8,3.6,.25,7.2,.25,0x535c64);
    at(s,0,7.2,18,.26,.26,0x535c64);
    sign(...point(s,0,6.4),7,2.65,-track.get(s).h,title,"#00674b",sub);
  }
  // Local coordinates: u runs out from the kerb, v follows the street.
  const iron=0x203638,cream=0xffdf9e,oak=0x884329,red=0xb43121;
  const globe=new T.SphereGeometry(.5,10,7);
  function site(s,side,offset){
    const p=track.get(s),a=-p.h;
    const pos=(u,y,v)=>[p.x+p.cos*side*(offset+u)+p.sin*v,y,-p.z+p.sin*side*(offset+u)-p.cos*v];
    const part=(u,y,v,w,h,d,color,m,g,tilt=0)=>put(...pos(u,y,v),w,h,d,color,a,m,g,side*tilt);
    const board=(u,y,v,w,h,title,color,sub)=>sign(...pos(u,y,v),w,h,a-side*.88,title,color,sub);
    return {part,board};
  }
  function subway(s,side){
    const {part:b,board}=site(s,side,12.35);
    b(0,.13,0,3,.32,6,0x868180);
    b(0,.31,0,2.7,.08,5.6,0x151b20);
    for(const d of [-1,1]){
      b(d*1.4,1.05,0,.17,1.65,5.9,iron);
      b(d*1.4,1.88,0,.22,.11,6.1,0x405856);
      b(d*1.4,1.73,-2.9,.21,3.46,.21,iron);
      b(d*1.4,3.54,-2.9,.68,.68,.68,0xe9ffe6,glow,globe);
      b(d*1.4,3.73,-2.9,.66,.33,.66,0x1cab6b,glow,globe);
    }
    board(-1.55,2.12,0,3.45,1.36,"Subway","#101518","A   C   E    •    42 ST");
    layer=extra;
    for(let j=-9;j<=9;j++)b(-1.52,1.06,j*.29,.045,1.44,.05,0x517569);
    layer=null;
  }
  function foodCart(s,side){
    const {part:b,board}=site(s,side,11.7);
    b(0,.85,0,1.65,1.32,3.3,0xbac4c8);
    b(0,1.55,0,1.97,.12,3.65,0x434851);
    b(0,2.12,0,1.55,1.03,3.18,0xffffff,glass);
    for(let j=0;j<10;j++)b(0,2.79,(j-4.5)*.4,2.25,.37,.4,j%2?0xffb416:red);
    board(-.91,1.16,0,2.34,1.04,"HOT DOGS","#bb2517","PRETZELS   •   SODA");
    layer=extra;
    for(const d of [-1,1]){
      b(-.85,.37,d*1.14,.67,.17,.67,0x191f25,concrete,tire);
      b(-.96,.37,d*1.14,.36,.09,.36,0xc3c6bb,concrete,tire);
      b(-.85,2.1,d*1.59,.075,1.16,.075,0xcccccc);
    }
    for(let j=0;j<6;j++)b(-.88,1.8,j*.23-.66,.14,.37,.14,j%2?red:0xffbd1c,concrete,tank);
    layer=null;
  }
  for(const [s,d] of [[46,1],[119,-1],[196,1],[347,-1],[539,1],[736,-1],[912,1],[2298,-1],[2485,1]])subway(s,d);
  for(const [s,d] of [[23,-1],[77,1],[148,-1],[305,1],[455,-1],[654,1],[779,1],[1045,-1],[1375,1],[1558,-1],[2190,1],[2415,-1]])foodCart(s,d);
  // Street planting, curbside hydrants, newspaper boxes and recycling bins.
  for(const {s,d,park,port} of nyStreets){
    const {part:b}=site(s,d,8.24);
    if(!port){
      b(0,.48,0,1.17,.92,3.38,park?0x777461:0x303841);
      b(0,1,0,1.26,.14,3.5,0xaaa694);
      b(0,1.24,0,1.09,.47,3.26,0x365b2d);
      layer=extra;
      for(let j=0;j<12;j++)b(noise()*.72-.36,1.5+noise()*.14,(j-5.5)*.26,.33,.34,.38,[0xffbd34,0xdb4050,0xffefe1][j%3],concrete,tree);
      layer=null;
    }
    if(!park&&!port){
      b(0,.53,5,.35,1.04,.35,red,concrete,tank);
      layer=extra;
      b(0,1.04,5,.43,.36,.43,red,concrete,globe);
      b(0,.66,5,.68,.21,.21,0x951818,concrete,tire);
      for(const h of [.18,.9])b(0,h,5,.45,.11,.45,0xffc046,concrete,tank);
      for(let j=0;j<2;j++){
        layer=null;
        b(0,.72,-5+j*.95,.66,1.4,.82,j?0x22548a:0x216350);
        layer=extra;
        b(-.34,1.15,-5+j*.95,.06,.23,.61,0x121b20);
        b(-.34,.75,-5+j*.95,.06,.32,.54,0xe0ddd2);
      }
      layer=null;
    }
  }
  for(let s=1000;s<1700;s+=24)for(const d of [-1,1]){
    const {part:b}=site(s,d,11.5);
    b(0,2.05,0,.18,4.1,.18,iron);
    b(0,4.28,0,.5,.78,.5,cream,glow);
    b(0,4.92,0,.89,.56,.89,iron,concrete,cap);
    layer=extra;
    b(0,.58,0,.38,1.16,.38,iron,concrete,trunk);
    for(const k of [-1,1]){
      b(k*.22,4.3,k*.23,.05,.82,.05,iron);
      b(k*.22,4.3,-k*.23,.05,.82,.05,iron);
      b(0,.43,5+k,1,.15,.12,iron);
      b(0,.25,5+k,.14,.6,.14,iron);
      b(.43,.87,5+k,.13,1.06,.11,iron);
    }
    for(let j=0;j<5;j++){
      b(j*.17-.34,.59,5,.15,.1,2.6,oak);
      b(.37,.79+j*.145,5,.09,.12,2.6,oak);
    }
    layer=null;
  }
  // Sandstone pedestrian overpass, voussoirs and cast-iron balustrade.
  const bridgeSite=site(1302,1,0).part;
  for(const d of [-1,1]){
    bridgeSite(d*16,4.45,0,10.8,9.1,5,0x967253);
    layer=extra;
    for(let row=0;row<13;row++)for(let j=0;j<6;j++){
      const w=1.76;
      bridgeSite(d*(11.51+j*w),.33+row*.67,-2.55,w-.035,.636,.22,[0xb19470,0xa88564,0xaa8e71][(row+j)%3]);
    }
    layer=null;
    for(let j=0;j<8;j++)bridgeSite(d*10.9,.5+j,0,.62,.94,5.5,0xc3a57b);
  }
  for(let j=-21;j<=21;j++){
    const x=j*.5,y=4.6+3.5*Math.sqrt(1-(x/11)**2);
    bridgeSite(x,(y+9)/2,0,.53,9-y,5,0xad8865);
    bridgeSite(x,y,0,.56,.76,5.45,j%2?0xe0c297:0xd1ae82);
  }
  bridgeSite(0,9,0,42,.56,5.8,0xe3caaa);
  for(const d of [-1,1]){
    bridgeSite(0,10.53,2.65*d,42,.16,.15,iron);
    for(let j=-40;j<=40;j++)bridgeSite(j*.52,9.88,d*2.65,.08,1.23,.08,iron);
  }
  for(const s of [1787,1934,2094]){
    const {part:b}=site(s,1,21);
    b(0,1,0,14,2,15,0x4a5056);
    b(0,10,0,2.7,18,2.7,0xd1882f);
    b(0,19,0,5,3,4.4,0xf1a335);
    b(-2.1,19,0,1.12,1.94,4.6,0x243946);
    const dir=s===1934?-1:1;
    b(7*dir,22,0,32,1.4,1.56,0xee9324,concrete,box,.28*dir);
    b(-6.5*dir,17.3,0,4.7,3.2,3.4,0x4e5251);
    if(dir>0){
      b(21,18.7,0,.085,14,.085,iron);
      b(21,11.8,0,.96,1.3,.63,0xff9614);
    }
    layer=extra;
    b(7*dir,19.64,0,32,.32,1.46,0xb36626,concrete,box,.28*dir);
    for(let j=-3;j<=10;j++){
      for(const d of [-1,1])b(j*2*dir,18.81+j*.575,.68*d,.19,3.02,.18,0xb5561a,concrete,box,dir*(j%2?.86:-.53));
    }
    for(let j=0;j<4;j++){
      const x=j*3-4.5;
      b(x,3.45,4,2.8,2.9,5.8,[0x9b3f2b,0x225581,0xb38133,0x417974][j]);
      for(let k=-5;k<=5;k++)b(x+k*.23,3.45,6.93,.08,2.72,.09,0x353c45);
    }
    layer=null;
  }
  // Three district graphics share instanced panels along the route.
  const flags=["MIDTOWN","PARK","HUDSON"].map((title,i)=>{
    const map=texture(160,512,ctx=>{
      ctx.fillStyle=["#16284a","#164538","#005879"][i];ctx.fillRect(0,0,160,512);
      ctx.fillStyle=["#ff5b29","#f6be4e","#6bebe0"][i];
      for(let j=0;j<4;j++)ctx.fillRect(15+j*34,17,26,24+j*12);
      ctx.fillRect(0,474,160,38);
      ctx.translate(105,446);ctx.rotate(-Math.PI/2);
      ctx.font="900 78px Arial";ctx.fillStyle="white";ctx.fillText(title,0,0,344);
      ctx.font="bold 24px Arial";ctx.fillText("N E W   Y O R K    /    0"+(i+1),0,35,320);
    });
    return new T.MeshBasicMaterial({map});
  });
  for(let s=12;s<track.n;s+=42){
    const d=s%84===12?1:-1,{part:b}=site(s,d,9.2);
    b(-.88,4.62,0,1.65,4.3,1,0xffffff,flags[s<990||s>2180?0:s<1710?1:2],plane);
    for(const y of [2.43,6.81])b(-.85,y,0,1.98,.084,.11,iron);
  }
  // Glazed bus shelters with line diagrams, seats and illuminated stop numbers.
  const schedule=new T.MeshBasicMaterial({map:texture(256,384,ctx=>{
    ctx.fillStyle="#e7e8dc";ctx.fillRect(0,0,256,384);
    for(let i=0;i<20;i++){
      ctx.fillStyle="#c3c4bd";ctx.fillRect(0,20*i,256,3);ctx.fillRect(i*19,0,3,384);
    }
    for(let j=0;j<4;j++){
      ctx.fillStyle=["#af2047","#145bb3","#159974","#de8515"][j];
      ctx.fillRect(37+j*51,86,8,269);
      for(let i=0;i<6;i++)ctx.fillRect(32+j*51,101+46*i,18,13);
    }
    ctx.fillStyle="#174687";ctx.fillRect(0,0,256,73);
    ctx.fillStyle="white";ctx.font="bold 38px Arial";ctx.fillText("Bus routes",15,50,225);
  })});
  for(const [s,d] of [[62,-1],[163,1],[256,-1],[395,1],[606,-1],[838,1],[1018,1],[1485,-1],[1645,1],[1840,-1],[2114,-1],[2240,1],[2363,-1]]){
    const {part:b}=site(s,d,12);
    b(.94,1.6,0,.09,3.2,6.6,0xffffff,glass);
    b(0,3.38,0,2.6,.23,7.2,steelTrim);
    b(-1.29,3.33,0,.07,.13,7,0xfff1bd,glow);
    b(0,1.74,-3.2,1.66,2.62,1,0xffffff,schedule,plane);
    b(0,1.74,-3.28,1.85,2.83,.12,iron);
    layer=extra;
    for(const v of [-3,0,3])b(.8,1.66,v,.14,3.33,.12,steelTrim);
    for(const v of [-1,0,1]){
      b(.24,.56,v,.76,.16,.94,0x26558f);
      b(.52,.88,v,.14,.58,.94,0x315d94);
      b(.26,.27,v,.1,.55,.12,iron);
    }
    layer=null;
  }
  for(let s=1800;s<2160;s+=4){
    const {part:b}=site(s,1,14.1);
    b(0,.86,0,.17,1.87,.17,iron);
    b(0,1.73,0,.14,.14,4.08,0x7e9398);
    layer=extra;
    for(const y of [.45,.93,1.41])b(0,y,0,.055,.055,4.1,0x718487);
    if(s%24===0){
      b(0,2.1,0,.41,.54,.41,cream,glow);
      b(0,2.39,0,.49,.08,.49,iron);
    }
    layer=null;
  }
  for(const [set,parent] of [[batches,group],[extra,detail],[low,simple]])for(const [geo,mats] of set)for(const [material,items] of mats){
    const mesh=new T.InstancedMesh(geo,material,items.length);
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
    mesh.receiveShadow=mesh.castShadow=!material.isMeshBasicMaterial;
    parent.add(mesh);
  }
}
