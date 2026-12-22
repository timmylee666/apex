"use strict";
// A compressed loop through central Beijing. Coordinates are in world metres.
function buildBeijing(T,group,point){
  let seed=202408;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const stone=0xe0d8c4,red=0xa62318,gold=0xe99520,teal=0x16675e,grey=0x48515a;
  const box=new T.BoxGeometry(),pole=new T.CylinderGeometry(.45,.54,1,10);
  const ball=new T.SphereGeometry(.5,10,7);
  const matte=new T.MeshStandardMaterial({roughness:.84});
  const batches=new Map(),obj=new T.Object3D();
  function put(g,c,x,y,z,w,h,d,ry=0,rz=0,m=matte){
    if(!batches.has(g))batches.set(g,new Map());
    const list=batches.get(g);
    if(!list.has(m))list.set(m,[]);
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(0,ry,rz,"YXZ");obj.updateMatrix();
    list.get(m).push([obj.matrix.clone(),new T.Color(c)]);
  }
  function block(...args){put(box,...args)}
  function texture(w,h,draw){
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    draw(canvas.getContext("2d"));
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return tex;
  }
  // A separate seed keeps the track layout stable as texture detail changes.
  let state=15067;
  const noise=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const plane=new T.PlaneGeometry();
  function panel(w,h,draw,opts={}){
    return new T.MeshStandardMaterial({map:texture(w,h,draw),roughness:.82,...opts});
  }
  function flecks(g,w,h,n){
    for(let i=0;i<n;i++){
      g.fillStyle=noise()<.5?"#15150e18":"#fffaed14";
      g.fillRect(noise()*w,noise()*h,1+noise()*4,1+noise()*1.5);
    }
  }
  // Draw branching crowns into cutouts once. Crossed planes give parallax
  // without having to draw individual leaf meshes for each avenue tree.
  const crowns=[0,1,2].map(variant=>panel(768,768,g=>{
    function branch(x,y,a,len,width,depth){
      const dx=x+Math.sin(a)*len,dy=y-Math.cos(a)*len;
      g.lineCap="round";g.lineWidth=width;g.strokeStyle="#403831";
      g.beginPath();g.moveTo(x,y);g.lineTo(dx,dy);g.stroke();
      if(depth>0)for(let i=-1;i<=1;i++)branch(dx,dy,a*.79+i*(.48+noise()*.58)+noise()*.4-.2,len*(.58+noise()*.27),width*.56,depth-1);
    }
    for(let j=-2;j<=2;j++)branch(384,752,j*.32,145+noise()*35,13,4);
    const clusters=[];
    for(let j=0;j<185;j++){
      const a=noise()*6.283,r=Math.sqrt(noise()),x=379+287*Math.cos(a)*r,y=332+248*Math.sin(a)*r;
      clusters.push({x,y,v:noise()*.35+.46*(1-y/640)+.12*(x/768),size:40+noise()*52});
    }
    clusters.sort((a,b)=>a.v-b.v);
    for(const {x,y,v,size} of clusters){
      for(let i=0;i<150;i++){
        const a=noise()*6.283,r=Math.sqrt(noise()),dx=Math.sin(a)*r,dy=Math.cos(a)*r;
        const light=Math.max(9,Math.round(7+v*37+noise()*14-10*dy));
        g.fillStyle="hsl("+(81+variant*6+Math.floor(noise()*13))+",34%,"+light+"%)";
        g.beginPath();g.ellipse(x+dx*size,y+dy*size*.76,3+noise()*8,2+noise()*4,a+noise(),0,6.284);g.fill();
      }
    }
  },{side:T.DoubleSide,alphaTest:.42,emissive:0x080a04}));
  const brick=panel(1024,256,g=>{
    g.fillStyle="#66615d";g.fillRect(0,0,1024,256);
    for(let j=0;j<32;j++)for(let i=-1;i<43;i++){
      const l=39+noise()*11;
      g.fillStyle="hsl(36,5%,"+l+"%)";g.fillRect(24*i+12*(j%2),j*8,23,7);
    }
    const shade=g.createLinearGradient(0,0,0,256);
    shade.addColorStop(0,"#100d09df");shade.addColorStop(.28,"#100d0900");shade.addColorStop(.8,"#15131400");shade.addColorStop(1,"#13161bb0");
    g.fillStyle=shade;g.fillRect(0,0,1024,256);flecks(g,1024,256,17000);
  });
  const wooden=panel(256,384,g=>{
    g.fillStyle="#38201e";g.fillRect(0,0,256,384);
    for(let i=0;i<6;i++)for(let j=0;j<7;j++){
      g.fillStyle=j<2?"#929a99":j<5?"#4d5a5c":"#293437";
      g.fillRect(12+i*39,12+j*35,34,30);
    }
    for(let i=0;i<2;i++){
      g.fillStyle="#663530";g.fillRect(12+119*i,266,112,105);
      g.fillStyle="#432220";g.fillRect(22+119*i,276,92,85);
    }
    flecks(g,256,384,4800);
  });
  const plaster=panel(1024,256,g=>{
    const shade=g.createLinearGradient(0,0,0,256);
    for(const [p,c] of [[0,"#561f18"],[.15,"#aa3929"],[.75,"#ac392a"],[1,"#6d3026"]])shade.addColorStop(p,c);
    g.fillStyle=shade;g.fillRect(0,0,1024,256);
    for(let i=0;i<800;i++){g.fillStyle="#4628190a";g.fillRect(noise()*1024,0,noise()*4,noise()*114)}
    flecks(g,1024,256,28000);
  });
  const slate=panel(512,256,g=>{
    g.fillStyle="#414649";g.fillRect(0,0,512,256);
    for(let i=0;i<64;i++){
      g.fillStyle="#202427";g.fillRect(i*8,0,3,256);
      g.fillStyle="#818789";g.fillRect(i*8+3,0,2,256);
    }
    for(let j=0;j<16;j++){g.fillStyle="#15181770";g.fillRect(0,j*16,512,2)}
  });
  const banner=panel(192,384,g=>{
    g.fillStyle="#982313";g.fillRect(0,0,192,384);
    g.strokeStyle="#daa856";g.lineWidth=4;g.strokeRect(10,10,172,364);
    g.fillStyle="#ffe4a0";g.textAlign="center";g.font="bold 102px serif";
    g.fillText("北",96,151);g.fillText("京",96,265);
    g.font="bold 28px Arial";g.fillText("BEIJING",96,331);
  },{side:T.DoubleSide});
  const occlusion=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(128,128,g=>{
    const grad=g.createRadialGradient(64,64,3,64,64,64);
    grad.addColorStop(0,"#161820ad");grad.addColorStop(.56,"#171c243f");grad.addColorStop(1,"#16182000");
    g.fillStyle=grad;g.fillRect(0,0,128,128);
  })});
  const shrub=panel(512,128,g=>{
    g.fillStyle="#23321c";g.fillRect(0,0,512,128);
    for(let j=0;j<15500;j++){
      const y=noise()*128;
      g.fillStyle="hsl("+Math.floor(73+noise()*34)+",35%,"+Math.round(15+noise()*24+15*(1-y/128))+"%)";
      g.beginPath();g.ellipse(noise()*512,y,2+noise()*4,1.8,noise()*3,0,6.284);g.fill();
    }
  });
  const flat=plane.clone().rotateX(-Math.PI/2);
  const shade=(x,z,w,d)=>put(flat,0xffffff,x,-.045,z,w,1,d,0,0,occlusion);
  // Recessed windows with individual blinds, metal mullions and reflected sky.
  function facade(n,rows,glass){
    const map=texture(512,1024,g=>{
      const grad=g.createLinearGradient(0,0,0,1024);
      grad.addColorStop(0,glass?"#b8d4e2":"#e2d2b7");grad.addColorStop(1,glass?"#32485c":"#958877");
      g.fillStyle=grad;g.fillRect(0,0,512,1024);
      if(glass){
        // The lower glazing reflects nearby blocks and their window rows.
        for(let i=0;i<12;i++){
          const x=i*47-18,y=450+noise()*435;
          g.fillStyle="#192c3e70";g.fillRect(x,y,48,1024-y);
          for(let j=y+4;j<1024;j+=11)for(let k=0;k<5;k++){
            g.fillStyle=noise()<.15?"#f8deac51":"#9eb4c02c";g.fillRect(x+3+k*9,j,6,6);
          }
        }
      }
      const w=512/n,h=1024/rows;
      for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
        const x=w*i,y=h*j;
        g.fillStyle=glass?"rgba(10,42,60,"+(.06+rand()*.23)+")":"#43535d";
        g.fillRect(x+1,y+1,w*(glass?.96:.71),h*(glass?.91:.62));
        g.fillStyle="rgba(0,15,24,.42)";g.fillRect(x,y,w,glass?3:5);
        g.fillStyle="rgba(255,252,222,.55)";g.fillRect(x,y,2,h);
        if(rand()<.21)g.fillRect(x+3,y+3,w*.62,h*rand()*.45);
      }
    });
    const material=new T.MeshStandardMaterial({map,roughness:glass?.29:.8,metalness:glass?.14:0});
    if(glass)material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 view=normalize(vViewPosition);
        vec3 ray=reflect(-view,normal)*mat3(viewMatrix);
        float fres=pow(clamp(1.-abs(dot(view,normal)),0.,1.),3.);
        vec3 sky=mix(vec3(.19,.28,.34),vec3(.55,.72,.91),smoothstep(-.04,.42,ray.y));
        outgoingLight+=sky*(.065+.45*fres)*smoothstep(-.06,.32,ray.y);
        #include <opaque_fragment>`);
    };
    return material;
  }
  const glazing=facade(14,30,true),office=facade(12,8,false);
  const curtain=facade(21,20,true),lobby=facade(16,2,true);
  function building(x,z,w,h,d,modern=true){
    shade(x,z,w*1.65,d*1.65);
    if(modern){
      block(0x9cabb0,x,3.4,z,w+3,6.8,d+3,0,0,lobby);
      block(0xcacbcc,x,7,z,w+4,.65,d+4);
      for(let y=14;y<h-3;y+=18)block(0x767e84,x,y,z,w+.5,.44,d+.5);
      if(noise()<.48){
        block(0x465466,x,h+3.1,z,w*.81,6,d*.81);
        put(pole,grey,x,h+11,z,.23,15,.23);
      }
    }
    const color=modern?[0xa1c1d5,0xb8c4d1,0xe2e7e9,0x8eafbd][Math.floor(rand()*4)]:0xfaf2e9;
    block(color,x,h/2,z,w,h,d,0,0,modern?(h<83?curtain:glazing):office);
    block(grey,x,h,z,w+.5,.85,d+.5);
    block(0x8b9497,x,h+1,z,w*.5,2,d*.6);
    if(modern)for(const a of [-1,1])for(const b of [-1,1])block(0xb6c6cc,x+w*.5*a,h/2,z+d*.5*b,.55,h,.55);
  }
  // Curved hips, raised corners and tiled eaves of the imperial gates.
  function roof(x,y,z,w,d,h,color){
    const p=[],indices=[];
    for(let side=0;side<4;side++){
      const offset=p.length/3;
      for(let j=0;j<=8;j++)for(let i=0;i<=32;i++){
        const u=i/16-1,t=j/8,a=w*.5-d*.45*t,b=d*.5*(1-t);
        const X=[u*a,a,-u*a,-a][side],Z=[b,-u*b,-b,u*b][side];
        p.push(X/w,t*t+.2*t+.24*Math.pow(Math.abs(u),5)*(1-t),Z/d);
        const k=offset+j*33+i;
        if(i&&j)indices.push(k-34,k-33,k,k-34,k,k-1);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));
    g.setIndex(indices);g.computeVertexNormals();
    put(g,color,x,y,z,w,h,d,0,0,tiles);
    block(color,x,y+h*1.21,z,w-.83*d,.12*h,.65);
    for(const s of [-1,1])put(ball,color,x+s*(w-.83*d)/2,y+h*1.31,z,.85,.36*h,.85);
    for(let j=-34;j<=34;j++){
      const dx=j*w/72;
      block(j%2?0x274943:0x275764,x+dx,y-.61,z+d*.455,.7,1.25,1.12);
      block(gold,x+dx,y-.69,z+d*.455+.59,.41,.27,.12);
      for(let k=0;k<6;k++){
        const t=k/6;
        const ridge=t=>new T.Vector3(x+dx*(1-.85*d/w*t),y+h*(t*t+.2*t+.24*Math.pow(Math.abs(j/36),5)*(1-t))+.05,z+d*.5*(1-t));
        const start=ridge(t),end=ridge(t+1/6),dir=end.clone().sub(start);
        put(pole,0xd08728,...start.lerp(end,.5).toArray(),.16,dir.length(),.16);
        const matrix=batches.get(pole).get(matte).at(-1)[0];
        obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
        obj.updateMatrix();matrix.copy(obj.matrix);
      }
    }
    block(teal,x,y-.55,z,w*.92,1.1,d*.9);
    block(gold,x,y-.15,z,w*.93,.16,d*.91);
  }
  const tiles=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.42});
  const gx=-117,gz=-178;
  block(0xffffff,gx,4,gz,299,8,12,0,0,plaster);
  block(0x706867,gx,.5,gz,300,1,12.5);
  for(let i=-7;i<=7;i++)block(0x555252,gx+i*20,8.39,gz,19.96,.32,13.1);
  for(const side of [-1,1])for(let j=0;j<48;j++){
    const x=gx+side*(43+j*2.16);
    put(pole,stone,x,.82,gz+12,.26,1.68,.26);
    block(stone,x,1.16,gz+12,2.18,.53,.18);
    put(ball,stone,x,1.74,gz+12,.35,.45,.35);
  }
  block(0x665548,gx,8,gz,300,.55,12.5);
  block(0xffffff,gx,6,gz,88,12,23,0,0,plaster);
  block(0xb8a58b,gx,.46,gz,88.4,.92,23.1);
  block(stone,gx,12,gz,89,1.2,24);
  for(let i=-2;i<=2;i++){
    const x=gx+i*14,r=i?2.6:3.6;
    block(0x302321,x,2,gz+11.6,2*r,4,.22);
    put(ball,0x302321,x,4,gz+11.62,2*r,2*r,.25);
    for(const s of [-1,1])block(stone,x+s*3,0,gz+22, .35,1.7,20);
    block(0xccc3ad,x,.02,gz+22,6,.14,21);
  }
  for(let i=-18;i<=18;i++)block(stone,gx+i*2.35,13,gz+11.65,.29,1.6,.29);
  for(let i=0;i<2;i++){
    const y=15.7+i*6.6,w=62-i*6;
    block(0x66241d,gx,y,gz,w,6,14);
    for(let j=-5;j<=5;j++){
      const x=gx+j*w/10;
      put(pole,red,x,y,gz+8,1,6.2,1);
      block(gold,x,y+2.15,gz+8.1,1.4,.5,1.2);
      if(j<5)block(0xffffff,x+w/20,y-.35,gz+7.05,w/10-.56,4.2,.18,0,0,wooden);
      if(j<5)put(ball,0xe1280e,x+w/20,y+1,gz+8.5,1.15,1.5,1.15);
    }
    roof(gx,y+3,gz,w+9,22,4.6+i*1.9,gold);
  }
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const x=gx+s*(33-4*i);
    put(pole,0xddd9c9,x,21,gz,.11,7,.11);
    block(0xe12115,x+1.45,23.3,gz,2.9,1.8,.12,.24);
  }
  // Square, ceremonial columns, monument and the colonnaded hall.
  block(0xcabfa9,gx,-.055,-69,215,.082,94);
  for(const s of [-1,1]){
    const x=gx+s*38;
    put(pole,stone,x,6,-152,1.32,12,1.32);
    block(stone,x,10,-152,4.2,.72,.75);
    put(ball,stone,x,12.6,-152,1.85,1.85,1.85);
  }
  for(let i=0;i<5;i++)block(stone,gx,i*.75,-52,24-3*i,.8,20-2*i);
  block(0xcabfae,gx,17,-52,5,27,4);block(stone,gx,31,-52,6,1.2,5);
  block(0xefe6cf,-219,14,-43,52,28,111,0,0,office);
  block(stone,-219,28,-43,56,1.8,114);
  block(0x827565,-219,29,-43,54,1,113);
  for(let j=-4;j<=4;j++)put(pole,stone,-219+j*5,12,-101,1.8,24,1.8);
  block(stone,-219,25,-101,54,3,5);
  for(let i=-8;i<=8;i++)put(pole,stone,-189,12,-43+i*5,2.1,24,2.1);
  block(stone,-195,25,-43,22,4,95);
  // Recessed relief on the plaza-facing walls.
  for(let j=-4;j<=4;j++){
    block(0x4d4841,-219+j*5,10,-98.6,3.5,16,.3);
    block(0xb5a383,-219+j*5,11,-98.9,.18,18,.22);
  }
  // Guomao skyline, including the waisted CITIC Tower and CCTV loop.
  for(let i=0;i<20;i++){
    const w=34+14*((i-10)/10)**2;
    block(0xe6f4ff,365,5.5+i*11,-237,w,11.04,w,0,0,glazing);
    block(0xb8cdd9,365,i*11,-237,w+.15,.45,w+.15);
  }
  for(const s of [-1,1])block(0xbac4cd,532+s*36,53,-48,29,111,34,0,s*.19,glazing);
  block(0xbac4cd,532,103,-48,82,24,34,0,0,glazing);
  block(0x778996,532,8,-48,118,16,39,0,0,glazing);
  for(let x=95;x<590;x+=48)for(let z=-339;z<230;z+=56){
    if(track.nearRoad(x,z,5,53**2)||Math.hypot(x-365,z+237)<56||Math.hypot(x-532,z+48)<93)continue;
    building(x,z,25+rand()*15,40+rand()*88,26+rand()*17);
  }
  // Staggered outer blocks close long views between the towers.
  const oldSeed=seed;
  for(let i=0;i<35;i++){
    const a=i*2*Math.PI/35;
    const x=48+621*Math.sin(a),z=445*Math.cos(a);
    building(x,z,64+noise()*39,38+noise()*(x>100?118:47),54+noise()*22,x>85);
  }
  for(let i=-4;i<=4;i++){
    building(624,-58+70*i,46,40+noise()*78,51);
    building(562+noise()*20,-163+19*i,22,15+noise()*15,16,false);
  }
  seed=oldSeed;
  // Low-rise lanes and a blue-tiled circular prayer hall south of the avenue.
  const hut=new T.CylinderGeometry(.025,.72,1,4,1,false,Math.PI/4);
  for(let x=-496;x<62;x+=29)for(let z=-252;z<285;z+=26){
    if(track.nearRoad(x,z,5,30**2)||(x>-278&&z<25&&z>-211)||Math.hypot(x+57,z-195)<60)continue;
    if(x<-426||z<-200){if(rand()<.6)building(x,z,25,17+rand()*20,21,false);continue}
    const h=4+rand()*3;
    shade(x,z,32,27);
    block(0xffffff,x,h/2,z,23,h,17,0,0,brick);
    block(0x413e39,x,.48,z,23.35,.96,17.3);
    block(0x363435,x,h,z,25,.42,19);
    for(const side of [-1,1]){
      for(let j=-2;j<=2;j++)block(0xffffff,x+4*j,2.34,z+side*8.56,2.24,3.45,.16,0,0,wooden);
      for(let j=-1;j<=1;j++)block(0xffffff,x+side*11.58,2.34,z+4*j,.16,3.4,2.6,0,0,wooden);
      block(0x612f23,x,2.1,z+side*8.9,2.68,4.2,.36);
      block(grey,x,4.31,z+side*9.1,3.8,.36,1.55);
      for(const a of [-1,1])put(ball,0xb42a16,x+a*1.55,3.84,z+side*9.4,.53,.75,.53);
    }
    put(hut,0x454950,x,h+1.75,z,26,3.5,20,0,0,slate);
    block(grey,x,h+3.36,z,14,.46,1);
  }
  const round=new T.CylinderGeometry(.5,.5,1,48),cone=new T.CylinderGeometry(.12,.5,1,48);
  for(let i=0;i<3;i++){
    const w=39-7*i;
    put(round,stone,-57,1+2*i,195,w+18,2,w+18);
    put(round,red,-57,10+9*i,195,w-8,9,w-8);
    put(cone,0x133d77,-57,18+9*i,195,w,10,w);
    put(round,teal,-57,12.7+9*i,195,w,.7,w);
  }
  put(ball,gold,-57,41,195,2.4,4,2.4);
  // Avenue lamps with clusters of opal globes, flags and plane trees.
  for(let i=0;i<track.n;i+=28)for(const side of [-1,1]){
    const [x,,z]=point(i,11.4*side,0),a=-track.get(i).h;
    put(pole,0x524d41,x,4.2,z,.22,8.4,.22);
    put(pole,0x47483d,x,.85,z,.52,1.7,.52);
    put(ball,0xfff7da,x,8.65,z,.79,.85,.79);
    for(let j=0;j<4;j++){
      const angle=a+j*Math.PI/2,dx=Math.cos(angle),dz=-Math.sin(angle);
      block(0x69614a,x+.46*dx,7.5,z+.46*dz,1.12,.1,.1,angle);
      put(ball,0xfff8e1,x+dx,7.86,z+dz,.61,.72,.61);
    }
    if(i<400){
      put(plane,0xffffff,x+side*Math.cos(a)*.79,5,z-side*Math.sin(a)*.79,1.36,2.75,1,a,0,banner);
      for(const y of [3.61,6.39])block(grey,x+side*Math.cos(a)*.76,y,z-side*Math.sin(a)*.76,1.56,.06,.06,a);
    }
    if(i>45&&i<262)continue;
    for(let k=0;k<3;k++){
      const [tx,,tz]=point(i+k*9,side*(16+rand()*2),0);
      if(track.nearRoad(tx,tz,5,13*13))continue;
      const h=3.3+rand()*1.65,w=7.3+noise()*4.6;
      shade(tx,tz,w*1.4,w*1.2);
      put(pole,0x554d41,tx,h/2,tz,.43,h,.43);
      put(pole,0xc3bfb1,tx,.59,tz,.45,1.18,.45);
      const rot=noise()*Math.PI, tint=[0xb3b89b,0xcbd5b6,0xe5daac,0xc0c6b0][Math.floor(noise()*4)];
      for(let j=0;j<3;j++)put(plane,tint,tx,h+w*.37,tz,w,w*.92,1,rot+j*Math.PI/3,0,crowns[j]);
      block(0xc3cdad,tx,.48,tz,1.25,.96,8.95,a,0,shrub);
      for(let j=-3;j<=3;j++)put(plane,0xc7d0af,tx-Math.sin(a)*j*1.31,.95+noise()*.25,tz-Math.cos(a)*j*1.31,2.25,1.16,1,a+Math.PI/2+noise()*.4,0,crowns[(j+3)%3]);
    }
  }
  for(const [s,name,en] of [[310,"东长安街","DONG CHANG'AN JIE"],[571,"国贸桥","GUOMAO QIAO"],[884,"建国门","JIANGUOMEN"],[1210,"天坛路","TIANTAN LU"],[1570,"前门大街","QIANMEN DAJIE"],[1960,"西长安街","XI CHANG'AN JIE"]]){
    const map=texture(1024,256,g=>{
      g.fillStyle="#105498";g.fillRect(0,0,1024,256);g.strokeStyle="#fff";g.lineWidth=6;g.strokeRect(9,9,1006,238);
      g.fillStyle="white";g.textAlign="center";g.font="bold 115px Microsoft YaHei, sans-serif";g.fillText(name,450,139);
      g.font="bold 44px Arial";g.fillText(en,450,211);g.font="bold 153px Arial";g.fillText("↑",907,174);
    });
    const sign=new T.Mesh(new T.PlaneGeometry(8.8,2.2),new T.MeshBasicMaterial({map}));
    const a=-track.get(s).h;
    sign.position.set(...point(s,4.6,6.4));sign.rotation.y=a;group.add(sign);
    const [x,,z]=point(s,10.6,0);
    put(pole,grey,x,3.85,z,.27,7.7,.27);
    block(grey,...point(s,5.4,7.58),10.6,.18,.18,a);
  }
  for(const [g,materials] of batches)for(const [m,list] of materials){
    const mesh=new T.InstancedMesh(g,m,list.length);
    list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
    mesh.castShadow=m!==occlusion;mesh.receiveShadow=m!==occlusion;group.add(mesh);
  }
}
