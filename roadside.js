"use strict";
// Sweep a concrete safety barrier along the road. The profile is shared by all
// routes. Continuous UVs keep expansion seams and anchor holes level on bends.
function roadFurniture(T,group,point,terrain,route){
  const vertex=[],uv=[],index=[],fence=[],gridUV=[],gridIndex=[];
  const profile=[[9.34,-.08],[9.34,.12],[9.56,.43],[9.61,.82],[9.66,.88],[10,.88],[10,-.08]];
  for(const d of [-1,1]){
    for(let i=0;i<=track.n;i++){
      const n=vertex.length/3;
      const connected=i>0&&!(route===2&&bridgeGap(i-1));
      profile.forEach(([x,y],j)=>{
        vertex.push(...point(i,d*x,y));uv.push(i/4,y/4);
        if(connected&&j){
          const b=n+j,a=b-profile.length;
          index.push(a-1,b-1,b,a-1,b,a);
        }
      });
      const a=fence.length/3;
      fence.push(...point(i,9.9*d,.88),...point(i,9.9*d,1.63));
      gridUV.push(i,0,i,.75);
      if(connected)gridIndex.push(a-2,a,a+1,a-2,a+1,a-1);
    }
  }
  function geometry(p,t,ids){
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(p,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(t,2));
    g.setIndex(ids);g.computeVertexNormals();return g;
  }
  const concrete=new T.MeshStandardMaterial({...terrain.concrete,side:T.DoubleSide,roughness:.85});
  concrete.normalScale.setScalar(.55);
  concrete.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 st=vMapUv*4.;
      float filterWidth=max(.003,fwidth(st.x));
      float joint=abs(fract(st.x*.25+.5)-.5)*4.;
      float panel=fract(sin(floor(st.x*.25)*76.43)*145.71);
      float grime=texture2D(map,vMapUv*vec2(.43,1.7)).r;
      diffuseColor.rgb*=mix(.49,1.,smoothstep(.0,.38,st.y+grime*.19))*(.72+.26*panel);
      float fade=1.-smoothstep(.03,.22,filterWidth);
      float seam=1.-smoothstep(.008,.01+filterWidth,joint);
      vec2 hole=vec2(joint-.26,abs(st.y-.49)-.21);
      float anchor=1.-smoothstep(.017,.021+filterWidth,length(hole));
      diffuseColor.rgb*=1.-.84*fade*max(seam,anchor);
      float stripe=smoothstep(.145,.155,st.y)*(1.-smoothstep(.203,.211,st.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.031,.036,.041),stripe*.62);
    `);
  };
  const wall=new T.Mesh(geometry(vertex,uv,index),concrete);
  group.add(wall);wall.receiveShadow=true;
  // Mip-filter the thin mesh so it fades to an even tint at racing distance.
  const tile=document.createElement("canvas");tile.width=tile.height=256;
  const ctx=tile.getContext("2d");
  ctx.strokeStyle="#52606b";ctx.lineWidth=3;
  for(let j=-4;j<5;j++){
    ctx.beginPath();ctx.moveTo(64*j,0);ctx.lineTo(64*j+256,256);
    ctx.moveTo(64*j,0);ctx.lineTo(64*j-256,256);ctx.stroke();
  }
  const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(3,3);map.anisotropy=4;
  const mesh=new T.Mesh(geometry(fence,gridUV,gridIndex),new T.MeshBasicMaterial({
    map,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.65,forceSinglePass:true
  }));
  group.add(mesh);
  const cap=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x69717a,metalness:.4,roughness:.43}),track.n);
  const post=new T.Object3D();
  for(let i=0;i<track.n;i+=2)for(const d of [-1,1]){
    if(route===2&&bridgeGap(i))continue;
    post.position.set(...point(i+1,9.9*d,1.625));post.rotation.y=-track.get(i+1).h;
    post.scale.set(.065,.053,2.05);post.updateMatrix();cap.setMatrixAt(i+(d+1)/2,post.matrix);
  }
  group.add(cap);
}

// Break up bare shoulders with low outcrops, scree and patches of ground cover.
// A coarse proximity grid excludes the road even on the inside of hairpins.
function outcrops(T,terrain,group,point,zone){
  if(zone===2)return;
  let seed=143;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cells=new Map();
  for(let i=0;i<track.n;i+=3){
    const p=track.get(i),k=Math.floor(p.x/16)*1000+Math.floor(-p.z/16);
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(p);
  }
  function clear(x,z,r){
    const k=Math.floor(x/16)*1000+Math.floor(z/16);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const line=cells.get(k+a*1000+b);
      if(line&&line.some(p=>(p.x-x)**2+(p.z+z)**2<(10.65+r)**2))return false;
    }
    return true;
  }
  const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const k=1+.17*Math.sin(x*11+y*7+z*5)+.13*Math.cos(z*17-y*8);
    p.setXYZ(i,k*x,y*k+.08*Math.sin(x*7),z*k);
  }
  g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({...terrain.surface(zone===3?"snow_02":"rock_boulder_dry"),roughness:1,color:[0x9c9b85,0xef905c,0,0xebf2ff][zone]});
  const o=new T.Object3D(),list=[];
  for(let i=0;i<track.n;i+=zone===1?7:12)for(const side of [-1,1]){
    if(rand()<.29)continue;
    const w=zone===1?1.7+5*rand():.4+2*rand();
    const [x,,z]=point(i,side*(11.8+w+rand()*11),0);
    for(let j=0;j<8;j++){
      const r=j===0?w:w*(.04+rand()*.56);
      const a=x+(rand()-.5)*w*4,b=z+(rand()-.5)*w*4;
      if(!clear(a,b,r*1.55))continue;
      o.position.set(a,-.08-r*.1,b);
      o.scale.set(r,r*(.48+rand()*.53),r*(.68+rand()*.61));
      o.rotation.set(rand()*.39,rand()*6.28,rand()*.55);
      o.updateMatrix();list.push(o.matrix.clone());
    }
  }
  const batch=new T.InstancedMesh(g,m,list.length),c=new T.Color();
  list.forEach((v,i)=>{batch.setMatrixAt(i,v);batch.setColorAt(i,c.setScalar(.6+.65*rand()))});
  batch.receiveShadow=true;group.add(batch);
}
