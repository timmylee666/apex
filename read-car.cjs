const fs=require("fs"),T=require("./three.min.js"),path=require('path');
module.exports=function load(dir,file){
const b=fs.readFileSync(path.join(dir,file)),n=b.readUInt32LE(12),doc=JSON.parse(b.subarray(20,20+n)),base=28+n;
function read(i){
 const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],typ={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType],k={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
 if(v.byteStride&&v.byteStride!=k*typ.BYTES_PER_ELEMENT)throw Error('stride');
 return new T.BufferAttribute(new typ(b.buffer,base+b.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),k*a.count),k)
}
const parts=[],total=new T.Box3();
function visit(i,parent,name){
 const o=doc.nodes[i],m=o.matrix?new T.Matrix4().fromArray(o.matrix):new T.Matrix4().compose(new T.Vector3(...(o.translation||[])),new T.Quaternion(...(o.rotation||[])),new T.Vector3(...(o.scale||[1,1,1])));
 m.premultiply(parent);
 if(o.mesh!=null)for(const p of doc.meshes[o.mesh].primitives){
 const geo=new T.BufferGeometry();
 for(const [key,attr] of [['position','POSITION'],['normal','NORMAL'],['uv','TEXCOORD_0']])if(p.attributes[attr]!=null)geo.setAttribute(key,read(p.attributes[attr]).clone());
 if(p.indices!=null)geo.setIndex(read(p.indices));
 geo.applyMatrix4(m);geo.computeBoundingBox();total.union(geo.boundingBox);
 if(p.mode!=null&&p.mode!==4)continue;
 parts.push({geo,id:p.material,mat:doc.materials[p.material],name:name+'/'+o.name,box:geo.boundingBox})
 }
 for(let j of o.children||[])visit(j,m,o.name)
}
for(let i of doc.scenes[doc.scene||0].nodes)visit(i,new T.Matrix4(),'')
return {total,parts,doc,b,base}
}
