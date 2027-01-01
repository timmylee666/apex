"use strict";
// The circuit and free-roam renderers use the same lenses and camera offsets.
function drivingLens(view,speed,boost){
  if(view===cockpitView)return 66;
  return (view===heliView?38:views[view].fov+Math.min(9,speed*.15))+boost*Math.min(1,speed/32)*2.8
}
function drivingOffset(view){
  return views[view].back*(view<2?Math.max(1,.69*H/W):1)
}
function helicopterPose(camera,p,heading,speed,time,portrait){
  const pace=clamp(speed/75,0,1),side=(portrait?3:6)*Math.sin(time*.24+.8);
  const back=14+pace*6,height=19+pace*7+1.2*Math.sin(time*.53);
  const sin=Math.sin(heading),cos=Math.cos(heading),lead=2+pace*2.5;
  camera.position.set(p.x-sin*back+cos*side,p.y+height,p.z+cos*back+sin*side);
  camera.lookAt(p.x+sin*lead,p.y+.6,p.z-cos*lead)
}

function renderRatio(q,dpr,width,height,studio){
  const base=Math.min(dpr,[1,1.25,1.65,1.65][q]);
  if(q===0)return base*.9;
  if(q===1)return Math.min(base,Math.max(1,Math.sqrt(2073600/Math.max(1,width*height))));
  const target=Math.max(base,studio?1.35:1.25,q===3?Math.min(2,Math.max(dpr,1.75)):0);
  const budget=q===3?4608000:2764800;
  return Math.min(target,Math.max(1,Math.sqrt(budget/Math.max(1,width*height))));
}

// Reuse a single pose across the six probe faces, wet road and main view.
function updateVisibleScene(scene){
  for(const child of scene.children){
    if(!child.visible||child.userData.staticWorld)continue;
    if(!child.userData.vehicle){
      child.updateMatrixWorld();
      continue;
    }
    // Cockpit and exterior are mutually exclusive children of the same car.
    child.updateWorldMatrix(false,false);
    for(const part of child.children)if(part.visible)part.updateMatrixWorld(true);
  }
}

// Keep the same car, paint and rig. Only the triangle indices change on
// mobile rivals. Never mutate the original geometry shared with the garage.
function mobileRivalGeometry(T,source){
  const index=source.index,p=source.attributes.position;
  if(!index||index.count<3600||source.groups.length||!p)return source;
  const cells=new Map(),remap=new Uint32Array(p.count);
  for(let i=0;i<p.count;i++){
    const x=Math.round(p.getX(i)*55),y=Math.round(p.getY(i)*55),z=Math.round(p.getZ(i)*55);
    const key=x+2048*(y+2048*z);
    let first=cells.get(key);
    if(first===undefined){first=i;cells.set(key,i)}
    remap[i]=first;
  }
  const src=index.array,out=new src.constructor(src.length);
  let n=0;
  for(let i=0;i<src.length;i+=3){
    const a=remap[src[i]],b=remap[src[i+1]],c=remap[src[i+2]];
    if(a===b||a===c||b===c)continue;
    out[n++]=a;out[n++]=b;out[n++]=c;
  }
  if(!n||n>src.length*.9)return source;
  const result=new T.BufferGeometry();
  for(const [name,attr] of Object.entries(source.attributes))result.setAttribute(name,attr);
  result.setIndex(new T.BufferAttribute(out.slice(0,n),1));
  return result;
}

function makeWorld(){
  const T=THREE,renderer=new T.WebGLRenderer({canvas:document.querySelector("#world"),antialias:!touch});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.08,850);
  // The scene itself stays at the identity transform.
  scene.matrixWorldAutoUpdate=false;
  scene.background=new T.Color(0x98cdec);
  scene.fog=new T.FogExp2(0xc2d9e6,.00385);
  const ambient=new T.HemisphereLight(0xddeaff,0xa49388,1.74);scene.add(ambient);
  const sun=new T.DirectionalLight(0xffebca,3.58);
  sun.position.set(-40,75,38);scene.add(sun);
  const cube=new T.BoxGeometry(),materials=new Map();
  function mat(c){
    if(c.isMaterial)return c;
    if(!materials.has(c))materials.set(c,new T.MeshPhongMaterial({color:c,shininess:16}));
    return materials.get(c);
  }
  function mesh(parent,geometry,c,x=0,y=0,z=0){
    const m=new T.Mesh(geometry,mat(c));parent.add(m);m.position.set(x,y,z);return m;
  }
  function block(parent,c,x,y,z,w,h,l){
    const m=mesh(parent,cube,c,x,y,z);m.scale.set(w,h,l);return m;
  }
  function place(m,b){
    const p=track.at(b.s);
    const pose=route===2?bridgePose(b):null;
    m.position.set(p.x+p.cos*b.x,pose?.height||0,-p.z+p.sin*b.x);
    m.rotation.set(pose?.pitch||0,-p.h-b.angle-b.slip,0,"YXZ");
  }
  // Reuse the roadside equipment across deployments and restarts.
  let checkpoint,renderPatrolFlight;
  function drawPoliceTrap(trap){
    if(!trap){if(checkpoint)checkpoint.root.visible=false;return}
    if(!checkpoint){
      const root=new T.Group(),spikes=new T.Group(),barrier=new T.Group();
      scene.add(root);root.add(spikes,barrier);
      const black=new T.MeshPhongMaterial({color:0x172132});
      const orange=new T.MeshBasicMaterial({color:0xff691b});
      const white=new T.MeshBasicMaterial({color:0xfff4ce});
      const lamp=new T.MeshBasicMaterial({color:0xffc235});
      const steel=new T.MeshPhongMaterial({color:0xbfcad7,shininess:85});
      function part(group,geo,mat,x,y,z){
        const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);group.add(obj);return obj
      }
      const block=(group,mat,x,y,z,w,h,d)=>part(group,new T.BoxGeometry(w,h,d),mat,x,y,z);
      block(spikes,black,0,.075,0,7.3,.14,.65);
      const teeth=new T.InstancedMesh(new T.ConeGeometry(.096,.235,6),steel,48);
      const mat=new T.Matrix4();
      for(let i=0;i<48;i++)teeth.setMatrixAt(i,mat.makeTranslation(-3.53+i*.15,.25,i%2?.14:-.14));
      spikes.add(teeth);
      for(let i=0;i<10;i++)block(spikes,i%2?orange:white,(i-4.5)*.73,.094,.34,.73,.13,.05);
      for(const x of [-3.18,0,3.18]){
        block(barrier,black,x,.11,0,.52,.22,1.04);
        block(barrier,steel,x,.7,0,.16,1.3,.15)
      }
      for(const y of [.47,1.13]){
        block(barrier,white,0,y,0,7.3,.32,.17);
        for(let i=-4;i<=4;i++)block(barrier,orange,i*.8,y,.094,.39,.32,.04).rotation.z=-.44
      }
      for(const x of [-3.48,3.48]){
        block(root,black,x,.46,0,.16,.92,.18);
        part(root,new T.CylinderGeometry(.14,.15,.27,10),lamp,x,1.04,0)
      }
      const sign=new T.Group();root.add(sign);
      block(sign,black,0,1.85,0,2.35,.86,.13);
      for(const x of [-.64,0,.64])for(const side of [-1,1])
        block(sign,lamp,x,1.85+side*.145,.08,.48,.13,.04).rotation.z=-side*.78;
      block(root,black,0,.8,0,.13,1.6,.13);
      checkpoint={root,spikes,barrier,sign,lamp}
    }
    const {root,spikes,barrier,sign,lamp}=checkpoint;
    root.visible=true;spikes.visible=trap.kind==="spikes";barrier.visible=!spikes.visible;
    place(root,{s:trap.s,x:-trap.safe*2.85,angle:0,slip:0});
    sign.scale.x=trap.safe;
    lamp.color.setHex(Math.sin(session.elapsed*10)>0?0xffd348:0xff761a)
  }
  const art=alpine(T,scene,renderer,sun);
  const terrain=terrainArt(T,renderer,scene),fx=compositor(T,renderer,scene,camera);
  const mirror=reflections(T,renderer,scene,camera,terrain);
  let studio;
  const reflection=mirror.environment;
  const glow=art.soft("#ff1308"),contact=art.soft("#000000");
  const pole=new T.Object3D(),landscapes=[];
  let lastRoute=-1;
  function updateRoad(group){
      const {rain:r,snow:s,fog:f}=weather;
      group.userData.snowDepth.value=s;
      const road=group.userData.road;
      road.roughness=.76-.49*r-.11*f+.1*s;
      road.normalScale.setScalar(.77-.38*r-.22*s);
      road.color.setScalar(1-.27*r-.09*f);
  }
  function buildSurface(group,track,route,width=13,workshop=false){
  const surface=terrain.surface(["forest_ground_04","rock_boulder_dry","aerial_asphalt_01","snow_02","aerial_asphalt_01","aerial_asphalt_01"][route]);
  const turf=new T.MeshStandardMaterial({...surface,roughness:1});
  turf.color.setScalar([1.48,1.54,.5,1.13,.84,.82][route]);
  if(route===1)turf.color.multiply(new T.Color(0xffad76));

  const floor=workshop?new T.PlaneGeometry(2200,2200):new T.PlaneGeometry(route===2||route>=4?2200:1100,route===2||route>=4?2200:1100);
  const floorUV=floor.attributes.uv;
  for(let k=0;k<floorUV.count;k++)floorUV.setXY(k,156*floorUV.getX(k),156*floorUV.getY(k));
  const ground=mesh(group,floor,turf,workshop||route===2||route>=4?0:200,-.094,0);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
  const extra=(width-13)/2,scale=width/13;
  const positions=[],colors=[],uv=[],lanes=[],laneColors=[],laneUV=[];  function point(i,d,h){
    const p=track.get(i);return [p.x+p.cos*d,h+(!workshop&&route===2?deckHeight(i):0),-p.z+p.sin*d];
  }
  const snowDepth=group.userData.snowDepth={value:0};
  const paint=new T.MeshStandardMaterial({map:art.grit,vertexColors:true,side:T.DoubleSide,roughness:.81});
  const pavement=group.userData.road=mirror.pavement(route);
  pavement.defines.TRACK_SURFACE=1;
  if(route===4)pavement.defines.BEIJING_ROAD=1;
  if(route===2)pavement.defines.SHANGHAI_LIGHTS=1;
  const surfaces=group.userData.hiddenInMirror=[ground];
  function flush(vertices,tints,coords,material){
    if(!vertices.length)return;
    const geometry=new T.BufferGeometry();
    for(const [name,data,n] of [["position",vertices,3],["color",tints,3],["uv",coords,2]]){
      geometry.setAttribute(name,new T.Float32BufferAttribute(data,n));data.length=0
    }
    geometry.computeVertexNormals();
    const part=mesh(group,geometry,material);part.receiveShadow=true;surfaces.push(part)
  }
  function finishSection(){
    flush(positions,colors,uv,paint);flush(lanes,laneColors,laneUV,pavement)
  }
  for(let i=0;i<track.n;i++){
    if(workshop&&i>0&&i%1024===0)finishSection();
    if(!workshop&&route===2&&bridgeGap(i))continue;
    function band(l,r,h,c,top=h,pave=false){
      const a=point(i,l,h),b=point(i,r,top),u=point(i+1,l,h),v=point(i+1,r,top);
      (pave?lanes:positions).push(...a,...b,...u,...b,...v,...u);
            const S=i/8,E=(i+1)/8,L=(l+h)/8,R=(r+top)/8;
      (pave?laneUV:uv).push(L,S,R,S,L,E,R,S,R,E,L,E);
      const color=new T.Color(c);
      if(pave)color.multiplyScalar([2.85,3.25,2.3,3.42,3.0,3.15][route]);
      for(let j=0;j<6;j++)(pave?laneColors:colors).push(color.r,color.g,color.b);
    }
    band(-10-extra,10+extra,-.04,[0xb7ab91,0xf6b673,0x45435f,0xffffff,0x757677,0x787778][route]);band(-width/2,width/2,0,[0x727582,0x937f74,0x404959,0x929fa9,0x656c72,0x686773][route],0,true);
    for(const d of [-1,1]){
      band((6.26+extra)*d,(6.46+extra)*d,.01,0xffffff);
      if(route>=4){
        band((6.5+extra)*d,(7.25+extra)*d,0,i%4===0?0x838582:0x929391,.025);
        band((7.25+extra)*d,(9.35+extra)*d,.025,0x696c6d);
        band((8.93+extra)*d,(9.35+extra)*d,.034,0x45484b);
        if(i%32===4)for(let slot=0;slot<7;slot++)band((8.1+extra+slot*.10)*d,(8.15+extra+slot*.10)*d,.043,0x292d30);
      }else band((6.5+extra)*d,(7.25+extra)*d,0,route===2?0x484d55:i%6<3?[0xce432c,0x26201a,0x803d36,0x347bd7,0xbc3726][route]:0xe3e1db,.06);
      if(route>=4){
        if(i%10<4)band((2.2*scale-.07)*d,(2.2*scale+.07)*d,.009,0xf4f1e4);
      }else if(i%12<3)band((3.04*scale-.04)*d,(3.04*scale+.04)*d,.008,0xe5e6da);

    }
    if(route===5){
      for(const d of [-1,1])band(d*.08,d*.19,.011,0xffbf28);
      if(i%126===68||i%126===71)for(let j=0;j<14;j++)band((j*.9-6.2)*scale,(j*.9-5.68)*scale,.013,0xeee9d9);
    }
    if(i<2)for(let j=0;j<16;j++)band((j*.8-6.4)*scale,(j*.8-5.6)*scale,.015,(j+i)%2?0xffffff:0x14171d);
  }
  finishSection();
  for(const material of [turf,paint]){
    material.onBeforeCompile=shader=>{
      shader.uniforms.depthOfSnow=snowDepth;
      shader.fragmentShader="uniform float depthOfSnow;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
        #include <color_fragment>
        float frost=texture2D(map,vMapUv*.63).r;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.71,.81,.91)*(.72+.36*frost),depthOfSnow*smoothstep(.0,.17,frost+.047));
      `);
    };
  }
    return point
  }
  function workshopRoad(group,course,width){
    buildSurface(group,course,route,width,true);
    group.position.y=3;
    return (scene,camera)=>{
      updateRoad(group);
      mirror.workshop(group,scene,camera)
    }
  }
  function buildRoute(){
    const group=new T.Group();
  if(route<4)terrain.ridge(group,route);
  const point=buildSurface(group,track,route);
  if(route<4)terrain.undergrowth(group,point,route);
  if(route<4)outcrops(T,terrain,group,point,route);
  const trees=[];
  if(route!==2&&route<4)
  for(let i=0;i<track.n;i+=2)for(const d of [-1,1]){
    const [x,,z]=point(i,d*(13+noise(i+d)*46),0);
    if(track.nearRoad(x,z,5,144))continue;
    trees.push([x,0,z,2,6+noise(i-d)*12]);
  }
    if(route===0||route===3)art.forest(trees,group,route===3);
  if(route===1){
    const items=trees.filter(([x,,z],i)=>i%3===0&&!track.nearRoad(x,z,6,540));
    const material=new T.MeshStandardMaterial({color:0xff9f71,...terrain.surface("rock_boulder_dry")});
    material.color.multiplyScalar(2.1);
    const rocks=new T.InstancedMesh(terrain.boulder(),material,items.length);
    items.forEach(([x,,z],i)=>{
      const w=5+noise(i+4)*7,h=6+noise(i)*24;
      pole.position.set(x,-h*.14,z);pole.scale.set(w,h,w*(.68+.7*noise(i+7)));
      pole.rotation.set(.17*noise(i),i*.54,0);pole.updateMatrix();rocks.setMatrixAt(i,pole.matrix);
      rocks.setColorAt(i,new T.Color().setScalar(.55+noise(i-4)*.65));
    });
    rocks.castShadow=true;group.add(rocks);
  }else if(route===2){
      group.userData.shanghai=shanghai(T,group,point,mirror,art,terrain.nightPlate());
      const lines=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),track.n);
      for(let i=0;i<track.n;i+=2)for(const d of [-1,1]){
        if(bridgeGap(i))continue;
        const p=track.get(i+1);pole.position.set(...point(i+1,d*9.66,.89));
        pole.rotation.set(0,-p.h,0);pole.scale.set(.077,.049,2.04);pole.updateMatrix();
        lines.setMatrixAt(i+(d+1)/2,pole.matrix);lines.setColorAt(i+(d+1)/2,new T.Color(d>0?0xaf6549:0x597989));
      }
      group.add(lines);
  }
  pole.rotation.set(0,0,0);
  const rail=new T.InstancedMesh(cube,mat(0x929598),track.n);

  for(let i=0;i<track.n;i+=2)for(const d of [-1,1]){
    if(route===2&&bridgeGap(i))continue;
    pole.position.set(...point(i,9.91*d,1.2));pole.scale.set(.06,.86,.06);
    pole.updateMatrix();rail.setMatrixAt(i+(d+1)/2,pole.matrix);
  }
  group.add(rail);
  roadFurniture(T,group,point,terrain,route);
  const gate=new T.Group();group.add(gate);place(gate,{...fresh(),s:36});
  for(const d of [-1,1])block(gate,0x122233,d*8,3,0,.4,6,.45);
  const sign=document.createElement("canvas");sign.width=2048;sign.height=256;
  const ctx=sign.getContext("2d");ctx.scale(2,2);ctx.fillStyle="#112134";ctx.fillRect(0,0,1024,128);
  ctx.fillStyle="#fff";ctx.font="italic 900 82px Arial";ctx.textAlign="center";ctx.fillText(route===5?"NYC    /    NEW YORK":route===4?"北京   /   BEIJING":route===2?"上海   /   SHANGHAI":"A P E X    /    0 "+(route+1),512,89);
  ctx.fillStyle="#ff5422";ctx.fillRect(0,117,1024,11);
  const tex=new T.CanvasTexture(sign);tex.anisotropy=8;tex.colorSpace=T.SRGBColorSpace;
  mesh(gate,new T.PlaneGeometry(16.5,2),new T.MeshBasicMaterial({map:tex}),0,6,0);
  if(route===4)buildBeijing(T,group,point);
  else if(route===5)buildNewYork(T,group,point);
  else trackside(T,group,point,gate,route,art);
  if(hazards[route])group.userData.obstacle=buildObstacle(T,group,point,art,hazards[route]);
  gate.traverse(m=>{if(m.isMesh)m.castShadow=true});
  if(route===4){
    const strip=group.userData.sprint=new T.Group();
    group.add(strip);
    for(const distance of [dragStart,dragEnd]){
      const line=new T.Group();strip.add(line);
      place(line,{...fresh(),s:distance});
      const finish=distance===dragEnd;
      for(const d of [-1,1]){
        block(line,0x142233,d*7.8,3.4,0,.38,6.8,.38);
        block(line,0xf36123,d*7.8,3,.21,.2,5.8,.04);
      }
      for(let i=0;i<24;i++)for(let j=0;j<2;j++)
        block(line,finish&&(i+j)%2?0x172333:0xffffff,(i-11.5)*.54,.018,j*.42,.54,.012,.42);
      if(finish){
        const banner=sign.cloneNode(),pen=banner.getContext("2d");
        pen.fillStyle="#102235";pen.fillRect(0,0,2048,256);
        pen.fillStyle="#ff692d";pen.fillRect(0,235,2048,21);
        pen.fillStyle="white";pen.textAlign="center";pen.font="italic 900 146px Arial";
        pen.fillText("终点   /   FINISH    402 m",1024,171);
        const map=new T.CanvasTexture(banner);map.colorSpace=T.SRGBColorSpace;
        mesh(line,new T.PlaneGeometry(16,2),new T.MeshBasicMaterial({map}),0,6,0);
      }
    }
  }
    scene.add(group);
    // Route animation changes uniforms only. Bake the fixed transforms once.
    group.updateMatrixWorld(true);group.userData.staticWorld=true;
    return group;
  }
  function changeRoute(){
    if(lastRoute===route)return;
    if(lastRoute>=0)landscapes[lastRoute].visible=false;
    landscapes[route]??=buildRoute();
    landscapes[route].visible=true;
    lastRoute=route;
    terrain.setSky(route);
    scene.backgroundIntensity=[1.12,1.32,.35,1.12,1.25,1.16][route];
    scene.fog.color.set([0xbcd1dc,0xffbf90,0x202c42,0xe6f5ff,0xc7d6e3,0xe8c3af][route]);

  }
  // Local exhaust outlets: lateral offsets, height, rear position and bore radius.
  const outlets=[
    [[-.11,0,.11],.412,2.266,.034],
    [[-.286,.286],.605,2.332,.054],
    [[-.089,.089],.27,2.27,.055],
    [[0],.565,2.245,.085],
    [[-.682,.682],.326,2.15,.057],
    [[-.524,.524],.285,2.089,.041],
    [[-.744,-.613,.613,.744],.314,2.337,.038],
    [[-.429,.429,-.429,.429],[.318,.318,.424,.424],2.265,.039],
    [[-.704,-.568,.568,.704],.373,2.297,.047]
  ];
  const jetMap=art.soft("#ffffff"),jetPlane=new T.PlaneGeometry(1,1);
  const plume=new T.CylinderGeometry(.03,1,1,16,16,true);
  plume.translate(0,.5,0);plume.rotateX(Math.PI/2);
  function exhaustEffect(model,id){
    const [ports,y,z,radius]=outlets[id],mount=new T.Group();
    model.root.add(mount);
    const power={value:0},clock={value:0};
    const flame=new T.ShaderMaterial({
      uniforms:{power,clock},transparent:true,depthWrite:false,side:T.DoubleSide,
      forceSinglePass:true,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float clock;
        varying float along;
        varying vec2 ring;
        void main(){
          vec3 p=position;
          along=p.z;
          ring=normalize(p.xy);
          float t=clock*27.-along*10.;
          p.xy*=1.+along*(.47+.24*sin(t+ring.x*4.)+.17*cos(t*1.7+ring.y*3.));
          p.xy+=along*along*vec2(.17*sin(t),.29+.18*cos(t*1.32));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float power,clock;
        varying float along;
        varying vec2 ring;
        void main(){
          float f=along*16.-clock*35.+ring.x*2.;
          float ripple=sin(f)*.13+cos(f*1.73+ring.y*4.)*.12;
          float glow=1.-smoothstep(.04,1.,along+ripple*along);
          vec3 color=mix(vec3(.13,.39,1.25),vec3(.50,.19,.30),smoothstep(.24,.78,along));
          color+=vec3(1.6,1.42,1.03)*exp(-along*10.);
          gl_FragColor=vec4(color,power*glow*(.56+ripple));
          #include <colorspace_fragment>
        }`
    });
    const spill=new T.MeshBasicMaterial({map:jetMap,color:0x779cff,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending});
    const core=new T.SpriteMaterial({map:jetMap,color:0xe3f5ff,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending});
    const jets=ports.map((x,j)=>{
      const jet=new T.Mesh(plume,flame);
      const level=Array.isArray(y)?y[j]:y;
      jet.position.set(x,level,z-.012);mount.add(jet);
      const point=new T.Sprite(core);
      point.position.set(x,level,z+.025);point.scale.setScalar(radius*3.3);mount.add(point);
      const patch=new T.Mesh(jetPlane,spill);
      patch.rotation.x=-Math.PI/2;patch.position.set(x,.034,z+.23);
      patch.scale.set(.75,1.25,1);model.root.add(patch);
      return {jet,patch,j};
    });
    return (b,amount,time,night)=>{
      mount.visible=amount>.018;
      for(const {patch} of jets)patch.visible=mount.visible;
      if(!mount.visible)return;
      const m=b.motion;
      mount.rotation.set(m.pitch,0,m.roll);
      mount.position.set(0,-.42,0).applyQuaternion(mount.quaternion);
      mount.position.y+=.42+m.lift;
      clock.value=time+id*.31;
      const pulse=.84+.11*Math.sin(time*41+id)+.05*Math.cos(time*73);
      power.value=amount*pulse;
      core.opacity=power.value;
      spill.opacity=power.value*(night?.42:.12)/Math.sqrt(ports.length);
      for(const {jet,j} of jets){
        const length=(.28+.22*Math.min(1,b.v/55)+.065*Math.sin(time*54+j*3))*power.value;
        jet.scale.set(radius,radius,length);
        jet.rotation.y=-b.slip*.65+.028*Math.sin(time*26+j);
      }
    };
  }
  let buildCar;
  function prepareCar({paint:color},i,inside){
    const cockpit=fleet[i].cockpit??i;
    const model=i?sportsCar(T,cockpit,reflection,art,false,!inside&&typeof exteriorModels!=="undefined",inside):(buildCar??=loadItalia(T,reflection))(color,0);
    finishCar(T,model,cockpit);
    if(inside&&i&&typeof exteriorModels!=="undefined")fitDriverHood(T,model,getCar(i),i);
    model.root.userData.vehicle=true;
    scene.add(model.root);
    if(!i)mesh(model.root,new T.PlaneGeometry(.405,.101),art.decal("APX  45"+(8-i),"#f3eddf","#182635",82),0,.61,2.234).rotation.x=-.34;

    const shade=mesh(model.root,new T.CircleGeometry(1,32),new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,opacity:.97}),0,.035,0);
    shade.userData.fixed=true;
    shade.rotation.x=-Math.PI/2;shade.scale.set(1.83,3.4,1);
    model.halos=[];
    for(const d of [-1,1]){
      const halo=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.24}));
      halo.position.set([.768,.675,.643,.684,.645,.56,.593,.629,.65][i]*d,[.887,.778,.735,.638,.743,.725,.84,.679,.89][i],[2.11,2.254,2.16,2.14,2.086,2.007,2.22,2.186,2.23][i]);
      halo.scale.set(i?.46:.29,i?.118:.225,1);model.root.add(halo);model.halos.push(halo);
    }
    vehicleRig(T,model,i,art,contact,false);
    if(i===7&&model.shell)mesh(model.shell,new T.PlaneGeometry(.276,.106),art.decal("APEX  07","#101720","#d8ecff",82),0,.545,2.193);
    model.rear=i&&typeof exteriorModels!=="undefined"
      ?exteriorModels[i-1].hubs.slice(2).map(p=>new T.Vector3(...p))
      :model.wheels.filter(w=>w.position.z>0).map(w=>w.position);
    model.exhaust=exhaustEffect(model,i);
    model.particles=0;model.nextWheel=0;
    return model;
  }
  // grid() assigns each driver a unique model, retained at every distance.
  const cars=[],byId=[],cabins=[],preview=fresh();
  const reduced=new WeakMap();
  function rivalDetail(model,compact){
    if(!touch||!!model.compact===compact)return;
    if(!model.lods){
      model.lods=[];
      model.root.traverse(mesh=>{
        if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh)return;
        const full=mesh.geometry;
        if(!reduced.has(full))reduced.set(full,mobileRivalGeometry(T,full));
        const low=reduced.get(full);
        if(full!==low)model.lods.push({mesh,full,low});
      });
    }
    for(const {mesh,full,low} of model.lods)mesh.geometry=compact?low:full;
    model.compact=compact;
  }
  function getCar(id,inside=false){
    const cache=inside&&id?cabins:byId;
    if(!cache[id]){
      const model=prepareCar(fleet[id],id,inside);
      model.root.visible=false;
      cars.push(model);cache[id]=model;
    }
    return cache[id];
  }
  const patrols=[],newPatrol=policeFleet(T,reflection,contact);
  function patrol(i){
    if(!patrols[i]){
      const model=newPatrol(i%2===1,i);
      scene.add(model.root);cars.push(model);patrols[i]=model
    }
    return patrols[i]
  }
  getCar(selected);
  function warmGrid(){
    if(!inMenu||garage||modes[mode].solo)return;
    const next=bots.find(b=>!byId[b.id]);
    if(!next)return;
    rivalDetail(getCar(next.id),touch&&quality===0);
    requestIdleCallback(warmGrid);
  }

  const mist=art.soft("#eff5ff");
  const driftTrail=createDriftTrail(T);
  scene.add(driftTrail.group);
  const smoke=Array.from({length:112},()=>{
    const puff=new T.Sprite(new T.SpriteMaterial({map:mist,transparent:true,opacity:0,depthWrite:false}));
    scene.add(puff);return puff;
  });
  const marks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x161416,transparent:true,opacity:.44,depthWrite:false}),600);
  marks.count=0;marks.frustumCulled=false;scene.add(marks);
  let previousCar,mark=0;
  function rubber(model,driver){
    const {root,rear,previousAxle}=model;
    if(Math.abs(driver.slip)<.13||driver.off||weather.rain+weather.snow>.28){
      model.previousAxle=null;
      return;
    }
    const axle=rear.map(p=>root.localToWorld(new T.Vector3(p.x,.02,p.z)));
    if(previousAxle){
      if(axle[0].distanceTo(previousAxle[0])<.085)return;
      axle.forEach((end,i)=>{
        const start=previousAxle[i],delta=end.clone().sub(start);
        pole.position.copy(start).lerp(end,.5);
        pole.rotation.set(-Math.PI/2,Math.atan2(delta.x,delta.z),0,"YXZ");
        pole.scale.set(.231,delta.length()+.018,1);pole.updateMatrix();
        marks.setMatrixAt(mark++%600,pole.matrix);marks.count=Math.min(mark,600);
      });
      marks.instanceMatrix.needsUpdate=true;
    }
    model.previousAxle=axle;
  }
  function tireEffects(model,driver,elapsed,effect=null,ai=driver!==car){
    const {root,rear}=model;
    if(driver.flight){model.previousAxle=null;model.particles=0;return}
    const sliding=Math.abs(driver.slip)>.14,wet=weather.rain>.22,snow=weather.snow>.22;
    rubber(model,driver);
    if(ai&&!sliding)return;
    // Keep shallow, linked slides readable when three opponents drift together.
    const intensity=ai?clamp((Math.abs(driver.slip)-.14)/.24,0,1):1;
    model.particles+=elapsed*(ai?16+14*intensity:60);
    while(model.particles>=1){
      model.particles--;
      if(driver.v<4||(!wet&&!snow&&!sliding&&!driver.off))continue;
      const p=smoke[tick%smoke.length],wheel=rear[model.nextWheel++%2];tick++;
      p.position.set(wheel.x,.194,wheel.z+.24);
      root.localToWorld(p.position);
      const dust=driver.off&&!snow&&!wet;
      p.userData.fade=wet?6:dust?2.8:3.8;p.userData.rise=wet?.68:.93;
      const size=(.68+noise(tick)*.38)*(sliding?1.19:.77);
      p.scale.set(size,wet?size*.79:size,1);
      p.material.color.set(dust?(route===1?0xe4a668:0xc6ab7c):snow?0xe5f5ff:wet?0xb6d2f6:0xe1e5ed);
      if(!ai&&sliding&&effect){
        const colors=effect.colors;
        p.material.color.set(colors[tick%colors.length]).multiplyScalar(1.65);
      }
      p.material.opacity=(wet?.105:dust?.235:.312)*clamp(driver.v/17,0,1)*(sliding?1:.69)*(ai?.29+.39*intensity:1);
      p.material.rotation=tick*1.89;
    }
  }
  const hazeColor=new T.Color(),snowHaze=new T.Color(0xe2ecf3);
  const flakes=new Float32Array(5200*3);
  for(let i=0;i<flakes.length;i+=3){
    flakes[i]=Math.random()*52-26;flakes[i+1]=(i*3.7581)%21;flakes[i+2]=Math.random()*52-26;
  }
  const flakeGeometry=new T.BufferGeometry();
  flakeGeometry.setAttribute("position",new T.BufferAttribute(flakes,3));
  const snowfall=new T.Points(flakeGeometry,new T.PointsMaterial({color:0xffffff,size:.135,map:mist,transparent:true,opacity:.8,depthWrite:false}));
  // Wrap the immutable particle field around the viewer on the GPU.
  const weatherClock={value:0};
  snowfall.material.onBeforeCompile=shader=>{
    shader.uniforms.weatherClock=weatherClock;
    shader.vertexShader="uniform float weatherClock;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
      vec3 transformed=position;
      transformed.xz+=52.*floor((cameraPosition.xz-position.xz)/52.+.5);
      transformed.y=21.-mod(weatherClock*2.54+position.y,21.);
    `);
  };
  snowfall.frustumCulled=false;
  scene.add(snowfall);
  // Project a dipped-beam pattern with a feathered cut-off and a raised right shoulder.
  const optic=document.createElement("canvas");optic.width=512;optic.height=256;
  const lampCtx=optic.getContext("2d"),pixels=lampCtx.createImageData(512,256);
  for(let j=0;j<256;j++)for(let i=0;i<512;i++){
    const x=i/256-1,y=j/128-1;
    const cutoff=clamp((y+.125+.064*clamp(x*6,0,1))*38,0,1);
    const hotspot=Math.exp(-x*x*6-(y+.039)**2*90);
    const spread=Math.exp(-x*x*2.3-y*y*11);
    const intensity=cutoff*(.76*hotspot+.31*spread)*clamp((1-Math.abs(x))*6,0,1);
    const k=4*(512*j+i);
    pixels.data.set([intensity*237,intensity*246,intensity*255,255],k);
  }
  lampCtx.putImageData(pixels,0,0);
  const pattern=new T.CanvasTexture(optic);
  const beams=[-1,1].map(side=>{
    const beam=new T.SpotLight(0xf5f9ff,240,62,.48,.33,1.47);
    beam.map=pattern;scene.add(beam,beam.target);return {beam,side};
  });
  // Taper raindrops in screen space and fade the tips to avoid bright pixel dashes.
  const drops=new Float32Array(2250*3),rainGeom=new T.InstancedBufferGeometry();
  for(let j=0;j<drops.length;j+=3){
    drops[j+1]=(j*1.6713)%12;drops[j]=Math.random()*40-20;drops[j+2]=Math.random()*40-20;
  }
  rainGeom.setAttribute("position",new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
  rainGeom.setIndex([0,1,2,0,2,3]);
  rainGeom.setAttribute("base",new T.InstancedBufferAttribute(drops,3));
  const rain=new T.Mesh(rainGeom,new T.ShaderMaterial({
    uniforms:{weatherClock,density:{value:0},resolution:{value:new T.Vector2()}},
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`attribute vec3 base;uniform float weatherClock;uniform vec2 resolution;varying vec2 shape;varying float strength;
      void main(){
        vec3 drop=base;
        drop.xz+=40.*floor((cameraPosition.xz-base.xz)/40.+.5);
        drop.y=12.-mod(weatherClock*14.+base.y,12.);
        vec4 p=modelViewMatrix*vec4(drop,1.);
        float d=max(.1,-p.z);
        float seed=fract(sin(drop.x*.7+drop.z*4.)*125.4);
        vec3 axis=mat3(modelViewMatrix)*vec3(.015,.14+.093*seed,-.023);
        vec2 tangent=normalize(axis.xy+vec2(.0001));
        float w=clamp(2.8/d,.46,1.3);
        p.xyz+=axis*position.y;
        vec4 clip=projectionMatrix*p;
        clip.xy+=vec2(-tangent.y,tangent.x)*position.x*w*2.*clip.w/resolution;
        gl_Position=clip;shape=position.xy;
        strength=smoothstep(1.4,4.,d)*(1.-smoothstep(11.,24.,d))*(.27+.73*seed);
      }`,
    fragmentShader:`uniform float density;varying vec2 shape;varying float strength;
      void main(){
        float weight=(1.-shape.x*shape.x)*sin(shape.y*3.14159);
        gl_FragColor=vec4(.48,.61,.78,density*strength*weight);
        #include <colorspace_fragment>
      }`
  }));
  rain.frustumCulled=false;scene.add(rain);
  const hiddenInProbe=[marks,snowfall,rain,driftTrail.group,...smoke];
  let shadowKey="",warmFor=null,lastModel=null;
  let tick=0,follow=0,lastCar=null,lastView=-1,lastFrame=performance.now(),weatherTime=0;
  renderer.domElement.addEventListener("webglcontextrestored",()=>{shadowKey=""});
  let drawWild,showRoadPet;
  const reducePetMotion=matchMedia("(prefers-reduced-motion: reduce)");
  return function render(demo){
    if(demo?.wild){
      const scale=renderRatio(quality,devicePixelRatio,W,H,false)*mobileScale;
      if(scale!==renderer.getPixelRatio()||renderer.domElement.width!==Math.floor(W*scale)||renderer.domElement.height!==Math.floor(H*scale))renderer.setDrawingBufferSize(W,H,scale);
      renderer.shadowMap.enabled=false;
      (drawWild??=royaleScene(T,getCar,terrain,fx,workshopRoad))(renderer,demo.wild);return;
    }
    if(film){
      renderScene({car:film.vehicle,bots:film.cast,viewMode:0,inMenu:false,paused:false,effect:null},false);
      return;
    }
    renderScene(demo||{car,bots,viewMode,inMenu,paused,effect:driftRewards.effect},!!demo);
  };
  function frameBroadcast(camera,p,car,{kind,block,side,phase},portrait){
    const road=track.at(car.s),push=phase/4;
    const width=portrait?12:8;
    if(kind==="赛道旁"){
      const a=track.at(block.s),offset=side*6.5;
      const base=route===2?bridgePose(block)?.height||0:0;
      camera.position.set(a.x+a.cos*offset,base+5.8,-a.z+a.sin*offset);
    }else{
      // Longitudinal offset, lateral offset and height in road coordinates.
      let along=-9+push*2,lateral=side*1.6,height=1.8;
      switch(kind){
        case "空中跟拍":along=-17;lateral=side*(6-5*push);height=22+4*push;break;
        case "高位俯拍":along=-5;lateral=side*3;height=15;break;
        case "车头反拍":along=10+push*3;lateral=side*2;height=2.1+push;break;
        case "弯道跟拍":along=-7;lateral=side*5;height=7;break;
        case "侧后跟拍":along=-6-push*3;lateral=side*4;height=3.7;break;
      }
      camera.position.set(p.x+road.sin*along+road.cos*lateral,p.y+height,p.z-road.cos*along+road.sin*lateral);
    }
    const distance=camera.position.distanceTo(p);
    const span=width*Math.max(1,.72/camera.aspect)+distance*.24;
    camera.fov=clamp(360/Math.PI*Math.atan(span/(2*distance)),12,85);
    camera.lookAt(p.x,p.y+.65,p.z);
  }
  function renderScene({car,bots,viewMode,inMenu,paused,effect},watching){
    const now=performance.now(),elapsed=clamp((now-lastFrame)*.001,0,.08);lastFrame=now;
    if(!paused||inMenu)weatherTime+=elapsed;
    // Bound the multisampled HDR buffers on high-DPI screens.
    const lightMode=touch&&quality===0&&!garage;
    const ratio=renderRatio(quality,devicePixelRatio,W,H,garage)*(lightMode&&!inMenu?mobileScale:1);
    renderer.shadowMap.enabled=!lightMode;
    if(ratio!==renderer.getPixelRatio()||renderer.domElement.width!==Math.floor(W*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(H*renderer.getPixelRatio())){
      renderer.setDrawingBufferSize(W,H,ratio);
    }
    changeRoute();
    const air=!inMenu&&!garage&&!watching&&!film&&session.pursuit?.air;
    if(air&&!renderPatrolFlight)renderPatrolFlight=createPatrolHelicopter(T,scene);
    renderPatrolFlight?.(air,session.elapsed);
    drawPoliceTrap(!inMenu&&!garage&&!watching&&!film&&session.pursuit?.trap);
    if(route===5)landscapes[route].userData.nyDetail(quality);
    if(!garage)terrain.detail(route,quality);
    if(route===4)landscapes[route].userData.sprint.visible=mode==="drag"&&!inMenu&&!garage&&!watching;
    ambient.intensity=route===2&&!garage?.88:1.74;
    if(garage&&!studio){
      studio=showroom(T,art,mirror);scene.add(studio);
      studio.updateMatrixWorld(true);studio.userData.staticWorld=true;
    }
    if(studio)studio.visible=garage;
    terrain.sky.visible=!garage;
    landscapes[route].visible=!garage;
    if(garage){
      scene.fog.density=.001;sun.color.set(0xfff5e8);sun.intensity=1.38;
    }else{
      const {rain:r,snow:s,fog:f}=weather;
      if(route===2)landscapes[route].userData.shanghai(weatherTime,car,bots);
      else landscapes[route].userData.obstacle?.(car,inMenu||watching||!!film);
      const cloud=.94*r+.87*s+f;
      scene.fog.density=[.005,.006,.00195,.007,.00255,.0027][route]+(route===2?.00079:.012)*r+.018*s+.034*f;
      hazeColor.set(route===2?0x212735:0xb9c5ce);
      if(route!==2)hazeColor.lerp(snowHaze,s);
      scene.fog.color.set([0xbcd1dc,0xffbf90,0x161e32,0xe6f5ff,0xc7d6e3,0xe8c3af][route]).lerp(hazeColor,cloud);
      const sky=terrain.sky.material.uniforms;
      sky.cloud.value=cloud;sky.mistColor.value.copy(scene.fog.color);
      updateRoad(landscapes[route]);
      sun.color.set([0xffebca,0xffc287,0x9eb3db,0xd3eaff,0xffe3b9,0xffd199][route]);
      sun.color.lerp(hazeColor,.53*cloud);
      sun.intensity=[3.58,4.2,.85,3.1,3.95,3.72][route]*(1-.61*cloud);
    }
    const flying=raceDrone.active;
    if(flying)viewMode=0;
    const show=inMenu||garage;
    const inside=!show&&viewMode===cockpitView;
    const aerial=!show&&viewMode===heliView;
    camera.fov=show?45:drivingLens(viewMode,car.v,car.boostFx);
    camera.aspect=W/H;camera.clearViewOffset();
    for(const m of cars)m.root.visible=false;
    const current=getCar(selected,inside),root=current.root;
    if(current!==lastModel){
      current.previousAxle=null;current.particles=0;lastModel=current;
    }

    (show?[preview]:[car,...bots]).forEach((b,i)=>{
      if(b.police){
        const unit=patrol(i-1);
        place(unit.root,b);unit.root.visible=true;unit.animate(b,session.elapsed);
        return
      }
      const m=i?getCar(b.id):current;
      rivalDetail(m,lightMode&&i>0);
      if(garage){m.root.position.set(0,0,0);m.root.rotation.set(0,0,0)}else place(m.root,b);
      m.root.visible=show||i>0||viewMode!==3;
      m.paint.color.set(i?b.color:tune.paint);
      m.paint.envMapIntensity=garage?1.08:route===2?1.49:.82;
      const braking=garage?garageLights===2:b.motion.braking;
      const night=film?.index===7?film.t>4.7:garage?garageLights!==0:(route===2||weather.fog+weather.rain+weather.snow>.58);
      m.animate(b,show,night,inside&&i===0);
      m.lights.emissiveIntensity=braking?5.8:night?1.14:.09;
      const flare=show||inside&&!i?0:b.boostFx;
      m.exhaust(b,flare,weatherTime,night);
      m.tailGlow=braking?.49:night?.155:0;
    });
    if(typeof wildPets!=="undefined"){
      const visible=!film&&(show||viewMode<2||aerial||!!playback?.tv);
      (showRoadPet??=wildPets.attach(T,scene))(
        {model:selected,preview:show,steer:show?0:car.motion.steering},root,weatherTime,reducePetMotion.matches,current,visible
      )
    }
    marks.visible=!show;
    // A return to the results screen stays paused, but the demonstration
    // driver's smoke and tyre marks must still be cleared.
    if(previousCar!==car){
      marks.count=mark=0;previousCar=car;
      for(const m of cars){m.previousAxle=null;m.particles=0}
      smoke.forEach(p=>p.material.opacity=0);
    }
    if(!paused){
      for(const puff of smoke){
        if(puff.material.opacity<.01)continue;
        puff.material.opacity*=Math.exp(-elapsed*puff.userData.fade);
        puff.position.y+=elapsed*puff.userData.rise;
        puff.scale.multiplyScalar(Math.exp(elapsed*1.54));
      }
      tireEffects(current,car,elapsed,effect,false);
      for(const [index,bot] of bots.entries()){
        const model=bot.police?patrols[index]:byId[bot.id];
        if(Math.abs(gap(car,bot))<85)tireEffects(model,bot,elapsed);
        else model.previousAxle=null;
      }
    }
    smoke.forEach(m=>m.visible=!show&&m.material.opacity>.01);
    driftTrail.update(current,car,car.flight?null:effect,show,paused?0:elapsed,renderer.domElement.height);
    const portrait=W<=(garage?750:600)&&W<H;
    const desired=aerial?track.at(car.s+6).h:track.at(car.s).h+car.angle*.64;
    if(show||lastCar!==car||viewMode!==lastView)follow=desired;
    else if(!paused)follow+=Math.atan2(Math.sin(desired-follow),Math.cos(desired-follow))*(1-Math.exp(-elapsed*(aerial?3.8:12)));
    lastCar=show?null:car;lastView=viewMode;
    if(garage&&orbit.auto)orbit.angle+=elapsed*.155;
    const h=show?(garage?orbit.angle:track.at(0).h+2.34+.22*Math.sin(performance.now()*.00036)):
      viewMode>=2?track.at(car.s).h+car.angle+car.slip:follow;
    if(film){
      filmCamera(camera,root.position,car);
    }else if(flying){
      raceDrone.pose(camera,root.position,track.at(car.s).h+car.angle);
    }else if(!show&&session.pursuit?.rear){
      const a=track.at(car.s).h+car.angle;
      camera.position.set(root.position.x-Math.sin(a)*2.7,root.position.y+1.65,root.position.z+Math.cos(a)*2.7);
      camera.lookAt(root.position.x-Math.sin(a)*22,root.position.y+.9,root.position.z+Math.cos(a)*22);
      camera.fov=portrait?74:55;
    }else if(inside){
      current.driverEye.getWorldPosition(camera.position);
      current.driverEye.getWorldQuaternion(camera.quaternion);
    }else if(!show&&!watching&&playback?.tv){
      frameBroadcast(camera,root.position,car,broadcastShot(),portrait);
    }else if(aerial){
      // Track the road heading independently of drift and chassis movement.
      helicopterPose(camera,root.position,follow,car.v,session.elapsed,portrait);
    }else{
      const distance=garage?Math.min(8.35,Math.max(orbit.full?5.9:6.23,(orbit.full?9:11)*H/W)):show?(portrait?6.95*H/W:Math.max(6.6,10.65*H/W)):drivingOffset(viewMode);
      if(garage)camera.fov=Math.max(orbit.full?33:38,2*Math.atan((portrait||orbit.full?3.2:W<1100?4.85:4.38)*H/(distance*W))*180/Math.PI);
      const height=garage?orbit.height:show?1.54:views[viewMode].eye+(viewMode===2?car.motion.lift+car.motion.pitch:0);
      const aim=garage?.76:show?.54:views[viewMode].aim;
      const ahead=show?0:viewMode>=2?10:6;
      camera.position.copy(root.position).add(new T.Vector3(-Math.sin(h)*distance,height,Math.cos(h)*distance));
      const lift=root.position.y;
      const pitch=route===2?bridgePose(car)?.pitch||0:0;
      camera.lookAt(root.position.x+Math.sin(h)*ahead,aim+lift+pitch*ahead*.44,root.position.z-Math.cos(h)*ahead);
    }
    camera.zoom=garage?orbit.zoom:1;
    if(watching){
      camera.rotateX(-.115);
      camera.zoom=.88;
    }

    if(garage&&orbit.full)camera.setViewOffset(W,H,W*orbit.dx,H*orbit.dy,W,H);
    if(show&&!(garage&&orbit.full))camera.setViewOffset(W,H,portrait?0:-(garage?Math.min(201,W*.19):W*.205),portrait?H*.23:0,W,H);
    if(!show&&viewMode===2){camera.rotateZ(car.motion.roll*.63);camera.rotateX(car.motion.pitch*.72)}
    camera.updateProjectionMatrix();
    for(const m of cars)if(m.root.visible){
      if(m.faceLights)m.faceLights(camera.position);
      else for(const halo of m.halos)halo.material.opacity=m.tailGlow;
    }
    for(const {beam,side} of beams){
      beam.visible=garage?garageLights!==0:route===2||weather.fog+weather.rain+weather.snow>.58;
      if(!beam.visible)continue;
      const [spacing,height,z]=current.frontOptic;
      beam.intensity=garage?80:790;
      beam.distance=garage?9:65;
      root.localToWorld(beam.position.set(side*spacing,height,Math.min(z-.32,-2.37)));
      const steer=garage?0:car.motion.steering;
      root.localToWorld(beam.target.position.set(side*1.36+steer*3.6,-.28,-13.4));
    }
    weatherClock.value=weatherTime;
    snowfall.visible=!garage&&weather.snow>.001;
    snowfall.material.opacity=.93*weather.snow;
    if(snowfall.visible){
      const time=weatherTime;
      snowfall.position.x=1.65*Math.sin(time*.79);
      flakeGeometry.setDrawRange(0,quality===0?2400:flakes.length/3);
    }
    rain.visible=weather.rain>.001&&!garage;
    rain.material.uniforms.density.value=.47*weather.rain;
    renderer.getDrawingBufferSize(rain.material.uniforms.resolution.value);
    rainGeom.instanceCount=quality===0?950:drops.length/3;
    sun.target.position.copy(root.position);
    sun.position.copy(root.position).add(new T.Vector3(-52,garage?108:route===1?22:57,-54));
    updateVisibleScene(scene);
    mirror.update(garage?studio:landscapes[route],cars,root,hiddenInProbe,lightMode);
    // Orbiting the camera leaves the sun and all shadow casters stationary.
    const key=show?[garage,route,selected,terrain.revision,quality].join("/"):null;
    renderer.shadowMap.autoUpdate=!show||key!==shadowKey;
    shadowKey=key;
    if(inMenu&&!garage&&!modes[mode].solo&&warmFor!==bots&&typeof requestIdleCallback==="function"){
      warmFor=bots;requestIdleCallback(warmGrid);
    }
    fx(show);
    renderer.shadowMap.autoUpdate=true;
  };
}

















