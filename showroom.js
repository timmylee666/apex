"use strict";
// A self-contained workshop; its floor and the vehicle share the same origin.
function showroom(T,art,mirror){
  const group=new T.Group(),room=new T.Group(),pi=Math.PI;
  group.add(room);room.rotation.y=-pi*.75;
  function add(geo,mat,x,y,z,parent=room){
    const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
  }
  const basic=(color,strength=1)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(strength)});
  const black=basic(0x090c11),slate=basic(0x202731),aluminium=basic(0x88909a),copper=basic(0xff6426,1.6);
  const white=basic(0xe6f5ff,3.2),warm=basic(0xfff3e1,2.2),red=basic(0xb73917);
  const cube=new T.BoxGeometry(),stamp=new T.Object3D(),parts=new Map();
  function box(mat,x,y,z,w,h,l,yaw=0){
    stamp.position.set(x,y,z);stamp.scale.set(w,h,l);stamp.rotation.set(0,yaw,0);stamp.updateMatrix();
    if(!parts.has(mat))parts.set(mat,[]);
    parts.get(mat).push(stamp.matrix.clone());
  }
  function texture(w,h,paint){
    const c=document.createElement("canvas");c.width=w;c.height=h;
    paint(c.getContext("2d"),w,h);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
  }
  function mural(w,h,x,y,z,map,yaw=0){
    const m=add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
    m.rotation.y=yaw;return m;
  }
  // Brushed circular platform with a thin stainless rim and recessed marker lights.
  const floor=mirror.pavement(2);
  floor.vertexColors=false;floor.roughness=.43;floor.normalScale.setScalar(.012);
  floor.map=texture(2048,2048,(g,w)=>{
    g.fillStyle="#40454c";g.fillRect(0,0,w,w);
    for(let i=0;i<w;i+=128){
      g.fillStyle="#14191f";g.fillRect(0,i,w,2);g.fillRect(i,0,2,w);
      g.fillStyle="#65696b";g.fillRect(0,i+2,w,1);g.fillRect(i+2,0,1,w);
    }
    g.translate(1024,1024);
    const rad=g.createRadialGradient(0,0,0,0,0,340);
    rad.addColorStop(0,"#484d55");rad.addColorStop(.88,"#61666c");rad.addColorStop(1,"#484f56");
    g.fillStyle=rad;g.beginPath();g.arc(0,0,338,0,2*pi);g.fill();
    for(let i=0;i<35000;i++){
      g.fillStyle=i%2?"#ffffff0b":"#00000018";g.fillRect(Math.random()*900-450,Math.random()*900-450,1.8,1.2);
    }
    for(let i=0;i<144;i++){
      g.fillStyle=i%6?"#a9acaf":"#ededed";g.fillRect(-.8,318,1.6,i%6?4:10);
      if(i%12===0){g.fillStyle="#11151a";g.fillRect(-1,291,2,23)}
      g.rotate(pi/72);
    }
  });
  floor.color.setScalar(.8);
  const deck=add(new T.PlaneGeometry(22,22),floor,0,0,0);
  deck.rotation.x=-pi/2;deck.receiveShadow=true;
  group.userData.hiddenInMirror=[deck];
  for(const [r,w,mat] of [[3.66,.075,black],[3.59,.012,aluminium],[3.72,.018,copper],[3.79,.012,black]]){
    const ring=add(new T.RingGeometry(r-w,r+w,256),mat,0,mat===black?.004:.012,0);
    ring.rotation.x=-pi/2;group.userData.hiddenInMirror.push(ring);
  }
  for(let j=0;j<8;j++){
    const ring=add(new T.RingGeometry(3.645,3.674,32,1,j*pi/4+.08,.47),white,0,.016,0);
    ring.rotation.x=-pi/2;group.userData.hiddenInMirror.push(ring);
  }
  // Ribbed rear wall and backlit vitreous sign.
  const ribs=texture(2048,1024,(g,w,h)=>{
    const wash=g.createRadialGradient(w*.5,h*.48,10,w*.5,h*.48,870);
    wash.addColorStop(0,"#55606b");wash.addColorStop(.45,"#323b46");wash.addColorStop(1,"#111419");
    g.fillStyle=wash;g.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=12){
      g.fillStyle="#030507a1";g.fillRect(x,0,5,h);
      g.fillStyle="#ffffff24";g.fillRect(x+6,0,1,h);
    }
    g.textAlign="center";g.translate(w*.5,440);g.transform(1,0,-.17,1,0,0);
    g.shadowColor="#effaff";g.shadowBlur=44;g.fillStyle="#f8faff";g.font="1000 170px Arial";g.fillText("A P E X",-56,0);
    g.shadowColor="#ff5210";g.fillStyle="#ff632b";g.fillRect(307,-120,30,120);g.fillRect(357,-120,30,120);
    g.setTransform(1,0,0,1,0,0);g.shadowBlur=0;g.fillStyle="#d2dce9";g.font="bold 28px Arial";g.fillText("P E R F O R M A N C E      D I V I S I O N",1024,517);
  });
  for(const d of [-1,1]){
    mural(10,5.8,0,2.9,d*8.9,ribs,d===1?pi:0);
    box(black,0,2.95,d*9.08,22,6,.3);
    box(slate,0,.31,d*8.83,10,.54,.08);
    box(warm,0,.61,d*8.79,10,.035,.06);
    box(black,0,4.92,d*8.67,10,.2,.62);
    box(white,0,4.8,d*8.45,9.7,.045,.08);
    for(const s of [-1,1]){
      box(slate,s*5,2.87,d*8.72,.32,5.74,.48);
      box(copper,s*4.8,2.8,d*8.52,.039,5.6,.05);
    }
  }
  // City lights outside the glazing.
  const skyline=texture(2048,768,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);
    for(const [p,c] of [[0,"#0a1427"],[.46,"#36597d"],[.69,"#c57860"],[.72,"#253244"],[1,"#08121d"]])sky.addColorStop(p,c);
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let row=0;row<3;row++)for(let x=-12;x<w;){
      const wide=23+Math.floor(Math.random()*69),y=510-Math.random()*(row===0?340:row===1?240:140);
      g.fillStyle=["#243449","#152339","#0a1526"][row];g.fillRect(x,y,wide,560-y);
      if(y<250)g.fillRect(x+wide*.47,y-34,3,34);
      for(let i=x+4;i<x+wide-5;i+=7)for(let j=y+6;j<555;j+=10)if(Math.random()<.4){
        g.fillStyle=Math.random()<.34?"#ffcb8b":"#a8d5ff";g.fillRect(i,j,4,3);
      }
      for(let k=0;k<40;k++){
        g.fillStyle=k%2?"#ffb57236":"#c4dfff30";g.fillRect(x+Math.random()*wide,560+Math.random()*190,Math.random()*18,2);
      }
      x+=wide+4;
    }
  });
  for(const d of [-1,1]){
    mural(18,6.2,d*10,3.1,0,skyline,-d*pi/2);
    box(slate,d*9.54,.44,0,.3,.88,18);
    box(white,d*9.36,.92,0,.05,.045,18);
    for(let j=-5;j<=5;j++)box(black,d*9.58,3,1.7*j,.19,6,.102);
    for(const y of [1.3,4.68])box(black,d*9.58,y,0,.2,.085,18);
  }
  // Service bays with numbered shutters and rolling tool banks.
  const shutters=["01","02"].map(number=>texture(768,768,(g,w,h)=>{
    g.fillStyle="#252e3a";g.fillRect(0,0,w,h);
    for(let j=0;j<h;j+=20){
      g.fillStyle="#141922";g.fillRect(0,j,w,4);g.fillStyle="#49515b";g.fillRect(0,j+4,w,1);
    }
    g.fillStyle="#d4dae1";g.font="bold 200px Arial";g.fillText(number,269,394);
    g.fillStyle="#ff773b";g.font="bold 31px Arial";g.fillText("S E R V I C E   /   B A Y",213,459);
  }));
  const tread=new T.MeshStandardMaterial({color:0x101216,roughness:.73});
  for(const d of [-1,1])for(const s of [-1,1]){
    const x=s*7.28,z=d*8.6;
    mural(4.05,4.85,x,2.43,z,shutters[d*s<0?1:0],d>0?pi:0);
    box(white,x,4.94,z-d*.22,3.7,.08,.13);
    box(black,x,5.23,z,4.3,.44,.46);
    for(const edge of [-1,1])box(slate,x+2.07*edge,2.46,z,.12,5,.36);
    if(d*s<0){
      for(let j=-1;j<=1;j++){
        const X=x+j*1.2;
        box(black,X,.57,z-d,1.18,1.11,.85);
        for(let i=0;i<6;i++){
          box(i<5?red:slate,X,.2+i*.16,z-d*1.44,1.13,.148,.05);
          box(aluminium,X,.253+i*.16,z-d*1.48,.91,.019,.056);
        }
      }
      box(aluminium,x,1.16,z-d,3.7,.07,.96);
      box(black,x,1.74,z-d*.67,1.6,.89,.06);
      for(let k=0;k<13;k++)box(k%3?aluminium:copper,x-.63+k*.1,1.66,z-d*.705,.05,.2+.27*noise(k),.012);
    }else{
      for(let j=0;j<5;j++){
        const wheel=add(new T.TorusGeometry(.323,.123,12,36),tread,x-1.25+j*.62,.77,z-d);
        wheel.rotation.y=.99;
        const rim=add(new T.TorusGeometry(.234,.026,8,32),aluminium,x-1.25+j*.62,.77,z-d);
        rim.rotation.y=.99;
      }
      box(slate,x,.21,z-d,3.9,.42,1.1);
      for(const edge of [-1,1])box(black,x+edge*1.8,.69,z-d,.09,1.38,.82);
      box(red,x,.46,z-d*1.48,3.9,.095,.084);
    }
  }
  // Overhead soft boxes and perimeter rails are visible in the paint probe.
  box(black,0,6.18,0,22,.28,20);
  for(let j=-7;j<=7;j++)box(slate,j*1.32,5.92,0,.13,.23,18);
  for(const d of [-1,1]){
    box(slate,d*5.5,5.66,0,.33,.32,18);
    box(copper,d*5.5,5.45,0,.075,.045,17.9);
    for(let j=-2;j<=2;j++){
      box(black,d*2.5,5.56,j*3.3,4.57,.21,2.44);
      box(d>0?white:warm,d*2.5,5.43,j*3.3,4.31,.04,2.21);
    }
    for(const side of [-1,1]){
      box(slate,d*6.55,2.86,side*4.9,.43,5.72,.53);
      box(white,d*6.3,2.75,side*4.9,.055,5.41,.12);
      box(copper,d*6.55,1.22,side*4.9,.45,.18,.55);
    }
  }
  for(const [mat,list] of parts){
    const m=new T.InstancedMesh(cube,mat,list.length);
    list.forEach((matrix,i)=>m.setMatrixAt(i,matrix));room.add(m);
  }
  return group;
}
