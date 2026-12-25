"use strict";
function royaleScene(T,getCar,art,fx){
 const {height,road,range}=Wilds,scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.12,4700);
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
 const land=new T.MeshLambertMaterial({color:0xffffff});
 land.onBeforeCompile=shader=>{
   shader.vertexShader="varying vec3 valley;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvalley=(modelMatrix*vec4(position,1.)).xyz;");
   Object.assign(shader.uniforms,{grain:{value:noise},bitumen:{value:asphaltMaps.map},relief:{value:asphaltMaps.normalMap},litter:{value:forestMaps.map},high,clock});
   shader.fragmentShader="uniform float high,clock;uniform sampler2D bitumen,relief,litter,grain;varying vec3 valley;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
    vec2 p=valley.xz;vec2 warp=p-78.*sin(p.yx/310.)-32.*sin(p.yx/167.);
    vec2 roadD=abs(mod(warp+280.,560.)-280.);
    float dist=min(roadD.x,roadD.y);
    float along=roadD.x<roadD.y?p.y:p.x;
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
    float bedding=sin(valley.y*2.1+grain2*5.+grain1*.55);
    meadow=mix(meadow,vec3(.29,.225,.163)*(.58+.13*bedding+.54*gravel+.31*grain1),bank);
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
    float seam=abs(mod(along+grain1*.32,23.)-11.5);
    asphalt*=1.-.31*(1.-smoothstep(.025,.085,seam))*smoothstep(.25,.6,grain2);
    float aa=clamp(fwidth(dist),.025,1.5);
    if(max(roadD.x,roadD.y)>10.){
      float stripe=abs(dist-9.);
      if(mod(along,11.)<5.)stripe=min(stripe,abs(dist-4.65));
      asphalt=mix(asphalt,vec3(.94,.9,.75),1.-smoothstep(.085,.09+aa,stripe));
      asphalt=mix(asphalt,vec3(.99,.56,.095),1.-smoothstep(.09,.095+aa,abs(dist-.15)));
    }
    // Pairs of chevrons point uphill on both approaches to each crest.
    float toLip=abs(mod(along,600.)-300.);
    float lane=abs(mod(dist,4.65)-2.325);
    float stripeD=abs(mod(toLip-lane*.64,5.)-2.5);
    if(toLip>13.&&toLip<29.&&dist<9.&&lane<1.76){
      asphalt=mix(asphalt,vec3(1.,.56,.06),.86*(1.-smoothstep(.32,.36+aa,stripeD)));
    }
    float edge=dist+.46*(gravel-.5)+.28*(grain1-.5);
    float wear=smoothstep(.18,.71,gravel*.65+fleck*.35);
    asphalt*=1.-.33*(1.-wear)*smoothstep(.22,.4,asphalt.r);
    vec3 soil=mix(vec3(.38,.30,.21)*(.52+gravel),meadow,smoothstep(10.5,13.6+wave,edge));
    asphalt=mix(asphalt,vec3(.23,.19,.155),smoothstep(9.3,10.3,edge)*grain1);
    diffuseColor.rgb=mix(asphalt,soil,smoothstep(9.94,10.28,edge))*(.72+.56*fleck);
    float clouds=texture2D(grain,p*.000024+clock*vec2(.00008,.000048)).r;
    diffuseColor.rgb*=.74+.32*smoothstep(.23,.62,clouds);
    if(max(abs(p.x),abs(p.y))>3194.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.97,.25,.02),.64);
   `).replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      if(high>.5&&dist<10.4){
        vec2 bumps=texture2D(relief,roadUv).xy*2.-1.;
        normal=normalize(normal+mat3(viewMatrix)*vec3(bumps.x,0.,bumps.y)*.46);
      }
   `).replace("#include <opaque_fragment>",`
      if(high>.5&&dist<10.2){
        float sheen=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),5.);
        outgoingLight+=vec3(.044,.055,.07)*sheen*(.54+.46*gravel);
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
 function plants(geo,col){
   const b=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:col,flatShading:true}),3600);
   b.frustumCulled=false;scene.add(b);return b
 }
 const shadeTrees=plants(new T.CircleGeometry(1,8).rotateX(-Math.PI/2),0x193620);
 shadeTrees.material.transparent=true;shadeTrees.material.opacity=.29;shadeTrees.material.depthWrite=false;
 // Draw individual needle sprays once and reuse their alpha cutout on crossed planes.
 const needles=document.createElement("canvas");needles.width=384;needles.height=768;
 const ctx=needles.getContext("2d");
 let leafSeed=208;
 function leaf(){leafSeed=(Math.imul(leafSeed,1664525)+1013904223)>>>0;return leafSeed/4294967296}
 ctx.fillStyle="#473629";ctx.fillRect(188,40,8,728);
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
     if(road(x,z)<10.8||n>=3500)continue;
     const h=.4+((k>>>16)&255)/236;
     place(grass,n,x,height(x,z)-.03,z,1.7,h,1.7);
     grass.setColorAt(n++,new T.Color().setRGB(h*.42+.43,h*.36+.57,.82))
   }
   grass.count=n;grass.instanceMatrix.needsUpdate=true;if(grass.instanceColor)grass.instanceColor.needsUpdate=true
 }
 for(let i=0;i<64000;i++){
   const x=rnd()*6400-3200,z=rnd()*6400-3200;
   if(road(x,z)<13)continue;
   const k=cell(x,z);if(!veg.has(k))veg.set(k,[]);
   veg.get(k).push({x,z,y:height(x,z),size:.59+rnd()*.85,bush:rnd()<.48,tint:rnd()})
 }
 const fallen=new Set();
 let last="",lastTile="",prior;
 function hit(c){
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
     const list=veg.get(cell(c.x,c.z)+u*1000+v);if(!list)continue;
     for(const p of list)if(!p.broken&&c.lift<(p.bush?1.45:10)*p.size&&range(c,p)<(p.bush?2.45:2)){
       p.broken=true;fallen.add(p);p.fall=prior.time;const heading=c.a-c.slip,sign=Math.sign(c.v)||1;
         const dx=sign*Math.sin(heading)+.16*(p.x-c.x),dz=sign*Math.cos(heading)+.16*(p.z-c.z);
         const len=Math.hypot(dx,dz);
         p.dx=dx/len;p.dz=dz/len;
         p.duration=p.bush?.29:Math.max(.58,1.38-.014*Math.abs(c.v))*(.88+.14*p.size);
         p.stop=Math.PI/2;
         for(const fraction of [3,5,8,10]){
           const distance=p.size*fraction;
           const rise=height(p.x+distance*p.dx,p.z+distance*p.dz)-p.y;
           const clearance=p.bush?.25:(fraction===3?1.15:fraction===5?1.05:.42)*p.size;
           const angle=Math.PI/2-Math.atan2(rise+clearance,distance);
           p.stop=fraction===3?angle:Math.min(p.stop,angle)
         }
       if(!p.bush)c.v*=.965;last=""
     }
   }
 }
 const moving=[],rootAxis=new V(),rootTurn=new T.Quaternion(),trunkDir=new V();
 function windfall(p,n,local,age){
   const u=Math.min(1,age/p.duration);
   const after=Math.max(0,age-p.duration);
   // Accelerate about the root, then dissipate energy in two small rebounds.
   const t=p.stop*(.28*u+.72*u*u)-.109*Math.abs(Math.sin(after*13))*Math.exp(-after*5.6);
   rootAxis.set(p.dz,0,-p.dx);
   rootTurn.setFromAxisAngle(rootAxis,t);
   trunkDir.set(0,1,0).applyQuaternion(rootTurn);
   const h=p.size;
   function part(batch,i,offset,w=1,v=1,d=1){
     dummy.position.set(p.x,p.y,p.z).addScaledVector(trunkDir,offset*h);
     dummy.quaternion.copy(rootTurn);dummy.scale.set(w*h,v*h,d*h);
     dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);batch.instanceMatrix.needsUpdate=true
   }
   if(p.bush){
     part(brush,n,.49,1.53-.36*u,1-.5*u,1.25-.6*u);return
   }
   part(trunks,n,2.32);part(pine,n,5.55);part(tops,n,5.55);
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
 function forest(m){
   const key=cell(m.x,m.z);boughs.visible=quality>=2;
   if(last===key){updateWindfalls();return}
   moving.length=0;last=key;let n=0,k=0,local=0;
   for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
     const list=veg.get(key+i*1000+j);if(!list)continue;
     for(const p of list){
       let {x,y,z,size:h}=p,t=0;
       if(p.broken){
         const idx=p.bush?k++:n++,branch=!p.bush&&range(m,p)<140?local++:-1;
         const tint=new T.Color().setRGB(.76+.84*p.tint,.72+.5*p.tint,.85+.18*p.tint);
         if(p.bush)brush.setColorAt(idx,tint);else{pine.setColorAt(idx,tint);tops.setColorAt(idx,tint)}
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
     const key=i+":"+j+":"+res;keep.add(key);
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
     geo.computeVertexNormals();const tile=new T.Mesh(geo,land);patches.set(key,tile);tile.receiveShadow=true;scene.add(tile);
   }
   for(const [key,obj] of patches)if(!keep.has(key)){scene.remove(obj);obj.geometry.dispose();patches.delete(key)}
 }
 // Keep only a small number of full-resolution meshes resident. A normal match
 // never needs to download all of them, and distant rivals share their proxies.
 function colour(geo,data,labels){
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
   geo.setIndex(new T.BufferAttribute(index,1));geo.computeVertexNormals();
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
 async function detail(id){
   if(loading.has(id)||failed.has(id))return;
   loading.add(id);
   try{
     const data=royaleModels[id];
     const loadPart=async suffix=>{
       const res=await fetch("royale-hd/"+data.file+suffix+".bin?v=4");
       if(!res.ok)throw Error(res.status);
       return res.arrayBuffer()
     };
     const bytes=data.file==="ferrarilaferrari"
       ?await new Blob(await Promise.all([".0",".1",".2",".3"].map(loadPart))).arrayBuffer()
       :await loadPart("");
     const [n,k]=new Uint32Array(bytes,0,2);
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
   const mat=paint.clone(),axle={value:new T.Vector4()},motion={value:new T.Vector4()};
   mat.userData={axle,motion};
   mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{axle,motion,panorama});
   shader.vertexShader="uniform vec4 axle; uniform vec4 motion;attribute float finish; varying float coat; varying vec3 localCar;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ncoat=finish; localCar=position;").replace("#include <beginnormal_vertex>",`
    #include <beginnormal_vertex>
    vec2 hub=position.z<0.?axle.xy:axle.zw;
    vec2 radial=position.yz-hub.yx;
    bool spin=finish>4.5 && abs(position.x)>.48 && length(radial)<hub.y+.012;
    float angle=-motion.x/hub.y;
    mat2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    float yaw=spin&&position.z<0.?motion.w:0.;
    mat2 turnWheel=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw));
    if(spin){objectNormal.yz=rot*objectNormal.yz;objectNormal.xz=turnWheel*objectNormal.xz;}
   `).replace("localCar=position;", "localCar=position; if(spin){transformed.yz=rot*radial+hub.yx;vec2 pivot=vec2(sign(position.x)*.78,hub.x);transformed.xz=pivot+turnWheel*(transformed.xz-pivot);}");
   shader.fragmentShader=skyCode+"uniform vec4 axle; uniform vec4 motion; varying float coat; varying vec3 localCar;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
    vec3 eye=normalize(vViewPosition);
    vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float fresnel=pow(1.-abs(dot(normal,eye)),3.);
    float edge=reflected.y-.085-.045*sin(12.*reflected.x+7.*reflected.z)-.032*cos(23.*reflected.z);

    vec3 skyTint=daylight(reflected);
    vec3 landscape=mix(vec3(.052,.06,.045),vec3(.17,.22,.26),smoothstep(-.13,.045,edge));
    float pineLine=.016+.028*sin(reflected.x*140.+reflected.z*82.);
    vec3 environment=mix(landscape,skyTint,smoothstep(pineLine-.016,pineLine+.012,edge));
    float glint=pow(max(0.,dot(reflected,normalize(vec3(-.85,.78,-.65)))),74.);
    float clearCoat=.042+.57*fresnel;
    vec3 sunRay=normalize(vec3(-.85,.78,-.65));
    float sparkle=pow(max(0.,dot(reflected,sunRay)),420.);
    float flank=smoothstep(.32,.97,abs(inverseTransformDirection(normal,viewMatrix).x));
    float beltLine=smoothstep(.52,1.05,localCar.y);
    if(coat>.5&&coat<1.5){
      vec3 enamel=outgoingLight*mix(.63,.94,beltLine);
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
    outgoingLight=mix(outgoingLight,vec3(1.32,.017,.009)*(1.+2.2*motion.y)+.06*environment,led);
    if(model==0&&localCar.z>2.02&&localCar.y>.773&&localCar.y<.885&&abs(localCar.x)>.175&&abs(localCar.x)<.67){
      float u=abs(localCar.x);
      float lamp=length(vec2(u-clamp(floor((u-.23)*10.),0.,3.)*.1-.28,localCar.y-.827));
      vec3 hue=u<.33?vec3(.58,.61,.66):u>.53?vec3(.92,.2,.014):vec3(.9,.006,.009);
      float ring=smoothstep(.019,.032,lamp)*(1.-smoothstep(.033,.043,lamp));
      float lens=1.-smoothstep(.033,.045,lamp);
      float stop=(u>.33&&u<.53)?motion.y:0.;
      outgoingLight=vec3(.013,.009,.015)+hue*(.37*lens+ring*1.15+stop*(1.9*lens+ring))+environment*.055;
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
 const actors=Array.from({length:15},()=>{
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
 const tyreShade=new T.InstancedMesh(disc,shadow,4);
 tyreShade.frustumCulled=false;actors[0].add(tyreShade);
 // Batch a complete supply case by finish, keeping the draw count independent of loot density.
 function supplyCases(){
   const unit=new T.BoxGeometry().toNonIndexed(),batches=[],near=[];
   const metal=[],paint=[],lamps=[],labels=[];
   function block(parts,x,y,z,w,h,d,color,angle=0){
     const a=new T.Matrix4().makeRotationY(angle);
     a.setPosition(new V(x,y,z).applyMatrix4(a));
     const g=unit.clone().scale(w,h,d).applyMatrix4(a);
     const tint=new T.Color(color);
     for(let i=0;i<36;i++)parts.push(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i),tint.r,tint.g,tint.b)
   }
   function geometry(parts){
     const g=new T.BufferGeometry(),pos=[],colors=[];
     for(let i=0;i<parts.length;i+=6){
       pos.push(parts[i],parts[i+1],parts[i+2]);colors.push(parts[i+3],parts[i+4],parts[i+5])
     }
     g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
     g.setAttribute("color",new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g
   }
   const black=0x101a25,steel=0x435469,silver=0xadbcc5,white=0xffffff;
   block(metal,0,1.31,0,3.1,2.36,3.1,black);
   block(metal,0,.25,0,3.32,.24,3.32,steel);
   block(metal,0,2.28,0,3.34,.19,3.34,black);
   block(paint,0,2.49,0,3.25,.23,3.25,white);
   block(metal,0,2.62,0,2.56,.07,2.56,steel);
   block(metal,0,2.67,0,1.65,.04,1.65,black);
   for(let j=0;j<4;j++){
     const angle=j*Math.PI/2;
     const add=(parts,x,y,z,w,h,d,col=white)=>block(parts,x,y,z,w,h,d,col,angle);
     add(paint,0,1.27,1.555,2.94,1.76,.055);
     add(metal,0,1.36,1.596,2.13,1.13,.06,steel);
     add(metal,0,1.36,1.63,2.04,1.04,.043,black);
     add(metal,1.49,1.34,1.49,.29,2.38,.29,steel);
     add(metal,1.49,.23,1.49,.44,.46,.44,black);
     add(metal,1.49,2.42,1.49,.44,.47,.44,black);
     add(lamps,1.49,2.46,1.49,.45,.096,.45);
     add(lamps,0,2.29,1.676,1.56,.055,.02);
     add(lamps,0,2.7,.72,1.48,.015,.065);
     for(const side of [-1,1]){
       const x=side*1.13;
       add(metal,x,1.47,1.62,.205,2.35,.106,black);
       add(metal,x,2.63,.785,.205,.106,1.56,black);
       add(metal,x,2.01,1.696,.29,.49,.09,silver);
       add(metal,x,2.02,1.75,.213,.33,.05,black);
       add(metal,x,2.05,1.785,.155,.22,.04,steel);
       add(metal,x,1.91,1.802,.18,.055,.04,0xffb343);
       add(metal,x,.42,1.69,.255,.15,.06,silver);
       add(metal,side*1.48,1.36,1.642,.088,1.49,.036,black);
       add(metal,side*.59,.603,1.6,.71,.22,.09,black);
       for(let t=0;t<3;t++)add(metal,side*.59,.53+t*.07,1.65,.63,.022,.055,steel)
     }
     const face=new T.PlaneGeometry(1.96,.96).toNonIndexed().translate(0,1.36,1.656).rotateY(angle);
     labels.push(face)
   }
   function batch(geo,material,detail=false){
     const mesh=new T.InstancedMesh(geo,material,160);
     mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
     scene.add(mesh);batches.push(mesh);if(detail)near.push(mesh);return mesh
   }
   const finish=new T.MeshPhongMaterial({vertexColors:true,specular:0x434955,shininess:28});
   const shell=batch(geometry(metal),finish,true),panels=batch(geometry(paint),finish,true);
   shell.castShadow=shell.receiveShadow=panels.receiveShadow=true;
   const glow=batch(geometry(lamps),new T.MeshBasicMaterial(),true);
   const atlas=decal(512,2560,p=>{
     for(let i=0;i<10;i++){
       p.save();p.translate(0,256*i);
       p.fillStyle="#101d29";p.fillRect(0,0,512,256);
       p.fillStyle="#b6c4ce";p.fillRect(16,18,480,220);
       p.fillStyle="#172432";p.fillRect(20,22,472,212);
       p.fillStyle="white";p.font="italic 900 46px Arial";p.fillText("APEX",45,79);
       p.font="bold 22px Arial";p.fillText("VEHICLE   /   DROP",46,115);
       p.fillStyle="#ffb52b";
       for(let j=0;j<7;j++){
         const x=47+j*29;p.beginPath();p.moveTo(x,177);p.lineTo(x+16,177);p.lineTo(x+35,142);p.lineTo(x+19,142);p.fill()
       }
       p.fillStyle="#f6faff";p.font="bold 23px Arial";p.fillText("LEVEL",310,72);
       p.font="900 138px Arial";p.fillText(String(i+1).padStart(2,"0"),296,193);
       for(let j=0;j<82;j++)p.fillRect(46+j*5,204,j%3+1,12);
       p.restore()
     }
   });
   const faceGeo=new T.BufferGeometry();
   for(const key of ["position","uv"])faceGeo.setAttribute(key,new T.Float32BufferAttribute(labels.flatMap(g=>Array.from(g.attributes[key].array)),key==="uv"?2:3));
   const levels=new T.InstancedBufferAttribute(new Float32Array(160),1);
   faceGeo.setAttribute("dropLevel",levels);
   const badge=new T.MeshBasicMaterial({map:atlas});
   badge.onBeforeCompile=shader=>{
     shader.vertexShader="attribute float dropLevel;\n"+shader.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\nvMapUv.y=(10.-dropLevel+.012+.976*vMapUv.y)*.1;")
   };
   batch(faceGeo,badge,true);
   batch(disc.clone().scale(2.28,1,2.28).translate(0,.056,0),shadow,true);
   const far=batch(new T.BoxGeometry(3.29,2.6,3.29).translate(0,1.3,0),new T.MeshLambertMaterial());
   const beam=batch(new T.CylinderGeometry(.36,.8,46,12,1,true),new T.MeshBasicMaterial({
     transparent:true,depthWrite:false,map:decal(8,128,p=>{
       const grad=p.createLinearGradient(0,0,0,128);
       grad.addColorStop(0,"#ffffff00");grad.addColorStop(.4,"#ffffff75");grad.addColorStop(1,"#ffffffca");
       p.fillStyle=grad;p.fillRect(0,0,8,128)
     })
   }));
   const colors=[0x28ffe1,0xb582ff,0xff60c7].map(c=>new T.Color(c));
   const normal=new V(),vertical=new V(0,1,0);
   return (s,m,goal)=>{
     let n=0,f=0,k=0;
     if(!goal)for(const b of s.boxes){
       if(b.used)continue;
       const distance=range(m,b);if(distance>850)continue;
       const {x,z}=b,y=height(x,z),color=colors[b.level>=8?2:b.level>=5?1:0];
       place(beam,k,x,y+25.56,z,1,1,1);beam.setColorAt(k++,color);
       normal.set(height(x-2,z)-height(x+2,z),4,height(x,z-2)-height(x,z+2)).normalize();
       dummy.position.set(x,y,z);dummy.quaternion.setFromUnitVectors(vertical,normal);dummy.updateMatrix();
       if(distance<(quality>0?155:95)){
         for(const part of near)part.setMatrixAt(n,dummy.matrix);
         panels.setColorAt(n,color);glow.setColorAt(n,color);levels.setX(n++,b.level)
       }else{far.setMatrixAt(f,dummy.matrix);far.setColorAt(f++,color)}
     }
     levels.needsUpdate=true;
     glow.material.color.setScalar(.87+.13*Math.sin(s.time*4));
     for(const mesh of batches){
       mesh.count=mesh===far?f:mesh===beam?k:n;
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
     if(age<.6)mesh.position.y-=c.impact*.125*Math.sin(age*21)*Math.exp(-age*6)
   }
   up.set(height(x-2,z)-height(x+2,z),4,height(x,z-2)-height(x,z+2)).normalize();
   back.set(-Math.sin(a),0,-Math.cos(a));right.crossVectors(up,back).normalize();back.crossVectors(right,up);
   mesh.quaternion.setFromRotationMatrix(mat.makeBasis(right,up,back))
 }
 // A render-only approach along the actual starting road. Physics stays at the grid.
 function arrival(s){
   const m=s.me,shot=s.opening,t=shot.time;
   const swap=Math.abs(Math.sin(m.a))>.7,sign=Math.sign(swap?Math.sin(m.a):Math.cos(m.a));
   const u=swap?m.x:m.z;
   const before=shot.end-t;
   const travel=before<2?0:Math.pow(before-2,2)*1.67;
   const v=u-sign*travel;
   const lateral=Wilds.bend(v)-Wilds.bend(u);
   const pos=swap?{x:v,z:m.z+lateral}:{x:m.x+lateral,z:v};
   const ahead=Wilds.bend(v+sign*7)-Wilds.bend(v);
   const angle=swap?Math.atan2(sign*7,ahead):Math.atan2(ahead,sign*7);
   const blend=T.MathUtils.smoothstep(t,7.4,9.6);
   const heading=m.a+Math.atan2(Math.sin(angle-m.a),Math.cos(angle-m.a))*(1-blend);
   const driver={...m,...pos,a:heading,travel:-travel,v:Math.max(0,3.34*(before-2))};
   return {...s,me:driver,cars:[driver,...s.cars.slice(1)]}
 }
 function openingCamera(shot,m,reduced){
   const t=shot.time,portrait=W<H;
   const ground=height(m.x,m.z),base=camera.position.clone(),baseFov=camera.fov;
   const target=new V(0,0,-1).applyQuaternion(camera.quaternion).multiplyScalar(base.distanceTo(new V(m.x,ground+.81,m.z))+4.9).add(base);
   let side,forward,altitude,focus,lookY,fov;
   const ease=(a,b)=>T.MathUtils.smoothstep(t,a,b);
   if(t<4.1){
     const k=reduced?.48:ease(-1,5);
     side=-108+85*k;forward=-148+98*k;altitude=96-64*k;focus=82-46*k;lookY=24-14*k;
     fov=portrait?65:51
   }else if(t<7.35){
     const k=reduced?.48:ease(3.5,7.9),scale=portrait?1.74:1.09;
     const theta=.19+1.03*k;
     side=scale*5.65*Math.sin(theta);forward=scale*5.65*Math.cos(theta);
     altitude=1.09+.69*k;focus=.46;lookY=.51;fov=portrait?64:43
   }else{
     const k=reduced?.72:ease(6.9,10.8);
     side=-(portrait?6.5:4.9)*(1-k);forward=-(portrait?8:4.85)-1.7*k;
     altitude=.96+1.19*k;focus=-.4+k;lookY=.77;fov=portrait?65:46
   }
   const x=m.x+Math.sin(m.a)*forward+Math.cos(m.a)*side;
   const z=m.z+Math.cos(m.a)*forward-Math.sin(m.a)*side;
   const tx=m.x+Math.sin(m.a)*focus,tz=m.z+Math.cos(m.a)*focus;
   const release=ease(9.1,shot.end);
   camera.position.set(x,Math.max(ground+altitude,height(x,z)+altitude*.81),z).lerp(base,release);
   const aim=new V(tx,height(tx,tz)+lookY,tz);
   camera.lookAt(aim.lerp(target,release));camera.fov=T.MathUtils.lerp(fov,baseFov,release);
   sky.position.copy(camera.position)
 }
 const showPet=wildPets.attach(T,scene);
 const projection=new V();
 return function drawMatch(renderer,s){
   if(prior!==s){
     prior=s;s.hit=hit;for(const p of fallen)p.broken=false;fallen.clear();last="";
   }
   const state=s;
   if(s.opening)s=arrival(s);
   const m=s.me,goal=m.duel?.goal||s.goal;
   high.value=quality>0?1:0;clock.value=s.time;
   art.detail("wild",quality);
   renderer.shadowMap.enabled=quality>=2;
   sun.target.position.set(m.x,height(m.x,m.z),m.z);
   sun.position.copy(sun.target.position).addScaledVector(sunlight,134);
   terrain(m);forest(m);verge(m);plate.visible=m.model===0;
   const near=s.cars.filter(c=>c.alive&&(!c.rank||c===m)&&range(c,m)<42)
     .sort((a,b)=>range(a,m)-range(b,m)).slice(0,[1,1,2,3][quality]);
   const garageID=[0,1,2,3,4,5,-1,7][m.model-10];
   const useRig=garageID>=0&&(quality>0||!touch);
   const wanted=new Set(near.map(c=>c.model).filter(i=>i<10||i===16||i>=18));
   if(!quality&&touch)wanted.clear();
   for(const id of wanted)if(!cache.has(id)&&loading.size<2)detail(id);
   if(cache.size>(touch?2:5))for(const [id,geo] of cache){
     if(!wanted.has(id)){geo.dispose();cache.delete(id);break}
   }
   state.hd=useRig||cache.has(m.model)&&wanted.has(m.model);
   for(const c of s.cars){
     const mesh=actors[c.id];mesh.visible=c.alive&&(!c.rank||c===m)&&range(c,m)<440;
     const contact=mesh.userData.contact;
     contact.visible=mesh.visible&&c.lift<8;
     if(contact.visible){
       pose(contact,c,true);
       const fade=1-c.lift/8;
       contact.scale.set(1.48*fade,1,3.07*fade)
     }
     if(!mesh.visible)continue;
     mesh.material.userData.axle.value.fromArray(wheelbase[c.model]||royaleModels[c.model].hubs);
     if(c===m){
       tyreShade.visible=c.lift<.04;
       const hub=wheelbase[c.model]||royaleModels[c.model].hubs;
       for(let i=0;i<4;i++)place(tyreShade,i,(i%2?1:-1)*.77,.031,hub[i<2?0:2],.27,1,.45);
       tyreShade.instanceMatrix.needsUpdate=true
     }
     mesh.material.userData.motion.value.set((c.travel||0)%100000,c===m&&(keys.s||s.opening&&s.opening.time>7.5&&s.opening.time<9.7)?1:0,c.model,c.steer*.33);
     mesh.geometry=(near.includes(c)&&wanted.has(c.model)&&cache.get(c.model))||models[c.model];pose(mesh,c)
   }
   marker.visible=!!goal;if(goal)marker.position.set(goal.x,height(goal.x,goal.z)+.6,goal.z);
   drawCases(s,m,goal);
   const remaining=(m.duel?.go||s.ready)-s.time;
   const intro=Math.min(1,Math.max(0,(remaining-2.7)/(s.goal?5.3:3.3)));
   const ease=intro*intro*(3-2*intro);
   const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
   showPet(m,actors[0],s.opening?.time??s.time,reduced);
   const grid=s.phase==="final"&&!reduced?ease:0;
   const pan=reduced?0:m.duel?(s.launch.incoming?-1:1)*ease*.89:grid*(W<H?.055:.17);
   const a=m.a-m.slip*.75+pan,dx=Math.sin(a),dz=Math.cos(a),dist=grid*(W<H?Math.max(27,13*H/W):12)+(1-grid)*(s.view?19:W<H?9.75:7.55);
   const h=height(m.x,m.z),x=m.x-dx*dist,z=m.z-dz*dist;
   const cy=Math.max(height(x,z)+(s.view?13:2.65),h+(s.view?11:2.4))+grid*(W<H?11:5);
   const air=Math.min(1,m.lift*.6);
   const landing=s.time-m.landed;
   const bounce=!reduced&&landing<.65?m.impact*.22*Math.sin(landing*20)*Math.exp(-landing*5):0;
   const track=(height(m.x+dx*5,m.z+dz*5)-h)*.75;
   camera.position.set(x,Math.max(cy,h+m.lift+(s.view?11:2.4))+bounce,z);
   camera.lookAt(m.x+dx*5,h+m.lift+.81+track*(1-air)+air*(m.pitch*1.7-.57),m.z+dz*5);
   peaks.position.set(m.x,0,m.z);sky.position.copy(camera.position);camera.aspect=W/H;const kick=s.launch&&!reduced?Math.max(0,1-Math.abs(remaining+.15)/.5):0;
   camera.fov=(W<H?73:60)+Math.abs(m.v)*.11+kick*4;
   if(s.opening)openingCamera(s.opening,m,reduced);
   camera.updateProjectionMatrix();
   renderer.setRenderTarget(null);
   if(useRig){
     // Reuse the garage rig for the player's car and return it after this draw.
     const rig=getCar(garageID),node=rig.root,parent=node.parent;
     actors[0].visible=false;
     scene.add(node);node.visible=true;pose(node,m);rig.paint.color.set(royaleModels[m.model].color);
     car.motion.travel.fill(m.travel||0);car.motion.steering=-m.steer*.32;
     car.motion.braking=!!keys.s;rig.lights.emissiveIntensity=keys.s?4:.18;
     try{
       rig.animate(car,false,false,false);
       rig.exhaust(car,car.boostFx,s.time,false);
       rig.tailGlow=keys.s?.49:0;rig.faceLights(camera.position);
       fx(false,scene,camera,m)
     }
     finally{parent.add(node);node.visible=false}
   }else fx(false,scene,camera,m);
   s.project=(b,offset)=>projection.set(b.x,height(b.x,b.z)+(b.lift||0)+offset,b.z).project(camera);
 }
}