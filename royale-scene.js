"use strict";
function royaleScene(T,getCar,art,fx,workshopRoad){
 let height=Wilds.height,road=Wilds.road,custom;
 const roaming={value:0};
 const {range}=Wilds,scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.12,4700);
 const landGroup=new T.Group();scene.add(landGroup);
 scene.background=new T.Color(0xa4d6ed);
 scene.fog=new T.FogExp2(0xcad9e3,.00142);
 scene.add(new T.HemisphereLight(0xc6ddff,0xc5a37c,1.24));
 const sun=new T.DirectionalLight(0xffe6c4,2.53);sun.position.set(-420,380,-220);scene.add(sun);scene.add(sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-48,top:48,near:2,far:300});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;sun.shadow.bias=-.00018;
 const field=new Uint8Array(256*256);
 let skySeed=456;
 for(let i=0;i<field.length;i++){skySeed=Math.imul(skySeed,1664525)+1013904223;field[i]=skySeed>>>24}
 const noise=new T.DataTexture(field,256,256,T.RedFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter;
 noise.generateMipmaps=true;noise.needsUpdate=true;
 const panorama={value:art.skyTexture(0)};
 const sunlight=new T.Vector3(-85,78,-65).normalize();
 const skyCode=`
 uniform sampler2D panorama;
 vec3 daylight(vec3 d){
   vec2 uv=vec2(.911+atan(d.z,d.x)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/3.141593);
   vec3 hdr=texture2D(panorama,uv).rgb;
   return mix(vec3(.71,.81,.9),min(vec3(5.),hdr*vec3(1.22,1.34,1.46)),smoothstep(.0,.26,d.y));
 }`;
 const sky=new T.Mesh(new T.SphereGeometry(4200,32,18),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{panorama,sunDir:{value:sunlight}},
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:skyCode+`varying vec3 v;uniform vec3 sunDir;void main(){
     vec3 d=normalize(v);
     float k=max(0.,dot(d,sunDir));
     gl_FragColor=vec4(daylight(d)+vec3(1.,.76,.43)*(.36*pow(k,15.)+2.*pow(k,550.)+6.*pow(k,9500.)),1.);
     #include <colorspace_fragment>
   }`
 }));scene.add(sky);
 // A continuous asphalt network evaluated in world space so junctions are flush.
 // Layered ridge silhouette behind the playable mountains.
 const peaks=new T.Group();scene.add(peaks);
 const rockMaterial=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
 rockMaterial.onBeforeCompile=shader=>{
   shader.uniforms.grain={value:noise};
   shader.vertexShader="varying vec3 ridgePoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nridgePoint=position;");
   shader.fragmentShader="uniform sampler2D grain;varying vec3 ridgePoint;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
     #include <color_fragment>
     vec2 uvRock=ridgePoint.xz*.00025+ridgePoint.y*vec2(.00031,-.00018);
     float strata=texture2D(grain,uvRock).r;
     float grit=texture2D(grain,uvRock*2.65+strata*.009).r;
     float frost=smoothstep(410.,520.,ridgePoint.y+strata*163.+grit*84.-125.);
     vec3 slate=diffuseColor.rgb*vec3(.74,.83,.98)*(.74+.38*strata+.19*grit);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(slate,mix(diffuseColor.rgb,vec3(.96,.97,1.),.5),frost),smoothstep(25.,235.,ridgePoint.y));
   `)
 };
 for(let layer=0;layer<2;layer++){
   const vertices=[],colors=[],faces=[],n=1152,rows=19;
   const dark=new T.Color(layer?0x637c9a:0x405f69),sunlit=new T.Color(layer?0xb1bfce:0x9fa89e);
   const snow=new T.Color(0xfff9ed),mist=new T.Color(0xcad9e3);
   function ridge(a,t){
     const u=a+.055*Math.sin(9*a+layer)*(1-t)+layer;
     const mass=.56+.28*Math.cos(3*u-1)+.16*Math.sin(5*u);
     const crest=layer?180+mass*(510+145*Math.sin(7*u)+86*Math.sin(19*u)+47*Math.cos(45*u)+21*Math.cos(111*u)+11*Math.sin(243*u)):
       175+94*Math.sin(4*u+.8)+43*Math.cos(11*u)+18*Math.sin(29*u)+7*Math.cos(83*u);
     const detail=46*Math.abs(Math.sin(38*u+3*t))+24*Math.abs(Math.sin(91*u-7*t))+12*Math.sin(209*u+14*t)+6*Math.sin(440*u-17*t);
     return -245+(crest+245)*t+(detail-45)*(layer?1:.25)*(1.8-t)
   }
   for(let i=0;i<=n;i++){
     const a=2*Math.PI*i/n;
     for(let j=0;j<rows;j++){
       const t=j/(rows-1),dist=1470+layer*710+1050*t,h=ridge(a,t);
       vertices.push(Math.cos(a)*dist,h,Math.sin(a)*dist);
       const slope=(ridge(a+.002,t)-ridge(a-.002,t))/(.004*dist);
       const rise=(ridge(a,t+.02)-ridge(a,t-.02))/42;
       const light=Math.max(0,(.72+slope*(.42*Math.cos(a)-.76*Math.sin(a))+rise*(.76*Math.cos(a)+.42*Math.sin(a)))/Math.hypot(1,rise,slope));
       const ice=T.MathUtils.smoothstep(h-44*Math.abs(slope)+25*Math.sin(a*79+t*7),415,498);
       const tint=dark.clone().lerp(sunlit,Math.min(1,light)).lerp(snow,ice*(.44+.52*light));
       tint.lerp(mist,.06+layer*.18+.69*(1-T.MathUtils.smoothstep(h,-60,layer?420:205)));
       colors.push(...tint.toArray());
       const v=i*rows+j;if(i&&j)faces.push(v,v-1,v-rows-1,v,v-rows-1,v-rows)
     }
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(faces);
   peaks.add(new T.Mesh(geo,rockMaterial))
 }
 const asphaltMaps=art.surface("aerial_asphalt_01"),forestMaps=art.surface("forest_ground_04");
 const high={value:0},clock={value:0};
 // Project onto the rendered ground, including slopes and jump crests.
 const contactPose={value:new T.Vector4()},contactWheels={value:new T.Vector4()},contactLift={value:0};
 // Pack local offsets, patch type and orientation for the ground shader.
 const {roughSize,townSize,limit:mapEdge}=Wilds;
 const roughData=new Uint8Array(roughSize*roughSize*4);
 Wilds.roughGrid.forEach((p,i)=>{
   if(p)roughData.set([(p.x+mapEdge)%128,(p.z+mapEdge)%128,p.kind,p.swap?255:0],4*i)
 });
 const roughMap=new T.DataTexture(roughData,roughSize,roughSize);
 roughMap.needsUpdate=true;
 const footprintData=new Uint8Array(64*64*4);
 for(const b of Wilds.blocks){
   const index=(Math.floor(b.x/100)+32)+64*(Math.floor(b.z/100)+32);
   footprintData.set([b.w,b.d,Math.round(b.h),255],4*index)
 }
 const lotMap=new T.DataTexture(footprintData,64,64);lotMap.needsUpdate=true;
 const townMap=new T.DataTexture(Wilds.urbanGrid,townSize,townSize,T.RedFormat);
 townMap.unpackAlignment=1;townMap.minFilter=townMap.magFilter=T.LinearFilter;townMap.needsUpdate=true;
 const land=new T.MeshLambertMaterial({color:0xffffff});
 land.onBeforeCompile=shader=>{
   shader.vertexShader="varying vec3 valley;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvalley=(modelMatrix*vec4(position,1.)).xyz;");
   Object.assign(shader.uniforms,{lotMap:{value:lotMap},townMap:{value:townMap},roughMap:{value:roughMap},stuntZone:{value:new T.Vector4(Wilds.danger.x,Wilds.danger.z,Wilds.danger.halfWidth,Wilds.danger.halfLength)},roaming,contactPose,contactWheels,contactLift,grain:{value:noise},bitumen:{value:asphaltMaps.map},relief:{value:asphaltMaps.normalMap},litter:{value:forestMaps.map},high,clock});
   shader.fragmentShader="uniform vec4 stuntZone,contactPose,contactWheels;uniform float contactLift;uniform float high,clock,roaming;uniform sampler2D lotMap,townMap,roughMap,bitumen,relief,litter,grain;varying vec3 valley;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
    vec2 p=valley.xz;vec2 warp=p-78.*sin(p.yx/310.)-32.*sin(p.yx/167.);
    if(roaming>.5){
      vec2 bypass=76.*exp(-p.yx*p.yx/17600.);
      if(abs(p.x)<245.)warp.x-=bypass.x;
      if(abs(p.y)<245.)warp.y+=bypass.y;
    }
    vec2 roadD=abs(mod(warp+280.,560.)-280.);
    float expressD=min(min(abs(warp.x),min(abs(warp.x+1680.),abs(warp.x-2240.))),abs(abs(warp.y)-1120.));
    float dist=min(roadD.x,roadD.y);
    float along=roadD.x<roadD.y?p.y:p.x;
    if(roaming>.5&&p.y< -3200.){
      float sweep=smoothstep(90.,290.,abs(p.x))*(1.-smoothstep(640.,820.,abs(p.x)))*(44.*sin(p.x*.006)+12.*sin(p.x*.013));
      float uphill=-3400.-p.y+sweep;
      float sideD=abs(p.x)-820.;
      float rowN=clamp(floor(uphill/250.+.5),p.x<0.?1.:0.,6.);
      float passD=abs(uphill-rowN*250.);
      float firstArc=p.x>0.?125.:375.;
      float mid=firstArc+500.*clamp(floor((uphill-firstArc)/500.+.5),0.,2.);
      if(sideD>0.){
        passD=abs(length(vec2(sideD,uphill-mid))-125.);
        if(p.x>0.)passD=min(passD,max(0.,length(vec2(sideD,uphill-1500.))-32.));
      }
      float approach=uphill<=0.?abs(warp.x):1000.;
      along=approach<passD?p.y:sideD>0.?125.*atan(uphill-mid,sideD):p.x;
      dist=min(approach,passD);
      roadD=vec2(dist,200.);
    }
    float fleck=texture2D(grain,p*.21).r;
    float grain1=texture2D(grain,p*.011).r;
    float grain2=texture2D(grain,p*.001).r;
    float wave=sin(p.x*.086+sin(p.y*.14))*sin(p.y*.069)+.58*sin(.4*p.x)*sin(.32*p.y);
    vec3 meadow=mix(vec3(.072,.176,.055),vec3(.32,.307,.105),clamp(.21+.18*wave+.36*grain2+valley.y*.003,0.,1.));
    meadow=mix(meadow,vec3(.31,.26,.195),smoothstep(57.,135.,valley.y));
    meadow*=.42+.5*grain1+.68*grain2;
    float gravel=texture2D(grain,p*.046).r;
    float erosion=texture2D(grain,p*.003+grain2*.004).r;
    float rock=smoothstep(.24,.49,erosion*.28+grain2*.16+valley.y*.0012);
    meadow=mix(meadow,vec3(.235,.209,.175)*(.6+gravel),rock*.86);
    meadow*=.77+.43*erosion;
    // Expose stone on the steep valley walls, keeping the road markings clear.
    float incline=1.-abs(normalize(cross(dFdx(valley),dFdy(valley))).y);
    float bank=smoothstep(.035,.14,incline+.038*(erosion-.5));
    float bedding=sin(valley.y*.78+grain2*11.+grain1*3.)*(1.-smoothstep(.35,2.,fwidth(valley.y)));
    meadow=mix(meadow,vec3(.29,.225,.163)*(.58+.13*bedding+.54*gravel+.31*grain1),bank);
    if(roaming<.5){
      float stand=sin(p.x*.023+1.6*sin(p.y*.019))+.63*cos(p.y*.036-p.x*.009)+.4*sin((p.x+p.y)*.061);
      float woods=smoothstep(-.16,1.06,stand+.72*(grain2-.5))*smoothstep(17.,38.,dist);
      vec3 turf=mix(vec3(.12,.249,.061),vec3(.39,.354,.122),smoothstep(.22,.82,grain2+.09*wave));
      turf=mix(turf,vec3(.043,.127,.052),woods*.88)*(.41+.58*grain1+.48*erosion);
      float ledge=smoothstep(.096,.235,incline+.09*(erosion-.5)+.085*(grain2-.5)+.00028*valley.y);
      vec3 stone=mix(vec3(.092,.095,.088),vec3(.44,.409,.344),smoothstep(.17,.8,grain1+.15*bedding+.31*(erosion-.5)));
      meadow=mix(mix(meadow,turf,.84),stone*(.54+.9*gravel),ledge);
      vec2 grid=(p+${mapEdge}.)/128.;
      vec4 patchInfo=texture2D(roughMap,(floor(grid)+.5)/${roughSize}.);
      if(patchInfo.b>.001&&max(abs(p.x),abs(p.y))<${mapEdge}.){
        vec2 localP=fract(grid)*128.-floor(patchInfo.rg*255.+.5);
        if(patchInfo.a>.5)localP=localP.yx;
        float edge=length(localP/vec2(25.,11.))+.14*(gravel-.5);
        float cover=1.-smoothstep(.94,1.09,edge);
        vec3 bed;
        if(patchInfo.b<.006){
          float rut=abs(mod(localP.x+.4*sin(.31*localP.y),4.8)-2.4);
          float tracks=1.-smoothstep(.09,.32,abs(rut-.95));
          bed=mix(vec3(.085,.033,.012),vec3(.34,.157,.052),smoothstep(.28,.95,edge));
          bed*=.57+.74*gravel+.24*grain1-.36*tracks;
          bed+=vec3(.16,.13,.097)*smoothstep(.54,.68,grain1+.1*gravel-.17*edge);
        }else{
          cover*=smoothstep(3.65,4.35,abs(localP.x));
          bed=vec3(.31,.272,.216)*(.18+1.15*gravel+.46*fleck);
        }
        meadow=mix(meadow,bed,cover);
      }
    }
    if(roaming>.5){
      float jungle=smoothstep(650.,1050.,-p.x+grain2*165.)*smoothstep(600.,1050.,-p.y);
      meadow=mix(meadow,vec3(.027,.114,.049)*(.5+grain1),jungle);
      float field=smoothstep(1130.,1350.,p.y+45.*grain2)*smoothstep(680.,860.,abs(p.x));
      vec2 plot=p+vec2(4.*sin(.022*p.y),6.*sin(.013*p.x));
      vec2 parcel=floor(plot/vec2(55.,94.));
      float variety=fract(sin(dot(parcel,vec2(33.,54.)))*468.17);
      vec2 border=abs(fract(plot/vec2(55.,94.))-.5);
      float row=.5+.5*sin(plot.x*4.+grain1)*(1.-smoothstep(.16,1.1,fwidth(plot.x)));
      vec3 crop=p.x>0.?mix(vec3(.18,.32,.03),vec3(.48,.55,.08),variety):mix(vec3(.23,.12,.04),vec3(.65,.46,.095),variety);
      crop*=.69+.35*grain1+.31*row;
      if(p.x>0.&&variety<.31)crop=mix(vec3(.09,.27,.31),crop,smoothstep(.29,.7,row));
      float nearby=1.-smoothstep(31.,82.,length(cameraPosition.xz-p));
      vec3 soilRows=mix(vec3(.055,.044,.021),vec3(.143,.114,.055),row);
      if(p.x>0.)soilRows=mix(vec3(.047,.107,.109),soilRows,smoothstep(.21,.77,row));
      crop=mix(crop,soilRows,nearby*.85);
      crop=mix(crop,vec3(.18,.13,.064),smoothstep(.459,.48,max(border.x,border.y)));
      meadow=mix(meadow,crop,field);
      float urban=1.-smoothstep(530.,680.,length(p-vec2(2010.,-340.)));
      float sidewalk=1.-smoothstep(15.8,16.1,dist);
      vec2 tile=abs(fract(vec2(dist*.83,along*.65))-.5);
      float gap=smoothstep(.466,.493,max(tile.x,tile.y))*(1.-smoothstep(.075,.4,fwidth(along)));
      vec3 concrete=vec3(.28,.285,.275)*(.76+.43*gravel)*(1.-gap*.47);
      if(dist<11.5)concrete=vec3(.10,.113,.12)*(.72+.59*grain1);
      if(abs(dist-11.55)<.13)concrete=vec3(.48,.46,.425);
      vec3 block=mix(vec3(.12,.158,.142),vec3(.092,.161,.051),smoothstep(22.,31.,dist));
      block*=.59+.75*grain1+.2*grain2;
      meadow=mix(meadow,mix(block,concrete,sidewalk),urban);
    }
    if(roaming>.5&&p.y< -3200.){
      float frost=smoothstep(510.,880.,valley.y+150.*(grain2-.5)+54.*wave);
      vec3 scree=vec3(.165,.17,.182)*(.48+gravel*.53+grain1*.47+bedding*.14);
      meadow=mix(meadow,scree,smoothstep(60.,480.,valley.y));
      meadow=mix(meadow,vec3(.72,.81,.92)*(.78+grain1*.28+gravel*.15),frost*(1.-.85*bank));
    }
    float tire=abs(mod(dist,4.65)-2.325);
    vec3 asphalt=vec3(.074,.083,.095)+.013*grain2+.017*grain1-.018*(1.-smoothstep(.16,.47,abs(tire-.91)));
    asphalt*=.84+.32*gravel;
    vec2 roadUv=p*.112;
    vec3 aggregate=texture2D(bitumen,roadUv).rgb;
    float aggregateLight=dot(aggregate,vec3(.33));
    asphalt=mix(asphalt,vec3(.025,.03,.035)+min(aggregateLight*1.08,.21)*vec3(.93,1.,1.08),.84);
    asphalt*=.72+.43*grain2+.18*gravel-.22*(1.-smoothstep(.12,.56,abs(tire-.92)));
    if(high>.5){
      vec3 needles=texture2D(litter,p*.167).rgb;
      meadow*=clamp(.62+needles*3.5,.56,1.66);
    }
    // Road coordinates are in metres. Fade details smaller than a screen pixel.
    float footprint=max(.001,length(fwidth(p)));
    float closeRoad=1.-smoothstep(.045,.23,footprint);
    vec2 bed=vec2(dist,along);
    float driftLine=.065*sin(along*.087)+.025*sin(along*.31);
    float wheelPath=abs(tire-.94+driftLine);
    float polish=(1.-smoothstep(.078,.35,wheelPath))*(.35+.65*grain1);
    float asphaltJoint=abs(dist-4.65+.065*(gravel-.5)+.026*sin(along*1.4));
    float mastic=1.-smoothstep(.009,.038+footprint*.45,asphaltJoint);
    asphalt*=1.-.16*polish-.23*mastic*closeRoad;
    if(high>.5){
      float chips=texture2D(bitumen,mat2(.69,-.41,.41,.69)*p).g;
      float sand=texture2D(grain,p*vec2(4.4,3.9)).r;
      asphalt*=mix(1.,clamp(.74+chips*1.65+sand*.29,.67,1.47),closeRoad);
      // Repaired patches and narrow sealant around their edges.
      vec2 offset=vec2(gravel-.5,grain1-.5)*.13;
      vec2 repair=abs(mod(bed+offset+vec2(1.2,11.),vec2(9.25,69.))-vec2(4.625,34.5))-vec2(.81,1.44);
      float patchD=max(repair.x,repair.y);
      float repairMask=1.-smoothstep(-.05,.04+footprint,patchD);
      asphalt=mix(asphalt,asphalt*.70+vec3(.004,.006,.009),repairMask);
      asphalt*=1.-.28*(1.-smoothstep(.013,.05+footprint,abs(patchD)))*closeRoad;
    }
    float seam=abs(mod(along+grain1*.32,23.)-11.5);
    asphalt*=1.-.24*(1.-smoothstep(.025,.085,seam))*smoothstep(.25,.6,grain2)*closeRoad;
    float aa=clamp(fwidth(dist),.009,1.5);
    if(max(roadD.x,roadD.y)>10.){
      float stripe=abs(dist-9.);
      float dash=abs(mod(along,11.)-2.5);
      float divider=max(abs(dist-4.65),dash-2.4);
      stripe=min(stripe,divider);
      float pigment=mix(.93,.55+.44*smoothstep(.12,.57,fleck*.65+gravel*.35),closeRoad);
      float paintEdge=(fleck-.5)*.046*closeRoad;
      float whiteLine=(1.-smoothstep(.074-aa*.45,.089+aa*.55,stripe+paintEdge))*min(1.,.17/aa);
      float centerLine=(1.-smoothstep(.074-aa*.45,.089+aa*.55,abs(dist-.15)+paintEdge))*min(1.,.17/aa);
      asphalt=mix(asphalt,vec3(.84,.84,.79),whiteLine*pigment);
      asphalt=mix(asphalt,vec3(.96,.53,.065),centerLine*pigment);
      // Recessed rumble strip, gravel shoulder and raised reflective studs.
      float groove=abs(mod(along,.38)-.19);
      float rumble=smoothstep(9.12,9.16,dist)*(1.-smoothstep(9.46,9.53,dist))*closeRoad;
      asphalt*=1.-.4*rumble*(1.-smoothstep(.05,.083,groove));
      float stud=max(dist-.054,abs(mod(along,8.)-4.)-.084);
      asphalt=mix(asphalt,vec3(1.,.78,.32),closeRoad*(1.-smoothstep(-.008,.018,stud)));
    }
    float edge=dist+.46*(gravel-.5)+.28*(grain1-.5);
    float wear=smoothstep(.18,.71,gravel*.65+fleck*.35);
    asphalt*=1.-.33*(1.-wear)*smoothstep(.22,.4,asphalt.r);
    vec3 soil=mix(vec3(.38,.30,.21)*(.52+gravel),meadow,smoothstep(10.5,13.6+wave,edge));
    asphalt=mix(asphalt,vec3(.23,.19,.155),smoothstep(9.3,10.3,edge)*grain1);
    diffuseColor.rgb=mix(asphalt,soil,smoothstep(9.94,10.28,edge))*(.72+.56*fleck);
    float town=texture2D(townMap,(p/20.+${townSize/2})/${townSize}.).r;
    // The city grid and express routes use the same asphalt, curb and markings.
    float roadHalfWidth=${Wilds.streetHalfWidth.toFixed(1)};
    float townBlend=smoothstep(.1,.93,town)*(1.-smoothstep(1.5,7.,abs(valley.y-3.)));
    float routeBlend=1.-smoothstep(11.,12.4,expressD);
    float detailDist=dist;
    if(roaming<.5&&(townBlend>0.||routeBlend>0.)){
      vec2 gridD=roadD;
      if(town>.55)gridD=min(gridD,abs(mod(p+50.,100.)-50.));
      float lane=min(gridD.x,gridD.y);
      float pavement=smoothstep(roadHalfWidth-.1,roadHalfWidth+.15,lane);
      float sidewalk=1.-smoothstep(11.,11.2,lane);
      detailDist=mix(dist,lane*10.2/roadHalfWidth,max(townBlend,routeBlend));
      vec2 joint=abs(fract(p*.41)-.5);
      float seamLine=smoothstep(.47,.5,max(joint.x,joint.y));
      vec3 concrete=mix(vec3(.176,.201,.218),vec3(.39,.408,.4),sidewalk);
      concrete*=.72+.46*gravel-.17*seamLine;
      vec3 street=vec3(.064,.077,.092)*(.65+.7*gravel);
      float paintAA=min(.14,footprint*.25);
      float visible=1.-smoothstep(.4,2.3,footprint);
      float crosswalk=max(gridD.x,gridD.y);
      if(crosswalk>roadHalfWidth){
        street=mix(street,vec3(.84,.65,.26),visible*(1.-smoothstep(.075,.108+paintAA,lane)));
        street=mix(street,vec3(.82),visible*(1.-smoothstep(.06,.105+paintAA,abs(lane-(roadHalfWidth-.62)))));
        if(abs(crosswalk-10.)<1.65&&lane<6.8)
          street=mix(street,vec3(.82),.84*step(.48,fract(lane*.85))*visible);
        if(abs(crosswalk-13.)<.22&&lane<7.3)street=mix(street,vec3(.73),visible);
      }
      street*=.64+aggregateLight*1.38+.16*fleck;
      vec3 city=mix(street,concrete,pavement);
      vec2 lotUV=p*.01+32.;
      vec3 lot=texture2D(lotMap,(floor(lotUV)+.5)/64.).rgb*255.;
      if(lot.z>0.){
        vec2 local=(fract(lotUV)-.5)*100.;
        float shadeDistance=min(16.,lot.z*.52);
        vec2 shift=vec2(.71,-.66)*shadeDistance;
        vec2 delta=abs(local-shift*.5)-lot.xy-abs(shift)*.5;
        float shadow=1.-smoothstep(-.4,1.1,max(delta.x,delta.y));
        float base=1.-smoothstep(0.,4.,length(max(abs(local)-lot.xy,0.)));
        city*=1.-.34*shadow-.27*base;
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,city,max(townBlend,routeBlend));
    }
    // Dedicated stunt strip, away from traffic.
    vec2 stunt=p-stuntZone.xy;
    float lateral=abs(stunt.x),run=abs(stunt.y);
    if(lateral<stuntZone.z+1. && run<stuntZone.w+1.){
      float margin=stuntZone.z-lateral;
      float hazard=step(3.,mod(run+margin*.8,6.));
      vec3 orange=vec3(1.,.235,.016);
      vec3 deck=mix(asphalt,vec3(.053,.062,.074)*(.65+.62*gravel),.72);
      if(margin<2.)deck=mix(vec3(.018),orange,hazard);
      if(abs(margin-2.3)<.18)deck=vec3(.95,.83,.55);
      float arrow=abs(mod(run-lateral*.65,14.)-7.);
      if(run<145.&&run>8.&&lateral<10.)
        deck=mix(deck,orange,(1.-smoothstep(.86,1.05+aa,arrow))*.93);
      if(run<4.)deck=mix(vec3(.024),vec3(.92),mod(floor(stunt.x/2.)+floor(stunt.y/2.),2.));
      diffuseColor.rgb=mix(diffuseColor.rgb,deck,smoothstep(-.7,.2,min(margin,stuntZone.w-run)));
    }
    if(roaming>.5){
      float plaza=max(abs(p.x)-38.,abs(p.y+13.)-40.);
      float apron=min(plaza,max(abs(p.x)-9.,abs(p.y+53.)-21.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.094,.111,.137)*(.58+.44*gravel+2.3*aggregateLight+.12*fleck),1.-smoothstep(-.3,1.,apron));
    }
        float clouds=texture2D(grain,p*.000024+clock*vec2(.00008,.000048)).r;
    diffuseColor.rgb*=.74+.32*smoothstep(.23,.62,clouds);
    vec2 delta=p-contactPose.xy;
    if(dot(delta,delta)<16. && contactLift<3.){
      vec2 local=vec2(dot(delta,contactPose.zw),dot(delta,vec2(contactPose.w,-contactPose.z)));
      float laneX=local.y<0.?contactWheels.x:contactWheels.z;
      float axleZ=local.y<0.?contactWheels.y:contactWheels.w;
      vec2 patchUV=(vec2(abs(local.x),local.y)-vec2(laneX,axleZ))/vec2(.25,.42);
      float tire=(1.-smoothstep(.05,1.,dot(patchUV,patchUV)))*(1.-smoothstep(.01,.22,contactLift));
      vec2 q=abs(local)-vec2(.69,1.80);
      float body=1.-smoothstep(.0,.68+contactLift*.18,length(max(q,vec2(0.))));
      diffuseColor.rgb*=(1.-.72*body*(1.-smoothstep(0.,3.,contactLift)))*(1.-.72*tire);
    }
    if(max(abs(p.x),p.y)>3194.||p.y<(roaming>.5?-5194.:-3194.))diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.25,.02),.64);
   `).replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      if(high>.5&&detailDist<10.4){
        vec2 bumps=texture2D(relief,roadUv).xy*2.-1.;
        bumps+=(texture2D(relief,p*.62).xy*2.-1.)*.32*closeRoad;
        normal=normalize(normal+mat3(viewMatrix)*vec3(bumps.x,0.,bumps.y)*.46);
      }
   `).replace("#include <opaque_fragment>",`
      if(high>.5&&detailDist<10.2){
        float sheen=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
        outgoingLight+=vec3(.044,.055,.07)*sheen*(.54+.46*gravel+.38*polish);
      }
      #include <opaque_fragment>
   `)
 };
 const patches=new Map(),tileSize=300,veg=new Map(),dummy=new T.Object3D(),V=T.Vector3;
 const cell=(x,z)=>Math.floor(x/40)*1000+Math.floor(z/40);
 let seed=19073;
 function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 function place(batch,i,x,y,z,w,h,d,tilt=0){
   dummy.position.set(x,y,z);dummy.rotation.set(0,0,tilt);dummy.scale.set(w,h,d);
   dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)
 }
 const districts=new T.Group();landGroup.add(districts);

 const zone=Wilds.danger;
 const posts=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),38);
 const warningBands=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xff7417}),38);
 let count=0;
 for(let j=-9;j<=9;j++)for(const side of [-1,1]){
   const x=zone.x+side*(zone.halfWidth+1),z=zone.z+25*j,y=height(x,z);
   const h=j%3===0?6:2;
   place(posts,count,x,y+h/2-.4,z,.46,h+.8,.46);
   place(warningBands,count,x,y+h-.55,z,.49,1,.49);
   posts.setColorAt(count++,new T.Color(0x212734))
 }
 posts.count=warningBands.count=count;landGroup.add(posts,warningBands);
 function plants(geo,col){
   const b=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:col,flatShading:true}),3600);
   b.frustumCulled=false;landGroup.add(b);return b
 }
 const shadeTrees=plants(new T.CircleGeometry(1,8).rotateX(-Math.PI/2),0x193620);
 shadeTrees.material.transparent=true;shadeTrees.material.opacity=.29;shadeTrees.material.depthWrite=false;
 // Draw individual needle sprays once and reuse their alpha cutout on crossed planes.
 const needles=document.createElement("canvas");needles.width=384;needles.height=768;
 const ctx=needles.getContext("2d");
 let leafSeed=208;
 function leaf(){leafSeed=(Math.imul(leafSeed,1664525)+1013904223)>>>0;return leafSeed/4294967296}
 ctx.fillStyle="#473629";ctx.fillRect(188,40,8,505);
 for(let i=0;i<215;i++){
   const t=leaf(),y=24+t*607,side=leaf()<.5?-1:1,len=(9+165*t**.72)*(.38+.62*leaf())*(.78+.22*Math.sin(t*69));
   const tone=Math.floor(26+leaf()*35+(1-t)*22);
   ctx.strokeStyle="rgb("+tone+","+(tone+33)+","+(tone+16)+")";
   ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(192,y);
   const slope=.09+.32*leaf();
   for(let j=0;j<30;j++){
     const f=j/29,x=192+side*f*len,h=y+slope*f*len+7*Math.sin(f*3);
     ctx.lineTo(x,h);ctx.lineTo(x+side*(5+leaf()*14),h-3-leaf()*Math.min(29,len*.44));ctx.moveTo(x,h);
     ctx.lineTo(x+side*13,h+leaf()*19);ctx.moveTo(x,h);
   }
   ctx.stroke()
 }
 const needleMap=new T.CanvasTexture(needles);needleMap.colorSpace=T.SRGBColorSpace;
 const canopy=new T.PlaneGeometry(7.2,11.5);
 const pine=plants(canopy,0xffffff),tops=plants(canopy.clone().rotateY(Math.PI/2),0xffffff);
 const trunks=plants(new T.CylinderGeometry(.115,.26,5,7),0x62432f),brush=plants(new T.DodecahedronGeometry(1,1),0x74893d);
 const batches=[trunks,pine,tops,brush];
 for(const b of [pine,tops]){
   Object.assign(b.material,{map:needleMap,side:T.DoubleSide,alphaTest:.245});
   b.castShadow=true;
 }
 // Keep a solid branch core at grazing angles.
 const core=plants(new T.ConeGeometry(.6,7,7),0x254831);
 // Layered boughs break up the crossed silhouettes on nearby trees.
 const sprays=[],shades=[];
 for(let tier=0;tier<13;tier++){
   const r=2.46-tier*.16;
   for(let j=0;j<9;j++){
     const a=j*2.399+tier*1.42,y=1.65+tier*.66+leaf()*.57;
     const length=r*(.57+.59*leaf()),tone=.45+leaf()*.56+tier*.032;
     const dx=Math.sin(a)*length,dz=Math.cos(a)*length;
     for(let side of [-1,1]){
       const spread=side*(.23+leaf()*.19);
       const c=[dx*.59+dz*spread,y-.16-length*.18,dz*.59-dx*spread];
       sprays.push(0,y,0,...c,dx,y-.1*length,dz);
       shades.push(.21,.32,.24,tone*.63,tone*.83,tone*.64,tone*1.3,tone*1.46,tone*1.12)
     }
   }
 }
 const boughGeo=new T.BufferGeometry();
 boughGeo.setAttribute("position",new T.Float32BufferAttribute(sprays,3));
 boughGeo.setAttribute("color",new T.Float32BufferAttribute(shades,3));boughGeo.computeVertexNormals();
 const boughs=plants(boughGeo,0x476032);
 Object.assign(boughs.material,{vertexColors:true,side:T.DoubleSide});
 boughs.castShadow=boughs.receiveShadow=true;
 const blades=new T.BufferGeometry(),tufts=[];
 for(let i=0;i<27;i++){
   const x=leaf()*1.1-.55,z=leaf()-.5,h=.11+leaf()*.31;
   tufts.push(x-.014,0,z,x+.014,0,z,x+leaf()*.27-.07,h,z+.09)
 }
 blades.setAttribute("position",new T.Float32BufferAttribute(tufts,3));blades.computeVertexNormals();
 const grass=plants(blades,0x798541);grass.material.side=T.DoubleSide;grass.receiveShadow=true;
 let patchKey="";
 function verge(m){
   grass.visible=quality>0;
   const cx=Math.round(m.x/18),cz=Math.round(m.z/18);
   if(!grass.visible||patchKey===cx+":"+cz)return;
   patchKey=cx+":"+cz;
   let n=0;
   for(let i=-30;i<=30;i++)for(let j=-30;j<=30;j++){
     const a=cx*10+i,b=cz*10+j;
     let k=Math.imul(a,1753)^Math.imul(b,2246822519);k=Math.imul(k^(k>>>16),0x45d9f3b);
     const x=a*1.8+(k&255)/160,z=b*1.8+((k>>>8)&255)/160;
     if(!prior.roam&&(Wilds.urban(x,z)>.55||Wilds.freewayDistance(x,z)<16)||Wilds.runway(x,z,6)||prior.roam&&z< -3200&&height(x,z)>550)continue;
     if(road(x,z)<10.8||n>=3500||Wilds.water(x,z)||(!prior.roam&&Wilds.roughAt(x,z)))continue;
     const h=.4+((k>>>16)&255)/236;
     place(grass,n,x,height(x,z)-.03,z,1.7,h,1.7);
     grass.setColorAt(n++,new T.Color().setRGB(h*.42+.43,h*.36+.57,.82))
   }
   grass.count=n;grass.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true
 }
 for(let i=0;i<mapEdge*mapEdge/160;i++){
   const x=(rnd()*2-1)*mapEdge,z=(rnd()*2-1)*mapEdge;
   if(Wilds.runway(x,z,12)||road(x,z)<17||Wilds.water(x,z))continue;
   const k=cell(x,z);if(!veg.has(k))veg.set(k,[]);
   veg.get(k).push({x,z,y:height(x,z),origY:height(x,z),size:.59+rnd()*.85,bush:rnd()<.48,tint:rnd()})
 }
 // Keep open meadows between pine stands. Match the terrain shader without
 // consuming the random sequence used for the original scenery.
 let groveSeed=4189;
 function groveRandom(){
   groveSeed=(Math.imul(1664525,groveSeed)+1013904223)>>>0;
   return groveSeed/4294967296
 }
 for(let a=-mapEdge;a<mapEdge;a+=10)for(let b=-mapEdge;b<mapEdge;b+=10){
   const x=a+1+8*groveRandom(),z=b+1+8*groveRandom();
   const stand=Math.sin(x*.023+1.6*Math.sin(z*.019))+.63*Math.cos(z*.036-x*.009)+.4*Math.sin((x+z)*.061);
   if(groveRandom()>Math.min(.94,.04+.76*Math.max(0,stand+.08)))continue;
   if(road(x,z)<22||Wilds.runway(x,z,18)||Wilds.water(x,z))continue;
   const k=cell(x,z),list=veg.get(k)||[];
   if(list.some(p=>(p.x-x)**2+(p.z-z)**2<20))continue;
   const y=height(x,z),tint=groveRandom(),bush=groveRandom()<.16;
   list.push({x,z,y,origY:y,grove:true,size:.79+groveRandom()*.96,bush,tint});
   veg.set(k,list)
 }
 // A single low-poly crown per distant pine keeps the skyline wooded.
 const farPines=new T.InstancedMesh(new T.ConeGeometry(2.65,10,5),
   new T.MeshLambertMaterial({color:0x315837,flatShading:true}),24000);
 farPines.frustumCulled=false;landGroup.add(farPines);
 const stones=plants(new T.DodecahedronGeometry(1),0x89877e);
 const groveColor=new T.Color();
 const rubble=plants(new T.DodecahedronGeometry(1),0x998877);
 function scatterRubble(m){
   let n=0;
   if(!prior.roam)for(const p of Wilds.roughGrid){
     if(!p||p.kind!==2||range(m,p)>420)continue;
     for(let i=0;i<64;i++){
       const u=(i%2?1:-1)*(5+18*((i*.61803)%1));
       const v=Math.sin(i*37+p.x)*10*Math.sqrt(1-(u/25)**2);
       const x=p.x+(p.swap?v:u),z=p.z+(p.swap?u:v);
       const w=.38+.93*(.5+.5*Math.sin(p.z+i*7));
       place(rubble,n++,x,height(x,z)-.1*w,z,w,.64*w,.84*w,.42*Math.cos(i))
     }
   }
   updateBatch(rubble,n)
 }
 // Keep trees out of the driveable slots between the rock piles.
 for(const list of veg.values())for(const p of list)
   if(Wilds.roughAt(p.x,p.z,3)||Wilds.freewayDistance(p.x,p.z)<21||
      Wilds.urban(p.x,p.z)>.1)p.inPatch=true;
 // Register street trees in the same spatial index as mountain trees for
 // landing clearance, collision, knockdown and reset. Exclude free roam.
 const drawStreets=createDistricts(T,districts,(x,z)=>{
   const key=cell(x,z);
   if(!veg.has(key))veg.set(key,[]);
   const tint=.5+.5*Math.sin(x*3.14+z*1.89);
   veg.get(key).push({x,z,y:3.22,origY:3.22,grove:true,streetTree:true,
     size:.72+.14*tint,bush:false,tint})
 });
 // Static roadside segments are streamed by cell. Only broken pieces need per-frame transforms.
 const scenery=new Map(),broken=new Set(),chips=[];
 let propKey=null;
 const timbers=plants(new T.BoxGeometry(),0xffffff);
 const shards=plants(new T.BoxGeometry(),0xffffff);
 const cones=plants(new T.CylinderGeometry(.055,.205,.62,10),0xff681c);
 const bands=plants(new T.CylinderGeometry(.107,.137,.12,10),0xfff1d2);
 const stumps=plants(new T.CylinderGeometry(.202,.266,1,10),0x664027);
 const cuts=plants(new T.CylinderGeometry(.202,.204,.036,10),0xffcb85);
 for(const b of [timbers,cones,stumps,shards])b.castShadow=b.receiveShadow=true;
 function ruralOnly(p){return !prior.roam&&(Wilds.urban(p.x,p.z)>.55||Wilds.freewayDistance(p.x,p.z)<19)}
 function register(p){
   const key=cell(p.x,p.z);
   if(!scenery.has(key))scenery.set(key,[]);
   scenery.get(key).push(p)
 }
 for(let axis=0;axis<2;axis++)for(let lane=-6;lane<=6;lane++){
   for(let u=100-mapEdge;u<mapEdge-100;u+=142){
     const start=u+rnd()*48,side=rnd()<.5?-1:1;
     const isCone=rnd()<.23,offset=side*(isCone?11.8:15.5);
     function point(v){
       const across=560*lane+Wilds.bend(v)+offset;
       return axis?{x:v,z:across}:{x:across,z:v}
     }
     const count=isCone?5:10+Math.floor(rnd()*6);
     for(let j=0;j<count;j++){
       const a=point(start+j*4),b=point(start+j*4+4);
       const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
       const cross=axis?x-Wilds.bend(z):z-Wilds.bend(x);
       if(Math.abs(cross-560*Math.round(cross/560))<24)continue;
       const ya=height(a.x,a.z),yb=height(b.x,b.z);
       register({x,z,y:(ya+yb)/2,a,b,ya,yb,isCone,yaw:Math.atan2(b.x-a.x,b.z-a.z),span:Math.hypot(4,ya-yb,Wilds.bend(start+4*j)-Wilds.bend(start+4*j+4))})
     }
   }
 }
 function updateBatch(b,n){
   b.count=n;b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true
 }
 const wood=new T.Color(0xac7144),post=new T.Color(0x623b24),capPaint=new T.Color(0xffe5ae),rubber=new T.Color(0x262d37);
 function roadside(m){
   const key=cell(m.x,m.z);if(propKey===key)return;
   propKey=key;let n=0,q=0;
   function board(x,y,z,w,h,d,color,yaw,pitch=0){
     if(n>=3600)return;
     dummy.position.set(x,y,z);dummy.rotation.set(pitch,yaw,0,"YXZ");dummy.scale.set(w,h,d);
     dummy.updateMatrix();timbers.setMatrixAt(n,dummy.matrix);timbers.setColorAt(n++,color)
   }
   for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
     const list=scenery.get(key+1000*i+j);if(!list)continue;
     for(const p of list){
       if(ruralOnly(p)||broken.has(p))continue;
       const {x,y,z,a,ya,yb,yaw,span}=p;
       if(p.isCone){
         board(x,y+.048,z,.53,.096,.53,rubber,yaw);
         place(cones,q,x,y+.39,z,1,1,1);place(bands,q++,x,y+.43,z,1,1,1);continue
       }
       board(a.x,ya+.57,a.z,.19,1.49,.19,post,yaw);
       board(a.x,ya+1.24,a.z,.194,.112,.194,capPaint,yaw);
       for(const h of [.51,1.02])board(x,y+h,z,.11,.168,span+.035,wood,yaw,-Math.asin((yb-ya)/span))
     }
   }
   updateBatch(timbers,n);updateBatch(cones,q);updateBatch(bands,q)
 }
 function burst(x,y,z,c,count,kind){
   if(Math.hypot(x-prior.me.x,z-prior.me.z)>100)return;
   const a=c.a-c.slip;
   for(let i=0;i<count;i++){
     const long=kind==="rail"&&i<5;
     const size=long?.62+rnd()*.98:kind==="cone"?.19:.06+rnd()*.15;
     const kick=.19*c.v;
     chips.push({x,y,z,at:prior.time,vx:Math.sin(a)*kick+rnd()*9-4.5,vz:Math.cos(a)*kick+rnd()*9-4.5,
       vy:2+rnd()*5,spin:rnd()*15-7.5,w:long?.105:size*.39,d:size,
       color:kind==="cone"?(i%3?0xff691f:0xfff5d5):i%3?0xb77946:0xf8d196})
   }
   if(chips.length>190)chips.splice(0,chips.length-190)
 }
 function debris(){
   let n=0;
   for(let j=chips.length-1;j>=0;j--){
     const p=chips[j],t=prior.time-p.at;
     if(t>1.65){chips.splice(j,1);continue}
     const r=Math.min(t,1.03),x=p.x+r*p.vx,z=p.z+r*p.vz,floor=height(x,z)+p.w*.5;
     const y=p.y+t*(p.vy-9*t);
     const fade=Math.min(1,(1.65-t)*3);
     dummy.position.set(x,Math.max(y,floor),z);dummy.rotation.set(y>floor?r*p.spin:0,p.spin*(1+r),y>floor?t*9:0);
     dummy.scale.set(p.w*fade,p.w*fade,p.d*fade);dummy.updateMatrix();
     shards.setMatrixAt(n,dummy.matrix);shards.setColorAt(n++,new T.Color(p.color))
   }
   updateBatch(shards,n)
 }
 function breakSound(c,p,tree){
   const m=prior.me,dx=p.x-m.x,dz=p.z-m.z;
   const right=dz*Math.sin(m.a)-dx*Math.cos(m.a);
   const local=c===m;
   sound?.woodBreak(tree,c.v,local?0:Math.hypot(dx,dz),right/(local?4:18),local)
 }
 function smash(c,key){
   const list=scenery.get(key);if(!list)return;
   for(const p of list){
     if(ruralOnly(p)||broken.has(p)||c.lift>(p.isCone?.7:1.28))continue;
     const dx=c.x-p.x,dz=c.z-p.z;
     if(Math.abs(dx)>4.5||Math.abs(dz)>4.5)continue;
     const s=Math.sin(p.yaw),b=Math.cos(p.yaw);
     const along=p.isCone?0:Math.max(-p.span*.5,Math.min(p.span*.5,dx*s+dz*b));
     const x=dx-s*along,z=dz-b*along;
     const across=x*Math.cos(c.a)-z*Math.sin(c.a),forward=x*Math.sin(c.a)+z*Math.cos(c.a);
     if(Math.abs(across)>1.17||Math.abs(forward)>2.32)continue;
     broken.add(p);propKey=null;
     if(!p.isCone)breakSound(c,p,false);
     burst(p.x,p.y+.62,p.z,c,p.isCone?7:12,p.isCone?"cone":"rail");
     c.v*=p.isCone?.998:.986
   }
 }
 // Horizontal water surfaces bounded by the same irregular outlines used by the simulation.
 const waterMat=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{clock,grain:{value:noise},panorama},
   vertexShader:`attribute float shoreDist;varying float radial;varying vec3 point;
     void main(){radial=shoreDist;point=(modelMatrix*vec4(position,1.)).xyz;
     gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
   fragmentShader:skyCode+`
     uniform float clock;uniform sampler2D grain;varying float radial;varying vec3 point;
     void main(){
       vec2 p=point.xz;
       vec2 wind=clock*vec2(.0009,.0013);
       float a=texture2D(grain,p*vec2(.002,.012)+wind).r;
       float b=texture2D(grain,p*vec2(.009,.003)-wind*1.7).r;
       vec3 view=normalize(cameraPosition-point);
       vec3 n=normalize(vec3(.075*(b-.5),1.,.11*(a-.5)));
       vec3 reflected=reflect(-view,n);
       float fresnel=pow(1.-clamp(dot(n,view),0.,1.),3.);
       vec3 deep=mix(vec3(.006,.122,.205),vec3(.058,.43,.39),smoothstep(.62,1.,radial));
       vec3 sky=daylight(reflected);
       vec3 col=mix(deep*(.68+.5*a+.19*b),sky,.055+.31*fresnel);
       col+=vec3(1.,.89,.71)*pow(max(0.,dot(reflected,normalize(vec3(-.85,.78,-.65)))),230.)*2.5;
       float edge=radial+.012*(a+b-1.)+.004*sin(clock*2.+p.x*.31);
       col=mix(col,vec3(.8,.94,.89),smoothstep(.972,1.,edge)*.62);
       col=mix(col,vec3(.57,.69,.77),smoothstep(310.,1150.,distance(point,cameraPosition)));
       gl_FragColor=vec4(col,1.);
       #include <colorspace_fragment>
     }`
 });
 const ponds=Wilds.lakes.map(l=>{
   const pos=[0,0,0],r=[0],idx=[];
   for(let j=0;j<=128;j++){
     const a=j*Math.PI/64,k=Wilds.shore(a,l);
     pos.push(Math.cos(a)*l.rx*k,0,Math.sin(a)*l.rz*k);r.push(1);
     if(j)idx.push(0,j+1,j)
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
   geo.setAttribute("shoreDist",new T.Float32BufferAttribute(r,1));geo.setIndex(idx);
   const mesh=new T.Mesh(geo,waterMat);mesh.position.set(l.x,l.y+.018,l.z);landGroup.add(mesh);
   return mesh
 });
 const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xd4ffff,transparent:true,opacity:.69,depthWrite:false}),320);
 spray.frustumCulled=false;landGroup.add(spray);
 function waterFX(s,m){
   ponds.forEach((b,i)=>b.visible=range(m,Wilds.lakes[i])<1130);
   let n=0;
   for(const c of s.cars){
     if(!c.alive||c.lift>.38||Math.abs(c.v)<2||range(m,c)>140)continue;
     const l=Wilds.water(c.x,c.z);if(!l)continue;
     const speed=Math.min(1,Math.abs(c.v)/36),dx=Math.sin(c.a),dz=Math.cos(c.a);
     for(let j=0;j<(c===m?68:22)&&n<320;j++){
       const t=(s.time*1.86+j*.618)%1,sign=j%2?1:-1;
       const lateral=sign*(.83+t*(.72+speed*1.7)*(.8+.27*Math.sin(j*47)));
       const along=(1.2-t*(2.2+speed*6))*Math.sign(c.v);
       const y=l.y+.035+3.9*t*(1-t)*speed*(.73+.46*Math.cos(j*16));
       const w=(1-t)*(.055+.074*speed);
       place(spray,n++,c.x+along*dx+lateral*dz,y,c.z+along*dz-lateral*dx,w,w*1.75,w)
     }
   }
   updateBatch(spray,n)
 }
 const fallen=new Set();
 let last="",lastTile="",prior;
 function hit(c){
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
     smash(c,cell(c.x,c.z)+u*1000+v);
     const list=veg.get(cell(c.x,c.z)+u*1000+v);if(!list)continue;
     for(const p of list)if(!(prior.roam?p.grove:p.inPatch)&&!p.broken&&c.lift<(p.bush?1.45:4.5)*p.size&&range(c,p)<(p.bush?2.45:2)){
       p.broken=true;fallen.add(p);p.fall=prior.time;const heading=c.a-c.slip,sign=Math.sign(c.v)||1;
         const dx=sign*Math.sin(heading)+.16*(p.x-c.x),dz=sign*Math.cos(heading)+.16*(p.z-c.z);
         const len=Math.hypot(dx,dz);
         p.dx=dx/len;p.dz=dz/len;
         p.cut=p.bush?0:Math.min(p.size*3.25,Math.max(.45,height(c.x,c.z)+c.lift+.82-p.y));
         p.duration=p.bush?.24:Math.max(.33,.63-.004*Math.abs(c.v));
         if(!p.bush){breakSound(c,p,true);burst(p.x,p.y+p.cut,p.z,c,15,"wood")}
         p.stop=Math.PI/2;
         for(const fraction of [3,5,8,10]){
           const distance=Math.max(.4,p.size*fraction-p.cut);
           const offset=p.bush?0:1.45*p.size;
           const rise=height(p.x+(distance+offset)*p.dx,p.z+(distance+offset)*p.dz)-height(p.x+offset*p.dx,p.z+offset*p.dz);
           const clearance=p.streetTree&&fraction>=5?2.75*fraction/8:p.bush?.25:(fraction===3?1.15:fraction===5?1.05:.42)*p.size;
           const angle=Math.PI/2-Math.atan2(rise+clearance-.16*p.size,distance);
           p.stop=fraction===3?angle:Math.min(p.stop,angle)
         }
       if(!p.bush)c.v*=.965;
         // Distant AI impacts are picked up on the next streaming pass.
         if(range(prior.me,p)<(p.grove?350:860))last=""
     }
   }
 }
 // Street crowns use clustered sprays on a forked trunk. The same canopy
 // planes follow the trunk's rotation when a car breaks it.
 const streetTrunks=plants(new T.CylinderGeometry(.14,.27,4.85,8),0x674836);
 const forkVertices=[];
 for(let i=0;i<6;i++){
   const a=i*2.4,reach=1.75+.22*(i%3);
   const start=new V(0,3.04+.26*i,0),tip=new V(reach*Math.cos(a),5.52+i*.23,reach*Math.sin(a));
   const direction=tip.clone().sub(start);
   const limb=new T.CylinderGeometry(.053,.139,direction.length(),5,1,true).toNonIndexed();
   limb.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),direction.normalize()));
   limb.translate(...start.lerp(tip,.5).toArray());
   forkVertices.push(...limb.attributes.position.array);limb.dispose()
 }
 const forkGeo=new T.BufferGeometry();
 forkGeo.setAttribute("position",new T.Float32BufferAttribute(forkVertices,3));forkGeo.computeVertexNormals();
 const forks=plants(forkGeo,0x61452f);
 const leafCanvas=document.createElement("canvas");leafCanvas.width=leafCanvas.height=384;
 const pen=leafCanvas.getContext("2d");
 let citySeed=90321;
 function cityRand(){citySeed=(Math.imul(citySeed,1664525)+1013904223)>>>0;return citySeed/4294967296}
 for(let j=0;j<165;j++){
   const a=cityRand()*6.283,r=Math.sqrt(cityRand())*144;
   const x=192+Math.cos(a)*r,y=195+Math.sin(a)*r;
   const light=.68+.43*(1-y/384)+cityRand()*.18;
   for(let i=0;i<138;i++){
     const theta=cityRand()*6.283,l=Math.sqrt(cityRand())*36;
     const dx=l*Math.cos(theta),dy=l*Math.sin(theta);
     const f=light*(.38+.75*cityRand()-.008*dy);
     pen.fillStyle="rgb("+Math.floor(84*f)+","+Math.floor(143*f)+","+Math.floor(51*f)+")";
     pen.beginPath();pen.ellipse(x+dx,y+dy,2+cityRand()*5,1.6+cityRand()*2.2,theta,0,Math.PI*2);pen.fill()
   }
 }
 const leafTexture=new T.CanvasTexture(leafCanvas);leafTexture.colorSpace=T.SRGBColorSpace;
 function crownMesh(detailed){
   const points=[],uv=[],tones=[];
   function spray(x,y,z,w,h,yaw,tilt,tone){
     const plane=new T.PlaneGeometry(w,h).rotateX(tilt).rotateY(yaw).translate(x,y,z).toNonIndexed();
     points.push(...plane.attributes.position.array);uv.push(...plane.attributes.uv.array);
     for(let k=0;k<6;k++)tones.push(tone,tone,tone);
     plane.dispose()
   }
   if(detailed){
     for(let i=0;i<9;i++){
       const a=i*2.4,d=i<6?2.16:.93,y=i<6?6.16+i%3*.38:7.96+(i-6)*.34;
       for(let j=0;j<2;j++)spray(Math.cos(a)*d,y,Math.sin(a)*d,5.42,4.63,a+j*1.57,j?.85:-.31,i<6?.8+.08*(i%3):1.14)
     }
   }else{
     for(let j=0;j<3;j++)spray(0,7.16,0,9.75,6.83,j*1.047,.12,1)
     spray(0,7.76,0,9.25,9.25,0,1.57,1.05)
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
   geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
   geo.setAttribute("color",new T.Float32BufferAttribute(tones,3));
   const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map:leafTexture,vertexColors:true,alphaTest:.36,side:T.DoubleSide}),3600);
   mesh.frustumCulled=false;landGroup.add(mesh);return mesh
 }
 const crowns=crownMesh(true),farCrowns=crownMesh(false);
 const streetShade=plants(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),0x11291b);
 Object.assign(streetShade.material,{transparent:true,opacity:.29,depthWrite:false});
 const distantTrunks=plants(new T.CylinderGeometry(.14,.27,5,5),0x634530);

 const moving=[],rootAxis=new V(),rootTurn=new T.Quaternion(),trunkDir=new V();
 function windfall(p,n,local,age){
   const u=Math.min(1,age/p.duration);
   const after=Math.max(0,age-p.duration);
   // Break at bumper height, throw the top clear and let it settle on the slope.
   const t=p.stop*(.82*u+.18*u*u)-.109*Math.abs(Math.sin(after*13))*Math.exp(-after*5.6);
   rootAxis.set(p.dz,0,-p.dx);
   rootTurn.setFromAxisAngle(rootAxis,t);
   trunkDir.set(0,1,0).applyQuaternion(rootTurn);
   const h=p.size,slide=p.bush?0:h*(1-(1-u)**2)*1.45;
   const baseY=p.y+p.cut+(height(p.x+slide*p.dx,p.z+slide*p.dz)+.16*h-p.y-p.cut)*u*u;
   function part(batch,i,offset,w=1,v=1,d=1){
     dummy.position.set(p.x+slide*p.dx,baseY,p.z+slide*p.dz).addScaledVector(trunkDir,offset*h-p.cut);
     dummy.quaternion.copy(rootTurn);dummy.scale.set(w*h,v*h,d*h);
     dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);batch.instanceMatrix.needsUpdate=true
   }
   if(p.bush){
     part(brush,n,.49,1.53-.36*u,1-.5*u,1.25-.6*u);return
   }
   if(p.streetTree){
     part(streetTrunks,n,(4.85+p.cut/h)*.5,1,(4.85-p.cut/h)/4.85,1);
     part(forks,n,0);part(crowns,n,0);
     const x=p.x+trunkDir.x*6*h,z=p.z+trunkDir.z*6*h;
     place(streetShade,n,x,height(x,z)+.08,z,3.4*h,1,3.4*h);
     streetShade.instanceMatrix.needsUpdate=true;
     return
   }
   part(trunks,n,(4.82+p.cut/h)*.5,.87,(4.82-p.cut/h)/5,.87);part(pine,n,5.55);part(tops,n,5.55);
   part(core,n,5);if(local>=0)part(boughs,local,0);
   const x=p.x+trunkDir.x*4*h,z=p.z+trunkDir.z*4*h;
   place(shadeTrees,n,x,height(x,z)+.08,z,2.3*h,1,2.3*h);
   shadeTrees.instanceMatrix.needsUpdate=true
 }
 function updateWindfalls(){
   for(let i=moving.length-1;i>=0;i--){
     const {p,n,local}=moving[i],age=prior.time-p.fall;
     windfall(p,n,local,age);
     if(age>p.duration+1.1)moving.splice(i,1)
   }
 }
 let backdropKey=null;
 function forest(m){
   const key=cell(m.x,m.z);boughs.visible=quality>=2;
   if(last===key){updateWindfalls();return}
   moving.length=0;last=key;let n=0,k=0,local=0,roots=0;
   let distant=0,rocks=0,street=0,farStreet=0;
   const refresh=backdropKey!==key;
   backdropKey=key;
   const radius=prior.roam?14:refresh?26:14;
   for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
     const ring=Math.max(Math.abs(i),Math.abs(j));
     if(ring>14&&i*i+j*j>radius*radius)continue;
     const list=veg.get(key+i*1000+j);if(!list)continue;
     for(const p of list){
       if(prior.roam?p.grove:p.inPatch)continue;
       let {x,y,z,size:h}=p,t=0;
       if(refresh&&p.grove&&p.bush&&ring<=10&&y>38&&rocks+3<=3600){
         for(let r=0;r<3;r++){
           const dx=x+3.8+r*1.8,dz=z+4*Math.sin(r*2+p.tint*9),w=h*(1.8-r*.45);
           place(stones,rocks++,dx,height(dx,dz)-.32*w,dz,1.32*w,.74*w,w,.72*p.tint-.36)
         }
       }
       if(p.streetTree){
         if(ring>10)continue;
         const tint=groveColor.setRGB(.68+.72*p.tint,.76+.32*p.tint,.75+.27*(1-p.tint));
         if(ring>4){
           if(refresh&&!p.broken){
             farCrowns.setColorAt(farStreet,tint);
             place(farCrowns,farStreet,x,y,z,h,h,h);
             place(distantTrunks,farStreet++,x,y+2.5*h,z,h,h,h)
           }
           continue
         }
         const idx=street++;
         crowns.setColorAt(idx,tint);
         if(p.broken){
           place(stumps,roots,x,y+p.cut*.5-.065,z,h,p.cut+.13,h);
           place(cuts,roots++,x,y+p.cut,z,h,1,h);
           windfall(p,idx,-1,prior.time-p.fall);
           if(prior.time-p.fall<p.duration+1.1)moving.push({p,n:idx,local:-1})
         }else{
           place(streetTrunks,idx,x,y+2.425*h,z,h,h,h);
           place(forks,idx,x,y,z,h,h,h);
           place(crowns,idx,x,y,z,h,h,h);
           place(streetShade,idx,x,y+.045,z,4.15*h,1,3.7*h)
         }
         continue
       }
       if(ring>(p.grove?5:14)){
         if(refresh&&!p.bush&&!p.broken&&distant<24000){
           farPines.setColorAt(distant,groveColor.setRGB(.63+.85*p.tint,.68+.54*p.tint,.73+.25*p.tint));
           place(farPines,distant++,x,y+5.5*h,z,h,h,h)
         }
         continue
       }
       if(p.origY!=null)y=p.y=p.origY;
       if(p.broken){
         const idx=p.bush?k++:n++,branch=!p.bush&&range(m,p)<140?local++:-1;
         const tint=new T.Color().setRGB(.76+.84*p.tint,.72+.5*p.tint,.85+.18*p.tint);
         if(p.bush)brush.setColorAt(idx,tint);else{pine.setColorAt(idx,tint);tops.setColorAt(idx,tint)}
         if(!p.bush){
           place(stumps,roots,x,y+p.cut*.5-.065,z,h,p.cut+.13,h);
           place(cuts,roots++,x,y+p.cut,z,h,1,h)
         }
         windfall(p,idx,branch,prior.time-p.fall);
         if(prior.time-p.fall<p.duration+1.1)moving.push({p,n:idx,local:branch});
         continue
       }
       if(p.bush){
         brush.setColorAt(k,new T.Color().setRGB(.5+p.tint,.65+.42*p.tint,.68+.15*p.tint));
         place(brush,k++,x,y+.48*h,z,1.55*h,h,1.3*h,t)
       }
       else{
         if(range(m,p)<140)place(boughs,local++,x,y,z,h,h,h,t);
         const tone=new T.Color().setRGB(.76+.84*p.tint,.72+.5*p.tint,.85+.18*p.tint);
         pine.setColorAt(n,tone);tops.setColorAt(n,tone);
         place(shadeTrees,n,x,y+.1,z,2.4*h,1,2.4*h);
         for(let a=0;a<3;a++){
           const h0=[2.32,5.55,5.55][a]*h;
           place(batches[a],n,x-Math.sin(t)*h0,y+Math.cos(t)*h0,z,h,h,h,t)
         }
         place(core,n,x-Math.sin(t)*5*h,y+Math.cos(t)*5*h,z,h,h,h,t);n++
       }
     }
   }
   for(const mesh of [streetTrunks,forks,crowns,streetShade])updateBatch(mesh,street);
   if(refresh){updateBatch(farCrowns,farStreet);updateBatch(distantTrunks,farStreet);scatterRubble(m);updateBatch(farPines,distant);updateBatch(stones,rocks)}
   updateBatch(stumps,roots);updateBatch(cuts,roots);
   boughs.count=local;boughs.instanceMatrix.needsUpdate=true;
   core.count=n;core.instanceMatrix.needsUpdate=true;shadeTrees.count=n;shadeTrees.instanceMatrix.needsUpdate=true;
   for(const b of [pine,tops,brush])if(b.instanceColor)b.instanceColor.needsUpdate=true;
   batches.forEach((b,i)=>{b.count=i===3?k:n;b.instanceMatrix.needsUpdate=true})
 }
 function terrain(m){
   const x=Math.floor((m.x+150)/tileSize),z=Math.floor((m.z+150)/tileSize);
   const tileKey=x+":"+z+":"+quality;
   if(tileKey===lastTile)return;lastTile=tileKey;
   const keep=new Set();
   for(let i=x-5;i<=x+5;i++)for(let j=z-5;j<=z+5;j++){
     const d=Math.max(Math.abs(i-x),Math.abs(j-z)),res=d===0&&quality>=2?100:d<=1?60:20;
     const key=i+":"+j+":"+res+":"+roaming.value;keep.add(key);
     if(patches.has(key))continue;
     const geo=new T.PlaneGeometry(tileSize,tileSize,res,res).rotateX(-Math.PI/2);
     const pos=geo.attributes.position;
     for(let a=0;a<pos.count;a++){
       let X=pos.getX(a)+i*tileSize,Z=pos.getZ(a)+j*tileSize;
       // Match tile boundaries at all three detail levels.
       let h=height(X,Z);
       if(Math.abs(pos.getX(a))===150){const f=Math.floor(Z/15)*15;h=height(X,f)+(height(X,f+15)-height(X,f))*(Z-f)/15}
       if(Math.abs(pos.getZ(a))===150){const f=Math.floor(X/15)*15;h=height(f,Z)+(height(f+15,Z)-height(f,Z))*(X-f)/15}
       pos.setXYZ(a,X,h,Z)
     }
     geo.computeVertexNormals();const tile=new T.Mesh(geo,land);patches.set(key,tile);tile.receiveShadow=true;landGroup.add(tile);
   }
   for(const [key,obj] of patches)if(!keep.has(key)){landGroup.remove(obj);obj.geometry.dispose();patches.delete(key)}
 }
 // Keep only a small number of full-resolution meshes resident. A normal match
 // never needs to download all of them, and distant rivals share their proxies.
 // Never rotate only part of a triangle. Older imports can share vertices
 // between a rim and the suspension, or between a tyre and a wheel arch.
 function rollingParts(geo,data,labels){
   const moving=Uint8Array.from(labels,v=>v>=5?1:0);
   if(data.tracks)return moving; // New imports are separated before simplification.
   const idx=geo.index.array,p=geo.attributes.position.array;
   const parent=Int32Array.from(labels,(_,i)=>i);
   function root(i){
     while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
     return i
   }
   for(let j=0;j<idx.length;j+=3){
     const a=root(idx[j]);
     parent[root(idx[j+1])]=a;parent[root(idx[j+2])]=a
   }
   const hub=wheelbase[royaleModels.indexOf(data)]||data.hubs;
   for(let i=0;i<moving.length;i++){
     const x=p[i*3],y=p[i*3+1],z=p[i*3+2],k=z<0?0:2,r=hub[k+1];
     const a=root(i);
     if(!moving[i]||Math.abs(x)<.43||p[a*3]*x<=0||p[a*3+2]*z<=0||
        Math.hypot(y-r,z-hub[k])>r+.025)moving[a]=0
   }
   for(let i=0;i<moving.length;i++)moving[i]=moving[root(i)];
   return moving
 }
 // Lamp profiles in vehicle coordinates, centimetres. Rear lens centre,
 // half width, pattern (bar, rings, twin rings, vertical, bridge, chevron).
 // Zero rows leave the source lens or dedicated garage material intact.
 const rearProfiles=[
   [76,57,19,2],[81,55,22,0],[75,57,20,0],[58,62,7,1],[71,53,21,0],
   [79,56,17,0],[69,54,22,0],[74,53,22,4],[79,57,20,0],[64,49,14,2],
   [81,56,19,3],[69,61,22,0],[76,56,22,3],[76,56,19,3],[77,62,15,5],
   [76,57,22,2],[80,64,16,5],[72,53,25,4],[76,54,19,0],[85,58,20,5],
   [83,56,22,2],[76,58,21,5],[70,63,14,2],[78,57,18,2],[77,55,21,0],
   [57,60,16,0],[66,51,24,4],[72,53,21,0],[70,53,18,3],[76,54,18,3],
   [74,57,20,5],[69,55,17,5],null,[70,53,22,4],[75,52,24,4],
   [61,44,16,0],[74,52,23,4],[73,54,19,5],[68,60,19,0],null,
   [69,59,21,0],[74,57,19,2],[69,51,18,0],[70,63,22,5],[71,66,20,5],
   [74,55,21,0],[72,61,23,5],[68,57,21,0],[62,65,20,0],[65,66,23,0],
   [70,67,19,5],[69,64,23,5],[69,66,10,1],[61,65,10,1],null,
   [66,66,22,5],[70,65,16,2],[72,53,19,4],[66,64,21,5],[71,67,23,5],
   [65,62,16,2],[64,65,12,1],[62,63,22,5],[64,60,21,2],[60,65,19,5],
   [69,65,23,5],[68,63,24,5],[55,68,19,0],[74,67,21,0],[65,73,14,5],
   [54,69,15,2],null,[53,55,17,5],[75,68,19,5],[69,68,20,0],
   [60,77,13,0],[55,82,13,0],[58,81,12,0],[66,64,17,5],null
 ];
 // Headlamp centre, half width and style (projector, classic, swept, twin).
 const frontProfiles=[
   null,null,[63,66,9,1],[64,61,9,1],[54,56,19,0],
   [62,59,16,0],null,[58,58,17,0],[62,56,16,3],null,
   [67,62,10,1],null,[62,64,10,1],[61,63,10,1],[61,65,12,2],
   [62,58,17,0],[60,65,14,2],null,[52,55,18,3],[63,61,18,3],
   [68,60,17,0],null,[59,64,9,1],null,[58,56,17,0],
   null,null,[54,57,18,0],null,null,
   [48,62,17,3],[50,61,14,2],null,[60,63,11,1],null,
   null,[54,62,14,2],[54,61,16,2],null,null,
   null,[50,60,14,2],null,[52,70,13,2],null,
   [65,62,11,1],null,null,null,null,
   [51,66,13,2],[48,68,14,2],null,[56,68,14,2],null,
   null,[51,64,15,2],[62,64,11,1],[44,67,14,2],null,
   [44,69,11,2],[43,69,12,2],[45,67,15,2],[40,67,16,2],null,
   null,null,null,[52,69,15,2],null,
   null,null,[43,61,16,2],[49,70,14,2],null,
   [40,75,12,2],[41,78,12,2],null,[42,69,12,2],null
 ];
 // Belt height, roof height, windscreen base and upper edge.
 const glassProfiles={
   16:[82,119,-107,-17],22:[88,133,-46,12],30:[99,139,-97,-7],35:[91,130,-91,-17],
   38:[91,130,-97,-24],40:[100,139,-94,-19],42:[88,124,-39,19],
   44:[94,129,-100,-19],53:[91,130,-91,-21],57:[88,126,-90,-13],
   64:[79,118,-127,-21],66:[90,125,-45,15],68:[75,106,-101,-16],
   71:[79,119,-126,-23],73:[86,122,-104,-17],77:[87,128,-98,-22],
   81:[77,107,-109,-26],88:[86,121,-123,-40],95:[74,110,-112,-35]
 };
 // Glazing bounds in centimetres for shells with baked or shared materials.
 // Sill, header, windscreen rear limit, rear glass front limit, half-width,
 // side pillar positions. Zero limits retain the original pane assignment.
 const trailWindows={
   100:[108,147,-21,131,65,25],
   101:[109,151,-36,119,64,24],
   102:[117,162,-12,153,73,31],
   103:[130,177,-13,161,72,29],
   104:[142,199,-15,169,75,30,108],
   105:[108,145,-27,151,70,28,108],
   106:[109,155,-24,164,73,18,111],
   107:[128,176,-39,201,82,13,96],
   108:[120,164,-44,0,79,36],
   109:[117,164,-61,74,74,2],
   110:[128,170,-36,0,75,42],
   111:[119,156,-42,0,66,10],
   112:[131,172,-90,31,80],
   113:[119,162,-61,201,77,6,105],
   114:[111,150,-70,28,68,-14],
   115:[120,171,-40,193,77,11,98],
   116:[127,173,-24,202,80,15,112],
   117:[125,174,-57,0,74,13,99],
   118:[114,154,-75,60,71,-7],
   119:[128,173,-44,0,78,16,123],
   120:[149,202,-51,183,78,8,98],
   121:[151,189,-11,0,76,17],
   122:[119,154,-63,52,71,-16],
   123:[141,179,-99,65,78,-24],
   124:[121,166,-29,161,73,15,110],
   125:[130,172,-61,77,75,0],
   126:[119,157,-56,184,74,21,109],
   127:[121,165,-66,81,77,-3],
   128:[136,182,-47,204,80,7,108],
   129:[131,175,-81,64,72,-26],
   130:[118,168,-45,186,76,22,112],
   131:[123,163,-37,194,78,15,104],
   132:[114,161,-67,39,74,-16],
   133:[115,149,-37,164,72,19,112],
   134:[119,161,-33,177,74,13,104],
   135:[137,178,-56,0,74,14,104],
   136:[119,159,-73,58,73,-13],
   137:[120,165,-53,215,76,8,105],
   138:[149,192,-77,33,84,-18],
   139:[122,166,-27,181,78,16,106],
   140:[128,171,-73,74,76,4],
   141:[131,172,-82,79,78,-13],
   142:[137,181,-81,80,80,-9],
   143:[153,193,-85,56,81,-30],
   144:[132,176,-85,73,80,-12],
   145:[143,192,-37,0,74,5,102],
   146:[137,178,-85,79,79,-12],
   147:[128,178,-99,20,77,-32],
   148:[153,198,-62,42,77],
   149:[138,183,-83,36,80,-9]
 };
 function colour(geo,data,labels){
   geo.setAttribute("rolling",new T.BufferAttribute(rollingParts(geo,data,labels),1));
   const model=royaleModels.indexOf(data);
   // Retire the rectangular fallback lens labels before interpolation.
   // Keep wheel labels intact, including tyres very close to the bumpers.
   const tail=rearProfiles[model-20],nose=frontProfiles[model-20];
   if(tail||nose){
     const pos=geo.attributes.position;
     for(let i=0;i<labels.length;i++){
       const z=pos.getZ(i);
       if(tail&&labels[i]===3&&z>1.7)labels[i]=1;
       if(nose&&labels[i]===4&&z< -1.956&&Math.abs(pos.getX(i))>.49)
         labels[i]=model===28||model===32||model===33?0:1
     }
   }
   // Replace the importer's rectangular glass guesses on single-material
   // shells. The fragment shader follows the actual curved window edges.
   if([29,39,70,76,93,94].includes(model)){
     const pos=geo.attributes.position;
     for(let i=0;i<labels.length;i++){
       if(labels[i]===2&&Math.abs(pos.getZ(i))<1.85)labels[i]=1
     }
   }
   if(model===83){
     // The baked shadow card is opaque without its original alpha texture.
     const pos=geo.attributes.position,idx=geo.index.array;
     let count=0;
     for(let i=0;i<idx.length;i+=3){
       const a=idx[i],b=idx[i+1],c=idx[i+2];
       if(pos.getY(a)===0&&pos.getY(b)===0&&pos.getY(c)===0&&
          !labels[a]&&!labels[b]&&!labels[c])continue;
       idx[count++]=a;idx[count++]=b;idx[count++]=c
     }
     geo.setIndex(new T.BufferAttribute(idx.subarray(0,count),1))
   }
   const colors=[0x171a20,data.color,0x101e2c,0xb60910,0xa4a9b0,0x191c20,0xb3b7bd].map(c=>new T.Color(c));
   const rgb=new Uint8Array(labels.length*3);
   for(let i=0;i<labels.length;i++){
     const c=colors[labels[i]];rgb[3*i]=c.r*255;rgb[3*i+1]=c.g*255;rgb[3*i+2]=c.b*255
   }
   geo.setAttribute("finish",new T.BufferAttribute(labels,1));
   geo.setAttribute("color",new T.BufferAttribute(rgb,3,true));return geo
 }
 // Compact garage models used to share one fallback wheelbase.
 const wheelbase={
   10:[-1.155,.358,1.496,.358],11:[-1.222,.36,1.45,.37],12:[-1.218,.34,1.236,.354],
   13:[-1.208,.34,1.47,.36],14:[-1.197,.34,1.434,.35],15:[-1.324,.33,1.142,.33],
   17:[-1.427,.3395,1.284,.35545]
 };
 const models=royaleModels.map((data,id)=>{
   const unpack=(str,C)=>new C(decodeBytes(str).buffer);
   const geo=new T.BufferGeometry();
   geo.setAttribute("position",new T.BufferAttribute(Float32Array.from(unpack(data.pos,Int16Array),v=>v/5000),3));
   let index=unpack(data.idx,Uint16Array);
   if(id===10){
     // Coincident reverse faces cancel vertex normals on the simplified Spider.
     const seen=new Set();let count=0;
     for(let i=0;i<index.length;i+=3){
       const a=index[i],b=index[i+1],c=index[i+2],lo=Math.min(a,b,c),hi=Math.max(a,b,c);
       const key=(lo*65536+a+b+c-lo-hi)*65536+hi;
       if(seen.has(key))continue;
       seen.add(key);index[count++]=a;index[count++]=b;index[count++]=c
     }
     index=index.subarray(0,count)
   }
   geo.setIndex(new T.BufferAttribute(index,1));
   if(data.norm)geo.setAttribute("normal",new T.BufferAttribute(unpack(data.norm,Int8Array),3,true));
   else geo.computeVertexNormals();
   const labels=unpack(data.mat,Uint8Array),hub=wheelbase[id];
   if(hub){
     const pos=geo.attributes.position;
     for(let i=0;i<labels.length;i++){
       const x=Math.abs(pos.getX(i)),y=pos.getY(i),z=pos.getZ(i),ax=z<0?0:2,r=hub[ax+1];
       if(x<.61)continue;
       const radius=Math.hypot(y-r,z-hub[ax])/r;
       if(radius<.99&&(labels[i]===0||labels[i]===4||id===17&&labels[i]===1)){
         labels[i]=radius>.785?5:labels[i]===4?6:5
       }
     }
   }
   return colour(geo,data,labels)
 });
 const cache=new Map(),loading=new Set(),failed=new Set();
 // file:// pages cannot fetch sibling binaries in Chromium. Load only the
 // requested car as a classic script, then release its compressed payload.
 const hdChunks={"toyotasupra":2,"skylinegtrc110":2,"nissansilvias15":2,"bugattiveyron":2,"ferrari458spider":3,"aventadorsvj":3,"911gt3rs":4,"mclarenp1":2,"audir8":3,"mazdarx7":2,"bugatticentodieci":2,"bmwm4competition":3,"ferrarilaferrari":4,"grid-208":2,"ferrarif50":2,"grid-468":2,"grid-678":2,"trail-16474d":2,"trail-531f12":2,"trail-31ac73":2};
 async function vehicleBytes(file){
   const count=hdChunks[file]||1;
   const files=await Promise.all(Array.from({length:count},async(_,i)=>{
     const part=count===1?"":"."+i;
     const response=await fetch("royale-hd/"+file+part+".bin?v=apex150satin");
     if(!response.ok)throw Error("Missing model "+file);
     return response.arrayBuffer();
   }));
   return count===1?files[0]:new Blob(files).arrayBuffer()
 }
 async function detail(id){
   if(loading.has(id)||failed.has(id))return;
   loading.add(id);
   try{
     const data=royaleModels[id];
     const bytes=await vehicleBytes(data.file),[n,k]=new Uint32Array(bytes,0,2);
     if(8+n*10+k*4!==bytes.byteLength)throw Error("Incomplete vehicle");
     const geo=new T.BufferGeometry();
     const pos=Float32Array.from(new Int16Array(bytes,8,n*3),v=>v*.0002);
     geo.setAttribute("position",new T.BufferAttribute(pos,3));
     geo.setAttribute("normal",new T.BufferAttribute(new Int8Array(bytes,8+6*n,3*n),3,true));
     geo.setIndex(new T.BufferAttribute(new Uint32Array(bytes,8+n*10,k),1));
     colour(geo,data,new Uint8Array(bytes,8+n*9,n));
     cache.set(id,geo);
   }catch(e){failed.add(id);console.warn("Vehicle detail",id,e)}
   finally{loading.delete(id)}
 }
 const paint=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:100,specular:0x25252a});
 function materialForCar(){
   const mat=paint.clone(),axle={value:new T.Vector4()},track={value:.78},motion={value:new T.Vector4()};
   const rearLens={value:new T.Vector4()},frontLens={value:new T.Vector4()},glassBand={value:new T.Vector4()};
   const trailPaint={value:new T.Color()},trailPane={value:new T.Vector4()},trailSpan={value:new T.Vector4()};
   mat.userData={axle,track,motion,rearLens,frontLens,glassBand,trailPane,trailSpan,trailPaint};
   mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{axle,track,motion,panorama,rearLens,frontLens,glassBand,trailPane,trailSpan,trailPaint});
   shader.vertexShader="uniform vec4 axle; uniform vec4 motion;uniform float track; attribute float rolling; attribute float finish; varying vec4 finishes; varying vec3 metals; varying vec3 localCar;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nfinishes=1.-step(vec4(.5),abs(vec4(finish)-vec4(0.,1.,2.,3.)));metals=1.-step(vec3(.5),abs(vec3(finish)-vec3(4.,5.,6.))); localCar=position;").replace("#include <beginnormal_vertex>",`
    #include <beginnormal_vertex>
    vec2 hub=position.z<0.?axle.xy:axle.zw;
    vec2 radial=position.yz-hub.yx;
    bool spin=rolling>.5;
    float angle=-motion.x/hub.y;
    mat2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    float yaw=spin&&position.z<0.?motion.w:0.;
    mat2 turnWheel=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw));
    if(spin){objectNormal.yz=rot*objectNormal.yz;objectNormal.xz=turnWheel*objectNormal.xz;}
   `).replace("localCar=position;", "localCar=position; if(spin){transformed.yz=rot*radial+hub.yx;vec2 pivot=vec2(sign(position.x)*track,hub.x);transformed.xz=pivot+turnWheel*(transformed.xz-pivot);}");
   shader.fragmentShader=skyCode+"uniform vec3 trailPaint; uniform vec4 rearLens,frontLens,glassBand,trailPane,trailSpan; uniform vec4 axle; uniform vec4 motion; varying vec4 finishes; varying vec3 metals; varying vec3 localCar;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
    // Interpolated material IDs could turn a paint-to-chrome seam into a red brake light.
    float dominant=max(max(finishes.x,finishes.y),max(finishes.z,finishes.w));
    dominant=max(dominant,max(metals.x,max(metals.y,metals.z)));
    float coat=dominant==finishes.y?1.:dominant==finishes.x?0.:dominant==finishes.z?2.:
               dominant==finishes.w?3.:dominant==metals.x?4.:dominant==metals.y?5.:6.;
    vec3 eye=normalize(vViewPosition);
    vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float fresnel=pow(1.-abs(dot(normal,eye)),3.);
    float edge=reflected.y-.085-.045*sin(12.*reflected.x+7.*reflected.z)-.032*cos(23.*reflected.z);

    vec3 skyTint=daylight(reflected);
    vec3 landscape=mix(vec3(.052,.06,.045),vec3(.17,.22,.26),smoothstep(-.13,.045,edge));
    float pineLine=.016+.028*sin(reflected.x*140.+reflected.z*82.);
    vec3 environment=mix(landscape,skyTint,smoothstep(pineLine-.016,pineLine+.012,edge));
    float glint=pow(max(0.,dot(reflected,normalize(vec3(-.85,.78,-.65)))),74.);
    float clearCoat=.032+.42*fresnel;
    vec3 sunRay=normalize(vec3(-.85,.78,-.65));
    float sparkle=pow(max(0.,dot(reflected,sunRay)),420.);
    float flank=smoothstep(.32,.97,abs(inverseTransformDirection(normal,viewMatrix).x));
    float beltLine=smoothstep(.52,1.05,localCar.y);
    if(coat>.5&&coat<1.5){
      vec3 enamel=outgoingLight*mix(.72,.98,beltLine)+diffuseColor.rgb*.105;
      enamel*=1.-.13*flank*(1.-beltLine);
      outgoingLight=enamel+environment*clearCoat+vec3(1.,.85,.67)*(.53*glint+2.7*sparkle);
    }else if(coat>1.5&&coat<2.5){
      outgoingLight=vec3(.005,.014,.022)+environment*(.115+.63*fresnel)*vec3(.78,.93,1.)+vec3(glint*.65);
    }else if(coat>2.5&&coat<3.5){
      outgoingLight=outgoingLight*.5+environment*.066+vec3(.38,.006,.003)*(.65+motion.y*5.);
    }else if(coat>4.5&&coat<5.5){
      float groove=sin(localCar.x*161.);
      float tread=mix(.64,1.,smoothstep(-.98,-.43,groove));
      outgoingLight=outgoingLight*.49*tread+vec3(.009,.011,.014)*(1.+fresnel);
    }else if(coat>3.5){
      outgoingLight=outgoingLight*.31+environment*.56+vec3(.86,.91,1.)*(glint+sparkle);
    }else outgoingLight=outgoingLight*.65+environment*.031;
        // Vehicle-space trim stays aligned on both the compact and full-resolution meshes.
    float x=abs(localCar.x),y=localCar.y,z=localCar.z;
    int model=int(motion.z+.5);
    if(model>=100&&coat==4.&&z<axle.x-.36&&y>.63){
      outgoingLight+=diffuseColor.rgb*vec3(.72,.81,.93);
    }
    vec3 graphite=vec3(.006,.009,.014)+environment*(.084+.31*fresnel)+.36*glint;
    vec3 alloy=vec3(.125,.14,.16)+environment*.51+vec3(glint);
    vec3 pearl=vec3(.78,.81,.87)*(.44+.58*max(0.,inverseTransformDirection(normal,viewMatrix).y))+environment*.18;
    if(coat>.5&&coat<1.5){
      float aa=clamp(fwidth(x),.001,.022);
      // Twin longitudinal bands on the Shelby and Viper, thin sill pinstripes elsewhere.
      if((model==4||model==6)&&y>.34){
        float border=abs(x-.126);
        float bands=1.-smoothstep(.094-aa,.094+aa,border);
        if(model==4)bands=max(bands,1.-smoothstep(.004,.004+aa,abs(x-.242)));
        outgoingLight=mix(outgoingLight,model==4?pearl:graphite,bands);
      }
      if(model==1&&x>.62&&abs(z)<1.18){
        float line=abs(y-.43);
        outgoingLight=mix(outgoingLight,graphite,1.-smoothstep(.037,.044,line));
        if(abs(y-.494)<.009)outgoingLight=graphite;
      }
      if(model==2&&(y>1.19||(x>.68&&y<.32)))outgoingLight=graphite;
      if(model==3&&(y>1.12||y<.31))outgoingLight=graphite;
      if(model==5&&(y>1.24||y<.29||z>1.98&&y>1.06))outgoingLight=graphite;
      if(model==7&&(z>1.82&&y<.63||y<.27||z>1.45&&y>.94))outgoingLight=graphite;
      if(model==8){
        float sweep=length(vec2((z+.19)*.86,(y-.87)*1.64));
        if((sweep<1.02&&x>.52)||y>1.05||z>1.8&&y<.49)outgoingLight=graphite;
        if(abs(sweep-1.02)<.014&&x>.68&&z>.09)outgoingLight=alloy;
      }
      if(model==9&&(y>1.19||y<.32))outgoingLight=graphite;
      if(model==16&&(y>1.064||y<.29))outgoingLight=graphite;
      if(model==10&&y<.31)outgoingLight=graphite;
      if(model==11&&(y>1.08||y<.29))outgoingLight=graphite;
      if(model==12&&x>.7&&abs(z)<.95&&abs(y-.365)<.023)outgoingLight=vec3(.54,.006,.003);
      if(model==13&&y>1.065)outgoingLight=graphite;
      if(model==14&&y<.30)outgoingLight=graphite;
      if(model==15&&y>1.165)outgoingLight=graphite;
      if(model==17){
        float arc=length(vec2(z+.36,1.86*(y-.78)));
        if(z>.03&&arc>1.08||y<.255)outgoingLight=graphite;
        if(abs(arc-1.08)<.02&&z>.03&&x>.71)outgoingLight=alloy;
      }
      if((model==0||model==5||model==9)&&x>.69&&abs(z)<1.04&&y<.355)
        outgoingLight=y>.331?(model==5?vec3(.69,.016,.006):alloy):graphite;
    }
    // Restore tyre sidewalls and machined spokes where a source wheel was one material.
    vec2 pivotHub=z<0.?axle.xy:axle.zw;
    vec2 polar=localCar.yz-pivotHub.yx;
    float radius=length(polar)/pivotHub.y;
    if(x>.64&&radius<1.015&&(model==5||model==6||model==7||model==16||model==17)){
      float face=abs(inverseTransformDirection(normal,viewMatrix).x);
      if(radius>.795&&coat>4.5)outgoingLight=vec3(.012,.014,.017)+.017*environment;
      if(face>.48&&radius<.795&&x>.755){
        float ray=atan(polar.x,polar.y);
        float spokes=model==6?5.:model==16?8.:10.;
        float groove=abs(sin(ray*spokes*.5+.28*radius));
        float spoke=1.-smoothstep(.1,.19,abs(groove-.29)*radius);
        vec3 rotor=vec3(.037,.041,.044)+.028*environment;
        if(radius>.61)rotor=vec3(.01);
        outgoingLight=mix(rotor,alloy*(model==6?.77:.6),spoke);
        if(abs(radius-.746)<.032||radius<.166)outgoingLight=alloy;
        if(radius<.088)outgoingLight=graphite;
        if(model==17&&radius<.063)outgoingLight=vec3(.02,.13,.53);
      }
    }
    // Single-material imports sometimes include the outer wheel shell in the
    // body mesh. Use the unrotated axle coordinates on both detail levels.
    bool shell=model==36||model==47||model==60||model==82||model==83;
    if(shell&&x>.55&&radius<(model==82&&z>0.?1.085:1.015)){
      if(radius>.778){
        float rimEdge=1.-smoothstep(.015,.032,abs(radius-.793));
        outgoingLight=mix(vec3(.012,.014,.017)+environment*(.015+.024*fresnel),alloy,rimEdge);
      }else if(coat<4.5){
        float face=abs(inverseTransformDirection(normal,viewMatrix).x);
        outgoingLight=mix(graphite*.57,alloy*.83,smoothstep(.3,.84,face));
        if(radius<.16)outgoingLight=graphite;
      }
    }
    // Restore dark glazing on the models whose source material spans both
    // the windshield and the roof. Each profile is in vehicle metres.
    vec3 glazing=vec3(.006,.016,.029)+environment*(.108+.36*fresnel)*vec3(.72,.89,1.)+.33*glint;
    bool windowPane=false;
    if(model==29){
      windowPane=y>.865&&z>-.394+.27*x*x&&z<.177+.12*x*x&&x<.708-.32*(y-.89);
      windowPane=windowPane||(x>.508&&x<.8&&y>.848&&y<1.171&&z>-.125+(y-.86)*1.26&&z<1.04);
    }
    if(model==39){
      windowPane=(y>1.01&&z>-.942+.285*x*x&&z<-.137+.12*x*x&&x<.77-.31*(y-1.))||(y>1.055&&z>1.09-.16*x*x&&z<1.79-.28*x*x&&x<.68);
      windowPane=windowPane||(x>.55&&x<.9&&y>1.007+.018*z&&y<1.397&&z>-.702+1.47*(y-1.)&&z<1.32-.8*(y-1.));
    }
    if(model==47&&x<.74&&z>-.75&&z<1.55&&y>.69&&y<1.18&&coat<1.5)
      outgoingLight=graphite*.64;
    if(model==65||model==70||model==76||model==82||model==93||model==94){
      float low=model==82?.827:model==93?.88:model==65?.94:model==70?.804:model==94?.835:.856;
      float top=model==82?1.071:model==65?1.245:1.166;
      float front=model==82?-1.236:model==93?-1.12:model==65?-.804:model==94?-1.186:-1.04;
      float rear=model==65?-.182:model==82?-.33:-.125;
      float frac=clamp((y-low)/(top-low),0.,1.);
      windowPane=x<.764-.143*frac&&z>front+.35*x*x&&z<rear+.16*x*x&&y>low-.04&&y<top+.062;
      windowPane=windowPane||(x>.566&&x<.884&&y>low+.023*(z+.6)&&y<top-.03
        &&z>front+.31+frac*.62&&z<1.05-.47*frac);
    }
    if(model==94&&z>.644&&z<1.173&&x<.526&&y>.88)windowPane=true;
    if(model==93&&z>.726&&z<1.166&&x<.51&&y>.92)windowPane=true;
    if(model==70&&x<.68&&z>-.997+.19*x*x&&z<-.073&&y>.72)windowPane=true;
    if(model==70&&z>.721&&z<1.23&&x<.43&&y>.89)windowPane=true;
    if(glassBand.x>0.&&y>glassBand.x-.025&&y<glassBand.y){
      float rise=clamp((y-glassBand.x)/(glassBand.y-glassBand.x),0.,1.);
      float halfPane=model==95?.438:.73;
      float start=glassBand.z+.34*x*x;
      float stop=glassBand.w+.145*x*x;
      bool front=x<halfPane-.136*rise&&z>start&&z<stop;
      bool side=x>halfPane-.148&&x<halfPane+.13&&y>glassBand.x+.026*z&&
                z>mix(glassBand.z+.23,glassBand.w+.12,rise)&&z<1.14-.42*rise&&rise<.86;
      bool back=(model==30||model==35||model==38||model==40||model==44||model==53||model==77)&&
        z>(model==53||model==77?.69:1.015)-.16*x*x&&z<1.706-.43*x*x&&x<.68-.13*rise;
      if(front||side||back){
        windowPane=true;
        glazing=min(glazing,vec3(.27))*.23+mix(vec3(.009,.018,.033),vec3(.037,.062,.091),rise);
        if(side&&abs(z-.435+.15*rise)<.031)glazing=graphite;
      }
    }
    if(windowPane){
      // Limit discontinuous reflections across the faceted 12C windscreen.
      if(model==70&&z<-.07&&x<.693){
        float skyBand=smoothstep(-1.06,-.08,z-.31*x*x);
        glazing=mix(vec3(.013,.026,.049),vec3(.072,.117,.182),skyBand)+min(glazing,vec3(.32))*.14;
      }
      outgoingLight=glazing;
    }
    // Solid source discs have no separate spoke or rotor material.
    if((model==25||model==27||model==56||model==65||model==70||model==76||model==84)&&x>.63&&radius<.79&&coat>4.5){
      float phase=atan(polar.x,polar.y)*(model==65?5.:model==27?3.:model==56?5.:2.5);
      float spoke=1.-smoothstep(.038,.067,abs(sin(phase))*.44*radius);
      if(model==70)spoke=1.-smoothstep(.032,.054,abs(abs(sin(phase))-.24)*radius);
      float bright=max(spoke,max(smoothstep(.67,.723,radius),1.-smoothstep(.13,.18,radius)));
      float holes=smoothstep(.77,.98,cos(atan(polar.x,polar.y)*24.))*smoothstep(.42,.46,radius)*(1.-smoothstep(.56,.6,radius));
      outgoingLight=mix(vec3(.025,.029,.033)*(1.-.85*holes)+environment*.035,alloy*.92,bright);
      if(radius<.065)outgoingLight=graphite;
    }
    if((model==39||model==79||model==93)&&x>.52&&radius<.748&&coat>.5&&coat<1.5)
      outgoingLight=vec3(.031,.034,.039)+environment*.064;
    if(model==47&&x<.62&&y>.78&&y<1.15&&abs(z)<.8&&coat==1.)outgoingLight=graphite;
    if(model==93&&x<.6&&abs(z)<.88&&y>.56&&y<1.03&&!windowPane)outgoingLight=graphite;
    if(coat>4.5&&x>.64&&radius<.8){
      float ray=atan(polar.x,polar.y);
      float stud=length(vec2(radius-.107,.107*sin(ray*2.5)));
      if(radius<.166)outgoingLight=mix(graphite,alloy,smoothstep(.133,.152,radius));
      if(radius<.056||stud<.016)outgoingLight=alloy*.85;
      if(radius>.738&&radius<.763)outgoingLight=mix(outgoingLight,alloy,.64);
    }
    float led=0.;
    if(z>1.76){
      if(model==1&&z>2.06){
        float disc=min(length(vec2(x-.418,y-.655))/.057,length(vec2(x-.635,y-.655))/.085);
        led=(1.-smoothstep(.85,1.,disc))*(.37+.63*smoothstep(.45,.64,disc));
      }
      if(model==3&&x>.435&&x<.80&&coat<.5){
        float capsule=length(vec2(x-clamp(x,.463,.769),abs(y-.837)-.027));
        led=1.-smoothstep(.01,.019,capsule);
      }
      if(model==4&&coat<.5&&x>.37&&x<.81&&y>.81&&y<.957){
        float u=x+(y-.89)*.16;
        led=1.-smoothstep(.021,.031,abs(u-clamp(floor((u-.385)/.121),0.,2.)*.121-.445));
      }
      if(model==5&&coat<.5){
        float disc=min(length(vec2(x-.479,y-.902))/.072,length(vec2(x-.702,y-.906))/.096);
        led=smoothstep(.39,.62,disc)*(1.-smoothstep(.82,1.,disc));
      }
      if(model==8&&coat>1.5&&coat<2.5&&z>1.96){
        float disc=min(length(vec2(x-.398,y-.715)),length(vec2(x-.55,y-.715)));
        led=smoothstep(.02,.036,disc)*(1.-smoothstep(.047,.061,disc));
      }
      if(model==18&&x>.318&&x<.846&&y>.8&&y<.957&&coat>3.5){
        float trace=.885-.048*smoothstep(.49,.72,x)+.088*smoothstep(.72,.835,x);
        outgoingLight=mix(vec3(.12,.002,.004),environment,.076);
        led=1.-smoothstep(.012,.022,abs(y-trace));
      }
      if(model==19&&z>1.99&&coat>3.5){
        float lens=length(vec2(x-.762,y-.704));
        if(lens<.09){
          outgoingLight=vec3(.105,.002,.004)+environment*.06;
          led=smoothstep(.035,.051,lens)*(1.-smoothstep(.065,.082,lens));
        }
      }
      if(model==17&&z>2.03&&x<.79)led=1.-smoothstep(.008,.017,abs(y-.649));
      if(model==9&&coat<.5&&x>.608&&x<.87)led=1.-smoothstep(.009,.019,abs(y-.801+.06*(x-.61)));
    }
    // Restore vents where a single paint swatch also covered the grille or diffuser.
    if(z< -1.98&&(model==38||model==39||model==50||model==30||model==44||model==24)){
      bool kidneys=model==38||model==39||model==50;
      float center=model==39?.652:model==50?.49:model==38?.541:model==30?.663:.544;
      vec2 slot=abs(vec2(kidneys?x-.179:x,y-center))-vec2(kidneys?.107:.324,kidneys?.06:.052);
      float border=length(max(slot,0.))+min(max(slot.x,slot.y),0.)-.042;
      if(border<0.){
        float slats=smoothstep(.68,.96,cos((kidneys?x:y)*157.));
        outgoingLight=mix(graphite*(.24+.62*slats),alloy*.44,smoothstep(-.014,-.006,border));
      }
    }
    if(z>1.93&&coat==1.&&(model==27||model==39||model==53||model==65||model==67||
        model==77||model==81||model==82||model==83||model==88||model==93)){
      float lip=.36+.078*smoothstep(.38,.74,x);
      if(y<lip)outgoingLight=graphite*(.49+.49*smoothstep(.84,.99,cos(x*39.)));
    }
    if((model==55||model==65||model==77||model==81||model==93||model==95||model==96)
       &&z>1.53&&y>1.126&&coat==1.)
      outgoingLight=graphite*(.88+.12*sin(270.*(z+x)));
    // Model-space optics keep lenses sharp when a distant car switches LOD.
    float lensAA=clamp(fwidth(x)+fwidth(y),.002,.032);
    if(rearLens.x>0.&&z>(model==23?1.62:model==55||model==95?1.68:1.855)){
      float width=rearLens.z*.01;
      float u=(x-.01*rearLens.y)/width;
      float v=y-.01*rearLens.x;
      int style=int(rearLens.w);
      float rim=1.,trace=1.;
      if(style==1||style==2){
        float r=style==2?width*.416:width*.78;
        float ring=length(vec2((style==2?abs(u)-.516:u)*width,v))/r;
        rim=(ring-1.06)*r;
        trace=(abs(ring-.74)-.136)*r;
      }else if(style==3){
        float slat=abs(u-.63*floor(u/.63+.5))*width;
        rim=max(abs(v)-.103,(abs(u)-1.)*width);
        trace=max(slat-.029,abs(v)-.081);
      }else{
        float sweep=style==5?.049*abs(u+.16):.021*u;
        float edgeU=(abs(u)-1.)*width;
        rim=length(vec2(max(0.,edgeU+.045),v-sweep))-.061;
        trace=max(abs(abs(v-sweep)-.024)-.009,edgeU+.012);
        if(style==4&&u<-.75){
          rim=abs(v+.016)-.031;
          trace=abs(v+.016)-.011;
        }
      }
      if(rim<lensAA){
        float mask=1.-smoothstep(-lensAA,lensAA,rim);
        vec3 lens=mix(vec3(.09,.001,.004),vec3(.011,.006,.009),smoothstep(-.018,-.006,rim));
        outgoingLight=mix(outgoingLight,lens+.048*environment,mask);
        led=max(led,mask*(.042+.958*(1.-smoothstep(-lensAA,lensAA,trace))));
      }
    }
    if(frontLens.x>0.&&z< -1.79){
      float width=frontLens.z*.01,u=(x-frontLens.y*.01)/width,v=y-frontLens.x*.01;
      int style=int(frontLens.w);
      float height=style==1?width:style==3?.073:.055;
      if(style==2)v-=.063*u;
      // Wrap the lens over the sloping nose instead of projecting a
      // second copy on a vertical bumper directly below the reflector.
      if(style==1&&model!=30&&model!=32&&model!=33){
        float depth=model==23?2.01:model==42?2.02:model==22?2.04:1.993;
        v=.8*v+.6*(z+depth);
      }
      float lens=length(vec2(u,v/height));
      if(lens<1.15){
        float glow=length(vec2((style==3?abs(u)-.43:u)*width,v));
        float ring=style==1?.61*width:style==3?.039:.028;
        float beam=1.-smoothstep(.003,.012+lensAA,abs(glow-ring));
        if(style==2)beam=max(beam,1.-smoothstep(.003,.009+lensAA,abs(v+.022)));
        vec3 housing=graphite+.11*environment+alloy*(1.-smoothstep(.006,ring,glow))*.61;
        vec3 lamp=mix(housing,vec3(.44,.55,.69),beam*.84);
        if(style==1)lamp+=alloy*.34*smoothstep(.75,.9,lens);
        outgoingLight=mix(outgoingLight,lamp,1.-smoothstep(.91,1.06,lens));
      }
    }
    outgoingLight=mix(outgoingLight,vec3(.79,.009,.004)*(1.+3.7*motion.y)+.06*environment,led);
    if(model==96&&y>.75&&abs(z)<.67&&x<.46)outgoingLight=graphite;
    if(model==83&&z>1.98&&y>.4&&y<.56&&x<.48)outgoingLight=graphite;
    // The compact garage imports share wheel geometry but use distinct
    // finishes. Preserve the garage rig's red, gunmetal and graphite rims.
    if((model==10||model==11||model==12||model==13||model==14||model==17)&&
       x>.64&&radius<.783&&coat>4.5){
      vec3 tint=model==12?vec3(.88,.022,.043):vec3(.29,.31,.35);
      outgoingLight=outgoingLight*tint+environment*.027;
    }
    if((model==11||model==12||model==13||model==14||model==16||model==18)&&coat==2.&&y>.69){
      float skyFade=smoothstep(.72,1.27,y);
      outgoingLight=mix(vec3(.007,.014,.023),vec3(.054,.081,.13),skyFade)
                    +min(outgoingLight,vec3(.29))*.26;
    }
    if(model==74&&coat>4.5&&x>.89){
      float angle=atan(localCar.y-pivotHub.y,localCar.z-pivotHub.x);
      float spoke=smoothstep(.82,.91,cos(angle*5.));
      if(radius<.79)outgoingLight=mix(graphite,alloy,max(spoke,max(step(.704,radius),1.-step(.22,radius))));
    }
    if(model==91&&coat>.5&&coat<1.5&&x<.116)outgoingLight=graphite;
    if(model==0&&localCar.z>2.02&&localCar.y>.773&&localCar.y<.885&&abs(localCar.x)>.175&&abs(localCar.x)<.67){
      float u=abs(localCar.x);
      float lamp=length(vec2(u-clamp(floor((u-.23)*10.),0.,3.)*.1-.28,localCar.y-.827));
      vec3 hue=u<.33?vec3(.58,.61,.66):u>.53?vec3(.92,.2,.014):vec3(.9,.006,.009);
      float ring=smoothstep(.019,.032,lamp)*(1.-smoothstep(.033,.043,lamp));
      float lens=1.-smoothstep(.033,.045,lamp);
      float stop=(u>.33&&u<.53)?motion.y:0.;
      outgoingLight=vec3(.013,.009,.015)+hue*(.37*lens+ring*1.15+stop*(1.9*lens+ring))+environment*.055;
    }
    if(model>=100){
      // Glazing uses the local cabin height. Limit highlights on uneven
      // glass normals without flattening reflections on the paint.
      float low=trailPane.x,high=trailPane.y;
      float rise=clamp((y-low)/(high-low),0.,1.);
      float halfWidth=trailSpan.x-.085*rise-.035*pow(abs(2.*rise-1.),6.);
      float windStop=trailPane.z;
      float rearStart=trailPane.w;
      bool replaceWind=model==104||model==106||model==110||model==118||model==125||model==135||model==138||model==141||model==143||model==146||model==147||model==132;
      bool wind=replaceWind&&z<windStop&&z>windStop-.925+.62*rise+.18*x*x&&x<halfWidth;
      if(model==130||model==139||model==144||model==120){
        float start=model==144?-1.773:model==120?-1.214:-1.185;
        wind=x<halfWidth&&z<windStop&&z>mix(start,windStop-.215,rise)+.135*x*x;
      }
      if(model==130)wind=x<halfWidth&&z<-.414&&z> -1.306+.52*rise;
      if(model==143)wind=x<halfWidth&&z<-.92&&z> -1.94+.705*rise+.16*x*x;
      bool rear=rearStart>0.&&z>rearStart&&z<rearStart+.625&&x<halfWidth-.043;
      if(model==143)rear=z>.563&&z<.81&&x<.69;
      bool span=y>low&&y<high;
      bool rearSpare=(model==101||model==103||model==119)&&z>rearStart+.26&&y<low+.195;
      bool sideGlass=coat==2.&&y>low-.095&&y<high+.06;
      if(model==121&&x<.84&&z<-.19)wind=z>-.565+.235*rise&&x<.802-.057*rise;
      bool doorGlass=model==143&&x>.671&&x<.937&&z> -1.46+.69*rise&&z<.573-.08*rise;
      if(model==147&&span){
        wind=x<halfWidth&&z<-.978&&z> -1.874+.49*rise;
        doorGlass=x>.643&&x<.921&&z> -1.401+.48*rise&&z<.215-.076*rise;
      }
      if(model==132&&span)wind=x<halfWidth&&z<-.672&&z> -1.561+.47*rise;
      if(model==129&&span)wind=x<halfWidth&&z> -1.78+.64*rise&&z<-.719;
      if(model==129&&span)doorGlass=x>.667&&x<.924&&z> -1.24+.48*rise&&z<.607-.073*rise;
      bool tinted=sideGlass||(span&&(wind||rear||doorGlass)&&!rearSpare);
      if(tinted&&coat<4.5){
        vec3 tint=mix(vec3(.009,.017,.029),vec3(.032,.059,.098),rise);
        vec3 skyGlass=min(environment,vec3(.66))*(.054+.136*fresnel)*vec3(.72,.88,1.);
        outgoingLight=tint+skyGlass+vec3(.057*glint);
        if(x>halfWidth-.046&&span&&z>windStop-.24&&
           (abs(z-trailSpan.y)<.037||abs(z-trailSpan.z)<.046))
          outgoingLight=vec3(.009,.013,.018)+skyGlass*.29;
      }
      if(model==121&&x>.78&&radius<1.025&&radius>.65)
        outgoingLight=vec3(.012,.014,.017)+min(environment,vec3(.5))*.019;
      if(model==148&&z< -1.33&&y>1.05&&x<.843&&coat==2.)outgoingLight=trailPaint*.67+environment*.055;
      if(model==121&&z<-.57&&z> -1.41&&y>1.32&&x<.78&&coat==2.)
        outgoingLight=trailPaint*.58+environment*.044;
      if(model==132&&coat<4.5){
        bool gate=z>2.222&&x<.703&&y>.53&&y<1.13;
        if(gate)outgoingLight=trailPaint*(.42+.2*flank)+environment*.036+.08*glint;
      }
      // Satin gunmetal rims, independent of chrome on grilles and lamps.
      if(coat>5.5){
        vec3 metal=vec3(.062,.071,.084);
        float relief=clamp(dot(normal,eye),0.,1.);
        vec3 lit=metal*(.32+.63*relief)+min(outgoingLight,vec3(.66))*.069;
        lit+=min(environment,vec3(.63))*.061+.032*glint;
        // Smooth disc imports lack separate spoke meshes.
        if(model==103||model==106||model==113||model==122||model==147||model==121||model==129){
          float angle=atan(polar.x,polar.y);
          float slot=smoothstep(.24,.55,abs(sin(angle*3.+radius*.33)));
          lit*=1.-.73*slot*smoothstep(.14,.22,radius)*(1.-smoothstep(.55,.665,radius));
        }
        outgoingLight=lit*(radius<.146?.60:1.);
      }
    }
    outgoingLight*=smoothstep(-.27,.42,localCar.y)*.66+.34;
    #include <opaque_fragment>
   `);
 };
   return mat
 }
 const shadeCanvas=document.createElement("canvas");shadeCanvas.width=shadeCanvas.height=128;
 const sc=shadeCanvas.getContext("2d");sc.filter="blur(9px)";sc.fillStyle="black";sc.fillRect(18,16,92,96);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,opacity:.78,depthWrite:false});
 const disc=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
 // The wall follows the same world-space circle as the elimination test.
 const wall=new T.Mesh(new T.CylinderGeometry(1,1,1,512,1,true),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{clock},
   vertexShader:`varying vec3 worldPos;
   void main(){vec4 p=modelMatrix*vec4(position,1.);worldPos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:`uniform float clock;varying vec3 worldPos;
   void main(){
     float fade=1.-smoothstep(300.,1250.,distance(cameraPosition,worldPos));
     float pulse=pow(.5+.5*cos(worldPos.y*.32-clock*2.),16.);
     float stripe=pow(.5+.5*cos(atan(worldPos.x,worldPos.z)*720.+clock),12.);
     gl_FragColor=vec4(1.,.12+.34*pulse,.39+.2*stripe,fade*(.19+.35*pulse+.13*stripe));
   }`
 }));
 scene.add(wall);
 // Open windshield and side apertures in imported shells. Build the
 // missing panes once in local space so they follow suspension and roll.
 const paneMaterial=new T.MeshPhongMaterial({color:0x172b42,specular:0x99b9d4,shininess:48,
   side:T.DoubleSide,transparent:true,opacity:.84,depthWrite:false});
 function cabinPanes(camaro){
   const points=[];
   function pane(a,b,c,d){points.push(...a,...b,...c,...a,...c,...d)}
   for(const side of [-1,1]){
     if(camaro===120){
       pane([side*.872,1.499,-.824],[side*.871,1.499,.088],[side*.76,1.965,.08],[side*.751,1.955,-.333])
     }else if(camaro===122){
       pane([side*.697,1.189,-.963],[side*.71,1.189,.503],[side*.658,1.529,.478],[side*.654,1.529,-.553]);
       pane([0,1.213,.644],[side*.601,1.213,.644],[side*.565,1.529,.615],[0,1.529,.615])
     }else if(camaro){
       pane([0,.892,-.85],[.724*side,.9,-.599],[.589*side,1.173,-.093],[0,1.196,-.229]);
       pane([.721*side,.9,-.555],[.731*side,.918,1.02],[.584*side,1.167,.78],[.587*side,1.17,-.084]);
     }else{
       pane([.762*side,.883,-.821],[.747*side,.94,.762],[.606*side,1.162,.525],[.594*side,1.158,-.269])
     }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
   geo.computeVertexNormals();return geo
 }
 const glassInserts={47:cabinPanes(true),93:cabinPanes(false),120:cabinPanes(120),122:cabinPanes(122)};
 const actors=Array.from({length:Wilds.fieldSize},()=>{
   const mesh=new T.Mesh(models[0],materialForCar()),shade=new T.Mesh(disc,shadow);
   shade.position.y=.035;mesh.castShadow=mesh.receiveShadow=true;shade.scale.set(1.48,1,3.07);mesh.userData.contact=shade;scene.add(mesh,shade);return mesh
 });
 function decal(w,h,draw){
   const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"));
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const plate=new T.Mesh(new T.PlaneGeometry(.364,.143),new T.MeshBasicMaterial({map:decal(256,96,p=>{
   p.fillStyle="#132332";p.fillRect(0,0,256,96);p.strokeStyle="#91ccff";p.lineWidth=6;p.strokeRect(4,4,248,88);
   p.fillStyle="white";p.font="900 48px Arial";p.textAlign="center";p.fillText("APEX 07",128,65)
 })}));
 plate.position.set(0,.606,2.232);actors[0].add(plate);
 // The starter Supra has a single offset exhaust and a recessed rear valance.
 const trim=new T.MeshPhongMaterial({color:0x17191d,shininess:42,specular:0x393d46});
 const lip=new T.Mesh(new T.BoxGeometry(1.43,.057,.19),trim);
 lip.position.set(0,.294,2.13);plate.add(lip);
 lip.position.sub(plate.position);
 for(let i=-2;i<=2;i++){
   const fin=new T.Mesh(new T.BoxGeometry(.018,.065,.26),trim);
   fin.position.set(i*.18,-.036,-.024);fin.rotation.x=-.16;lip.add(fin)
 }
 const tip=new T.Mesh(new T.CylinderGeometry(.077,.068,.21,32,1,true).rotateX(Math.PI/2),
   new T.MeshPhongMaterial({color:0xb2bbc1,side:T.DoubleSide,shininess:90}));
 tip.position.set(-.56,.291,2.19).sub(plate.position);plate.add(tip);
 const outlet=new T.Mesh(new T.CircleGeometry(.069,32),new T.MeshBasicMaterial({color:0x050609}));
 outlet.position.z=.106;tip.add(outlet);
 // Shared geometry for the launch pads and the overhead quadcopters.
 function supplyCases(){
   // Non-overlapping half-spacing discs inside the near radius bound the number of detailed pads.
   const nearRadius=175,capacity=Math.ceil((1+2*nearRadius/Wilds.dropSpacing)**2);
   const parts=[],pads=[],drones=[],lit=[],preview=[];
   const palette=[0x29ffe0,0xac72ff,0xff4caa].map(c=>new T.Color(c));
   const dark=0x101325,steel=0x465368,white=0xdee7ee;
   const pad=[],trim=[],body=[],led=[],rotors=[];
   function piece(list,g,color,x,y,z,angle=0){
     g.translate(x,y,z).rotateY(angle);
     const a=g.index?g.toNonIndexed():g,t=new T.Color(color);
     const p=a.attributes.position;
     for(let i=0;i<p.count;i++)list.push(p.getX(i),p.getY(i),p.getZ(i),t.r,t.g,t.b)
   }
   function box(list,c,x,y,z,w,h,d,a){
     piece(list,new T.BoxGeometry(w,h,d),c,x,y,z,a)
   }
   function drum(list,c,x,y,z,r,h,a=0,n=16){
     piece(list,new T.CylinderGeometry(r,r,h,n),c,x,y,z,a)
   }
   function ring(list,c,x,y,z,r,w,a=0){
     piece(list,new T.RingGeometry(r-w,r,48).rotateX(-Math.PI/2),c,x,y,z,a)
   }
   drum(pad,dark,0,-.13,0,3.22,.52,0,32);
   drum(trim,0xffffff,0,.15,0,3.19,.066,0,32);
   drum(pad,steel,0,.212,0,3.22,.075,0,32);
   drum(pad,dark,0,.266,0,2.92,.044,0,48);
   for(const r of [2.76,2.62,1.95])ring(trim,0xffffff,0,.296,0,r,r===2.76?.074:.019);
   for(let i=0;i<32;i++){
     const a=i*Math.PI/16;
     box(pad,i%4?steel:white,0,.272,3.06,.44,.055,.19,a);
     box(trim,0xffffff,0,.308,3.05,.26,.018,.04,a);
     if(i%4===0){
       box(pad,dark,0,.08,3.19,.47,.44,.21,a);
       box(trim,0xffffff,0,.19,3.3,.32,.052,.024,a);
       for(let j=0;j<3;j++)box(pad,white,0,.303,2.14+j*.132,.12+j*.09,.011,.05,a)
     }
   }
   for(let i=0;i<4;i++){
     const a=(i+.5)*Math.PI/2;
     drum(pad,dark,0,.45,3,.21,.38,a);
     drum(pad,white,0,.56,3,.216,.105,a);
     drum(trim,0xffffff,0,.687,3,.175,.106,a);
     box(body,dark,0,0,.87,.145,.13,1.47,a);
     box(body,white,0,.082,.93,.081,.04,1.12,a);
     drum(body,steel,0,.06,1.56,.191,.21,a);
     drum(led,0xffffff,0,.013,1.56,.2,.056,a);
     drum(body,dark,0,.208,1.56,.085,.087,a);
     ring(rotors,white,0,.236,1.56,.71,.68,a);
     ring(led,0xffffff,0,.241,1.56,.705,.017,a);
     box(body,steel,0,-.24,.59,.058,.46,.057,a);
     box(body,dark,0,-.46,.59,.35,.045,.06,a)
   }
   drum(body,dark,0,0,0,.59,.29,0,8);
   drum(body,white,0,.16,0,.52,.11,0,8);
   drum(led,0xffffff,0,-.17,0,.53,.07,0,8);
   drum(body,steel,0,-.26,0,.34,.12);
   drum(led,0xffffff,0,-.35,0,.25,.086);
   function batch(g,mat,size=capacity){
     const mesh=new T.InstancedMesh(g,mat,size);
     mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
     scene.add(mesh);parts.push(mesh);return mesh
   }
   const finish=new T.MeshPhongMaterial({vertexColors:true,specular:0x636b74,shininess:45});
   const light=new T.MeshBasicMaterial({side:T.DoubleSide});
   function build(group,list,material){
     const g=new T.BufferGeometry(),pos=[],rgb=[];
     for(let i=0;i<list.length;i+=6){
       pos.push(list[i],list[i+1],list[i+2]);rgb.push(list[i+3],list[i+4],list[i+5])
     }
     g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
     g.setAttribute("color",new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
     const mesh=batch(g,material);group.push(mesh);
     if(material===light)lit.push(mesh);
     return mesh
   }
   build(pads,pad,finish).receiveShadow=true;build(pads,trim,light);
   build(drones,body,finish);build(drones,led,light);
   build(drones,rotors,new T.MeshBasicMaterial({transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false}));
   const beam=batch(new T.CylinderGeometry(.64,1.65,48,20,1,true),new T.MeshBasicMaterial({
     transparent:true,depthWrite:false,map:decal(8,128,p=>{
       const grad=p.createLinearGradient(0,0,0,128);
       grad.addColorStop(0,"#ffffff00");grad.addColorStop(.45,"#ffffff65");grad.addColorStop(1,"#ffffffbb");
       p.fillStyle=grad;p.fillRect(0,0,8,128)
     })
   }),Wilds.dropMax);
   beam.material.onBeforeCompile=shader=>{
     shader.uniforms.clock=clock;
     shader.vertexShader="varying vec3 beaconView; varying vec3 beaconNormal;\n"+shader.vertexShader.replace("#include <project_vertex>",
       "#include <project_vertex>\n beaconView=-mvPosition.xyz;beaconNormal=normalMatrix*normal;");
     shader.fragmentShader="varying vec3 beaconView; varying vec3 beaconNormal;uniform float clock;\n"+shader.fragmentShader.replace("#include <map_fragment>",
       "#include <map_fragment>\n float axis=max(0.,dot(normalize(beaconView),normalize(beaconNormal)));float wave=.5+.5*cos(55.*vMapUv.y-3.*clock); diffuseColor.a*=pow(axis,3.)*(.39+.21*wave+.34*pow(axis,32.));diffuseColor.rgb+=vec3(.36)*pow(axis,22.);");
   };
   // One puff texture and one billboard batch for every active signal flare.
   const mist=decal(128,128,p=>{
     for(let i=0;i<75;i++){
       const a=i*2.4,r=37*Math.sqrt(i/75),x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;
       const gradient=p.createRadialGradient(x,y,0,x,y,13+11*Math.sin(i*7)**2);
       gradient.addColorStop(0,"#ffffff77");gradient.addColorStop(1,"#ffffff00");
       p.fillStyle=gradient;p.fillRect(0,0,128,128)
     }
   });
   const smokeMat=new T.MeshBasicMaterial({map:mist,opacity:.42,transparent:true,depthWrite:false});
   smokeMat.onBeforeCompile=shader=>{
     shader.vertexShader=shader.vertexShader.replace("#include <project_vertex>",`
       vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
       mvPosition.xy+=position.xy*instanceMatrix[0].x;
       gl_Position=projectionMatrix*mvPosition;`)
   };
   const smoke=batch(new T.PlaneGeometry(1,1),smokeMat,capacity*24);
   const holo=new T.ShaderMaterial({
     uniforms:{clock},vertexColors:true,transparent:true,depthWrite:true,
     vertexShader:`varying vec3 shade;varying vec3 eye;varying vec3 norm;varying float h;
       void main(){
         vec4 v=modelViewMatrix*vec4(position,1.);
         shade=color;eye=-v.xyz;norm=normalMatrix*normal;h=position.y;
         gl_Position=projectionMatrix*v;
       }`,
     fragmentShader:`uniform float clock;varying vec3 shade;varying vec3 eye;varying vec3 norm;varying float h;
       void main(){
         vec3 n=normalize(norm);
         float rim=pow(1.-abs(dot(normalize(eye),n)),2.);
         float scan=pow(.5+.5*cos(h*10.-clock*5.),18.);
         vec3 col=sqrt(shade)*(.58+.32*n.y)+vec3(.13,.68,1.)*(.11+.55*rim+.15*scan);
         gl_FragColor=vec4(col,.90);
       }`
   });
   const padPose=new T.Matrix4(),normal=new V(),flare=new V(),vertical=new V(0,1,0);
   return (s,m,goal,reduced)=>{
     let n=0,k=0,puffs=0,cars=0;
     const t=reduced?0:s.time;
     if(!goal)for(const b of s.boxes){
       if(b.used)continue;
       const distance=range(m,b);if(distance>850)continue;
       const {x,z}=b,y=height(x,z),color=palette[b.level>=8?2:b.level>=5?1:0];
       const float=5.2+.16*Math.sin(t*1.7+x);
       place(beam,k,x,y+float+24,z,1,1,1);beam.setColorAt(k++,color);
       if(distance>(quality?nearRadius:112))continue;
       normal.set(height(x-2,z)-height(x+2,z),4,height(x,z-2)-height(x,z+2)).normalize();
       dummy.position.set(x,y,z);dummy.quaternion.setFromUnitVectors(vertical,normal);dummy.updateMatrix();
       padPose.copy(dummy.matrix);for(const part of pads)part.setMatrixAt(n,padPose);
       dummy.position.set(x,y+float,z);dummy.rotation.set(0,t*.32+z,0);dummy.updateMatrix();
       for(const part of drones)part.setMatrixAt(n,dummy.matrix);
       for(const part of lit)part.setColorAt(n,color);
       n++;
       const count=quality?6:3;
       for(let j=0;j<4;j++){
         const a=(j+.5)*Math.PI/2;
         flare.set(Math.sin(a)*3,.68,Math.cos(a)*3).applyMatrix4(padPose);
         for(let i=0;i<count;i++){
           const u=(i/count+t*.32)%1,r=u*.7,scale=(.58+2.45*u)*(1-u**4);
           place(smoke,puffs,flare.x+Math.sin(a)*r+u*(.55+.42*Math.sin(t*2+j+u*4)),flare.y+u*4.1,flare.z+Math.cos(a)*r,scale,scale,scale);
           smoke.setColorAt(puffs++,color)
         }
       }
       if(distance<(quality?65:40)&&distance>3){
         if(!preview[cars]){
           const model=new T.Mesh(models[b.model],holo);scene.add(model);preview.push(model)
         }
         const model=preview[cars++];model.geometry=models[b.model];model.visible=true;
         model.position.set(x,y+.75+Math.sin(t*2)*.095+Math.hypot(normal.x,normal.z)*1.8,z);
         model.rotation.y=t*.38+1.4
       }
     }
     for(let i=cars;i<preview.length;i++)preview[i].visible=false;
     light.color.setScalar(.91+.09*Math.sin(t*4));
     for(const mesh of parts){
       mesh.count=mesh===beam?k:mesh===smoke?puffs:n;
       mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
     }
   }
 }
 const drawCases=supplyCases();
 const marker=new T.Group();scene.add(marker);
 const gold=new T.MeshBasicMaterial({color:0xffc838});
 const beacon=new T.Mesh(new T.CylinderGeometry(1,3,300,12),new T.MeshBasicMaterial({color:0xffdd46,transparent:true,opacity:.47,fog:false}));
 beacon.position.y=150;marker.add(beacon);
 const ring=new T.Mesh(new T.TorusGeometry(20,.36,6,64),gold);ring.rotation.x=Math.PI/2;marker.add(ring);
 for(let i=0;i<24;i++){
   const bar=new T.Mesh(new T.BoxGeometry(.4,14,.4),gold);bar.position.set(20*Math.cos(i*Math.PI/12),5,20*Math.sin(i*Math.PI/12));marker.add(bar)
 }
 const right=new V(),up=new V(),back=new V(),mat=new T.Matrix4();
 function pose(mesh,c,contact=false){
   const {x,z,a}=c,h=height(x,z);
   mesh.position.set(x,h+(contact?.075:.024+c.lift),z);
   if(!contact){
     if(c.lift>0){
       mesh.rotation.set(c.pitch,a+Math.PI,-c.bank,"YXZ");return
     }
     const age=prior.time-c.landed;
     if(!prior.roam&&age<.6)mesh.position.y-=c.impact*.125*Math.sin(age*21)*Math.exp(-age*6)
   }
   up.set(height(x-2,z)-height(x+2,z),4,height(x,z-2)-height(x,z+2)).normalize();
   back.set(-Math.sin(a),0,-Math.cos(a));right.crossVectors(up,back).normalize();back.crossVectors(right,up);
   mesh.quaternion.setFromRotationMatrix(mat.makeBasis(right,up,back))
 }
 const airRig=createAirRig(T,scene,camera);
 function blockedLanding(x,z){
   if(!prior.roam&&(Wilds.roughAt(x,z,5)||Wilds.building(x,z,12)))return true;
   const key=cell(x,z);
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const k=key+i*1000+j;
     for(const p of veg.get(k)||[]){
       if(prior.roam?p.grove:p.inPatch)continue;
       if(!p.broken&&Math.hypot(x-p.x,z-p.z)<4)return true;
       if(p.grove&&p.bush&&p.origY>38&&Math.hypot(x-p.x-5,z-p.z)<7)return true
     }
     for(const p of scenery.get(k)||[])if(!ruralOnly(p)&&Math.hypot(x-p.x,z-p.z)<4)return true
   }
   return false
 }
 // Sweep a luminous band over the actual incoming body, then let the arcs peel away.
 const reveal=new T.Mesh(models[0],new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
   blending:T.AdditiveBlending,side:T.DoubleSide,
   uniforms:{phase:{value:0},tint:{value:new T.Color()}},
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 v;uniform vec3 tint;uniform float phase;
   void main(){
     float delta=abs(v.z+.55*v.y+2.75-6.5*phase);
     float glow=exp(-delta*3.)+.72*exp(-phase*7.);
     gl_FragColor=vec4(mix(tint,vec3(1.),exp(-delta*22.)),glow*(1.-phase));
     #include <colorspace_fragment>
   }`
 }));
 const arcWhite=new T.Color(0xffffff);
 const trails=new T.Group(),ribbon=new T.RingGeometry(.982,1,52,1,0,2.55);
 for(let j=0;j<4;j++){
   const arc=new T.Mesh(ribbon,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
   arc.rotation.order="YXZ";arc.rotation.x=-Math.PI/2;trails.add(arc)
 }
 scene.add(reveal,trails);
 function changeEffect(s,m,reduced){
   const t=s.change?(s.time-s.change.at)/.95:2;
   reveal.visible=trails.visible=!reduced&&t>=0&&t<1&&m.alive&&!m.rank;
   if(!reveal.visible)return 0;
   const carMesh=actors[m.id],uniforms=reveal.material.uniforms;
   uniforms.phase.value=t;uniforms.tint.value.set(m.level===10?0xffbc31:0x22ffdd);
   reveal.geometry=carMesh.geometry;
   for(const node of [reveal,trails]){
     node.position.copy(carMesh.position);node.quaternion.copy(carMesh.quaternion)
   }
   trails.scale.set(1.19+t*.75,1,2.5+t*.68);
   trails.children.forEach((arc,j)=>{
     arc.rotation.y=j*Math.PI+(j<2?1:-1)*t*4;
     arc.position.y=.14+(j<2?.43:1.42)*t;
     arc.material.color.copy(uniforms.tint.value).lerp(arcWhite,j<2?.56:.1);
     arc.material.opacity=.85*(1-t)*(1-t)
   });
   return Math.sin(t*Math.PI)*Math.pow(1-t,2)
 }
 const showPet=wildPets.attach(T,scene);
 const projection=new V();
 // Open-world models face local -Z, while simulation headings start at +Z.
 const eyePoint=new T.Vector3(),lookPoint=new T.Vector3();
 function roamCamera(s,m,node){
   const v=viewMode,profile=views[v],aerial=v===heliView;
   const heading=aerial?s.track.course.at(car.s+6).h:s.track.course.at(car.s).h+car.angle*.64;
   const dt=s.time-s.cameraTime;
   if(s.cameraMode!==v||!Number.isFinite(dt)||dt>.4)s.follow=heading;
   else{
     const angle=heading-s.follow;
     s.follow+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*(aerial?3.8:12)))
   }
   s.cameraMode=v;s.cameraTime=s.time;
   camera.fov=drivingLens(v,Math.abs(m.v),car.boostFx);
   const p=node.position;
   if(aerial){
     helicopterPose(camera,p,s.follow,Math.abs(m.v),s.time,W<=600&&W<H);
     camera.position.y=Math.max(camera.position.y,height(camera.position.x,camera.position.z)+3);
     return
   }
   if(v===cockpitView)return; // Read the driver's eye after the rig has animated.
   const back=drivingOffset(v);
   if(v>=2){
     eyePoint.set(0,profile.eye,back).applyQuaternion(node.quaternion).add(p);
     lookPoint.set(0,profile.aim,-10).applyQuaternion(node.quaternion).add(p);
     camera.position.copy(eyePoint);
     camera.position.y=Math.max(eyePoint.y,height(eyePoint.x,eyePoint.z)+.35);
     camera.up.set(0,1,0).applyQuaternion(node.quaternion);
     camera.lookAt(lookPoint);camera.up.set(0,1,0);
     return
   }
   const dx=Math.sin(s.follow),dz=-Math.cos(s.follow);
   const x=p.x-dx*back,z=p.z-dz*back;
   const slope=(height(p.x+dx*3,p.z+dz*3)-height(p.x-dx*3,p.z-dz*3))/6;
   const pitch=clamp(m.lift>.05?Math.sin(m.pitch)*.45:slope,-.42,.42);
   camera.position.set(x,Math.max(height(x,z)+.95,p.y+profile.eye-back*pitch*.72),z);
   camera.lookAt(p.x+dx*6,p.y+profile.aim+pitch*4.32,p.z+dz*6)
 }
 return function drawMatch(renderer,s){
   if(prior!==s){
     for(const actor of actors)actor.visible=actor.userData.contact.visible=false;
     roaming.value=s.roam?1:0;
     height=s.track?.height||Wilds.height;road=s.track?.road||Wilds.road;
     landGroup.visible=!s.track;districts.visible=!s.roam&&!s.track;
     if(custom){scene.remove(custom);custom.dispose();custom=null}
     if(s.track){custom=s.track.build(T,workshopRoad);scene.add(custom)}
     lastTile="";
     prior=s;s.blockedLanding=blockedLanding;s.hit=s.track?null:hit;broken.clear();chips.length=0;propKey=patchKey=null;for(const p of fallen)p.broken=false;fallen.clear();last="";backdropKey=null;
   }
   const state=s;
   if(s.opening){
     if(s.opening.selecting)for(const actor of actors)actor.visible=actor.userData.contact.visible=false;
     s=AirDrop.flight(s)
   }
   const m=s.me,goal=s.visibleGoal(m);

   wall.visible=s.phase==="hunt"&&!s.roam&&!state.opening&&Math.abs(range(m,s.zone)-s.zone.radius)<1250;
   wall.position.set(s.zone.x,80,s.zone.z);wall.scale.set(s.zone.radius,650,s.zone.radius);
   high.value=quality>0?1:0;clock.value=s.time;
   art.detail("wild",quality);
   renderer.shadowMap.enabled=quality>=2;
   sun.target.position.set(m.x,height(m.x,m.z),m.z);
   sun.position.copy(sun.target.position).addScaledVector(sunlight,134);
   scene.fog.density=s.roam?.00142-.00072*Math.min(1,Math.max(0,(-m.z-3150)/480)):(s.track?.00142:.00112);
   if(districts.visible)drawStreets(m,s.time);
   if(!s.track){terrain(m);forest(m);verge(m);roadside(m);debris();waterFX(s,m)}plate.visible=m.model===0;
   const garageID=s.roam?s.garageID:[0,1,2,3,4,5,-1,7][m.model-10];
   const useRig=garageID>=0;
   // The player always gets first priority, including in low graphics mode.
   const near=[m];
   if(!s.roam){
     const rivals=s.cars.filter(c=>c!==m&&c.alive&&!c.rank&&range(c,m)<32)
       .sort((a,b)=>range(a,m)-range(b,m));
     near.push(...rivals.slice(0,touch?0:[1,1,2,2][quality]))
   }
   const wanted=new Set(near.filter(c=>c!==m||!useRig).map(c=>c.model));
   for(const id of wanted)if(!cache.has(id)&&loading.size<2)detail(id);
   if(cache.size>(touch?2:5))for(const [id,geo] of cache){
     if(!wanted.has(id)){geo.dispose();cache.delete(id);break}
   }
   state.hd=useRig||cache.has(m.model)&&wanted.has(m.model);
   contactLift.value=4;
   if(s.roam)for(let i=s.traffic.length+1;i<actors.length;i++)actors[i].visible=actors[i].userData.contact.visible=false;
   for(const c of s.roam?[m,...s.traffic]:s.cars){
     if(c.id>=actors.length)continue;
     const mesh=actors[c.id];mesh.visible=c.alive&&(!c.rank||c===m)&&range(c,m)<440;
     const contact=mesh.userData.contact;
     contact.visible=c!==m&&mesh.visible&&c.lift<5;
     if(contact.visible){
       pose(contact,c,true);
       const fade=1-c.lift/5;
       contact.scale.set(1.48*fade,1,3.07*fade)
     }
     if(!mesh.visible)continue;
     const trim=mesh.material.userData;
     if(trim.model!==c.model){
       trim.model=c.model;
       const panes=glassInserts[c.model];
       if(panes&&!mesh.userData.panes){
         mesh.userData.panes=new T.Mesh(panes,paneMaterial);
         mesh.add(mesh.userData.panes)
       }
       if(mesh.userData.panes){
         mesh.userData.panes.visible=!!panes;
         if(panes)mesh.userData.panes.geometry=panes
       }
       const none=[0,0,0,0];
       trim.rearLens.value.fromArray(rearProfiles[c.model-20]||none);
       trim.frontLens.value.fromArray(frontProfiles[c.model-20]||none);
       const profile=trailWindows[c.model];
       if(profile){
         trim.trailPaint.value.setHex(royaleModels[c.model].color);
         trim.trailPane.value.fromArray(profile).multiplyScalar(.01);
         trim.trailSpan.value.set(profile[4],profile[5]??999,profile[6]??999,0).multiplyScalar(.01);
       }
       trim.glassBand.value.fromArray(glassProfiles[c.model]||none).multiplyScalar(.01)
     }
     mesh.material.userData.track.value=royaleModels[c.model].tracks?.[0]??.78;
     mesh.material.userData.axle.value.fromArray(wheelbase[c.model]||royaleModels[c.model].hubs);
     if(c===m){
       const hub=wheelbase[c.model]||royaleModels[c.model].hubs;
       const tracks=royaleModels[c.model].tracks;
       contactWheels.value.set(tracks?.[0]??.77,hub[0],tracks?.[1]??.77,hub[2]);
       contactPose.value.set(c.x,c.z,Math.cos(c.a),-Math.sin(c.a));
       contactLift.value=c.lift||0
     }
     mesh.material.userData.motion.value.set((c.travel||0)%100000,c===m&&(keys.s)?1:0,c.model,c.steer*.33);
     mesh.geometry=(near.includes(c)&&wanted.has(c.model)&&cache.get(c.model))||models[c.model];pose(mesh,c)
   }
   const target=goal||s.destination;
   marker.visible=!!target;if(target)marker.position.set(target.x,height(target.x,target.z)+.6,target.z);

   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
   const changePulse=changeEffect(s,m,reduced);
   drawCases(s,m,s.opening||m.duel||s.goal,reduced);
   const inside=s.roam&&viewMode===cockpitView;
   showPet(s.opening?{...m,preview:true}:m,actors[0],s.opening?.time??s.time,reduced,null,!s.roam||viewMode<2||viewMode===heliView);
   camera.aspect=W/H;
   if(s.roam)roamCamera(s,m,actors[0]);
   else{
   const a=m.a-m.slip*.75,dx=Math.sin(a),dz=Math.cos(a),dist=s.view?19:W<H?9.75:7.55;
   const h=height(m.x,m.z),x=m.x-dx*dist,z=m.z-dz*dist;
   const cy=Math.max(height(x,z)+(s.view?13:2.65),h+(s.view?11:2.4));
   const air=Math.min(1,m.lift*.6);
   const landing=s.time-m.landed;
   const bounce=!reduced&&landing<.65?m.impact*.22*Math.sin(landing*20)*Math.exp(-landing*5):0;
   const track=(height(m.x+dx*5,m.z+dz*5)-h)*.75;
   camera.position.set(x,Math.max(cy,h+m.lift+(s.view?11:2.4))+bounce,z);
   camera.lookAt(m.x+dx*5,h+m.lift+.81+track*(1-air)+air*(m.pitch*1.7-.57),m.z+dz*5);
   camera.fov=(W<H?73:60)+Math.abs(m.v)*.11+changePulse*9;
   }
   if(!s.track&&!s.roam&&!s.opening&&Wilds.urban(m.x,m.z)>.1){
     // Raise the chase view at a facade instead of filming through a tower.
     for(let i=1;i<=12;i++){
       const t=i/12;
       if(!Wilds.building(m.x+(camera.position.x-m.x)*t,m.z+(camera.position.z-m.z)*t,1.25))continue;
       const f=(i-1)/12;
       camera.position.x=m.x+(camera.position.x-m.x)*f;
       camera.position.z=m.z+(camera.position.z-m.z)*f;
       const h=height(m.x,m.z)+m.lift;
       camera.position.y=Math.max(camera.position.y,h+6.5);
       camera.lookAt(m.x+Math.sin(m.a)*1.6,h+.8,m.z+Math.cos(m.a)*1.6);
       break
     }
   }
   airRig(s);
   sky.position.copy(camera.position);peaks.position.set(m.x,s.roam?height(m.x,m.z)*.76:0,m.z);
   camera.updateProjectionMatrix();
   renderer.setRenderTarget(null);
   if(useRig){
     // Reuse the garage rig for the player's car and return it after this draw.
     const rig=getCar(garageID,inside),node=rig.root,parent=node.parent;
     actors[0].visible=false;
     const savedPaint=rig.paint.color.clone();
     scene.add(node);node.visible=!s.roam||viewMode!==3;pose(node,m);rig.paint.color.set(s.paint??royaleModels[m.model].color);
     if(!s.roam){
       car.motion.travel.fill(m.travel||0);car.motion.steering=-m.steer*.32
     }
     car.motion.braking=s.roam?m.braking:!!keys.s;rig.lights.emissiveIntensity=car.motion.braking?4:.18;
     try{
       rig.animate(car,false,false,inside);
       if(inside){
         rig.driverEye.getWorldPosition(camera.position);
         rig.driverEye.getWorldQuaternion(camera.quaternion);
         sky.position.copy(camera.position)
       }
       rig.exhaust(car,car.boostFx,s.time,false);
       rig.tailGlow=car.motion.braking?.49:0;rig.faceLights(camera.position);
       custom?.updateRoad(scene,camera);
       fx(false,scene,camera,m)
     }
     finally{rig.paint.color.copy(savedPaint);parent.add(node);node.visible=false}
   }else fx(false,scene,camera,m);
   s.project=(b,offset)=>projection.set(b.x,height(b.x,b.z)+(b.lift||0)+offset,b.z).project(camera);
 }
}
