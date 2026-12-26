"use strict";
// Fit a digital face inside the centre gauge, behind the steering wheel.
function instrumentCluster(T,body,id,origin){
  const dial=new T.Group();
  body.add(dial);
  const radius=id?.055:.052;
  if(id){
    dial.position.set(-.36,.856-origin,-.401);
    dial.rotation.x=-.40;
    const housing=new T.Mesh(new T.CylinderGeometry(radius+.005,radius+.006,.094,48),
      new T.MeshStandardMaterial({color:0x171c23,roughness:.55}));
    housing.rotation.x=Math.PI/2;
    housing.position.z=-.048;
    dial.add(housing);
    dial.add(new T.Mesh(new T.TorusGeometry(radius,.003,8,48),
      new T.MeshStandardMaterial({color:0x818793,metalness:.5})));
  }else{
    // Match the slope and centre of the 458's original yellow dial.
    dial.position.set(-.3457,.821-origin,-.667);
    dial.rotation.x=-.173;
  }
  function screen(geometry,group,size){
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext("2d");
    ctx.translate(size/2,size/2);ctx.scale(size/256,size/256);
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,toneMapped:false}));
    group.add(mesh);
    return {mesh,ctx,map,last:null};
  }
  const centre=screen(new T.CircleGeometry(radius,96),dial,512);
  const sides=[-1,1].map(side=>{
    const panel=screen(id?new T.CircleGeometry(.043,64):new T.PlaneGeometry(.095,.071),body,256);
    if(id){
      // Sit in front of the original side dials and their fixed needles.
      panel.mesh.position.set(-.36+side*.098,.792-origin,-.408);
    }else{
      panel.mesh.position.set(-.3457+side*.13,.797-origin,-.651);
      panel.mesh.rotation.x=-.173;
    }
    return panel;
  });
  return (inside,b)=>{
    dial.visible=sides[0].mesh.visible=sides[1].mesh.visible=inside;
    if(!inside)return;
    const speed=Math.round(b.v*3.6),revs=Math.round((b.rpm??0)/25);
    const key=speed*1000+revs;
    if(centre.last!==key){
      drawInstrument(centre.ctx,b,id);
      centre.map.needsUpdate=true;centre.last=key;
    }
    for(let i=0;i<2;i++){
      const panel=sides[i];
      const value=i?Math.round(b.nitro*100)+Number(b.boosting)*101:
        (b.gear??0)*1000+Math.round((b.rpm??0)/10);
      if(panel.last===value)continue;
      drawAuxiliary(panel.ctx,b,id,!!i);
      panel.map.needsUpdate=true;panel.last=value;
    }
  };
}

// Separate the sprung mass from the contact patches and steering pivots.
let makeGlove;
function vehicleRig(T,model,id,art,contact,distant){
  const {root,wheels,paint}=model,body=new T.Group();
  for(const obj of [...root.children])if(!wheels.includes(obj)&&!obj.userData.fixed)body.add(obj);
  root.add(body);
  const steeringWheel=new T.Group();
  steeringWheel.position.set(id?-.36:-.346,id?.787:.799,id?-.357:-.362);
  steeringWheel.rotation.x=-.29;
  body.add(steeringWheel);
  for(const part of model.steeringParts)steeringWheel.attach(part);
  const origin=.42;body.children.forEach(obj=>obj.position.y-=origin);
  body.position.y=origin;
  model.bodyPivot=body;model.bodyOrigin=origin;
  const seat=new T.Group();body.add(seat);
  seat.position.set(id?-.36:-.345,-origin,id?0:.012);
  const cloth=new T.MeshStandardMaterial({color:0x141820,roughness:.84});
  const helmet=new T.MeshPhysicalMaterial({color:0xf1efe5,clearcoat:1,roughness:.21,envMap:paint.envMap});
  const visor=new T.MeshPhysicalMaterial({color:0x1b334a,roughness:.09,metalness:.9,clearcoat:1,envMap:paint.envMap});
  const stripe=new T.MeshStandardMaterial({color:0xf2380b,roughness:.39});
  const ball=new T.SphereGeometry(1,distant?10:24,distant?8:16);
  function oval(parent,material,x,y,z,a,b,c){
    const m=new T.Mesh(ball,material);
    m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m;
  }
  const neck=new T.Group();seat.add(neck);
  neck.position.set(0,[.994,.912,.995,.95,.912,.995,.995,.95,.995][id],.094);
  oval(neck,helmet,0,0,0,.128,.144,.155);
  oval(neck,cloth,0,.009,-.032,.132,.073,.148);
  oval(neck,visor,0,.013,-.045,.128,.055,.141);
  oval(neck,stripe,0,.04,0,.027,.108,.139);
  oval(neck,cloth,0,-.111,0,.117,.034,.131);
  oval(seat,cloth,0,.714,.133,.189,.249,.129).rotation.x=.19;
  const hands=[],wrist=new T.Vector3(),axis=new T.Vector3(0,0,1),direction=new T.Vector3();
  for(const d of [-1,1]){
    oval(seat,stripe,d*.105,.72,.033,.025,.159,.023).rotation.x=.19;
    oval(seat,cloth,.192*d,.723,.04,.064,.146,.08).rotation.x=.71;

    if(model.exteriorOnly)continue;
    const {glove,arm}=(makeGlove??=racingGloves(T))(d);
    seat.add(glove,arm);
    const grip=new T.Quaternion().setFromAxisAngle(axis,d*(id===2?.185:.115));
    hands.push({d,arm,glove,grip,elbow:new T.Vector3(.212*d,.656,-.057)});
  }
  const shade=new T.MeshBasicMaterial({map:contact,transparent:true,opacity:.95,depthWrite:false});
  for(const w of wheels){
    const patch=new T.Mesh(new T.PlaneGeometry(.68,.96),shade);
    patch.position.set(w.position.x,.036,w.position.z);
    patch.rotation.x=-Math.PI/2;root.add(patch);
  }
  // Subtle metallic grain in object coordinates so it moves with the panels.
  if(!distant){
    if(id===7)paint.customProgramCacheKey=()=>"chiron-body";
    model.rainFilm={value:0};
    paint.onBeforeCompile=s=>{
      s.uniforms.rainFilm=model.rainFilm;
      s.vertexShader="varying vec3 localPaint;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nlocalPaint=position;");
      s.fragmentShader="uniform float rainFilm;varying vec3 localPaint;\n"+s.fragmentShader.replace("#include <roughnessmap_fragment>",`
        #include <roughnessmap_fragment>
        vec3 seed=floor(localPaint*385.);
        float grain=fract(sin(dot(seed,vec3(12.9898,78.233,31.691)))*43758.5453);
        float closeRange=1.-smoothstep(2.,9.,length(vViewPosition));
        roughnessFactor+=closeRange*(grain-.5)*.066;
        diffuseColor.rgb*=1.+closeRange*(grain-.5)*.065;
        roughnessFactor-=.043*rainFilm;
        ${id===7?chironFinish:""}
      `);
    };
  }
  const lamps=[];
  // Lens centres measured in the local space of each shell.
  const [spacing,level,nose]=model.frontOptic=[[.676,.608,-1.858],[.711,.537,-1.892],[.677,.675,-1.773],[.693,.557,-1.902],[.652,.578,-1.885],[.604,.628,-1.841],[.686,.655,-2.135],[.753,.622,-1.93],[.69,.742,-2.014]][id];
  const flare=document.createElement("canvas");flare.width=flare.height=128;
  const ctx=flare.getContext("2d"),falloff=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [r,a] of [[0,1],[.09,.85],[.23,.27],[.55,.074],[1,0]])falloff.addColorStop(r,"rgba(201,226,255,"+a+")");
  ctx.fillStyle=falloff;ctx.fillRect(0,0,128,128);
  const glow=new T.CanvasTexture(flare);
  const emitter=new T.MeshBasicMaterial({color:new T.Color(3.6,4,4.4)});
  const projectors=[];
  for(const d of [-1,1]){
    const lamp=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    lamp.position.set(d*spacing,level-origin,nose-.052);
    lamp.scale.set(.63,.38,1);body.add(lamp);lamps.push(lamp);
    if(!distant){
      const light=oval(body,emitter,d*spacing,level-origin,nose,.032,.028,.026);
      if(id===7||id===8)light.visible=false;else projectors.push(light);
    }
  }
  const redSpill=new T.MeshBasicMaterial({map:art.soft("#ff1609"),transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const poolShape=new T.PlaneGeometry(1.3,2.07);
  for(const d of [-1,1]){
    const pool=new T.Mesh(poolShape,redSpill);
    pool.position.set(d*.645,.028,2.27);
    pool.rotation.x=-Math.PI/2;root.add(pool);
  }
  const base=fleet[id].wheelbase;
  model.driverEye=new T.Object3D();
  model.driverEye.position.set(0,[1.045,.993,1.07,1.026,.993,1.07,1.07,1.026,1.095][id],-.035);
  model.driverEye.rotation.x=-.087;
  seat.add(model.driverEye);
  const instrument=distant||model.exteriorOnly?null:instrumentCluster(T,body,id,origin);
  const exterior=model.exteriorOnly?buildExterior(T,id,paint,model.lights):null;
  if(exterior){
    model.shell=exterior.shell;
    root.add(exterior.root);
    // Keep the original light sprites animated when the cockpit mesh is hidden.
    const lightRig=new T.Group();
    root.add(lightRig);
    lightRig.add(...lamps,...model.halos,...projectors);
    exterior.lightRig=lightRig;
  }
  // Only the visible side of the car should produce glare.
  const eye=new T.Vector3(),lightUp=new T.Vector3(0,1,0);
  model.faceLights=position=>{
    eye.copy(position).sub(root.position).applyAxisAngle(lightUp,-root.rotation.y);
    const length=Math.max(.001,Math.hypot(eye.x,eye.z));
    const x=eye.x/length,z=eye.z/length;
    for(const lamp of lamps){
      const facing=clamp(-z+Math.sign(lamp.position.x)*x*.54,0,1);
      lamp.material.opacity=model.headGlow*facing*facing*(id===7?.34:1);
      lamp.visible=lamp.material.opacity>.001;
    }
    for(const halo of model.halos){
      const facing=clamp(z+Math.sign(halo.position.x)*x*.6,0,1);
      halo.material.opacity=model.tailGlow*facing*facing;
      halo.visible=halo.material.opacity>.001;
    }
  };
  model.animate=(b,show,night,inside=false)=>{
    const m=b.motion;
    if(model.rainFilm)model.rainFilm.value=garage?0:weather.rain;
    body.rotation.set(m.pitch,0,m.roll);
    body.position.y=origin+m.lift;
    seat.visible=!show;
    neck.visible=!inside;
    instrument?.(inside,b);
    if(model.glazed)model.glazed.visible=!inside;
    if(!exterior||inside){
      neck.rotation.set(m.pitch*1.25,-m.steering*.72+b.slip*.38,-m.roll*1.6);      steeringWheel.rotation.z=wheelTurn(m.steering);      for(const {d,elbow,arm,glove,grip} of hands){        glove.quaternion.copy(steeringWheel.quaternion).multiply(grip);
        glove.position.set(d*(id?.144:.163),0,0).applyQuaternion(glove.quaternion)
          .add(steeringWheel.position).sub(seat.position);
        wrist.set(d*.007,-.021,.077).applyQuaternion(glove.quaternion).add(glove.position);
        arm.position.copy(wrist);
        arm.quaternion.setFromUnitVectors(axis,direction.subVectors(elbow,wrist).normalize());
        arm.scale.z=elbow.distanceTo(wrist);      }
    }
    for(const w of wheels){
      const front=w.position.z<0,side=w.position.x>0?1:-1;
      const i=(front?0:2)+(side>0?1:0);
      (w.userData.rotor||w).rotation.x=-(m.travel[i]/w.position.y)%(2*Math.PI);
      w.rotation.y=front?-Math.atan2(base*Math.tan(m.steering),base-w.position.x*Math.tan(m.steering)):0;
    }
    if(exterior){
      exterior.root.visible=!inside;
      exterior.lightRig.position.copy(body.position);
      exterior.lightRig.quaternion.copy(body.quaternion);
      body.visible=inside;
      for(const w of wheels)w.visible=inside;
      if(!inside)exterior.update(m,wheels,night);
    }
    // Headlight glare faces oncoming viewers. Keep it out of the driver's camera.
    model.headGlow=night&&(show||b!==car)?(garage?1.05:.94):0;
    if(model.led)model.led.emissiveIntensity=night?3.1:.04;
    for(const light of projectors)light.visible=night&&!inside;

    const braking=garage?garageLights===2:m.braking;
    redSpill.opacity=braking?(night?.176:.075):night?.028:0;
  };
}


