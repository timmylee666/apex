const fs=require("node:fs"),vm=require("node:vm"),THREE=require("./three.min.js");
const {fleet}=require("./sim");
const art={decal:()=>new THREE.MeshBasicMaterial({map:new THREE.Texture()})};
const context=vm.createContext({fleet,Int8Array,document:{createElement:()=>({getContext:()=>({fillRect(){},lineTo(){},stroke(){},beginPath(){}})})},clamp:(x,l,h)=>Math.min(h,Math.max(l,x)),atob});
for(const name of ["italia-data","italia","sports"])vm.runInContext(fs.readFileSync(name+".js","utf8"),context);
const data=[];
for(const [id,f] of fleet.entries()){
 const car=id?context.sportsCar(THREE,id,null,art,false):context.loadItalia(THREE,null)(f.paint,0);
 car.root.updateMatrixWorld(true);
 let n=0,parts=[],faces=[];
 car.root.traverse(m=>{
   if(!m.isMesh||m.material.map||m.material.transparent)return;
   const g=m.geometry.clone().applyMatrix4(m.matrixWorld);
   parts.push(g.attributes);
   for(let j=0;j<g.index.count;j++)faces.push(n+g.index.array[j]);
   n+=g.attributes.position.count;
 });
 const tri=Uint32Array.from(faces),arr=()=>new Float32Array(n);
 const [x,y,z,nx,ny,nz,u,v,w,a,b,wa,wb]=Array.from({length:13},arr);
 let k=0;
 for(const {position:p,normal:q} of parts)for(let j=0;j<p.count;j++,k++){
  x[k]=p.getX(j);y[k]=p.getY(j)-.65;z[k]=p.getZ(j);
  nx[k]=q.getX(j);ny[k]=q.getY(j);nz[k]=q.getZ(j);
 }
 // Orthographic visibility integral sampled over a Fibonacci sphere.
 const size=768,S=size/6,depth=new Float32Array(size*size),samples=96;
 for(let ray=0;ray<samples;ray++){
  const h=2*(ray+.5)/samples-1,r=Math.sqrt(1-h*h),c=Math.cos(ray*2.39996323),s=Math.sin(ray*2.39996323);
  depth.fill(-10);
  for(let i=0;i<n;i++){
   const t=x[i]*c+z[i]*s;
   u[i]=(z[i]*c-x[i]*s)*S+size/2;
   v[i]=(y[i]*r-t*h)*S+size/2;
   w[i]=t*r+y[i]*h;
  }
  for(let j=0;j<tri.length;j+=3){
   const A=tri[j],B=tri[j+1],C=tri[j+2],X=u[A],Y=v[A],dx=u[B]-X,dy=v[B]-Y,ex=u[C]-X,ey=v[C]-Y;
   const det=dx*ey-dy*ex;
   if(Math.abs(det)<1e-6)continue;
   const left=Math.ceil(Math.min(X,u[B],u[C])),right=Math.max(X,u[B],u[C]),bottom=Math.max(Y,v[B],v[C]);
   for(let py=Math.ceil(Math.min(Y,v[B],v[C]));py<=bottom;py++)for(let px=left;px<=right;px++){
    const l=((px-X)*ey-(py-Y)*ex)/det,m=((py-Y)*dx-(px-X)*dy)/det;
    if(l<0||m<0||l+m>1)continue;
    const t=w[A]+(w[B]-w[A])*l+(w[C]-w[A])*m,idx=py*size+px;
    if(t>depth[idx])depth[idx]=t;
   }
  }
  for(let i=0;i<n;i++){
   const dot=(nx[i]*c+nz[i]*s)*r+ny[i]*h;
   const gap=depth[Math.round(v[i])*size+Math.round(u[i])]-w[i];
   const vis=gap*Math.abs(dot)<.006?1:0;
   if(dot>0){a[i]+=dot*vis;wa[i]+=dot}else{b[i]-=dot*vis;wb[i]-=dot}
  }
 }
 let ao=a.map((t,i)=>Math.max(t/(wa[i]||1),b[i]/(wb[i]||1)));
 for(let pass=0;pass<2;pass++){
  const sums=arr(),counts=arr();
  for(let i=0;i<tri.length;i+=3){
   const total=ao[tri[i]]+ao[tri[i+1]]+ao[tri[i+2]];
   for(let j=i;j<i+3;j++){sums[tri[j]]+=total;counts[tri[j]]+=3}
  }
  ao=ao.map((t,i)=>counts[i]?t*.35+.65*sums[i]/counts[i]:t);
 }
 data.push(Buffer.from(ao.map(v=>Math.round(255*(.24+.76*v)))).toString('base64'));
 console.log(f.name,n);
}
fs.writeFileSync("occlusion-data.js","const vehicleShading="+JSON.stringify(data)+";\n");

