"use strict";
// Shanghai night circuit, OSM street grid with stylized landmarks.
function shanghai(T,group,point,mirror,art,plate){
  const V=T.Vector3,pi=Math.PI,unit=new T.BoxGeometry(),pole=new T.Object3D();
  const batches=new Map(),materials=new Map(),clock={value:0};
  function lit(hex,intensity=1){
    const key=hex+"-"+intensity;
    if(!materials.has(key))materials.set(key,new T.MeshBasicMaterial({color:new T.Color(hex).multiplyScalar(intensity)}));
    return materials.get(key);
  }
  const ice=lit(0x99d8ff,1.45);
  const blue=lit(0x618bca,1.1),steel=new T.MeshStandardMaterial({color:0x607080,roughness:.46,metalness:.29}),quay=lit(0xffbc73,1.65);
  function add(g,m,x=0,y=0,z=0){
    const obj=new T.Mesh(g,m);obj.position.set(x,y,z);group.add(obj);return obj;
  }
  function box(m,x,y,z,w,h,l){
    pole.position.set(x,y,z);pole.scale.set(w,h,l);pole.quaternion.identity();stamp(m);
  }
  function stamp(m){
    if(!batches.has(m))batches.set(m,[]);
    pole.updateMatrix();batches.get(m).push(pole.matrix.clone());
  }
  const up=new V(0,1,0);
  function bar(m,a,b,width){
    const v=new V().subVectors(b,a);
    pole.position.lerpVectors(a,b,.5);pole.scale.set(width,v.length(),width);
    pole.quaternion.setFromUnitVectors(up,v.normalize());stamp(m);
  }
  // Rectified photographs, indexed in ART.md. Reuse the decoded images across meshes.
  const loader=new T.TextureLoader();
  const surfaces=shanghaiAssets.walls.map((url,i)=>{
    const map=loader.load(url,invalidateFrame);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=i===2?T.ClampToEdgeWrapping:T.MirroredRepeatWrapping;
    map.wrapT=T.MirroredRepeatWrapping;
    map.anisotropy=8;
    const color=new T.Color().setScalar([.73,.62,.86,.64,.59,1.17,.69,.29,.75][i]);
    return new T.MeshBasicMaterial({map,color,side:T.DoubleSide});
  });
  const mid=surfaces[3],shop=surfaces[7];
  // Baked meshes use local metres, material slot and baked directional shading.
  const decode=(str,Type)=>new Type(decodeBytes(str).buffer);
  function skylineMesh(id,name,x,z,width,height,angle){
    const [verts,indices]=landmarkData[id],src=decode(verts,Int16Array);
    const geometry=new T.BufferGeometry(),pos=[],paint=[],coords=[];
    for(let i=0;i<src.length;i+=4){
      const X=src[i]/240,Y=src[i+1]/240,Z=src[i+2]/240;
      pos.push(X,Y,Z);
      const type=Math.floor(src[i+3]/1000);
      paint.push(type,(src[i+3]%1000)/100,0);
      coords.push((X+.81*Z)/11,Y/24);
    }
    geometry.setIndex(new T.BufferAttribute(decode(indices,Uint16Array),1));
    for(const [key,arr,n] of [["position",pos,3],["color",paint,3],["uv",coords,2]])
      geometry.setAttribute(key,new T.Float32BufferAttribute(arr,n));
    const m=surfaces[id===2?5:3].clone();m.vertexColors=true;
    m.customProgramCacheKey=()=>"landmark-"+id;
    m.onBeforeCompile=s=>{
      s.vertexShader="varying vec3 localP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n localP=position;");
      s.fragmentShader="varying vec3 localP;\n"+s.fragmentShader.replace("#include <opaque_fragment>",`
        float h=localP.y,kind=vColor.r;
        float scaleLight=vColor.g;
        vec3 windows=texture2D(map,vMapUv).rgb;
        vec3 c;
        if(${id}==0){
          float center=h<51.?29.8:h<82.?70.8:89.;
          float ring=abs(fract((h-center)*.63+.5)-.5);
          float led=1.-smoothstep(.025,.067+min(.24,fwidth(h)*.28),ring);
          float bulb=1.-smoothstep(6.9,8.4,abs(h-center));
          c=mix(vec3(.082,.095,.14),vec3(.42,.032,.095),bulb);
          c+=vec3(1.25,.055,.24)*(bulb*led+.055);
          if(kind>.5)c=vec3(.29,.008,.054)+windows*vec3(.86,.25,.43)+led*vec3(2.4,.19,.53);
          if(kind>1.5)c=windows*vec3(1.4,.6,.91)+vec3(.028,.012,.043);
          if(h>94.)c+=vec3(.95,.15,.26);
        }else if(${id}==1){
          c=vec3(.046,.072,.12);
          if(kind>.5)c=h>96.?vec3(.51,1.01,1.62):vec3(.068,.134,.24);
          if(kind>1.5)c=vec3(.013,.033,.066)+windows*vec3(.47,.83,1.38);
        }else{
          c=vec3(.23,.17,.13);
          if(kind>.5)c=vec3(1.52,.81,.28);
          if(kind>1.5)c=vec3(.024,.035,.051)+windows*vec3(1.79,1.39,1.04);
        }
        outgoingLight=c*scaleLight*(.63+.46*smoothstep(0.,100.,h));
        #include <opaque_fragment>`);
    };
    const obj=add(geometry,m,x,0,z);
    obj.name=name;obj.scale.set(width,height,width);obj.rotation.y=angle;
  }
  skylineMesh(0,"东方明珠 · Polyfork",-183,-264,1.31,1.04,0);
  skylineMesh(1,"上海环球金融中心 · Polyfork",116,-25,1.19,.99,.21);
  skylineMesh(2,"金茂大厦 · 重建",54,-56,1.12,.92,Math.PI/8);
  // Microsoft Shanghai Tower
  const raw=decode(shanghaiAssets.vertices,Int16Array);
  const skin=new T.BufferGeometry(),xyz=[],uv=[],tints=[];
  for(let i=0;i<raw.length;i+=4){
    const y=raw[i+1]/480,t=y/66.71551;
    xyz.push(raw[i]/5000,y,raw[i+2]/5000);
    uv.push(raw[i+3]/16000*6,t*3.6);
    const crown=clamp((t-.933)*28,0,1);
    tints.push(.7+.34*crown,.85+.48*crown,1.03+.72*crown);
  }
  skin.setIndex(new T.BufferAttribute(decode(shanghaiAssets.indices,Uint16Array),1));
  skin.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  skin.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  skin.setAttribute("color",new T.Float32BufferAttribute(tints,3));
  skin.computeVertexNormals();
  const tower=mid.clone();tower.vertexColors=true;
  tower.onBeforeCompile=s=>{
    s.vertexShader="varying vec3 shellNormal,shellView;\n"+s.vertexShader.replace("#include <project_vertex>",
      "#include <project_vertex>\n shellNormal=normalMatrix*normal; shellView=-mvPosition.xyz;");
    s.fragmentShader="varying vec3 shellNormal,shellView;\n"+s.fragmentShader.replace("#include <opaque_fragment>",`
      float rim=1.-abs(dot(normalize(shellNormal),normalize(shellView)));
      float line=abs(fract(vMapUv.y*2.5+.035)-.5);
      float led=1.-smoothstep(.006,.013+fwidth(line),line);
      outgoingLight=outgoingLight*vec3(.62,.88,1.1)+vec3(.023,.089,.17)*rim*rim+led*vec3(.085,.19,.27);
      #include <opaque_fragment>`);
  };
  const landmark=add(skin,tower,48,0,17);
  landmark.name="上海中心大厦 / Microsoft";
  landmark.scale.set(2.75,154/66.71551,2.75);
  // Fictional crossings connect the two real riverbanks.
  const graphite=new T.MeshStandardMaterial({color:0x242c3a,roughness:.53}),silver=lit(0x758eb0);
  for(const start of [0,2420])for(const side of [-1,1]){
    const arch=i=>new V(...point(start+i*4,side*10.8,22*Math.sin(pi*i/36)));
    for(let i=0;i<36;i++){
      const a=arch(i),b=arch(i+1);
      const lift=(v,h)=>v.clone().addScaledVector(up,h);
      bar(graphite,a,b,1.05);
      if(i%2===0){
        bar(silver,lift(a,-.47),lift(a,1.08),.14);
        box(steel,a.x,a.y+.11,a.z,1.41,1.51,1.41);
      }
      bar(steel,lift(a,.48),lift(b,.48),1.27);
      bar(ice,lift(a,1.19),lift(b,1.19),.128);
      bar(silver,lift(a,-.52),lift(b,-.52),.11);
      if(i%2===0&&i>0){
        const foot=new V(...point(start+i*4,side*10.8,0));
        bar(blue,a,foot,.115);
        bar(steel,a,arch(i+2).setY(0),.105);
        bar(steel,foot,arch(i+2),.105);
        box(silver,a.x,a.y-.72,a.z,.5,.7,.5);
      }
      if(i>=6&&i<=30&&i%4===2){
        const opposite=new V(...point(start+i*4,-side*10.8,a.y));
        if(side===1)bar(steel,a,opposite,.57);
        if(i<30){
          const end=new V(...point(start+(i+4)*4,-side*10.8,arch(i+4).y));
          bar(graphite,a,end,.18);
        }
        bar(silver,lift(a,-2.5),a.clone().lerp(opposite,.16),.16);
      }
    }
  }
  // Broken deck faces, exposed girders and luminous take-off chevrons.
  const amber=lit(0xff650b,3),cyan=lit(0x23edff,2.8),warning=lit(0xff2305,3);
  const rampPoint=(s,x,h)=>new V(...point(s,x,h));
  // Two hinged spans fold into the river before the first vehicle arrives.
  // Their transforms are updated explicitly inside the static route group.
  const spans=[],deck=new T.BoxGeometry(19.8,.52,10.05),stripe=new T.BoxGeometry(.13,.03,10);
  for(const s of [bridge.lip,bridge.end]){
    const light=s===bridge.lip?amber:cyan;
    const direction=s===bridge.lip?1:-1;
    const hinge=new T.Group();
    hinge.position.copy(rampPoint(s,0,0));
    hinge.rotation.order="YXZ";hinge.rotation.y=-track.get(s).h;
    const panel=new T.Mesh(deck,graphite);
    panel.position.set(0,-.28,-5*direction);hinge.add(panel);
    for(const d of [-1,1]){
      const edge=new T.Mesh(stripe,light);
      edge.position.set(d*6.1,.02,-5*direction);hinge.add(edge);
    }
    group.add(hinge);spans.push({hinge,direction});
    bar(graphite,rampPoint(s,-10,-.48),rampPoint(s,10,-.48),.94);
    bar(light,rampPoint(s,-9,.04),rampPoint(s,9,.04),.09);
    for(let j=-9;j<=9;j++){
      const foot=rampPoint(s,j,-.42);
      const tip=foot.clone().addScaledVector(rampPoint(s+(s===bridge.lip?1:-1),j,0).sub(rampPoint(s,j,0)).setY(0),.35+noise(j+31)*1.7);
      tip.y-=noise(j+13)*.83;
      bar(steel,foot,tip,.17);
    }
    for(const d of [-1,1]){
      bar(steel,rampPoint(s,d*8.6,0),rampPoint(s,d*8.6,2.6),.28);
      bar(warning,rampPoint(s,d*8.6,2.6),rampPoint(s,d*8.6,3.15),.32);
    }
  }
  for(const d of [-1,1]){
    for(let s=bridge.ramp;s<bridge.flat;s+=2){
      if(bridgeGap(s))continue;
      bar(graphite,rampPoint(s,d*9.7,-.45),rampPoint(s+2,d*9.7,-.45),.85);
      bar(s<bridge.lip?amber:cyan,rampPoint(s,d*6.1,.054),rampPoint(s+2,d*6.1,.054),.095);
    }
    for(let s=bridge.ramp;s<bridge.lip;s+=5){
      for(const x of [-3,3]){
        bar(amber,rampPoint(s,x+d*1.95,.031),rampPoint(s+2,x,.031),.18);
      }
    }
  }
  // Quay lights follow the mapped banks, with gaps at track crossings.
  const clear=(x,z)=>!track.nearRoad(x,z,6,225);
  for(const bank of shanghaiMap.water)for(let i=1;i<bank.length;i++){
    const [x,z]=bank[i-1],[a,b]=bank[i];
    if(Math.abs(x)>800||Math.abs(z)>700||Math.hypot(x-a,z-b)>95||!clear(x,z)||!clear(a,b))continue;
    bar(quay,new V(x,.78,z),new V(a,.78,b),.19);
    box(steel,a,.37,b,.38,.9,.38);
  }
  const trees=[];
  for(const park of shanghaiMap.parks)for(let i=1;i<park.length;i++){
    const [x,z]=park[i-1],[a,b]=park[i];
    const n=Math.min(20,Math.floor(Math.hypot(a-x,b-z)/7));
    for(let j=0;j<n;j++){
      const X=x+(a-x)*j/n,Z=z+(b-z)*j/n;
      if(clear(X,Z))trees.push([X,0,Z,3,4+noise(i+j*17)*5]);
    }
  }
  // Use the footprint edges for the bays, recessed lobbies and cornices.
  const masonry=lit(0x987654),capstone=lit(0xeac28e),bronze=lit(0x49372a);
  const trim=lit(0x475365),lobby=lit(0xffdb9b,1.15),marker=lit(0xff361a,3);
  const roof=lit(0x161f2c);
  function along(m,x,z,dx,dz,y,w,h,depth){
    pole.position.set(x,y,z);pole.rotation.set(0,-Math.atan2(dz,dx),0);
    pole.scale.set(w,h,depth);stamp(m);
  }
  const near=new Set();
  for(let s=0;s<track.n;s+=6){
    const q=track.get(s);
    for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++)near.add((Math.floor(q.x/40)+u)+":"+(Math.floor(-q.z/40)+v));
  }
  for(const [h,p] of shanghaiMap.buildings){
    const [x,z]=p[0],classic=stoneBlock(x,z,h);
    if(h>23){
      let cx=0,cz=0;
      for(const [a,b] of p){cx+=a;cz+=b}
      cx/=p.length;cz/=p.length;
      const span=Math.min(7,...p.map(([a,b])=>Math.hypot(a-cx,b-cz)*.68));
      if(span>1&&clear(cx,cz)){
        box(roof,cx,h+.7,cz,span*1.45,1.4,span);
        box(trim,cx,h+1.43,cz,span*1.5,.11,span*1.05);
        if(h>35&&noise(x+z)>.34){
          box(trim,cx,h+3.3,cz,.14,4,.14);
          box(marker,cx,h+5.36,cz,.27,.3,.27);
        }
      }
    }
    if(h<4||!near.has(Math.floor(x/40)+":"+Math.floor(z/40)))continue;
    for(let i=0;i<p.length;i++){
      const [a,b]=p[i],[c,d]=p[(i+1)%p.length],dx=c-a,dz=d-b;
      const w=Math.hypot(dx,dz),cx=(a+c)/2,cz=(b+d)/2;
      if(w<3.5)continue;
      const band=(m,y,height,depth)=>along(m,cx,cz,dx,dz,y,w,height,depth);
      band(classic?bronze:roof,1.1,2.3,.29);
      band(classic?capstone:trim,2.35,.16,.72);
      band(classic?masonry:trim,h-.23,.34,.52);
      if(classic){
        band(capstone,h-.07,.09,.76);
        band(bronze,h-.51,.12,.32);
        band(masonry,2.65,.35,.42);
      }
      // Keep the mullions and mechanical floors in the existing material batches.
      if(!classic&&h>8&&w>5){
        const bays=Math.ceil(w/2.55);
        const signature=noise(x*3.7+z);
        for(let j=0;j<bays;j++){
          const t=j/bays;
          along(j===0?trim:roof,a+dx*t,b+dz*t,dx,dz,(h+2.4)/2,j===0?.23:.092,h-2.4,.38);
        }
        band(roof,2.69,.52,.67);
        if(signature>.56)band(lobby,2.52,.048,.72);
        if(h>16){
          for(let level=h-1.28;level>6;level-=13.5){
            band(roof,level,.69,.36);
            band(trim,level+.33,.074,.52);
            band(trim,level-.18,.056,.45);
          }
          if(signature>.72)band(lobby,h-.51,.078,.58);
        }
      }
      const n=Math.ceil(w/(classic?2.4:3.2));
      for(let k=0;k<n;k++){
        const t=(k+.5)/n,xx=a+dx*t,zz=b+dz*t;
        along(noise(xx+zz)>.32?lobby:trim,xx,zz,dx,dz,1.84,w/n*.78,.24,.34);
        along(shop,xx,zz,dx,dz,.96,w/n*.78,1.42,.35);
        if(classic&&h>5){
          const X=a+dx*k/n,Z=b+dz*k/n;
          along(masonry,X,Z,dx,dz,h*.5+1,w/n*.13,h-2.3,.59);
          along(capstone,X,Z,dx,dz,h-.72,w/n*.2,.18,.65);
        }
      }
    }
  }
  art.forest(trees,group);
  avenueTrees(T,group,point);
  for(const [m,list] of batches){
    const inst=new T.InstancedMesh(unit,m,list.length);
    list.forEach((matrix,i)=>inst.setMatrixAt(i,matrix));group.add(inst);
  }
  // Long wind waves displace the mesh at the crossing. Short capillary
  // ripples use the same phase gradients for reflected light at every scale.
  const water=new T.ShaderMaterial({
    uniforms:{clock,plate:{value:plate},reflection:{value:mirror.texture},vp:{value:mirror.mirrorVP},live:{value:false},wind:{value:1}},
    vertexShader:`uniform mat4 vp;uniform float clock,wind;
    varying vec4 projected;varying vec3 pos;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      vec2 p=world.xz;
      float zone=1.-smoothstep(13.,32.,length(p-vec2(-98.,360.)));
      float swell=.17*sin(dot(p,vec2(.45,.28))-2.28*clock)
                 +.09*sin(dot(p,vec2(-.39,.81))-2.97*clock)
                 +.046*sin(dot(p,vec2(1.35,.72))-3.87*clock);
      world.y+=zone*(.34+swell*wind);
      pos=world.xyz;
      projected=vp*world;gl_Position=projectionMatrix*viewMatrix*world;}`,
    fragmentShader:`uniform sampler2D reflection,plate;uniform float clock,wind;uniform bool live;
    varying vec4 projected;varying vec3 pos;
    void main(){
      vec2 p=pos.xz;
      vec3 k=vec3(dot(p,vec2(.45,.28)),dot(p,vec2(-.39,.81)),dot(p,vec2(1.35,.72)))-clock*vec3(2.28,2.97,3.87);
      vec3 slopes=cos(k)*vec3(.17,.09,.046);
      vec2 grad=vec2(dot(slopes,vec3(.45,-.39,1.35)),dot(slopes,vec3(.28,.81,.72)));
      vec3 eye=normalize(cameraPosition-pos);
      float detail=1.-smoothstep(.07,.55,length(fwidth(p)));
      vec2 chop=vec2(sin(dot(p,vec2(5.3,2.7))-clock*7.3+sin(k.y)),
                     cos(dot(p,vec2(-3.7,6.8))-clock*8.2+cos(k.z)));
      grad+=detail*(.052*chop+.025*sin(p.yx*17.+chop*2.-clock*11.));
      vec3 n=normalize(vec3(-grad.x*wind,1.,-grad.y*wind));
      vec3 ray=reflect(-eye,n);
      float fresnel=.045+.955*pow(1.-clamp(dot(eye,n),0.,1.),5.);
      vec2 coord=vec2(atan(ray.x,ray.z)*.78,.105+.21*abs(ray.y));
      vec3 sky=texture2D(plate,coord).rgb;
      vec3 c=mix(vec3(.004,.033,.047),sky*.62+vec3(.011,.028,.054),fresnel);
      if(live&&projected.w>0.){
        vec2 uv=projected.xy/projected.w*.5+.5;
        uv+=n.xz*vec2(.052,.24);
        vec2 spread=vec2(.001,.008+.05*abs(grad.y));
        vec3 lights=texture2D(reflection,uv).rgb*.5;
        lights+=.25*(texture2D(reflection,uv+spread).rgb+texture2D(reflection,uv-spread).rgb);
        vec2 border=min(uv,1.-uv);
        c+=lights*(.28+.65*fresnel)*smoothstep(0.,.08,min(border.x,border.y));
      }
      float crest=dot(sin(k),vec3(.52,.31,.17));
      float foam=smoothstep(.74,.98,crest*wind+.09*chop.x)*detail;
      float glint=pow(max(0.,dot(ray,normalize(vec3(-.56,.35,-.75)))),140.);
      c+=vec3(.46,.72,1.)*(glint*1.7+foam*.34);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  });
  cityBlocks(T,group,water,surfaces,plate);
  let lastOpening=-1;
  return (time,driver,rivals)=>{
    // Use distance so the gap stays open while any car is on either side.
    const approach=b=>Math.max(bridge.lip-b.s,b.s-bridge.end);
    let distance=approach(driver);
    for(const b of rivals)distance=Math.min(distance,approach(b));
    const t=clamp((145-distance)/82,0,1),opening=t*t*(3-2*t);
    if(lastOpening!==opening){
      lastOpening=opening;
      for(const {hinge,direction} of spans){
        hinge.rotation.x=-.06-direction*opening*1.54;
        hinge.updateMatrixWorld(true);
      }
    }
    clock.value=time;water.uniforms.live.value=quality>0;
    water.uniforms.wind.value=1+.28*weather.rain+.14*weather.snow;
    warning.color.setHex(0xff2305).multiplyScalar(2.4+1.6*Math.sin(time*6));
  };
}


// Extrude the local OSM footprints in batches. Roof triangulation also
// preserves the concave outlines of river banks and public gardens.
function stoneBlock(x,z,h){return h<22&&(x< -330||x<z-230&&z>0)}
function cityBlocks(T,group,water,facades,plate){
  const batches=new Map();
  function batch(material){
    if(!batches.has(material))batches.set(material,{xyz:[],uv:[],colors:[]});
    return batches.get(material);
  }
  function solid(color){return new T.MeshBasicMaterial({color,side:T.DoubleSide})}
  const variants=facades.map((base,i)=>{
    const m=base.clone();m.vertexColors=true;
    m.customProgramCacheKey=()=>"shanghai-wall-"+i;
    m.onBeforeCompile=s=>{
      s.uniforms.cityPlate={value:plate};
      s.vertexShader="varying vec3 wallPos;\n"+s.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\n wallPos=position;");
      s.fragmentShader="uniform sampler2D cityPlate; varying vec3 wallPos;\n"+s.fragmentShader.replace("#include <opaque_fragment>",(i<=2||i===8)?`
        // Stone pilasters catch narrow pools of warm light from the quay.
        float pillar=fract(vMapUv.x*8.);
        float wash=pow(abs(2.*pillar-1.),3.)*exp(-wallPos.y*.085);
        outgoingLight*=.93+wash*.42;
        outgoingLight+=vec3(.051,.026,.009)*wash;
        #include <opaque_fragment>`:`
        // Approximate the distant city in glass using the reflected view direction.
        vec3 eye=normalize(wallPos-cameraPosition);
        vec3 n=normalize(cross(dFdx(wallPos),dFdy(wallPos)));
        vec3 ray=reflect(eye,n);
        float edge=pow(1.-abs(dot(eye,n)),3.);
        vec2 panel=fract(vMapUv*32.);
        float frame=smoothstep(.015,.12,min(panel.x,1.-panel.x))*smoothstep(.07,.2,min(panel.y,1.-panel.y));
        float glint=1.-smoothstep(.08,.68,length(outgoingLight));
        vec2 coords=vec2(atan(ray.x,ray.z)*.61+.0008*wallPos.x,.29+ray.y*.94);
        coords+=.0012*(panel-.5);
        vec3 lights=texture2D(cityPlate,coords).rgb;
        float horizon=1.-smoothstep(.11,.6,abs(ray.y));
        // Alternating occupied suites, recessed glazing and sky reflections.
        vec2 bay=vMapUv*32.;
        vec2 cell=floor(vec2(bay.x*.25,bay.y));
        float occupied=fract(sin(dot(cell,vec2(23.16,67.44)))*871.35);
        float floorMask=1.-smoothstep(.025,.16,min(panel.y,1.-panel.y));
        float closeGlass=1.-smoothstep(.25,.95,length(fwidth(bay)));
        float shade=mix(.94,.67+.53*smoothstep(.19,.79,occupied),closeGlass);
        outgoingLight*=shade*(.67+.33*frame);
        vec3 skyTint=mix(vec3(.014,.026,.046),vec3(.004,.009,.019),smoothstep(.0,.65,ray.y));
        vec3 reflected=mix(skyTint,lights*vec3(.64,.78,.94),horizon);
        outgoingLight+=reflected*(.33+.89*edge)*(.27+.73*glint)*(.43+.57*frame);
        outgoingLight+=vec3(.012,.022,.036)*floorMask*closeGlass*edge;
        outgoingLight+=vec3(.09,.052,.023)*exp(-.38*wallPos.y)*frame;
        #include <opaque_fragment>`);
    };
    return m;
  });
  const roofs=solid(0x182137),park=solid(0x103935),street=solid(0x303f5a);
  const trims=[solid(0xffca77),solid(0xff7f46),solid(0x99c4de),solid(0x799ac4)];
  function cap(mat,p,h){
    const dst=batch(mat).xyz;
    const triangles=T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[]);
    for(const tri of triangles)for(const i of tri)dst.push(p[i][0],h,p[i][1]);
  }
  function wall(mat,x,z,X,Z,y,h){
    batch(mat).xyz.push(x,y,z,X,y,Z,X,h,Z,x,y,z,X,h,Z,x,h,z);
  }
  for(const [h,p] of shanghaiMap.buildings){
    const [x,z]=p[0],warm=stoneBlock(x,z,h);
    const pattern=noise(x*3.7+z);
    const style=warm?(pattern<.23?1:pattern<.59?8:0):
      pattern<.075&&h>12?4:pattern<.35?6:pattern<.68?5:3;
    const mat=variants[style],trim=trims[(warm?0:2)+(Math.floor(h)%2)];
    const v=warm?1:Math.max(.34,h/[1,1,1,31,47,34,22][style]);
    const base=warm?0:noise(z-x)*.4;
    let u=warm?0:noise(x+z);
    for(let i=0;i<p.length;i++){
      const [a,b]=p[i],[c,d]=p[(i+1)%p.length];
      const len=Math.hypot(c-a,d-b);
      const feature=!warm&&h>7&&h<22&&len>6&&len<h*1.42&&pattern>.91&&i===0;
      const face=feature?variants[2]:mat;
      const end=u+len/(warm?(style===1?32:style===8?16:13):style===6?8:14);
      const facing=Math.abs((c-a)*.84+(d-b)*.54)/Math.max(.01,len);
      const tint=(.56+.58*facing)*(.7+.63*noise(x*7-z));
      const rgb=batch(face).colors;
      for(const shade of [.56,.56,1,.56,1,1]){
        const value=shade*tint;
        rgb.push(value*(.86+.25*pattern),value,value*(1.1-.21*pattern));
      }
      wall(face,a,b,c,d,-.12,h);
      if(feature)batch(face).uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
      else batch(face).uv.push(u,base,end,base,end,v+base,u,base,end,v+base,u,v+base);
      if(h>24&&pattern>.48||warm&&h>8)wall(trim,a,b,c,d,h,h+.095);
      u=end;
    }
    cap(roofs,p,h);
  }
  for(const [width,path] of shanghaiMap.roads){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[a,b]=path[i],k=width*.5/Math.hypot(a-x,b-z);
      const dx=(b-z)*k,dz=(x-a)*k,y=-.071;
      batch(street).xyz.push(x+dx,y,z+dz,a+dx,y,b+dz,a-dx,y,b-dz,x+dx,y,z+dz,a-dx,y,b-dz,x-dx,y,z-dz);
    }
  }
  for(const p of shanghaiMap.parks)cap(park,p,-.082);
  water.side=T.DoubleSide;
  // Split only edges near the gap. Neighbouring triangles use the same
  // midpoints, preserving the original shoreline without a city-wide grid.
  const surface=batch(water).xyz;
  function waterFace(a,b,c){
    const vertices=[a,b,c];
    let longest=0,edge=-1;
    for(let i=0;i<3;i++){
      const [x,z]=vertices[i],[u,v]=vertices[(i+1)%3];
      if(Math.max(x,u)<-132||Math.min(x,u)>-64||Math.max(z,v)<326||Math.min(z,v)>394)continue;
      const d=(x-u)**2+(z-v)**2;
      if(d>1.44&&d>longest){edge=i;longest=d}
    }
    if(edge<0){surface.push(a[0],-.055,a[1],b[0],-.055,b[1],c[0],-.055,c[1]);return}
    const x=vertices[edge],y=vertices[(edge+1)%3],z=vertices[(edge+2)%3];
    const mid=[(x[0]+y[0])/2,(x[1]+y[1])/2];
    waterFace(x,mid,z);waterFace(mid,y,z);
  }
  for(const p of shanghaiMap.water){
    const faces=T.ShapeUtils.triangulateShape(p.map(([x,z])=>new T.Vector2(x,z)),[]);
    for(const [a,b,c] of faces)waterFace(p[a],p[b],p[c]);
  }
  for(const [mat,{xyz,uv,colors}] of batches){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
    if(colors.length)geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    if(uv.length)geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    const m=new T.Mesh(geo,mat);group.add(m);
    if(mat===water||mat===park||mat===street)group.userData.hiddenInMirror.push(m);
  }
}
// Street trees use a small set of branching silhouettes, with clustered leaves
// and warmer rim lighting on the crowns facing the sodium street lights.
function avenueTrees(T,group,point){
  let seed=9256;
  function rnd(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
  function canopy(){
    const c=document.createElement("canvas");c.width=c.height=768;
    const g=c.getContext("2d");
    g.lineCap="round";
    function branch(x,y,angle,size,depth){
      const X=x+Math.sin(angle)*size,Y=y-Math.cos(angle)*size;
      g.lineWidth=Math.max(1,depth**1.75*.84);
      g.strokeStyle="#211e1b";g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
      g.lineWidth*=.28;g.strokeStyle="#958063";g.stroke();
      if(depth>1){
        for(let i=0;i<3;i++)branch(X,Y,angle*.73+(i-1)*(.37+rnd()*.62),size*(.54+rnd()*.26),depth-1);
        return;
      }
      const radius=20+51*rnd(),hue=rnd();
      for(let k=0;k<94;k++){
        const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*radius;
        const dx=Math.cos(a)*r,dy=Math.sin(a)*r*.86;
        const light=clamp(.16-dy/radius*.4+rnd()*.44,0,1);
        g.fillStyle="hsl("+(76+55*hue+15*rnd())+" 25% "+(4+light*22)+"%)";
        if(dy<-.42*radius&&rnd()>.54)g.fillStyle="rgba(193,155,76,"+(.13+rnd()*.46)+")";
        g.beginPath();g.ellipse(X+dx,Y+dy,3+rnd()*7,2+rnd()*4,a,0,Math.PI*2);g.fill();
      }
    }
    branch(384,778,(rnd()-.5)*.13,213,6);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.35,alphaToCoverage:true});
  }
  const lists=[[],[],[],[]],post=new T.Object3D();
  function inWater(x,z){
    return shanghaiMap.water.some(path=>{
      let inside=false;
      for(let i=0,j=path.length-1;i<path.length;j=i++){
        const [a,b]=path[i],[c,d]=path[j];
        if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
      }
      return inside;
    });
  }
  for(let i=166;i<track.n-38;i+=11){
    if(i>2320&&i<2700)continue;
    for(const d of [-1,1]){
      if(rnd()<.27||i<360&&d<0||i>1240&&i<1480&&d>0)continue;
      const [x,,z]=point(i,d*(12.1+rnd()*.9),0);
      if(inWater(x,z)||track.nearRoad(x,z,5,120))continue;
      const h=4.5+rnd()*3.6,a=rnd()*Math.PI;
      post.position.set(x,h*.5-.17,z);
      for(let j=0;j<2;j++){
        post.rotation.y=a+j*Math.PI*.5;post.scale.set(h*(.74+.22*rnd()),h,1);post.updateMatrix();
        lists[Math.floor(rnd()*lists.length)].push(post.matrix.clone());
      }
    }
  }
  const quad=new T.PlaneGeometry(1,1);
  for(const list of lists){
    const trees=new T.InstancedMesh(quad,canopy(),list.length);
    list.forEach((m,i)=>trees.setMatrixAt(i,m));group.add(trees);
  }
}
