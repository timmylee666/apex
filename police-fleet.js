"use strict";
// David_Holiday, CC BY 4.0. Source URLs and credits are embedded in police-data.js.
function policeFleet(T,environment,contact){
 const cache=[];
 function unpack(s,Type){
   const a=atob(s),bytes=new Uint8Array(a.length);
   for(let i=0;i<a.length;i++)bytes[i]=a.charCodeAt(i);
   return new Type(bytes.buffer)
 }
 function livery(id){
   const canvas=document.createElement("canvas");canvas.width=2048;canvas.height=1024;
   const g=canvas.getContext("2d");
   g.fillStyle=id?"#f3f6fa":"#142031";g.fillRect(0,0,2048,1024);
   if(id){
     for(let j=0;j<2;j++)for(let i=0;i<12;i++){
       g.fillStyle=(i+j)%2?"#1245bd":"#eff550";g.fillRect(i*172,463+j*145,172,145)
     }
     g.fillStyle="#123a98";g.fillRect(619,461,825,225);
   }else{
     g.fillStyle="#fff";g.fillRect(614,409,832,382);
     g.fillStyle="#125eb8";g.fillRect(0,663,2048,34);g.fillRect(0,705,2048,9);
   }
   g.font="italic 900 159px Arial";g.textAlign="center";g.fillStyle=id?"white":"#101e35";
   g.fillText("POLICE",1024,623,700);
   g.font="bold 60px Arial";g.fillStyle=id?"#07318d":"white";
   g.fillText(id?"999":"911",1660,510);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map
 }
 function addLights(body,id){
   const dark=new T.MeshPhongMaterial({color:0x141923}),all=[];
   function box(x,y,z,w,h,d,m){
     const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);
     mesh.position.set(x,y,z);body.add(mesh)
   }
   const y=id?1.582:1.59;
   box(0,y-.04,.08,1.22,.051,.278,dark);
   for(const side of [-1,1]){
     const mat=new T.MeshBasicMaterial();all.push(mat);
     box(side*.443,y-.089,.08,.085,.083,.19,dark);
     for(let j=0;j<5;j++)box(side*(.072+.115*j),y+.028,.08,.103,.09,.249,mat);
     box(side*.272,id?.496:.652,id?-2.245:-2.564,.164,.039,.036,mat)
   }
   box(0,y+.084,.08,1.195,.019,.253,dark);
   return all
 }
 function prepare(id){
   const {materials,chunks}=policeData[id];
   const root=new T.Group(),body=new T.Group();root.add(body);
   const hubs=[];
   for(const z of (id?[-1.214,1.438]:[-1.63,1.442]))for(const side of [-1,1]){
     const hub=new T.Group();hub.position.set(side*(id?.796:.84),id?.362:.387,z);hubs.push(hub);root.add(hub)
   }
   const mats=materials.map(([hex,url],i)=>{
     const color=parseInt(hex,16);
     const m=new T.MeshPhongMaterial({color,side:T.DoubleSide,shininess:45});
     if(url){
       m.map=new T.TextureLoader().load(url);
       m.map.flipY=false;m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=4;m.alphaTest=.4
     }
     if(i===(id?10:31)){
       m.color.setHex(0xffffff);m.map=livery(id);
       m.onBeforeCompile=shader=>{
         shader.vertexShader="varying vec3 panelPos;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\npanelPos=position;");
         shader.fragmentShader="varying vec3 panelPos;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
           vec2 panelUV=vec2(.5-panelPos.z*sign(panelPos.x)/5.2,panelPos.y/1.8);
           vec4 paint=texture2D(map,panelUV);
           float sideMask=smoothstep(.67,.77,abs(panelPos.x))*(1.-smoothstep(1.87,1.89,abs(panelPos.z)));
           diffuseColor*=mix(texture2D(map,vec2(.05,.93)),paint,sideMask);
         `)
       };
       m.envMap=environment;m.combine=T.MixOperation;m.reflectivity=.07
     }

     if((id?[11,14,16]:[34]).includes(i)){
       m.map=null;
       m.color.setHex(0x142334);m.envMap=environment;m.combine=T.MixOperation;m.reflectivity=.11
     }
     if((id?[1]:[30,44,36,29,35]).includes(i))m.color.setHex(0x141519);
     if(!id&&[25,48].includes(i))m.color.setHex(0x515a66);
     if(!id&&i===34){m.transparent=true;m.opacity=.68;m.depthWrite=false}
     if(!id&&i===47)m.emissive.setHex(0xc8e4ff);
     if(id&&i===0)m.color.setHex(0x272c35);
     return m
   });
   const tail=new T.MeshPhongMaterial({color:0xb50c16,emissive:0x72040c,side:T.DoubleSide,shininess:80});
   for(const [part,i,xyz,n,f,uv] of chunks){
     const g=new T.BufferGeometry();
     g.setAttribute("position",new T.BufferAttribute(Float32Array.from(unpack(xyz,Int16Array),k=>k*.0001),3));
     g.setAttribute("normal",new T.BufferAttribute(unpack(n,Int8Array),3,true));
     if(uv)g.setAttribute("uv",new T.BufferAttribute(unpack(uv,Float32Array),2));
     g.setIndex(new T.BufferAttribute(unpack(f,Uint16Array),1));
     if(i===(id?10:31))g.setAttribute("uv",new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
     if(i===(id?14:34)){
       const pos=g.attributes.position,indices=g.index.array,keep=[],rear=[];
       for(let j=0;j<indices.length;j+=3){
         const a=indices[j],b=indices[j+1],c=indices[j+2];
         const z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
         (z>(id?1.8:2.18)?rear:keep).push(a,b,c)
       }
       if(rear.length){
         const panel=g.clone();panel.setIndex(rear);g.setIndex(keep);
         const lamp=new T.Mesh(panel,tail);lamp.name="tail";body.add(lamp)
       }
     }
     const parent=part?hubs[part-1]:body;
     if(part){const v=parent.position;g.translate(-v.x,-v.y,-v.z)}
     const mesh=new T.Mesh(g,mats[i]);mesh.castShadow=mesh.receiveShadow=true;mesh.name=String(i);parent.add(mesh)
   }
   const shadow=new T.Mesh(new T.PlaneGeometry(3.85,6.9),new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false}));
   shadow.rotation.x=-Math.PI/2;shadow.position.y=.028;root.add(shadow);
   return root
 }
 return function build(second,unit){
   const id=Number(second);
   const root=(cache[id]??=prepare(id)).clone(),body=root.children[0];
   root.userData.vehicle=true;root.name=policeData[id].credit.title;
   const hubs=root.children.slice(1,5),rear=hubs.slice(2).map(h=>h.position);
   const [red,blue]=addLights(body,id);
   const tail=body.getObjectByName("tail");
   if(tail)tail.material=tail.material.clone();
   return {root,rear,particles:0,nextWheel:0,halos:[],animate(b,t){
     if(tail)tail.material.emissiveIntensity=b.motion.braking?3.5:.85;
     body.rotation.set(b.motion.pitch,0,b.motion.roll);
     body.position.y=b.motion.lift;
     const phase=(t*2.64+unit*.145)%1;
     red.color.setHex(phase<.18||phase>.25&&phase<.46?0xff1944:0x65051b);
     blue.color.setHex(phase>.5&&phase<.69||phase>.75?0x239aff:0x0c2466);
     hubs.forEach((h,i)=>h.rotation.set(-b.motion.travel[i]/h.position.y,i<2?-b.motion.steering:0,0,"YXZ"))
   }}
 }
}
