"use strict";
// In the shell's local coordinates before the body is scaled to millimetre specs.
// The same points drive the polished rail and the boundary of the two finishes.
const chironRail=[
  [.932,.249,-.98],[.931,.252,-.58],[.937,.27,-.20],[.942,.30,.025],
  [.937,.35,.2],[.933,.40,.324],[.924,.5,.497],[.905,.60,.601],
  [.887,.70,.665],[.864,.75,.68],[.846,.80,.677],[.829,.85,.67],
  [.808,.90,.646],[.778,.95,.592],[.747,1,.515],[.708,1.05,.37],
  [.669,1.08,.18],[.63,1.094,.005],[.604,1.098,-.18],[.597,1.074,-.39],
  [.605,1.011,-.59],[.653,.912,-.77],[.736,.797,-.935]
];
// Independent paired welcome lights, sharing one shader and one draw call.
function chironWelcome(led){
  const lit={value:4};
  led.customProgramCacheKey=()=>"chiron-led";
  led.onBeforeCompile=s=>{
    s.uniforms.litPairs=lit;
    s.vertexShader="varying float lampPair;\n"+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nlampPair=floor((abs(position.x)-.50)/.084);");
    s.fragmentShader="varying float lampPair;uniform float litPairs;\n"+s.fragmentShader.replace("#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\ntotalEmissiveRadiance*=smoothstep(lampPair,lampPair+.4,litPairs);");
  };
  return ()=>{lit.value=film?.scene==="lamps"?clamp((film.t-4.7)*4.2,0,4):4};
}
const chironFinish=`
  vec3 carP=vec3(abs(localPaint.x),localPaint.yz);
  float xC=carP.x,yC=carP.y,zC=carP.z;
  float edge=-1.;
  ${chironRail.slice(1,19).map((v,i)=>{
    const p=chironRail[i];
    return "edge+="+(v[2]-p[2]).toFixed(4)+"*clamp((yC-"+p[1].toFixed(4)+")/"+(v[1]-p[1]).toFixed(4)+",0.,1.);";
  }).join("\n")}
  // Keep the configurable blue nose and doors inside the C-line. Black roof, sills and rear haunches.
  if(zC>=edge || yC>1.10 || yC<.25)
    diffuseColor.rgb=vec3(.004,.005,.007);
  if(xC>.58 && zC>edge-.22 && zC<edge && yC>.38 && yC<.89
    && zC>.418+.30*(yC-.60)+.82*(yC-.60)*(yC-.60)){
    diffuseColor.rgb=vec3(.005);roughnessFactor=.57;
  }
  bool frontVent=zC< -1.84 && xC>.306 && xC<.768 && yC>.215 && yC<.44
    && abs(xC-.593)+max(0.,yC-.38)*1.42 < .267 && zC> -2.185+.30*(xC-.32);
  bool backVent=zC>1.78 && yC>.472 && yC<.766 && xC<.858
    && zC>1.835 && xC+max(.0,yC-.65)*.5<.857;
  if(frontVent||backVent){
    vec2 cell=vec2(xC,yC)*vec2(62.,72.);
    cell.x+=mod(floor(cell.y),2.)*.5;
    float wire=smoothstep(.34,.46,length(fract(cell)-.5));
    diffuseColor.rgb=vec3(.001+.02*mix(.32,wire,closeRange));
    roughnessFactor=.79;
  }
  if((zC>1.86 && yC<=.493)||(zC< -1.68 && yC<.175)||(yC<.152 && xC>.7)
    ||(zC>.69 && yC>.79 && xC<.39 && zC<1.83)){
    diffuseColor.rgb=vec3(.009,.012,.017);roughnessFactor=.35;
  }
`;
function chironGrille(T){
  const c=document.createElement("canvas");c.width=c.height=512;
  const ctx=c.getContext("2d");
  ctx.fillStyle="#08090b";ctx.fillRect(0,0,512,512);
  ctx.strokeStyle="#414654";ctx.lineWidth=2;
  for(let j=0;j<34;j++)for(let i=0;i<31;i++){
    ctx.beginPath();
    for(let k=0;k<7;k++)ctx.lineTo(i*18+(j%2)*9+10*Math.sin(k*Math.PI/3),j*15+10*Math.cos(k*Math.PI/3));
    ctx.stroke();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.58});
}
function detailChiron(T,shell,pivots,m){
  shell.scale.set(1.035,1.041,1);
  const V=T.Vector3;
  function add(parent,g,mat,x=0,y=0,z=0){
    const mesh=new T.Mesh(g,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function rail(points,r,material){
    const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    add(shell,new T.TubeGeometry(path,90,r,8,false),material);
  }
  const enamel=m.silver.clone();enamel.metalness=.6;enamel.roughness=.19;
  for(const d of [-1,1]){
    rail(chironRail.map(([x,y,z])=>[d*x,y,z]),.012,enamel);
    for(const y of [.305,.407]){
      add(shell,new T.CircleGeometry(.038,36),m.black,d*.414,y,2.258);
      add(shell,new T.TorusGeometry(.043,.004,8,36),m.chrome,d*.414,y,2.265);
    }
  }
  const emblem=document.createElement("canvas");emblem.width=384;emblem.height=160;
  const ctx=emblem.getContext("2d");
  ctx.fillStyle="#ae0615";ctx.strokeStyle="#ffe0ba";ctx.lineWidth=7;
  ctx.beginPath();ctx.ellipse(192,80,185,73,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle="white";ctx.font="900 59px Arial";ctx.textAlign="center";ctx.fillText("BUGATTI",192,103);
  const map=new T.CanvasTexture(emblem);map.colorSpace=T.SRGBColorSpace;
  add(shell,new T.PlaneGeometry(.099,.043),new T.MeshBasicMaterial({map,transparent:true}),0,.464,-2.217).rotation.y=Math.PI;
  // Batch the repeating spokes and drilled disc details per rotating wheel.
  function batch(parent,mat,geos){
    const xyz=[],norm=[];
    for(const geo of geos){
      const g=geo.index?geo.toNonIndexed():geo;
      xyz.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(norm,3));
    add(parent,g,mat);
  }
  // Two ribbed intake plenums recessed under the centre spine.
  const ribs=[],covers=[],vents=[];
  for(const d of [-1,1]){
    const block=(x,y,z,w,h,l)=>new T.BoxGeometry(w,h,l).rotateX(.073).translate(d*x,y,z);
    vents.push(block(.18,.874,1.236,.303,.049,.69));
    covers.push(block(.164,.908,1.251,.165,.03,.58));
    for(let k=0;k<8;k++){
      ribs.push(block(.164,.944-.005*k,.997+k*.069,.129,.013,.018));
      vents.push(block(.296,.934-.005*k,.997+k*.069,.062,.024,.032));
    }
    ribs.push(block(.072,.93,1.243,.011,.012,.54));
  }
  batch(shell,m.black,vents);batch(shell,m.metal,covers);batch(shell,enamel,ribs);
  pivots.forEach(({pivot,rotor},i)=>{
    const d=Math.sign(pivot.position.x),front=i<2,r=front?.266:.279;
    const lip=front?.138:.169,face=d*lip;
    const cylinder=(r,h,x,n=64)=>new T.CylinderGeometry(r,r,h,n).rotateZ(Math.PI/2).translate(x,0,0);
    const ring=(r,t,x)=>new T.TorusGeometry(r,t,8,64).rotateY(Math.PI/2).translate(x,0,0);
    const dark=[cylinder(r,.155,face-d*.143),cylinder(.089,.04,face-d*.036),ring(r-.013,.009,face-d*.007)];
    const polished=[ring(r-.003,.007,face),ring(.051,.004,face-d*.009)];
    for(let k=0;k<5;k++){
      const a=k*Math.PI*.4;
      polished.push(cylinder(.009,.017,face,6).translate(0,.056,0).rotateX(a));
      for(const side of [-1,1]){
        const spoke=(thick,width,x)=>new T.BoxGeometry(thick,r-.029,width)
          .rotateZ(-d*.128).rotateX(.247*side).translate(x,r*.562,side*.031).rotateX(a);
        dark.push(spoke(.029,.035,face-d*.025));
        polished.push(spoke(.007,.013,face-d*.009));
      }
    }
    for(let k=0;k<36;k++)for(let j=0;j<3;j++)
      dark.push(cylinder(.004,.004,face-d*.049,6).translate(0,.141+.023*j,0).rotateX(k*Math.PI/18+.045*j));
    batch(rotor,m.black,dark);
    add(rotor,cylinder(.203,.013,face-d*.058),m.metal);
    add(rotor,cylinder(.043,.02,face-d*.015),m.blue);
    for(const s of [-1,1]){
      polished.push(new T.BoxGeometry(.004,.041,.004).translate(face,s*.001,s*.007));
    }
    for(const y of [-.018,0,.018])polished.push(new T.BoxGeometry(.004,.004,.034).translate(face,y,0));
    batch(rotor,enamel,polished);
    add(pivot,new T.BoxGeometry(.046,.168,.068),m.brake,face-d*.055,.014,front?.179:-.179);
  });
}
