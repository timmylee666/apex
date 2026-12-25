"use strict";
// Local, on-demand assets work from file:// without a server. Only decode
// surfaces used by the current route. Keep the original texture if a pack fails.
const terrainRequests=new Map(),terrainLoads=new Map();
function installTerrainHD(name,pack){
  const receive=terrainRequests.get(name);
  if(receive)receive(pack);
}
function loadTerrainHD(name){
  if(terrainLoads.has(name))return terrainLoads.get(name);
  const task=new Promise(resolve=>{
    const script=document.createElement("script");
    terrainRequests.set(name,resolve);
    script.src="hd-"+name+".js";
    script.onload=script.onerror=()=>{
      script.remove();terrainRequests.delete(name);terrainLoads.delete(name);resolve(null);
    };
    document.head.appendChild(script);
  });
  terrainLoads.set(name,task);return task;
}
function terrainArt(T,renderer,scene){
  const cache=new Map(),hdrs=[];
  let revision=0;
  function map(name,isData=false){
    if(!cache.has(name)){
      const tex=new T.TextureLoader().load("data:image/jpeg;base64,"+maps64[name],()=>{revision++;invalidateFrame()});
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());
      if(!isData)tex.colorSpace=T.SRGBColorSpace;
      cache.set(name,tex);
    }
    return cache.get(name);
  }
  function surface(name){
    return {map:map(name+"_diff_1k"),normalMap:map(name+"_nor_gl_1k",true)};
  }
  const levels=new Map();
  let previous="",active=new Set();
  function detail(zone,tier){
    const key=zone+":"+tier;
    if(previous===key)return;
    previous=key;
    active=new Set(tier>=2?zone==="wild"?["aerial_asphalt_01","forest_ground_04"]:["aerial_asphalt_01","concrete_wall_007",
      ...(zone===2?[]:["rock_boulder_dry"]),...(zone===0?["forest_ground_04"]:zone===3?["snow_02"]:[])]:[]);
    for(const [name,entry] of levels){
      if(!active.has(name)){
        if(entry.original)swap(entry,entry.original);
        levels.delete(name);
      }
    }
    for(const name of active){
      if(levels.has(name))continue;
      const entry={maps:name==="concrete_wall_007"?concrete:surface(name)};
      levels.set(name,entry);
      loadTerrainHD(name).then(async pack=>{
        if(!pack||levels.get(name)!==entry)return;
        const images=await Promise.all([pack.Diffuse,pack.nor_gl].map(async data=>{
          const img=new Image();img.src="data:image/jpeg;base64,"+data;
          await img.decode();return img;
        }));
        if(levels.get(name)!==entry)return;
        const {map,normalMap}=entry.maps;
        if(!map.image||!normalMap.image)return;
        entry.original=[map.image,normalMap.image];
        swap(entry,images);
      }).catch(err=>console.warn("Using standard terrain",name,err));
    }
  }
  function swap(entry,images){
    const {map,normalMap}=entry.maps;
    [map,normalMap].forEach((t,i)=>{
      t.dispose();t.image=images[i];t.needsUpdate=true;
    });
    revision++;invalidateFrame();
  }
  function swatch(color){
    const c=document.createElement("canvas");c.width=c.height=4;
    const g=c.getContext("2d");g.fillStyle=color;g.fillRect(0,0,4,4);
    const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;
    t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());return t;
  }
  const concrete={map:swatch("#96989b"),normalMap:swatch("#8080ff")};
  concrete.map.colorSpace=T.SRGBColorSpace;
  function skyTexture(index){
    if(hdrs[index])return hdrs[index];
    const raw=decodeBytes(maps64[index?"kloppenheim_06_puresky_2k":"kloofendal_48d_partly_cloudy_puresky_2k"]);
    const {data,width,height}=new SkyReader().setDataType(T.HalfFloatType).parse(raw.buffer,52);
    const t=new T.DataTexture(data,width,height,T.RGBAFormat,T.HalfFloatType);
    t.flipY=true;t.colorSpace=T.LinearSRGBColorSpace;t.wrapS=T.RepeatWrapping;
    t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return hdrs[index]=t;
  }
  // The photo only supplies distant light and reflections. All driveable geometry stays in 3D.
  const skyline={value:null};
  function nightPlate(){
    if(!skyline.value){
      const plate=new T.TextureLoader().load(pudongNight,()=>{revision++;invalidateFrame()});
      plate.colorSpace=T.SRGBColorSpace;
      plate.wrapS=T.MirroredRepeatWrapping;
      plate.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      skyline.value=plate;
    }
    return skyline.value;
  }
  const skies=new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,
    uniforms:{skyline,cloud:{value:0},mistColor:{value:new T.Color()},pano:{value:null},zone:{value:0}},
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position*520.,1.);}`,
    fragmentShader:`varying vec3 ray;uniform sampler2D pano,skyline;uniform int zone;uniform float cloud;uniform vec3 mistColor;
    void main(){
      vec3 dir=normalize(ray);
      float az=atan(dir.z,dir.x)/6.2831853;
      vec2 uv=vec2(.5+az+(zone==1?.438:.411),.5+asin(dir.y)/3.141593);
      vec3 c=texture2D(pano,uv).rgb;
      if(zone==0)c*=1.40;
      if(zone==1)c*=vec3(1.55,.93,.59);
      if(zone==2)c=c*vec3(.003,.006,.013)+vec3(.001,.003,.007);
      if(zone==3)c=mix(c,vec3(dot(c,vec3(.30,.59,.11))),.45)*vec3(.86,.99,1.12);
      vec3 haze=zone==2?vec3(.045,.036,.054):zone==1?vec3(1.,.63,.32):vec3(.66,.81,.94);
      c=mix(haze,c,smoothstep(-.035,.145,dir.y));
      float luminance=dot(c,vec3(.3,.59,.11));
      if(zone==2){
        c+=vec3(.042,.024,.009)*exp(-abs(dir.y)*7.);
        vec2 photoUv=vec2(az*6.+.23,.242+dir.y*2.62);
        vec3 distant=texture2D(skyline,photoUv).rgb;
        float weight=smoothstep(-.02,.014,dir.y)*(1.-smoothstep(.04,.145,dir.y));
        c=mix(c,distant*vec3(.55,.67,.82),weight*.53);
      }
      vec3 overcast=mix(mistColor,mistColor*(.64+.43*min(1.4,luminance)),smoothstep(.01,.42,dir.y));
      if(zone==2)overcast=mix(overcast,c,.38);
      gl_FragColor=vec4(mix(c,overcast,cloud),1.);
      #include <colorspace_fragment>
    }`
  });
  const sky=new T.Mesh(new T.SphereGeometry(1,48,26),skies);
  sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);
  function setSky(i){
    skies.uniforms.zone.value=i;
    skies.uniforms.pano.value=skyTexture(i===0?0:1);
  }
  function ridge(group,i){
    if(i===2)return;
    const cols=768,rows=56,v=[],uv=[],rgb=[],idx=[];
    for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
      const t=j/rows,a=k/cols*Math.PI*2;
      const jag=(f,g)=>Math.sin(f*a+g*t+Math.sin(a*6)*1.95);
      const elevation=1+.205*jag(8,1.7)+.112*jag(21,1)+.078*jag(39,2)+.05*jag(89,2)+.026*jag(174,3);
      const radius=326+112*t+13*jag(10,1)+25*jag(5,2)+6*jag(50,1);
      const y=-24+t*elevation*(i===1?59:83)+2*jag(28,14)+1.8*jag(108,9)+.95*jag(193,24)+.68*jag(295,35);
      v.push(200+Math.cos(a)*radius,y,Math.sin(a)*radius);uv.push(k*.118,j*.18);
      const snow=clamp((y-(i===3?28:76)+18*jag(44,4))*.07,0,1);
      const col=new T.Color(i===1?0xdf8254:0x6e859a);
      if(i!==1)col.lerp(new T.Color(0xf4f8ff),snow);
      rgb.push(col.r,col.g,col.b);
      const n=j*(cols+1)+k;
      if(j*k)idx.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1);
    }
    const geo=new T.BufferGeometry();
    for(const [name,arr,m] of [["position",v,3],["uv",uv,2],["color",rgb,3]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,m));
    geo.setIndex(idx);geo.computeVertexNormals();
    const material=new T.MeshStandardMaterial({...surface("rock_boulder_dry"),side:T.DoubleSide,vertexColors:true,roughness:1});
    material.color.setScalar(2.7);material.fog=true;
    material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace("#include <opaque_fragment>",
      "outgoingLight=mix(outgoingLight,vec3("+(i===1?".95,.52,.24":".51,.67,.81")+"),smoothstep(42.,690.,length(vViewPosition))*.52);\n#include <opaque_fragment>")};
    material.customProgramCacheKey=()=>"ridge"+i;
    group.add(new T.Mesh(geo,material));
  }
  function boulder(){
    const g=new T.SphereGeometry(1,40,32),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),level=y*8;
      const f=1+.096*Math.sin(x*10+z*22+y)+.053*Math.sin(22*x+14*z)+.024*Math.sin(21*level)+.11*Math.sin(y*9)+.045*Math.sin(y*44);
      const radius=f*(1.15-.47*y)/Math.max(.44,Math.sqrt(1-y*y));
      p.setXYZ(i,x*radius,y+.019*Math.sin(11*x),z*radius);
    }
    // Distribute rock detail vertically even on tall canyon pillars.
    for(let j=0;j<p.count;j++)g.attributes.uv.setXY(j,g.attributes.uv.getX(j)*4,p.getY(j)*3);
    g.computeVertexNormals();return g;
  }
  // Ground-cover tufts, grouped by sector for frustum culling.
  function undergrowth(group,point,i){
    if(i===2)return;
    let seed=1;const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    for(let sector=0;sector<track.n;sector+=100){
      const v=[],colors=[];
      for(let n=sector;n<Math.min(track.n,sector+100);n++)for(const d of [-1,1]){
        for(let q=0;q<17;q++){
          const width=q<3?8+rand()*1.5:10.3+rand()*8;
          const [x,,z]=point(n,d*width,0),size=(.14+rand()*.29)*(i===0?1:.7);
          const tip=new T.Color(i===0?(rand()>.4?0x8f9b48:0xb6a351):i===3?0xd1dce3:0xc29047);
          for(let j=0;j<5;j++){
            const a=rand()*6.28,l=rand()*.32,u=Math.cos(a),w=Math.sin(a);
            const cx=x+l*u,cz=z+l*w,r=.008+rand()*.024;
            v.push(cx-r*w,-.093,cz+r*u,cx+r*w,-.093,cz-r*u,cx+u*.22,size*(.3+rand()),cz+w*.22);
            colors.push(tip.r*.17,tip.g*.17,tip.b*.14,tip.r*.32,tip.g*.3,tip.b*.32,tip.r,tip.g,tip.b);
          }
        }
      }
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
      const m=new T.Mesh(g,mat);m.receiveShadow=true;group.add(m);
    }
  }
  return {surface,skyTexture,nightPlate,concrete,detail,sky,setSky,ridge,boulder,undergrowth,get revision(){return revision}};
}

