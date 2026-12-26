"use strict";
// Imported exteriors use their own axle centres. The existing cockpit retains its
// animated hands and instruments.
function buildExterior(T,id,paint,lights){
  const {hubs,chunks}=exteriorModels[id-1];
  const root=new T.Group(),shell=new T.Group();
  root.add(shell);
  const pivots=hubs.map(xyz=>{
    const pivot=new T.Group(),rotor=new T.Group();
    pivot.position.fromArray(xyz);
    pivot.rotation.order="YXZ";pivot.add(rotor);root.add(pivot);
    return {pivot,rotor};
  });
  const finish=(color,metalness=.1,roughness=.55,opts={})=>new T.MeshStandardMaterial({
    color,metalness,roughness,envMap:paint.envMap,side:T.DoubleSide,...opts
  });
  const palette={
    stripe:finish(0xc00d27,.25,.35),paint,red:lights,black:finish(0x090a0c),dark:finish(0x1e2025),
    carbon:finish(0x222429,.42,.28),metal:finish(0x737780,.77,.36),
    chrome:finish(0xe7eaed,.95,.14),silver:finish(0xbcbdc1,.81,.28),
    glass:finish(0x172431,.52,.11,{transparent:true,opacity:id===1?.94:.78,depthWrite:false,side:T.FrontSide}),
    lens:finish(0x778799,.38,.08,{transparent:true,opacity:.28,depthWrite:false,side:T.FrontSide}),
    blue:finish(0x19324b,.47,.11),led:finish(0xe9f5ff,.43,.2,{emissive:0xd9efff}),
    gold:finish(0xdb9f35,.58,.26),green:finish(0x199053),white:finish(0xf2f2ef),amber:finish(0xff8811),
    tire:finish(0x232428,.02,.83),rim:finish(id===2?0xd51933:0x33353a,id===2?.47:.73,.25),
    brake:finish(id===3?0xff6910:id===2?0xffbc14:0xcf1421,.35,.31)
  };
  const welcome=id===7?chironWelcome(palette.led):null;
  const unpack=(str,Type)=>new Type(decodeBytes(str).buffer);
  for(const [group,mat,pos,norm,tri] of chunks){
    const g=new T.BufferGeometry();
    const xyz=decodePositions(pos);
    g.setAttribute('position',new T.BufferAttribute(xyz,3));
    if(mat==='paint')g.setAttribute('color',new T.BufferAttribute(new Uint8Array(xyz.length).fill(255),3,true));
    g.setAttribute('normal',new T.BufferAttribute(unpack(norm,Int8Array),3,true));
    g.setIndex(new T.BufferAttribute(unpack(tri,xyz.length/3>65535?Uint32Array:Uint16Array),1));
    const p=new T.Mesh(g,palette[mat]);
    p.castShadow=!p.material.transparent;p.receiveShadow=true;
    const parent=group===0?shell:group<=4?pivots[group-1].pivot:pivots[group-5].rotor;
    parent.add(p);
  }
  if(id===7){
    // The original grille uses body paint. Fit a dark insert within its chrome surround.
    const insert=new T.PlaneGeometry(1,1,28,32),p=insert.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=p.getY(i)+.5,y=.185+.36*t;
      const width=t<.55?.126+.044*Math.sin(t*2.86):.17*Math.sqrt(1-((t-.55)/.45)**2);
      const x=p.getX(i)*2*width;
      p.setXYZ(i,x,y,-2.238+.069*t*t+x*x*.49);
    }
    insert.computeVertexNormals();
    shell.add(new T.Mesh(insert,chironGrille(T)));
    const badge=new T.Mesh(new T.SphereGeometry(1,24,12),palette.stripe);
    badge.position.set(0,.464,-2.203);badge.scale.set(.048,.023,.012);shell.add(badge);
    detailChiron(T,shell,pivots,palette);
  }
  // Raised carbon aerofoil for the P1, on top of the closed factory deck.
  if(id===3){
    const wing=new T.PlaneGeometry(1.66,.29,48,10);
    const p=wing.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getY(i),a=x/.83;
      p.setXYZ(i,x,1.092+.037*Math.cos(2*Math.PI*a)+.21*z+.9*z*z,1.934+z+.071*a*a);
    }
    wing.computeVertexNormals();
    shell.add(new T.Mesh(wing,palette.carbon));
    for(const edge of [0,10]){
      const points=Array.from({length:49},(_,i)=>new T.Vector3().fromBufferAttribute(p,49*edge+i));
      shell.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.011,6),palette.carbon));
    }
    for(const d of [-1,1]){
      const support=new T.Mesh(new T.BoxGeometry(.048,.334,.073),palette.metal);
      support.position.set(.488*d,.898,1.963);support.rotation.x=.13;shell.add(support);
    }
  }
  if(id===8)detailR35(T,shell,pivots,palette);
  const offset=new T.Vector3(0,-.42,0);
  let steering;
  return {root,shell,update(m,wheels,night){
    steering??=pivots.map(({pivot})=>wheels.find(w=>w.position.x*pivot.position.x>0&&w.position.z*pivot.position.z>0));
    shell.rotation.set(m.pitch,0,m.roll);
    shell.position.set(0,.42+m.lift,0).add(offset.set(0,-.42,0).applyQuaternion(shell.quaternion));
    welcome?.();
    palette.led.emissiveIntensity=night?3.5:.08;
    for(let i=0;i<4;i++){
      const {pivot,rotor}=pivots[i];
      pivot.rotation.y=steering[i].rotation.y;
      rotor.rotation.x=-m.travel[i]/pivot.position.y%(2*Math.PI);
    }
  }};
}

// Cut the dashboard shell only after finishCar has consumed the baked shading.
// Reuse exterior vertex buffers so hood details and paint follow the selected car.
function fitDriverHood(T,cabin,exterior,id){
  const cut=[0,-1.19,-.96,-1.19,-1.15,-.94,-.91,-1.16,-1.02][id];
  function subset(geometry,front,painted=false){
    const p=geometry.attributes.position,src=geometry.index?.array;
    if(!src)return front?null:geometry;
    const out=[];
    for(let j=0;j<src.length;j+=3){
      const a=src[j],b=src[j+1],c=src[j+2];
      const z=Math.min(p.getZ(a),p.getZ(b),p.getZ(c));
      // Long interior triangles can reach beyond the hood cut while their
      // other corners extend all the way into the driver's seat.
      const rear=Math.max(p.getZ(a),p.getZ(b),p.getZ(c));
      const boundary=id===6||id===8?-2.02:cut+(painted?.09:-.11);
      if(front?rear<boundary:z>=cut)out.push(a,b,c);
    }
    if(!out.length)return null;
    if(out.length===src.length)return geometry;
    const result=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(geometry.attributes))result.setAttribute(name,attr);
    result.setIndex(out);
    return result;
  }
  for(const wheel of cabin.wheels)wheel.visible=false;
  for(const part of cabin.root.children){
    if(!part.isMesh||part.material===cabin.glazed)continue;
    const geo=subset(part.geometry,false);
    if(geo)part.geometry=geo;else part.visible=false;
  }
  for(const part of exterior.shell.children){
    if(!part.isMesh||part.material.transparent||part.position.z>0)continue;
    if((id===6||id===8)&&part.material!==exterior.paint)continue;
    const geo=subset(part.geometry,true,part.material===exterior.paint);
    if(!geo)continue;
    const hood=new T.Mesh(geo,part.material===exterior.paint?cabin.paint:part.material);
    hood.receiveShadow=true;
    cabin.root.add(hood);
  }
  // Continuous matte scuttle between the dashboard and imported panels.
  const sill=new T.PlaneGeometry(1.62,1,48,8),pos=sill.attributes.position;
  const height=[0,.772,.882,.767,.774,.838,.918,.759,.934][id];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),v=pos.getY(i)+.5,q=x*x;
    pos.setXYZ(i,x,.795+(height-.795)*v-.043*q+.009*Math.sin(Math.PI*v),
      -.54+([2,5,6,8].includes(id)?-.38+.09*q:cut-.18+.15*q+.54)*v);
  }
  sill.computeVertexNormals();
  cabin.root.add(new T.Mesh(sill,new T.MeshStandardMaterial({color:0x16191e,roughness:.92,side:T.DoubleSide})));
  if([2,5,6,8].includes(id)){
    const panel=new T.PlaneGeometry(1.66,1,64,24),p=panel.attributes.position;
    const crown=id===8?.924:id===6?.904:id===2?.849:.797;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),v=p.getY(i)+.5;
      const ridge=Math.exp(-((Math.abs(x)-.52)**2)/.002);
      p.setXYZ(i,x,crown-.052*x*x+.009*ridge-.18*v*v,-.91-1.16*v);
    }
    panel.computeVertexNormals();
    panel.setAttribute("color",new T.BufferAttribute(new Uint8Array(p.count*3).fill(255),3,true));
    cabin.root.add(new T.Mesh(panel,cabin.paint));
  }
}
