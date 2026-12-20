"use strict";
// Mesh data is stored in local space relative to the body or wheel pivot.
function decodeBytes(encoded){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(encoded);
  const raw=atob(encoded),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes;
}
function decodePositions(encoded){
  const source=new Int16Array(decodeBytes(encoded).buffer),xyz=new Float32Array(source.length);
  for(let i=0;i<source.length;i++)xyz[i]=source[i]*.0001;
  return xyz;
}
function loadItalia(T,reflection){
  function unpack(encoded,type){
    const bytes=decodeBytes(encoded);
    return new type(bytes.buffer);
  }
  const parts=italiaData.map(([name,pivot,vertices,normals,indices])=>{
    const geo=new T.BufferGeometry();
    const xyz=decodePositions(vertices);
    geo.setAttribute("position",new T.BufferAttribute(xyz,3));
    geo.setAttribute("normal",new T.BufferAttribute(unpack(normals,Int8Array),3,true));
    geo.setIndex(new T.BufferAttribute(unpack(indices,Uint16Array),1));
    return {name,pivot,geo};
  });
  const surface=(color,metalness=.1,roughness=.6,extra={})=>new T.MeshStandardMaterial({
    color,metalness,roughness,envMap:reflection,envMapIntensity:1.35,...extra
  });
  const alloy=surface(0xd7dbe0,.84,.22),dark=surface(0x111318),carbon=surface(0x191b21,.38,.37);
  const mats={
    trim:surface(0x892021),chrome:surface(0xeeeeee,.94,.11),metal:alloy,
    glass:surface(0x273744,.74,.105,{transparent:true,opacity:.55,depthWrite:false}),
    plastic_gray:carbon,leds:surface(0xffffff,.35,.22),lights:alloy,
    grills:surface(0x08090a),leather:dark,interior_light:surface(0x464040),
    wheel:surface(0x52555b,.7,.42),tire:surface(0x151619,0,.88),nuts:alloy,
    brakes:surface(0xd71b08),brake:surface(0x55565a,.6,.42),
    centre:surface(0xffba00),yellow_trim:surface(0xffc400),blue:surface(0x163d85)
  };
  return function create(color,index){
    const root=new T.Group(),groups=new Map(),wheels=[];
    const paint=new T.MeshPhysicalMaterial({color,metalness:.44,roughness:.19,clearcoat:1,clearcoatRoughness:.08,envMap:reflection,envMapIntensity:1.45});
    const led=surface(0xdfeeff,.28,.13,{emissive:0xe0efff});
    const lights=surface(0xbb0814,.15,.22,{emissive:0xe0000b,emissiveIntensity:.5});
    for(const {name,pivot,geo} of parts){
      if(index && /^(steering|carpet|nuts|brake$)/.test(name))continue;
      let parent=root;
      if(pivot){
        const id=pivot.join();
        if(!groups.has(id)){
          const hub=new T.Group();hub.position.set(...pivot);hub.rotation.order="YXZ";
          root.add(hub);groups.set(id,hub);wheels.push(hub);
        }
        parent=groups.get(id);
      }
      const material=name==="leds"||name==="lights"?led:name==="body"?paint:name==="lights_red"?lights:name.startsWith("rim_")?alloy:mats[name]||dark;
      const part=new T.Mesh(geo,material);part.name=name;
      part.castShadow=name==="body"||name==="tire"||name==="glass";
      part.receiveShadow=true;parent.add(part);
    }
    const steeringParts=root.children.filter(m=>m.name.startsWith("steering_")&&m.name!=="steering_column");
    return {root,paint,lights,led,wheels,steeringParts,glazed:root.getObjectByName("glass")};
  };
}

