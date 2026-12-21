"use strict";
// Trackside props are instanced per material, including luminous lights and flags.
function trackside(T,group,point,gate,zone,art){
  const city=zone===2,snow=zone===3;
  const steel=new T.MeshStandardMaterial({color:0x303740,roughness:.51,metalness:.48});
  const bright=new T.MeshBasicMaterial({color:new T.Color(city?0xffeed4:0xe6f5ff).multiplyScalar(city?4.6:1.4)});
  const accent=new T.MeshBasicMaterial({color:new T.Color([0xff5e25,0xffbf26,0xffb774,0x2994ff][zone]).multiplyScalar(city?2.4:1)});
  const lens=document.createElement("canvas");lens.width=256;lens.height=128;
  const light=lens.getContext("2d");
  light.scale(2,1);
  const falloff=light.createRadialGradient(64,64,0,64,64,64);
  for(const [r,a] of [[0,1],[.055,.89],[.17,.24],[.42,.045],[1,0]])falloff.addColorStop(r,"rgba(255,230,193,"+a+")");
  light.fillStyle=falloff;light.fillRect(0,0,128,128);
  light.save();light.translate(64,64);light.scale(1,.067);light.translate(-64,-64);light.fillRect(0,0,128,128);light.restore();
  const lensMap=new T.CanvasTexture(lens);lensMap.colorSpace=T.SRGBColorSpace;
  const glow=new T.MeshBasicMaterial({map:lensMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:city?.38:.55,side:T.DoubleSide});
  const asphaltPaint=new T.MeshBasicMaterial({color:0xe7e8e9,transparent:true,opacity:.74});
  const sign=art.decal(city?"上 海  /  SHANGHAI":"A P E X    / /","#101e2e","#f7f9fa",city?48:78);
  const post=new T.Object3D(),box=new T.BoxGeometry(),card=new T.PlaneGeometry(),groups=new Map();
  function prop(m,p,w,h,l,yaw=0,x=0,z=0,geo=box){
    post.position.set(...p);post.scale.set(w,h,l);post.rotation.set(x,yaw,z,"YXZ");post.updateMatrix();
    if(!groups.has(m))groups.set(m,{geo,list:[]});
    groups.get(m).list.push(post.matrix.clone());
  }
  function billboard(p,y,material,w,h){
    prop(material,p,w,h,1,y,0,0,card);
  }
  const flag=document.createElement("canvas");flag.width=320;flag.height=1536;
  const pen=flag.getContext("2d");pen.scale(2,2);pen.fillStyle=["#ed531b","#20222b","#8e3041","#1561ca"][zone];pen.fillRect(0,0,160,768);
  pen.translate(115,703);pen.rotate(-Math.PI/2);
  pen.fillStyle="white";pen.font="italic 900 102px Arial";pen.fillText(city?"上海   //   SH":"A P E X   //",0,0);
  const tex=new T.CanvasTexture(flag);tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace;
  const fabric=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
  fabric.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>","vec2 flagUv=vMapUv; if(!gl_FrontFacing)flagUv.x=1.-flagUv.x;diffuseColor*=texture2D(map,flagUv);")};
  const bend=new T.PlaneGeometry(1,1,12,10),pos=bend.attributes.position;
  for(let j=0;j<pos.count;j++){
    const u=pos.getX(j),v=pos.getY(j);
    pos.setZ(j,.126*Math.sin(5*u+v)*(.5+u));
    pos.setY(j,v-.09*(u+.5)**3*(v+.5));
  }
  const arrow=art.decal("❯  ❯  ❯","#111824","#ffc234",104);
  arrow.side=T.DoubleSide;sign.side=T.DoubleSide;
  for(const d of [-1,1]){
    for(let i=0;i<track.n;i+=4){
      if(city&&bridgeGap(i))continue;
      const p=track.get(i);
      prop(steel,point(i,d*9.69,.91),.1,.06,4.13,-p.h);
      if(i%12===0)prop(accent,point(i,d*9.54,.71),.092,.213,.26,-p.h);
      if(i%40===0){
        const turn=track.get(i+5).curve;
        if(turn*d<-.009)billboard(point(i,10.24*d,1.95),-p.h-d*.73,arrow,3.1*d*-1,.91);
        else billboard(point(i,9.51*d,.61),-p.h-d*Math.PI/2,sign,4.9,.42);
      }
    }
    for(let i=0;i<track.n;i+=city?24:60){
      if(city&&bridgeGap(i))continue;
      const a=-track.get(i).h,l=city?7:6;
      prop(steel,point(i,d*10.12,l/2),.145,l,.145,a);
      prop(steel,point(i,d*8.9,l),2.58,.116,.137,a,0,d*-.118);
      prop(steel,point(i,d*7.36,l+.129),1.36,.164,.502,a);
      prop(bright,point(i,d*7.36,l+.038),1.28,.046,.466,a);
      if(city){
        prop(steel,point(i,d*10.12,1.18),.245,2.36,.245,a);
        prop(steel,point(i,d*10.12,l-.47),.202,.71,.202,a);
        prop(steel,point(i,d*9.52,l-.39),1.42,.068,.076,a,0,-d*.39);
        prop(steel,point(i,d*7.36,l+.24),.87,.085,.382,a);
        billboard(point(i,d*7.36,l-.042),a,glow,4.4,3.36);
      }
    }
    for(let i=0;i<track.n;i+=10){
      if(city&&bridgeGap(i))continue;
      if(i>76&&i<track.n-22&&i%310>48)continue;
      const a=-track.get(i).h;
      prop(steel,point(i,d*10.77,2.855),.06,5.71,.06,a);
      prop(fabric,point(i,d*11.26,3.806),1.07,3.68,1,a-.39*d,0,0,bend);
    }
  }
  for(let row=0;row<4;row++){
    const i=row*7+3,d=row?(row%2?-2.3:2.3):0;
    const a=-track.get(i).h;
    prop(asphaltPaint,point(i,d,.019),2.82,.003,.112,a);
    for(const side of [-1,1])prop(asphaltPaint,point(i-1,d+side*1.36,.019),.092,.003,1.95,a);
  }
  gate.updateMatrixWorld();
  function beam(m,x,y,z,w,h,l,angle=0){
    const v=gate.localToWorld(new T.Vector3(x,y,z));prop(m,v.toArray(),w,h,l,gate.rotation.y,0,angle);
  }
  for(const d of [-1,1]){
    beam(steel,8.47*d,3.55,0,.13,7.1,.43);
    for(let j=0;j<11;j++)beam(steel,d*8.211,.27+j*.5,.19,.076,.696,.083,j%2?.725:-.725);
    beam(accent,8*d,2.47,.26,.139,4.89,.051);
  }
  beam(steel,0,7.04,0,17.16,.11,.76);
  beam(steel,0,4.95,0,17.16,.17,.76);
  beam(steel,0,6,-.39,16.76,2,.12);
  for(let i=-2;i<=2;i++){
    beam(steel,i*.62,4.59,0,.564,.77,.42);
    for(let j=0;j<2;j++)beam(j===0?accent:bright,i*.62,4.421+j*.319,.24,.273,.211,.036);
  }
  for(const [mat,{geo,list}] of groups){
    const m=new T.InstancedMesh(geo,mat,list.length);
    list.forEach((matrix,i)=>m.setMatrixAt(i,matrix));
    m.castShadow=mat===steel||mat===fabric;group.add(m);
  }
}


