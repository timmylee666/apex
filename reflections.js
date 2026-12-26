"use strict";
function reflections(T,renderer,scene,cam,terrain){
  const mirror=new T.PerspectiveCamera(),water=new T.WebGLRenderTarget(640,360);
  const mirrorVP=new T.Matrix4(),wet={value:0},snowCover={value:0};
  const probeTarget=new T.WebGLCubeRenderTarget(touch?128:256,{type:renderer.extensions.has("EXT_color_buffer_float")?T.HalfFloatType:T.UnsignedByteType});
  const probe=new T.CubeCamera(.1,850,probeTarget);
  let last=-2,revision=-1,location=new T.Vector3(0,-100,0);
  function pavement(zone){
    const maps=terrain.surface("aerial_asphalt_01");
    const mat=new T.MeshStandardMaterial({...maps,vertexColors:true,side:T.DoubleSide,roughness:zone===2?.31:.76});
    mat.normalScale.setScalar(zone===2?.41:.77);
    {
      mat.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{mirrorTexture:{value:water.texture},mirrorVP:{value:mirrorVP},wet,snowCover});
        s.vertexShader="varying vec4 projected; uniform mat4 mirrorVP;\n"+s.vertexShader.replace("#include <project_vertex>",
          "#include <project_vertex>\n projected=mirrorVP*modelMatrix*vec4(transformed,1.);");
        s.fragmentShader="varying vec4 projected; uniform sampler2D mirrorTexture;uniform float wet;uniform float snowCover;\n"+s.fragmentShader.replace("#include <opaque_fragment>",`
          #ifdef TRACK_SURFACE
            vec2 uvFine=mat2(2.27,1.19,-1.19,2.27)*vMapUv;
            float aggregate=texture2D(map,uvFine).g;
            float patches=texture2D(map,vMapUv*.197+vec2(.13,.47)).r;
            float lanes=abs(vMapUv.x*8.);
            float rubber=1.-smoothstep(.10,.52,abs(abs(lanes-2.23)-.83)+.32*patches);
            float coarse=mix(.84,1.13,smoothstep(.014,.15,patches));
            outgoingLight*=coarse*(1.-.135*rubber)*clamp(.83+2.4*aggregate,.80,1.36);
            outgoingLight*=1.-.22*smoothstep(5.95,6.55,lanes);
            vec2 trackMetres=vMapUv*8.;
            float detailFade=1.-smoothstep(.04,.22,length(fwidth(trackMetres)));
            float stone=texture2D(map,mat2(5.6,2.3,-2.3,5.6)*vMapUv).g;
            float lineShift=.065*sin(trackMetres.y*.087)+.025*sin(trackMetres.y*.31);
            float treadWear=1.-smoothstep(.07,.23,abs(abs(lanes-2.23)-.83+lineShift));
            float tarLine=abs(mod(trackMetres.y+patches*.6,27.)-13.5);
            float tarSeal=(1.-smoothstep(.012,.053,tarLine))*smoothstep(.025,.12,patches);
            outgoingLight*=mix(1.,clamp(.83+1.82*stone-.11*treadWear-.31*tarSeal,.55,1.36),detailFade);
            #ifdef BEIJING_ROAD
              float offsetBJ=abs(mod(vMapUv.x*8.+2.2,4.4)-2.2);
              float tyreBJ=1.-smoothstep(.08,.55,abs(offsetBJ-.83)+.14*aggregate);
              float wearBJ=smoothstep(.025,.22,patches);
              float seamBJ=abs(fract(vMapUv.y*.29)-.5);
              float fadedBJ=1.-smoothstep(.0009,.0018+fwidth(seamBJ),seamBJ);
              outgoingLight*=1.-tyreBJ*(.055+.14*wearBJ)-.13*fadedBJ;
              outgoingLight*=mix(vec3(.79,.83,.88),vec3(1.),smoothstep(.0,.67,wearBJ));
            #endif
          #endif
          if(snowCover>.0){
            float grain=texture2D(map,vMapUv*.45).r;
            float lane=abs(abs(vMapUv.x*8.)-2.35);
            float packed=smoothstep(.11,.47,abs(lane-.82)+grain*.58);
            float cover=snowCover*clamp(.14+grain*1.3+packed*.74,.0,.95);
            outgoingLight=mix(outgoingLight,vec3(.66,.77,.86)*(.56+outgoingLight*1.05),cover);
          }
          #ifdef SHANGHAI_LIGHTS
            // Local road coordinates in metres. Integrate distant features over a pixel.
            vec2 m=vMapUv*8.;
            float footprint=max(.001,length(fwidth(m)));
            float closeUp=1.-smoothstep(.045,.28,footprint);
            float grit=texture2D(map,mat2(.79,-.52,.52,.79)*vMapUv+.67).r;
            float mottling=smoothstep(.015,.115,patches+.36*grit);
            outgoingLight*=mix(.69,1.08,mottling)*vec3(.81,.91,1.);
            float joint=abs(mod(m.y+4.,36.)-18.);
            float seam=abs(lanes-3.04+.035*(grit-.08));
            float crack=1.-smoothstep(.009,.027+footprint,min(joint,seam));
            outgoingLight*=1.-.49*crack*closeUp;
            // Recessed service covers and slotted edge drains.
            vec2 q=vec2(m.x-4.34,mod(m.y+17.,84.)-42.);
            float radius=length(q);
            float rim=1.-smoothstep(.341,.35+footprint,radius);
            float rings=1.-smoothstep(.006,.011+footprint,abs(radius-.302));
            float tread=step(.52,fract((q.x+q.y)*19.))*step(.5,fract((q.x-q.y)*19.));
            outgoingLight=mix(outgoingLight,vec3(.012,.016,.022)*(.53+.68*tread+1.65*rings),rim*closeUp);
            vec2 drain=vec2(lanes-6.04,mod(m.y+7.,24.)-12.);
            float grate=1.-smoothstep(0.,.008+footprint,max(abs(drain.x)-.144,abs(drain.y)-.42));
            outgoingLight*=1.-grate*closeUp*(.43+.53*step(.34,fract(drain.y*14.)));
            float alongLamp=mod(m.y+12.,24.)-12.;
            vec2 offsets=vec2(m.x-5.6,m.x+5.6);
            vec2 incidence=1./(1.+offsets*offsets*.034+alongLamp*alongLamp*.014);
            vec3 streetLight=vec3(1.,.83,.63)*incidence.x*incidence.x+vec3(.87,.91,1.)*incidence.y*incidence.y;
            float grainLight=clamp(.31+5.3*aggregate+1.55*grit,.38,1.56);
            outgoingLight+=streetLight*grainLight*(.056-.031*wet)*(1.-.31*rubber)*(1.-.6*grate*closeUp);
            outgoingLight*=1.-.41*smoothstep(5.6,6.48,lanes);
          #endif
          if(wet>.0&&projected.w>.0){
            vec2 coord=projected.xy/projected.w*.5+.5;
            vec2 ripple=texture2D(normalMap,vNormalMapUv*vec2(.5,2.)).rg-.5;
            vec2 noise=texture2D(map,vMapUv*.27).rg;
            float pool=smoothstep(.016,.13,noise.x);
            // Thin water film in wheel tracks, streaked specular reflections in deeper water.
            float lateral=abs(vMapUv.x*8.);
            float wear=1.-smoothstep(.11,.53,abs(abs(lateral-2.35)-.82));
            pool*=1.-.47*wear;
            #ifdef SHANGHAI_LIGHTS
              pool=smoothstep(.16,.83,.52*pool+.43*mottling+.28*wet-.17*rubber);
              pool*=1.-.75*grate*closeUp;
              ripple+=.42*(texture2D(normalMap,vNormalMapUv*2.73).rg-.5);
            #endif
            outgoingLight*=1.-.095*wear;
            ripple*=mix(1.2,.32,pool);
            coord+=ripple*vec2(.016,.115)*min(wet,1.)+(.062-noise)*vec2(.014,.095)*min(wet,1.);
            float fres=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
            vec3 reflected=texture2D(mirrorTexture,coord).rgb;
            if(wet>.03){
              vec2 spread=vec2(.0004,.002+.009*(1.-pool))*wet;
              reflected=reflected*.54+.23*(texture2D(mirrorTexture,coord-spread).rgb+texture2D(mirrorTexture,coord+spread).rgb);
            }
            #ifdef SHANGHAI_LIGHTS
              vec2 tail=vec2(0.,.006+.025*(1.-pool));
              vec3 streak=(texture2D(mirrorTexture,coord+tail).rgb+texture2D(mirrorTexture,coord-tail).rgb)*.5;
              reflected=mix(reflected,streak,.43-.27*pool);
              reflected=mix(streak,reflected,smoothstep(.06,.6,wet));
              float film=mix(.012,.94,wet*wet)*(.19+.81*pool);
              outgoingLight=outgoingLight*(1.-.32*wet)+reflected*film*(.084+.78*fres);
            #else
            if(wet<.03){
              vec2 d=vec2(.0019,.0033);
              reflected=(reflected*2.+texture2D(mirrorTexture,coord+d).rgb+texture2D(mirrorTexture,coord-d).rgb+texture2D(mirrorTexture,coord+vec2(d.x,-d.y)).rgb+texture2D(mirrorTexture,coord+vec2(-d.x,d.y)).rgb)/6.;
              outgoingLight=outgoingLight*.84+reflected*(.055+.23*fres);
            }else outgoingLight=mix(outgoingLight,outgoingLight*.79+reflected*(.12+.57*fres)*(.44+pool*.78),wet);
            #endif
          }
          #include <opaque_fragment>`);
      };
    }
    return mat;
  }
  function update(group,allCars,root,hide,lightMode=false){
    const moved=location.distanceToSquared(root.position);
    const zone=garage?-1:route*1000+Math.round(5*weather.fog)*100+Math.round(5*weather.rain)*10+Math.round(5*weather.snow);
    snowCover.value=garage?0:weather.snow;
    const snap=zone!==last||revision!==terrain.revision||(!lightMode&&moved>(quality>=2?18:54)**2);
    const reflect=(garage||route===2||weather.rain>.03)&&quality>0;
    wet.value=0;
    if(!snap&&!reflect)return;
    const auto=renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate=false;
    if(snap){
      const objects=allCars.map(c=>c.root).concat(hide);
      const visible=objects.map(o=>o.visible);
      objects.forEach(o=>o.visible=false);
      probe.position.copy(root.position);probe.position.y=1.34;
      probe.update(renderer,scene);
      objects.forEach((o,i)=>o.visible=visible[i]);

      last=zone;revision=terrain.revision;location.copy(root.position);
    }
    drawMirror(group,scene,cam,reflect,0);
    renderer.shadowMap.autoUpdate=auto;
  }
  function workshop(group,scene,cam){
    snowCover.value=weather.snow;wet.value=0;
    if(!quality||route!==2&&weather.rain<=.03)return;
    const auto=renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate=false;
    try{drawMirror(group,scene,cam,true,group.position.y)}
    finally{renderer.shadowMap.autoUpdate=auto}
  }
  function drawMirror(group,scene,cam,reflect,elevation){
    if(reflect){
      const w=quality===3?Math.max(1,Math.round(Math.min(1920,renderer.domElement.width*.88,1440*cam.aspect))):Math.round(Math.min(1750,renderer.domElement.width)*(quality===2?.78:.45));
      water.setSize(w,Math.max(1,Math.round(w/cam.aspect)));
      mirror.copy(cam);
      mirror.position.y=2*elevation-cam.position.y;
      const dir=cam.getWorldDirection(new T.Vector3());dir.y*=-1;
      mirror.up.set(0,-1,0);mirror.lookAt(dir.add(mirror.position));
      mirror.updateMatrixWorld();mirrorVP.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
      const surfaces=group.userData.hiddenInMirror;
      surfaces.forEach(m=>m.visible=false);
      renderer.setRenderTarget(water);renderer.render(scene,mirror);renderer.setRenderTarget(null);
      surfaces.forEach(m=>m.visible=true);wet.value=garage?.024:route===2?.045+weather.rain*.9:weather.rain;
    }

  }
  return {pavement,update,workshop,environment:probeTarget.texture,texture:water.texture,mirrorVP};
}

