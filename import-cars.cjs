const fs=require("fs"),T=require("./three.min.js"),path=require('path');
// node import-cars.cjs <folder with the three UID.glb files>
const dir=process.argv[2];
const load=require("./read-car.cjs").bind(null,dir);
const fmt=v=>v.toArray().map(x=>+x.toFixed(3)).join(' ');
const models=[];
for(const key of ['784e4656aca649cca55d6b18740a19b2','dbc39a3eb046493fbaedba80b06ba30d','e791b5aee5c6497c83994f4e5f1db84b']){
const file=key+".glb", {total,parts,doc,b,base}=load(file);

const sv=key.startsWith('784'),rs=key.startsWith('dbc');
const scale=sv?1:rs?.02545:.889;
// Source material indices are stable for the credited GLBs only.
// Skip CAD construction lines and the Porsche's duplicate reverse faces.
const map=sv?
'dark paint carbon dark chrome dark glass metal lens dark dark gold dark dark metal green white red blue led rim tire metal metal brake brake red red amber lens':
rs?'_ _ paint brake _ metal _ _ rim _ tire _ metal metal _ _ _ _ _ dark dark black carbon black _ _ black black dark dark metal lens lens _ _ red glass _ blue lens':
'dark lens black metal silver black silver metal dark brake black carbon dark paint gold black red red black glass red dark black brake black dark dark chrome white led silver metal metal carbon metal metal metal tire rim silver metal carbon metal metal metal dark metal metal metal metal dark black';
const names=map.split(' '),groups=new Map(),hubs=[];
function wheel(x,z){return (z<0?1:3)+(x>0?1:0)}
function bodyPoint(p){
 if(rs)p.sub(new T.Vector3(105.932,0,-114.54));
 if(sv||rs){p.x*=-1;p.z*=-1}
 p.multiplyScalar(scale);return p;
}
for(let i=1;i<=4;i++){
 const side=i%2?-1:1,front=i<=2;
 hubs.push(sv?[side*(front?.831:.851),front?.323:.356,front?(side<0?-1.211:-1.231):1.45]:
 rs?[side*(front?.772:.801),.341,front?-1.216:1.236]:
 [side*(front?.825:.797),front?.324:.332,front?-1.208:1.471])
}
for(const {geo,id,box,name} of parts){
 let mat=names[id];if(!mat||mat==='_')continue;
 const center=bodyPoint(box.getCenter(new T.Vector3()));
 let mobile=sv?id>=20&&id<=25:rs?[3,5,8,10,12,13,19,20].includes(id):
 Math.abs(center.x)>.59&&center.y<.51&&Math.abs(center.z)>.96&&[23,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49].includes(id);
 if(!sv&&!rs&&id===29&&center.z>0)mat='red';
 if(!sv&&!rs&&id===23&&!mobile)mat='dark';
 if(sv&&id===22&&center.z>0)mat='metal';
 const {position:P,normal:N}=geo.attributes,idx=geo.index.array;
 const v=new T.Vector3(),n=new T.Vector3(),ids=new Map();
 const pivot=hubs.map(a=>new T.Vector3(...a)),axis=new T.Vector3(0,1,0);
 for(let j=0;j<idx.length;j+=3){
   if(mobile)bodyPoint(v.fromBufferAttribute(P,idx[j]));
   const q=mobile?wheel(v.x,v.z):0;
   const group=q&&mat!=='brake'?q+4:q;
   let surface=mat;
   if(rs&&id===21){
     bodyPoint(v.fromBufferAttribute(P,idx[j]));
     if(Math.abs(v.x)>.79&&v.y<.39&&Math.abs(v.z)<.82)surface='stripe';
   }
   const tag=group+'-'+surface;
   if(!groups.has(tag))groups.set(tag,{group,mat:surface,pos:[],norm:[],tri:[]});
   const g=groups.get(tag);
   for(let k=j;k<j+3;k++){
     const a=idx[k],code=a*10+q+(surface==="stripe"?5:0);
     if(!ids.has(code)){
       ids.set(code,g.pos.length/3);
       bodyPoint(v.fromBufferAttribute(P,a));n.fromBufferAttribute(N,a);
       if(sv||rs){n.x*=-1;n.z*=-1}
       if(q)v.sub(pivot[q-1]);
       if(sv&&q>0&&q<=2){v.applyAxisAngle(axis,.287);n.applyAxisAngle(axis,.287)}
       g.pos.push(Math.round(v.x*10000),Math.round(v.y*10000),Math.round(v.z*10000));
       g.norm.push(Math.round(n.x*127),Math.round(n.y*127),Math.round(n.z*127));
     }
     g.tri.push(ids.get(code))
   }
 }
}
const pack=(type,arr)=>Buffer.from(new type(arr).buffer).toString('base64');
const chunks=Array.from(groups.values(),({group,mat,pos,norm,tri})=>[group,mat,pack(Int16Array,pos),pack(Int8Array,norm),pack(pos.length/3>65535?Uint32Array:Uint16Array,tri)]);
console.log(doc.asset.extras.title,groups.size,chunks.reduce((a,c)=>a+c.join('').length,0));
models.push({credit:doc.asset.extras,hubs,chunks})
}
fs.writeFileSync('exteriors-data.js','const exteriorModels='+JSON.stringify(models)+';\n');



