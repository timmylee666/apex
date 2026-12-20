"use strict";
// A shared right-hand mesh, mirrored for the left grip. Coordinates in mm,
// relative to the rim centreline, with +Z towards the driver's wrist.
function racingGloves(T){
  const V=T.Vector3,ink=0x151920,leather=0x292e37,ivory=0xe4e0d5,red=0xe4321c,thread=0x94969a;
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.79});
  const positions=[],colors=[],indices=[];
  const color=new T.Color();
  function grid(rows,cols,point){
    const base=positions.length/3;
    for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){
      const [v,tint]=point(i/rows,j*2*Math.PI/cols);
      positions.push(v.x*.001,v.y*.001,v.z*.001);
      color.setHex(tint);
      colors.push(color.r,color.g,color.b);
      if(i){
        const a=base+(i-1)*cols+j,b=base+(i-1)*cols+(j+1)%cols;
        indices.push(a,b,a+cols,b,b+cols,a+cols);
      }
    }
  }
  function tube(points,width,tint,steps=18,sides=10){
    const curve=new T.CatmullRomCurve3(points.map(p=>new V(...p)));
    const frames=curve.computeFrenetFrames(steps,false);
    grid(steps,sides,(t,a)=>{
      const i=Math.round(t*steps),r=typeof width==='function'?width(t):width;
      const p=curve.getPointAt(t).addScaledVector(frames.normals[i],Math.cos(a)*r)
        .addScaledVector(frames.binormals[i],Math.sin(a)*r);
      return [p,typeof tint==='function'?tint(t,a):tint];
    });
  }
  // Elliptical sections form the slim palm, heel and flared wrist closure.
  function sections(rows){
    grid(rows.length-1,40,(t,a)=>{
      const [z,x,y,rx,ry,shade]=rows[Math.round(t*(rows.length-1))];
      const u=Math.cos(a),v=Math.sin(a);
      return [new V(x+rx*u,y+ry*v,z),shade??(u<-.42?leather:u<-.32?red:ivory)];
    });
  }
  sections([
    [-11,23,3,1,1,ink],[-6,23,2,10,33],[2,23,1,14,40],
    [12,19,0,18,43],[23,14,-2,23,44],[34,10,-5,25,43],
    [48,8,-9,25,40],[62,7,-14,24,36],[75,7,-18,24,32,ink],
    [88,7,-22,23,31,ink],[92,7,-23,1,1,ink]
  ]);
  sections([[61,7,-14,23,35,ink],[65,7,-15,27,38,ink],[68,7,-16,28,38,red],
    [72,7,-17,28,38,red],[74,7,-18,28,37,ink],[83,7,-21,29,38,leather],
    [88,7,-22,30,39,ink],[90,7,-23,29,38,ink],[91,7,-23,22,29,ink]]);
  // Each finger hooks over the outside of the rim, then curls under it.
  for(let i=0;i<4;i++){
    const y=32-i*21,dx=-y*y/290,r=[11,11.6,10.8,9.8][i];
    const joint=[[21,y,28],[27+dx,y,11],[26+dx,y,-5],[17+dx,y,-22],
      [1+dx,y,-27],[-13+dx,y,-21],[-21+dx,y,-11+i]];
    tube(joint,t=>r*Math.min(1,Math.sqrt((1-t)*12))*(1-.12*t+.07*Math.cos(6*Math.PI*t)),
      t=>t<.37?ivory:t<.42?red:ink,32,16);
    tube([[33+dx,y+6,16],[37+dx,y+6,5],[33+dx,y+6,-10],[24+dx,y+6,-21]],.74,leather,12,6);
    for(let k=0;k<3;k++){
      const z=5+k*3.4;
      tube([[36+dx,y-5,z],[37+dx,y,z+.4],[36+dx,y+4,z]],.81,ink,5,6);
    }
  }
  // The thumb crosses the inner edge of the rim above the spoke.
  tube([[6,-5,56],[0,4,43],[-7,18,34],[-13,32,27],[-21,46,17],[-25,50,6],[-24,49,-3],[-19,46,-11]],
    t=>(20-9*t)*Math.min(1,Math.sqrt((1-t)*7)),t=>t<.43?leather:t<.49?ink:t<.77?ivory:leather,44,24);
  tube([[5,3,47],[4,20,34],[1,31,27],[-7,37,23]],t=>15-6*t,leather,16,12);
  tube([[-18,11,45],[-23,22,35],[-28,32,28],[-34,42,17],[-36,49,7]],.8,ink,24,6);
  // Stitched gusset and a suede patch on the inside of the thumb.
  tube([[-10,-2,54],[-17,12,39],[-24,24,29],[-29,35,23],[-36,43,15],[-37,49,6]],.9,thread,20,6);
  tube([[2,31,45],[-4,36,37],[-11,45,30],[-20,55,22],[-28,60,12],[-31,60,6]],1.05,ink,20,6);
  for(let i=0;i<3;i++){
    const y=31+i*2.6;
    tube([[-13-i*2,y+9,37-i*1.7],[-20-i*2,y+4,39-i*1.7],[-25-i*2,y,35-i*1.7]],.78,ink,8,6);
  }
  // Raised top panel, piping and flex pleats.
  tube([[15,42,10],[11,42,22],[7,38,34],[5,31,48],[6,22,63]],2.1,red);
  tube([[23,43,10],[21,41,22],[18,36,34],[15,29,48],[14,20,63]],.8,ink);
  for(let i=0;i<3;i++){
    const z=29+i*5;
    tube([[18,39-i*3,z],[28,31-i*3,z+2],[35-i,14-i,z+3],[37-i,-3,z+3]],1.3,leather);
  }
  // Leather reinforcement on the palm and double stitching on the cuff.
  tube([[-9,13,64],[-4,18,64],[6,22,64],[18,15,64],[30,5,64]],1.1,thread);
  tube([[-17,-4,70],[-12,10,70],[0,20,70],[10,21,70],[21,15,70]],.72,ink);
  tube([[-15,5,79],[-7,13,79],[4,18,79],[17,16,79],[29,5,79]],1,thread);
  for(let j=0;j<6;j++){
    const y=4+j*3.6;
    tube([[-10,y,51-j],[-11,y+1,49-j]],.82,thread,3,5);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  material.onBeforeCompile=shader=>{
    const varying="varying vec3 glovePoint;\n";
    shader.vertexShader=varying+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nglovePoint=position;");
    shader.fragmentShader=varying+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 p=floor(glovePoint*1400.);
      float fleck=fract(sin(dot(p,vec3(17.13,71.48,35.06)))*12433.);
      diffuseColor.rgb*=.93+.14*fleck;
    `);
  };
  // A tapered sleeve with gathered fabric at the gauntlet end.
  positions.length=colors.length=indices.length=0;
  const profile=[[0,19],[.018,29],[.036,31],[.04,32],[.058,33],[.062,33],[.082,32],[.11,35],[.14,34],[.25,38],[.46,41],[.74,46],[.96,47],[1,43]];
  grid(profile.length-1,32,(t,a)=>{
    const [v,r]=profile[Math.round(t*(profile.length-1))];
    const radius=r+Math.sin(7*a+4*t)*1.1+Math.sin(3*a-t)*1.4;
    const c=v>=.04&&v<=.058?red:v<.12?leather:(a<.27?0x484c53:ink);
    return [new V(radius*Math.cos(a),radius*Math.sin(a),v*1000),c];
  });
  const sleeve=new T.BufferGeometry();
  sleeve.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  sleeve.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  sleeve.setIndex(indices);sleeve.computeVertexNormals();
  return side=>{
    const glove=new T.Mesh(geometry,material);
    glove.scale.x=side;
    return {glove,arm:new T.Mesh(sleeve,material)};
  };
}

