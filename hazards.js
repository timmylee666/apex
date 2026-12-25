"use strict";
// Only this small subtree moves. The rest of each route stays baked.
function buildObstacle(T,parent,point,art,event){
  const {kind,s,side,length}=event,snow=kind==="snow",tree=kind==="tree";
  const root=new T.Group(),moving=new T.Group();
  root.position.set(...point(s,0,0));root.rotation.y=-track.get(s).h;
  parent.add(root);root.add(moving);
  const box=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(1,0);
  const matte=color=>new T.MeshStandardMaterial({color,roughness:.94,flatShading:true});
  const glow=color=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(2.2)});
  const safe=glow(0x26ffce),warning=glow(0xff501a),steel=matte(0x202d37);
  function mesh(group,g,m,x,y,z,w,h,d){
    const obj=new T.Mesh(g,m);group.add(obj);
    obj.position.set(x,y,z);obj.scale.set(w,h,d);
    obj.castShadow=!m.isMeshBasicMaterial;obj.receiveShadow=obj.castShadow;
    return obj;
  }
  // A line of luminous arrows on the tarmac leads through the opening.
  for(let i=-24;i<=length;i+=6){
    const a=track.get(s+i);
    for(const d of [-1,1]){
      const strip=mesh(parent,box,safe,...point(s+i,side*3.95+d*.66,.045),.18,.05,1.95);
      strip.rotation.y=-a.h+d*.78;
      strip.userData.guide=true;
    }
  }
  const blocked=-side;
  for(const x of [-8.8,8.8]){
    mesh(root,box,steel,x,1.42,2,.16,2.84,.16);
    const lamp=mesh(root,box,warning,x,2.84,2,.36,.62,.36);
    lamp.rotation.y=.4;
  }
  const pivot=new T.Group();moving.add(pivot);
  if(kind==="cargo"){
    const guides=parent.children.filter(o=>o.userData.guide);
    const orange=matte(0xba3818),edge=matte(0x802711),white=glow(0xffe2a2);
    const pieces=[];
    function panel(mat,x,y,z,w,h,d){pieces.push([mat,x,y,z,w,h,d])}
    panel(orange,0,1.4,0,9.2,2.76,2.43);
    for(let j=-17;j<=17;j++)panel(edge,j*.25,1.4,1.23,.095,2.59,.07);
    for(const d of [-1,1]){
      panel(edge,d*4.53,1.4,0,.16,2.84,2.51);
      panel(edge,0,1.4+d*1.32,0,9.24,.16,2.52);
      for(let i=0;i<3;i++){
        panel(white,d*(3.86-i*.58),.34,1.28,.34,.14,.035);
      }
      mesh(root,box,steel,3.95+d*3,18,-1.25,.055,10.2,.055);
    }
    mesh(root,box,steel,3.95,13.04,-1.25,8.5,.33,1.92);
    mesh(root,box,warning,3.95,13.04,-.25,8.45,.17,.09);
    const ribs=new T.InstancedMesh(box,new T.MeshStandardMaterial({roughness:.68}),pieces.length);
    const obj=new T.Object3D();
    pieces.forEach(([mat,x,y,z,w,h,d],i)=>{
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();
      ribs.setMatrixAt(i,obj.matrix);ribs.setColorAt(i,mat.color);
    });
    ribs.castShadow=ribs.receiveShadow=true;pivot.add(ribs);
    const decal=new T.MeshBasicMaterial({map:art.soft("#000000"),transparent:true,depthWrite:false});
    const shadow=mesh(root,new T.PlaneGeometry(),decal,3.95,.034,-1.25,14,6,1);
    shadow.rotation.x=-Math.PI/2;
    const stripe=mesh(root,box,warning,3.95,.035,-1.25,9.3,.02,2.6);
    const spray=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(48*3),3);
    spray.setAttribute("position",pos);
    const dust=new T.Points(spray,new T.PointsMaterial({map:art.soft("#ffffff"),size:2.5,color:0xc7b59c,transparent:true,depthWrite:false}));
    dust.frustumCulled=false;root.add(dust);
    return (driver,hidden)=>{
      const distance=s-driver.s;
      root.visible=!hidden&&distance<300&&distance> -65;
      for(const guide of guides)guide.visible=root.visible&&distance<=180;
      if(!root.visible)return;
      const t=cargoTime(driver,event),height=cargoHeight(t);
      pivot.position.set(3.95,height+.03,-1.25);
      warning.color.setHex(0xff490a).multiplyScalar(1.8+1.35*Math.sin(driver.time*16));
      stripe.visible=distance<180&&height>.08;
      decal.opacity=.88-height*.066;
      const a=t-.18-Math.sqrt(20/9.81);
      dust.visible=a>=0&&a<1.15;
      if(dust.visible){
        dust.material.opacity=.68*(1-a/1.15);
        for(let i=0;i<48;i++)pos.setXYZ(i,3.95+Math.sin(17*i)*(4.6+a),.1+a*(1+i%4)*.6,-1.25+(i%2?1:-1)*(1.3+a*(1+i%5)));
        pos.needsUpdate=true;
      }
      root.updateMatrixWorld(true);
    };
  }
  if(tree){
    pivot.position.set(-8.9,0,0);
    const bark=matte(0x65371f),cut=matte(0xe7aa54),twig=matte(0x432612);
    const trunk=new T.CylinderGeometry(.35,.7,9.35,12);
    mesh(pivot,trunk,bark,0,4.67,0,1,1,1);
    mesh(pivot,new T.CylinderGeometry(.33,.33,.07,12),cut,0,9.35,0,1,1,1);
    for(let i=0;i<10;i++){
      const a=i*Math.PI*.2;
      const ridge=mesh(pivot,new T.CylinderGeometry(.024,.065,9.1,5),twig,.51*Math.sin(a),4.6,.51*Math.cos(a),1,1,1);
      ridge.rotation.x=-.037*Math.cos(a);ridge.rotation.z=.037*Math.sin(a);
    }
    const leaves=[matte(0x164a32),matte(0x276c38),matte(0x40803c)];
    const cone=new T.ConeGeometry(1,1,8);
    for(let i=0;i<9;i++){
      const a=i*2.4,h=4+i*.5;
      const branch=new T.Group();pivot.add(branch);branch.position.y=h;
      branch.rotation.order="YXZ";branch.rotation.y=a;branch.rotation.z=1.22;
      mesh(branch,box,twig,0,1,0,.14,2,.15);
      mesh(branch,cone,leaves[i%3],0,1.55,0,.72,1.9,.8);
    }
  }
  // Stagger boulders and snow chunks in depth. Reuse one draw per material.
  const count=tree?0:snow?78:22;
  const bodies=new T.InstancedMesh(rock,matte(0xffffff),Math.max(count,1));
  bodies.visible=count>0;bodies.castShadow=true;bodies.receiveShadow=true;
  bodies.instanceMatrix.setUsage(T.DynamicDrawUsage);moving.add(bodies);
  const dummy=new T.Object3D();
  const parts=Array.from({length:count},(_,i)=>{
    const q=noise(i+89),z=i<3?i*length/2:noise(i+24)*length;
    const r=i===0?1.55:snow?.74+q*1.48:i<3?1.45:.28+q*.8;
    const x=i===0?-.81:(i<3?i*2:1+noise(i+31)*7);
    bodies.setColorAt(i,new T.Color(snow?0xe0f2ff:0x995332).multiplyScalar(.76+noise(i+104)*.53));
    return {r,z,x:blocked*Math.max(x,r-.69),delay:i===0?0:noise(i+50)*.32};
  });
  bodies.frustumCulled=false;
  const dustCount=snow?108:44;
  const cloud=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(dustCount*3),3);
  xyz.setUsage(T.DynamicDrawUsage);cloud.setAttribute("position",xyz);
  const dust=new T.Points(cloud,new T.PointsMaterial({
    map:art.soft("#ffffff"),color:snow?0xebf6ff:tree?0xc6b282:0xe3a26b,
    size:snow?5.4:2.9,transparent:true,opacity:.6,depthWrite:false
  }));
  dust.frustumCulled=false;moving.add(dust);
  const shadow=mesh(root,new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:art.soft("#000000"),transparent:true,depthWrite:false
  }),blocked*4,.031,-length/2,15,5+length,1);
  shadow.rotation.x=-Math.PI/2;
  const guides=parent.children.filter(o=>o.userData.guide);
  return (driver,hidden)=>{
    const distance=s-driver.s;
    root.visible=!hidden&&distance<200&&distance>-length-42;
    for(const obj of guides)obj.visible=root.visible;
    if(!root.visible)return;
    const age=driver.hazardAge||0;
    const t=clamp(Math.max(age/1.55,(96-distance)/66),0,1);
    const fall=t*t*(3-2*t);
    warning.color.setHex(0xff4509).multiplyScalar(2.3+1.9*Math.sin(driver.time*12));
    shadow.material.opacity=fall*.84;
    if(tree){
      pivot.rotation.z=-1.49*fall+.085*Math.sin(t*42)*Math.max(0,t-.78);
    }else{
      for(let i=0;i<count;i++){
        const {x,z,r,delay}=parts[i],u=clamp((t-delay)/(1-delay),0,1);
        const bounce=Math.abs(Math.sin(u*Math.PI*3))*(1-u)*3;
        const rise=snow?11*(1-u)**2:14*(1-u*u)+bounce;
        dummy.position.set(x+blocked*(1-u)*(snow?16:10),r*.62+rise,-z);
        dummy.rotation.set(i+u*4,u*6-i,i*.42+u*2);
        dummy.scale.set(r,snow?r*.94:r,r*1.16);
        dummy.updateMatrix();bodies.setMatrixAt(i,dummy.matrix);
      }
      bodies.instanceMatrix.needsUpdate=true;
    }
    dust.visible=t>.35&&age<3.7;
    if(dust.visible){
      const a=Math.max(0,age-.8);
      dust.material.opacity=.72*clamp((t-.35)*2,0,1)*clamp((3.7-age)/1.6,0,1);
      for(let i=0;i<dustCount;i++){
        const spread=noise(i+243),y=noise(i+149);
        xyz.setXYZ(i,blocked*(spread*9+(1-fall)*9-a*.55),y*(1+a)*(snow?3:1.6)+(1-fall)*6,
          1.8-noise(i+332)*(length+3)+Math.sin(i+a)*a);
      }
      xyz.needsUpdate=true;
    }
    root.updateMatrixWorld(true);
  };
}
