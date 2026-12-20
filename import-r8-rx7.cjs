const fs=require("fs"),T=require("./three.min.js"),load=require("./read-car.cjs");
const V=T.Vector3;
const pack=(Type,data)=>Buffer.from(new Type(data).buffer).toString("base64");
function convert(uid,audi){
  const {doc,parts}=load(process.argv[2]||"car-sources",uid+".glb");
  if(!doc.asset.extras.license.startsWith("CC-BY-4.0"))throw Error("Check licence");
  const palette=(audi?
    "black tire brake metal metal silver rim dark paint black glass carbon dark led lens chrome silver carbon metal carbon black dark metal dark dark black red red lens red":
    "black led paint dark carbon amber carbon lens silver led chrome silver lens glass dark amber white paint silver silver silver brake brake brake metal metal metal rim rim rim black glass chrome black lens chrome dark amber dark black black paint carbon black metal dark chrome chrome paint silver dark glass black red red lens red red red tire tire tire").split(" ");
  // Recover the tilted RX-7's local frame from its three tyre meshes.
  const centers=parts.filter(p=>audi?p.id===1:p.id>=59).map(p=>p.box.getCenter(new V()));
  const x=audi?new V(-1,0,0):centers[0].clone().sub(centers[2]).normalize();
  const z=audi?new V(0,0,-1):centers[1].clone().sub(centers[0].clone().lerp(centers[2],.5)).normalize();
  const y=z.clone().cross(x).normalize();
  z.crossVectors(x,y);
  const rotation=new T.Matrix4().makeBasis(x,y,z).transpose();
  for(const p of parts)p.geo.applyMatrix4(rotation);
  let bounds=new T.Box3();
  for(const p of parts)bounds.union(p.geo.boundingBox);
  const scale=(audi?4.43:4.36)/bounds.getSize(new V()).z;
  const origin=bounds.getCenter(new V());origin.y=bounds.min.y;
  const hubs=[[],[],[],[]],groups=new Map();
  const wheel=v=>(v.z<0?0:2)+(v.x>0?1:0);
  for(const p of parts){
    p.geo.translate(-origin.x,-origin.y,-origin.z).scale(scale,scale,scale);
    if(palette[p.id]!=="tire")continue;
    const pos=p.geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const v=new V().fromBufferAttribute(pos,i);
      hubs[wheel(v)].push(v);
    }
  }
  const pivots=hubs.map(points=>new T.Box3().setFromPoints(points).getCenter(new V()));
  // The Mazda's front wheels are posed. Fit the axle using horizontal covariance.
  const angles=hubs.map((points,i)=>{
    if(audi||i>=2)return 0;
    let xx=0,xz=0,zz=0;
    for(const point of points){
      const {x,z}=point.sub(pivots[i]);xx+=x*x;xz+=x*z;zz+=z*z;
    }
    return .5*Math.atan2(-2*xz,zz-xx);
  });
  console.log(doc.asset.extras.title,pivots,angles);
  const up=new V(0,1,0);
  for(const {geo,id} of parts){
    const mat=palette[id],center=geo.boundingBox.getCenter(new V());
    if(!mat)throw Error(id);
    const mobile=audi?id>=1&&id<=6&&Math.abs(center.x)>.58&&center.y<.57:
      (id>=18&&id<=29)||id>=59;
    const P=geo.attributes.position,N=geo.attributes.normal,indices=geo.index.array;
    const ids=new Map(),v=new V(),n=new V();
    for(let j=0;j<indices.length;j+=3){
      const w=mobile?wheel(v.fromBufferAttribute(P,indices[j])):-1;
      const group=mobile?w+(mat==="brake"?1:5):0;
      const key=group+"-"+mat;
      if(!groups.has(key))groups.set(key,{group,mat,pos:[],norm:[],tri:[]});
      const g=groups.get(key);
      for(let k=j;k<j+3;k++){
        const a=indices[k],code=10*a+group;
        if(!ids.has(code)){
          ids.set(code,g.pos.length/3);
          v.fromBufferAttribute(P,a);n.fromBufferAttribute(N,a);
          if(mobile){
            v.sub(pivots[w]).applyAxisAngle(up,angles[w]);n.applyAxisAngle(up,angles[w]);
          }
          for(const t of v.toArray())g.pos.push(Math.round(t*10000));
          for(const t of n.toArray())g.norm.push(Math.round(t*127));
        }
        g.tri.push(ids.get(code));
      }
    }
  }
  const chunks=[...groups.values()].map(({group,mat,pos,norm,tri})=>[group,mat,pack(Int16Array,pos),pack(Int8Array,norm),pack(pos.length/3>65535?Uint32Array:Uint16Array,tri)]);
  return {credit:doc.asset.extras,hubs:pivots.map(v=>v.toArray()),chunks};
}
const cars=[convert("d9210cbde65543b2b67b708ad5d7218f",true),convert("639d1352be0a4e0e8395313aa069f3e6",false)];
fs.writeFileSync("r8-rx7-data.js","exteriorModels.push(..."+JSON.stringify(cars)+");\n");
