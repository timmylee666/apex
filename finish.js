"use strict";
// Molded markings projected onto each tire in wheel coordinates.
function tireMold(T,id,rear){
  const c=document.createElement("canvas");c.width=c.height=1024;
  const g=c.getContext("2d");g.fillStyle="#777";g.fillRect(0,0,1024,1024);
  g.translate(512,512);
  for(const r of [386,390,450,455,461]){
    g.beginPath();g.arc(0,0,r,0,2*Math.PI);g.lineWidth=2;g.strokeStyle="#aaa";g.stroke();
  }
  function stamp(text,a,size){
    g.save();g.rotate(a);g.font="900 "+size+"px Arial";g.textAlign="center";g.textBaseline="middle";
    const step=size*.81/420;g.rotate(-step*(text.length-1)/2);
    for(const letter of text){
      g.fillStyle="#303030";g.fillText(letter,1,-419);
      g.fillStyle="#ddd";g.fillText(letter,0,-421);g.rotate(step);
    }
    g.restore();
  }
  stamp("APEX  SPORT",0,38);stamp(["STRADA","CORSA","CUP","TRACK"][id],Math.PI,35);
  stamp(rear?"REAR   •   RADIAL":"FRONT   •   RADIAL",Math.PI*.5,17);
  stamp("OUTSIDE   //   XL",Math.PI*1.5,17);
  for(let j=0;j<180;j++){
    g.rotate(Math.PI/90);
    if(j%45>12&&j%45<33){g.fillStyle="#999";g.fillRect(0,-440,3,37)}
  }
  const map=new T.CanvasTexture(c);map.anisotropy=8;return map;
}
function finishCar(T,model,id){
  const paint=model.paint;
  paint.clearcoatRoughness=[.076,.092,.084,.067][id];
  paint.roughness=[.23,.215,.245,.202][id];
  paint.metalness=[.36,.38,.32,.48][id];
  if(model.exteriorOnly){
    paint.vertexColors=model.lights.vertexColors=true;
    return;
  }
  const bytes=atob(vehicleShading[id]),molds=[];
  let offset=0;
  model.root.traverse(m=>{
    if(!m.isMesh||m.material.map||m.material.transparent)return;
    const g=m.geometry,p=g.attributes.position,col=new Uint8Array(p.count*3);
    for(let j=0;j<p.count;j++){
      const v=bytes.charCodeAt(offset++);
      col[3*j]=col[3*j+1]=col[3*j+2]=v;
    }
    g.setAttribute("color",new T.BufferAttribute(col,3,true));
    m.material.vertexColors=true;
    if(m.material===model.rubber||m.name==="tire"){
      const wheel=model.wheels.find(w=>w===m.parent||w.userData.rotor===m.parent);
      const sign=Math.sign(wheel.position.x),rear=Number(wheel.position.z>0);
      const uv=new Float32Array(p.count*2);
      for(let j=0;j<p.count;j++){
        uv[j*2]=.5-sign*p.getZ(j)/.74;
        uv[j*2+1]=.5+p.getY(j)/.74;
      }
      g.setAttribute("uv",new T.BufferAttribute(uv,2));
      const mat=m.material=m.material.clone();
      mat.color.setHex(0x323439);mat.roughness=.75;
      mat.map=mat.bumpMap=molds[rear]??=tireMold(T,id,rear);mat.bumpScale=.00125;
    }
    if(m.material===model.leather||m.name==="leather"){
      m.material.onBeforeCompile=s=>{
        const varying="varying vec3 hidePosition;\n";
        s.vertexShader=varying+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nhidePosition=position;");
        s.fragmentShader=varying+s.fragmentShader.replace("#include <roughnessmap_fragment>",`
          #include <roughnessmap_fragment>
          vec3 cell=hidePosition*206.;
          float sharpness=1.-smoothstep(.4,1.4,length(fwidth(cell)));
          float pores=fract(sin(dot(floor(cell),vec3(21.316,42.21,87.1)))*23751.4)-.5;
          diffuseColor.rgb*=1.+pores*.33*sharpness;
          roughnessFactor=clamp(roughnessFactor+pores*.17*sharpness,.38,1.);
        `);
      };
    }
    if(m.material===model.carbon||m.name==="plastic_gray"){
      m.material.color.setHex(0x24272b);
      m.material.onBeforeCompile=s=>{
        const vars="varying vec3 weaveP; varying vec3 weaveN;\n";
        s.vertexShader=vars+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nweaveP=position;weaveN=normal;");
        s.fragmentShader=vars+s.fragmentShader.replace("#include <roughnessmap_fragment>",`
          #include <roughnessmap_fragment>
          vec3 axis=abs(weaveN);
          vec2 st=(axis.y>max(axis.x,axis.z)?weaveP.xz:axis.x>axis.z?weaveP.zy:weaveP.xy)*148.;
          float fade=1.-smoothstep(.25,.96,length(fwidth(st)));
          float over=step(2.,mod(floor(st.x)+floor(st.y),4.));
          float strand=sin(3.14159*fract(mix(st.x,st.y,over)));
          float relief=(strand*.78+over*.42-.68)*fade;
          diffuseColor.rgb*=1.+relief*.73;
          roughnessFactor-=relief*.15;`);
      };
    }
  });
  if(offset!==bytes.length)throw Error("Rebuild vehicle shading with node bake.cjs");
}
