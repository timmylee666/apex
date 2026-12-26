"use strict";
function detailR35(T,shell,pivots,p){
 const batches=new Map();
 function add(parent,mat,g,x,y,z,rx=0,ry=0,rz=0){
   g.rotateZ(rz);g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z);
   if(!batches.has(parent))batches.set(parent,new Map());
   const set=batches.get(parent);
   if(!set.has(mat))set.set(mat,[]);
   set.get(mat).push(g);
 }
 const box=(parent,m,x,y,z,w,h,l,...rot)=>add(parent,m,new T.BoxGeometry(w,h,l),x,y,z,...rot);
 const ring=(parent,m,x,y,z,r,t,ry=0)=>add(parent,m,new T.TorusGeometry(r,t,8,56),x,y,z,0,ry);
 const disc=(parent,m,x,y,z,r,h)=>add(parent,m,new T.CylinderGeometry(r,r,h,52),x,y,z,0,0,Math.PI/2);
 const {black,carbon,chrome,silver,paint,led,brake,red,metal,rim}=p;
 p.glass.transparent=false;p.glass.depthWrite=true;p.glass.side=T.DoubleSide;p.glass.opacity=1;
 rim.color.setHex(0x232831);
 for(const {pivot,rotor} of pivots){
   const d=Math.sign(pivot.position.x);
   const profile=[[.278,-.138],[.33,-.143],[.361,-.131],[.374,-.105],[.374,.105],[.361,.131],[.33,.143],[.278,.138],[.278,-.138]];
   add(rotor,p.tire,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),64),0,0,0,0,0,Math.PI/2);
   for(const q of [-.075,-.023,.023,.075])ring(rotor,black,q,0,0,.373,.003,Math.PI/2);
   disc(rotor,black,0,0,0,.291,.13);
   disc(rotor,metal,.069*d,0,0,.236,.018);
   disc(rotor,rim,.116*d,0,0,.081,.054);
   ring(rotor,rim,.139*d,0,0,.282,.018,Math.PI/2);
   ring(rotor,metal,.155*d,0,0,.292,.003,Math.PI/2);
   box(pivot,brake,.093*d,0,.191,.041,.216,.083);
   for(let i=0;i<6;i++){
     const a=i*Math.PI/3;
     box(rotor,rim,.129*d,.166*Math.cos(a),.166*Math.sin(a),.039,.236,.057,a);
   }
   for(let i=0;i<5;i++)disc(rotor,silver,.145*d,.049*Math.cos(i*1.257),.049*Math.sin(i*1.257),.008,.009);
 }
 box(shell,carbon,0,1.325,2.16,2.02,.042,.262,-.1);
 box(shell,rim,0,1.352,2.285,2.02,.025,.022);
 for(const d of [-1,1]){
   box(shell,paint,d,1.304,2.154,.021,.174,.335,-.12);
   box(shell,carbon,.37*d,1.065,2.075,.085,.04,.265);
   for(const q of [-1,1])box(shell,metal,.37*d,1.205,2.11+q*.068,.026,.296,.046,.32+q*.16);
   for(const [x,z,r] of [[.687,2.122,.096],[.48,2.212,.072]]){
     const a=.41*d,y=x>.6?.899:.879;
     const face=(m,radius,depth)=>add(shell,m,new T.CylinderGeometry(radius,radius,.014,48),d*x+Math.sin(a)*depth,y,z+Math.cos(a)*depth,Math.PI/2,a);
     face(black,r+.014,0);face(red,r,.011);face(black,r*.69,.02);
     ring(shell,carbon,d*x,y,z,r+.011,.009,a);
     for(let i=0;i<12;i++){
       const t=i*Math.PI/6;
       box(shell,black,d*x+Math.sin(a)*.02+.86*r*Math.cos(t)*Math.cos(a),y+.86*r*Math.sin(t),z+Math.cos(a)*.02-.86*r*Math.cos(t)*Math.sin(a),.33*r,.004,.006,0,a,t)
     }
   }
   for(const x of [.568,.704]){
     add(shell,chrome,new T.CylinderGeometry(.061,.061,.163,40,1,true),d*x,.373,2.216,Math.PI/2);
     add(shell,black,new T.CylinderGeometry(.059,.059,.15,40),d*x,.373,2.209,Math.PI/2);
     ring(shell,silver,d*x,.373,2.297,.058,.004);
   }
   for(const z of [-1.4035,1.369]){
     const geo=new T.PlaneGeometry(1,1,44,5),a=geo.attributes.position;
     for(let i=0;i<a.count;i++){
       const t=(a.getX(i)+.5)*3.9-.38,v=a.getY(i)+.5,r=.39+.134*v;
       a.setXYZ(i,d*(1.012-.105*v*v),.375+r*Math.sin(t),z+r*Math.cos(t));
     }
     geo.computeVertexNormals();add(shell,paint,geo,0,0,0);
     for(let i=0;i<9;i++){
       const t=i*.425-.13;
       add(shell,black,new T.SphereGeometry(.009,8,5),.977*d,.375+.467*Math.sin(t),z+.467*Math.cos(t));
     }
   }
   box(shell,carbon,.935*d,.172,-.012,.108,.055,1.94);
   for(const [x,y,z] of [[.641,.731,-2.056],[.738,.76,-1.972]])
     add(shell,led,new T.SphereGeometry(.035,16,10),d*x,y,z);
 }
 const cv=document.createElement("canvas");cv.width=512;cv.height=206;
 const ctx=cv.getContext("2d");ctx.fillStyle="#d6dcd9";ctx.fillRect(0,0,512,206);
 ctx.fillStyle="#18343a";ctx.textAlign="center";ctx.font="bold 38px Arial";ctx.fillText("RIDGELINE    330",256,52);
 ctx.font="bold 114px Arial";ctx.fillText("GT-R  35",256,170);
 const plate=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv)});
 box(shell,black,0,.59,2.342,.456,.194,.025);
 add(shell,plate,new T.PlaneGeometry(.437,.175),0,.59,2.356);
 // Merge by parent and finish so details share draw calls.
 for(const [parent,set] of batches)for(const [mat,parts] of set){
   const g=new T.BufferGeometry(),xyz=[],nor=[],uv=[],tri=[];
   for(const part of parts){
     const base=xyz.length/3;
     for(const i of part.index.array)tri.push(base+i);
     xyz.push(...part.attributes.position.array);nor.push(...part.attributes.normal.array);uv.push(...part.attributes.uv.array);
   }
   for(const [name,a,l] of [["position",xyz,3],["normal",nor,3],["uv",uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,l));
   if(mat===paint)g.setAttribute("color",new T.BufferAttribute(new Uint8Array(xyz.length).fill(255),3,true));
   g.setIndex(tri);parent.add(new T.Mesh(g,mat));
 }
}