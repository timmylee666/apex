"use strict";
// Deterministic textures generated once at load. All lengths in world space are metres.
function alpine(T,scene,renderer,sun){
  let seed=43451;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function canvas(w,h){
    const c=document.createElement("canvas");c.width=w;c.height=h;return c.getContext("2d");
  }
  function texture(ctx){
    const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
  }
  const values=Float32Array.from({length:65536},rand);
  function field(x,y){
    let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    const f=(a,b)=>values[(a&255)+((b&255)<<8)];
    return (1-v)*(f(i,j)*(1-u)+f(i+1,j)*u)+v*(f(i,j+1)*(1-u)+f(i+1,j+1)*u);
  }
  function fract(x,y,n){
    let a=0,w=.55;
    while(n--){a+=field(x,y)*w;x*=2;y*=2;w*=.5}
    return a;
  }
  scene.fog=new T.FogExp2(0xbcd1dc,.005);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-32,right:32,bottom:-32,top:32,near:.5,far:170});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.023;sun.shadow.bias=-.00016;
  scene.add(sun.target);
  const asphalt=canvas(1024,1024),pixels=asphalt.createImageData(1024,1024);
  for(let y=0;y<1024;y++)for(let x=0;x<1024;x++){
    const k=(y*1024+x)*4,grain=(rand()-.5)*94+(rand()-.5)*38;
    const val=166+grain+50*(fract(x/170,y/160,4)-.5)+25*(field(x*.34,y*.027)-.5);
    pixels.data.set([val,val,val,255],k);
  }
  asphalt.putImageData(pixels,0,0);
  for(let i=0;i<2600;i++){
    asphalt.fillStyle=rand()>.5?"#07091055":"#ffffff33";
    asphalt.fillRect(rand()*1024,rand()*1024,1+rand()*2,1+rand()*2);
  }
  const grit=texture(asphalt);

 
  function pine(variant){
    const ctx=canvas(1024,2048);ctx.scale(2,2);
    ctx.fillStyle="#44372f";ctx.beginPath();ctx.moveTo(248,1024);ctx.lineTo(256,9);ctx.lineTo(265,1024);ctx.fill();
    const tones=variant?["#092626","#143833","#224d3b","#41684a","#6f8450"]:["#101e20","#142e2b","#234134","#35543b","#51673f"];
    for(let i=0;i<191;i++){
      const f=1-i/191,y=12+f*(variant?802:892);
      const d=rand()>.5?1:-1,l=d*(6+220*f**.82)*(.32+rand()*.68)*(.9+.17*Math.sin(f*33));
      const shade=Math.floor(rand()*3);
      for(let j=0;j<45;j++){
        const a=j/45,x=256+l*a,base=y+(a*.53-a*a*.39)*Math.abs(l);
        const w=(4+f*22)*(1-a*.73);
        for(let k=0;k<8;k++){
          const u=x+(rand()-.5)*w*1.6,v=base+(rand()-.57)*w*2;
          ctx.fillStyle=tones[clamp(shade+(k===4?2:0)-Number(v>base),0,4)];
          ctx.beginPath();ctx.moveTo(u-w*.18,v+4);ctx.lineTo(u+d*rand()*w,v-rand()*w*1.58);ctx.lineTo(u+w*.07,v+3);ctx.fill();
        }
      }
    }
    return new T.MeshLambertMaterial({map:texture(ctx),alphaTest:.35,alphaToCoverage:true,side:T.DoubleSide});
  }
  function forest(trees,parent=scene,snow=false){
    for(let k=0;k<2;k++){
      const set=trees.filter((_,i)=>i%2===k);
      const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),pine(k),set.length*2);
      const obj=new T.Object3D();
      set.forEach(([x,,z,w,h],i)=>{
        obj.position.set(x,h*.49,z);obj.scale.set(h*(.37+.26*rand()),h,1);
        const angle=rand()*Math.PI;
        for(let j=0;j<2;j++){
          obj.rotation.y=angle+j*Math.PI/2;obj.updateMatrix();m.setMatrixAt(i*2+j,obj.matrix);
          m.setColorAt(i*2+j,new T.Color().setScalar(.5+rand()*.65));
        }
      });
      if(snow)m.material.emissive.set(0x455461);
      m.castShadow=true;parent.add(m);
    }
  }
  function decal(text,bg,ink,size=66){
    const ctx=canvas(512,128);ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);
    ctx.fillStyle=ink;ctx.font="900 italic "+size+"px Arial";ctx.textAlign="center";ctx.fillText(text,256,64+size*.34);
    return new T.MeshBasicMaterial({map:texture(ctx),transparent:true,depthWrite:false});
  }
  function soft(color){
    const ctx=canvas(128,128),g=ctx.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,color);g.addColorStop(.44,color+"99");g.addColorStop(1,color+"00");
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return texture(ctx);
  }
  return {forest,decal,soft,grit};
}




