"use strict";
const Workshop=(()=>{
 const key="apex-studio-v1",size=1024;
 const blankMap=()=>({name:"未命名赛道",width:22,loop:false,points:[],props:[]});
 const sample=()=>({...blankMap(),name:"松林环线",loop:true,
   points:[[-300,220],[-300,-200],[-110,-340],[280,-300],[345,-90],[80,45],[270,280],[-140,340]].map(([x,z])=>({x,z})),
   props:Array.from({length:34},(_,i)=>({type:"tree",x:-200+i%6*35+12*Math.sin(i),z:-135+Math.floor(i/6)*45+10*Math.cos(i)}))});
 let maps,slot=0,dlg,canvas,tool="road",history=[],play,drag;
 try{const data=JSON.parse(localStorage.getItem(key));maps=data.maps;slot=data.slot;if(!maps[slot]?.points)throw Error()}
 catch{maps=[sample()];slot=0}
 const current=()=>maps[slot],find=id=>dlg.querySelector("#ws"+id);
 function curve(map){
   const p=map.points,n=p.length,closed=map.loop&&n>=3;
   if(n<2)return p.slice();
   const get=i=>p[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];
   const line=[p[0]];
   for(let i=0;i<n-1+Number(closed);i++){
     const a=get(i-1),b=get(i),c=get(i+1),d=get(i+2);
     const steps=Math.max(12,Math.ceil(Wilds.range(b,c)/1.5));
     for(let j=1;j<=steps;j++){
       const t=j/steps,u=1-t;
       const at=k=>b[k]*u*u*(1+2*t)+c[k]*t*t*(1+2*u)+.5*t*u*(u*(c[k]-a[k])-t*(d[k]-b[k]));
       const bound=v=>Math.max(-486,Math.min(486,v));
       line.push({x:bound(at("x")),z:bound(at("z"))})
     }
   }
   return line
 }
 function stroke(g,line,color,w,dash=[]){
   g.beginPath();for(const p of line)g.lineTo(p.x,p.z);
   g.strokeStyle=color;g.lineWidth=w;g.lineCap="round";g.lineJoin="round";
   g.setLineDash(dash);g.stroke();g.setLineDash([])
 }
 function paint(g,map,line){
   const w=map.width;
   stroke(g,line,"#06141e",w+6);
   stroke(g,line,"#e9e8d9",w);
   stroke(g,line,"#43596b",w-1.8);
   stroke(g,line,"#b9cbc9",2,[7,9])
 }
 function draw(){
   const m=current(),line=curve(m),g=canvas.getContext("2d");
   g.setTransform(1,0,0,1,512,512);
   g.fillStyle="#102b32";g.fillRect(-512,-512,size,size);
   for(let i=-512;i<=512;i+=32){
     g.fillStyle=i%128?"#193840":"#275159";g.fillRect(i,-512,1,size);g.fillRect(-512,i,size,1)
   }
   paint(g,m,line);
   for(const p of m.props){
     g.beginPath();g.arc(p.x,p.z,p.type==="tree"?11:8,0,2*Math.PI);
     g.fillStyle=p.type==="tree"?"#53bc86":"#ff915f";g.fill()
   }
   m.points.forEach((p,i)=>{
     g.beginPath();g.arc(p.x,p.z,17,0,2*Math.PI);g.fillStyle=i?"#d4eeef":"#ffcf67";g.fill();
     g.strokeStyle="#071820";g.lineWidth=4;g.stroke();
     g.fillStyle="#071820";g.font="bold 21px system-ui";g.textAlign="center";g.textBaseline="middle";g.fillText(i+1,p.x,p.z)
   });
   const length=line.reduce((sum,p,i)=>i?sum+Wilds.range(p,line[i-1]):0,0);
   find("Stats").textContent=(length/1000).toFixed(2)+" km  ·  "+m.points.length+" 路点  ·  "+m.props.length+" 物件";
   find("Undo").disabled=!history.length;
   find("Run").disabled=m.points.length<(m.loop?3:2)||m.points.some((p,i)=>Wilds.range(p,m.points[(i+1)%m.points.length])<24&&(m.loop||i<m.points.length-1));
   find("Hint").textContent=find("Run").disabled?"相邻路点间隔至少 24 米，直线需 2 点，环线需 3 点。":"点击添加，拖动调整。黄色 1 号点为起点。"
 }
 function save(){
   try{localStorage.setItem(key,JSON.stringify({maps,slot}));find("Status").textContent="已保存到本机"}
   catch{find("Status").textContent="存储空间不足，仅本次有效"}
 }
 function sync(){
   const m=current();
   find("Maps").replaceChildren(...maps.map((p,i)=>new Option((i+1)+"  /  "+p.name,i,false,i===slot)));
   find("Name").value=m.name;find("Loop").checked=m.loop;find("Width").value=m.width;
   find("Meters").textContent=m.width+" m";draw()
 }
 function snapshot(){history.push(JSON.stringify(current()));if(history.length>60)history.shift()}
 function choose(i){slot=i;history=[];drag=null;find("Tools").firstElementChild.click();sync();save()}
 function init(){
   dlg=document.createElement("dialog");dlg.id="studio";
   dlg.innerHTML=`<div class="wsLayout"><header><strong>地图工坊</strong><small>TRACK STUDIO</small><button id="wsExit">返回菜单</button></header>
   <div class="wsBoard"><canvas width="1024" height="1024"></canvas><output id="wsStats"></output></div>
   <aside><div><select id="wsMaps" aria-label="已保存地图"></select><button id="wsNew">＋ 新建</button></div>
   <input id="wsName" aria-label="地图名称" maxlength="18" placeholder="输入地图名称">
   <div id="wsTools"><button data-type="road">道路</button><button data-type="tree">松树</button><button data-type="cone">路锥</button><button data-type="erase">橡皮</button></div>
   <label>路宽 <input id="wsWidth" type="range" min="12" max="36" step="2"><b id="wsMeters"></b></label>
   <label><input id="wsLoop" type="checkbox"> 连接首尾，生成环线</label>
   <small id="wsHint"></small>
   <div><button id="wsUndo">撤销</button><button id="wsCopy">复制地图</button><button id="wsDelete">删除</button></div>
   <small id="wsStatus"></small><button id="wsRun">开始试跑　›</button></aside></div>`;
   document.body.append(dlg);canvas=dlg.querySelector("canvas");
   for(const type of ["keydown","keyup"])dlg.addEventListener(type,e=>e.stopPropagation());
   find("Exit").onclick=()=>dlg.close();
   find("Maps").onchange=e=>choose(+e.target.value);
   find("New").onclick=()=>choose(maps.push(blankMap())-1);
   find("Copy").onclick=()=>{const copy=JSON.parse(JSON.stringify(current()));copy.name=copy.name.slice(0,15)+" 副本";choose(maps.push(copy)-1)};
   find("Delete").onclick=()=>{
     if(!confirm("删除「"+current().name+"」？"))return;
     maps.splice(slot,1);if(!maps.length)maps.push(blankMap());choose(Math.max(0,slot-1))
   };
   find("Name").oninput=e=>{current().name=e.target.value.trim()||"未命名赛道";find("Maps").selectedOptions[0].textContent=(slot+1)+"  /  "+current().name;save()};
   find("Loop").onchange=e=>{snapshot();current().loop=e.target.checked;draw();save()};
   find("Width").onpointerdown=snapshot;
   find("Width").oninput=e=>{current().width=+e.target.value;find("Meters").textContent=current().width+" m";draw();save()};
   find("Undo").onclick=()=>{if(history.length){maps[slot]=JSON.parse(history.pop());sync();save()}};
   find("Run").onclick=()=>{dlg.close();play()};
   for(const b of find("Tools").children)b.onclick=()=>{
     tool=b.dataset.type;for(const el of b.parentNode.children)el.classList.toggle("active",el===b)
   };
   const pos=e=>{
     const r=canvas.getBoundingClientRect(),at=v=>Math.round(Math.max(-460,Math.min(460,v*1024/r.width-512)));
     return {x:at(e.clientX-r.left),z:at(e.clientY-r.top)}
   };
   canvas.onpointerdown=e=>{
     if(!e.isPrimary)return;
     const m=current(),p=pos(e),list=tool==="road"?m.points:m.props;
     const hit=(tool==="erase"?[...m.points,...m.props]:list).filter(o=>Wilds.range(o,p)<26).sort((a,b)=>Wilds.range(a,p)-Wilds.range(b,p))[0];
     if(tool==="erase"&&!hit)return;
     if(!hit&&list.length>=(tool==="road"?64:400)){find("Hint").textContent="已达到数量上限";return}
     snapshot();
     if(tool==="erase"){m.points=m.points.filter(o=>o!==hit);m.props=m.props.filter(o=>o!==hit)}
     else{drag=hit||{...p,type:tool};if(!hit)list.push(drag);canvas.setPointerCapture(e.pointerId)}
     draw();save()
   };
   canvas.onpointermove=e=>{if(drag&&e.isPrimary&&canvas.hasPointerCapture(e.pointerId)){Object.assign(drag,pos(e));draw()}};
   canvas.onlostpointercapture=()=>{drag=null;save()};
   find("Tools").firstElementChild.click()
 }
 function show(fn){play=fn;if(!dlg)init();sync();save();dlg.showModal()}

 function build(T,map,line,props,course,buildRoad){
   const root=new T.Group(),surface=new T.Group();
   root.add(surface);
   root.updateRoad=buildRoad(surface,course,map.width);
   const matrix=new T.Matrix4();
   function batch(list,geo,color,y){
     const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color}),list.length);
     list.forEach((p,i)=>mesh.setMatrixAt(i,matrix.makeTranslation(p.x,3+y,p.z)));
     mesh.castShadow=true;root.add(mesh)
   }
   const trees=props.filter(p=>p.type==="tree"),cones=props.filter(p=>p.type==="cone");
   batch(trees,new T.CylinderGeometry(.38,.65,5,8),0x654531,2.5);
   batch(trees,new T.ConeGeometry(3.6,7,10),0x194d3d,5.8);
   batch(trees,new T.ConeGeometry(2.8,6,10),0x27654c,8.6);
   batch(trees,new T.ConeGeometry(2,5,10),0x387854,11);
   batch(cones,new T.BoxGeometry(1,.13,1),0x24272c,.065);
   batch(cones,new T.ConeGeometry(.45,1.4,12),0xff5515,.8);
   batch(cones,new T.CylinderGeometry(.2,.27,.19,12),0xfffbe2,.72);
   const poles=[];
   for(let i=0;i<line.length-1;i+=20){
     const a=Wilds.direction(line[i],line[i+1]);
     for(const d of [-1,1]){
       const r=d*(map.width/2+2);
       poles.push({x:line[i].x+Math.cos(a)*r,z:line[i].z-Math.sin(a)*r})
     }
   }
   batch(poles,new T.BoxGeometry(.23,1.25,.23),0xf9f5de,.625);
   batch(poles,new T.BoxGeometry(.25,.26,.25),0xef4828,1);
   root.dispose=()=>{root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})};
   return root
 }
 function attach(s){
   const map=current(),line=curve(map),m=s.me,points=map.points;
   const props=map.props.slice(),spec={...config,...tune,width:map.width};
   // The renderer uses +Z south. Normal circuit coordinates use +Z north.
   let length=0;
   const raw=line.map((p,i)=>{
     if(i)length+=Wilds.range(p,line[i-1]);
     return {x:p.x,z:-p.z,s:length}
   });
   const course=sampleCourse(raw,length,map.loop);
   s.track={name:map.name,course,height:()=>3,
     build:(T,buildRoad)=>build(T,map,line,props,course,buildRoad),
     radar:(g,k)=>stroke(g,line,"#8be8dc",Math.max(map.width,2/k))};
   s.traffic=[];
   s.vehicleName=tune.name;s.garageID=selected;s.paint=tune.paint;
   m.model=[10,11,12,13,14,15,18,17,5][selected]??10;
   m.level=Wilds.tiers[m.model];
   const route=map.loop?[...points,points[0]]:points;
   let next,finished;
   function pose(){
     const p=course.at(car.s);
     m.x=p.x+p.cos*car.x;m.z=-p.z+p.sin*car.x;
     m.slip=-car.slip;m.a=Math.PI-p.h-car.angle+m.slip;
     m.v=car.v;m.steer=-car.steer;m.boost=car.nitro;m.braking=car.motion.braking;
     m.travel=car.s;m.surface=car.off?"field":"asphalt"
   }
   s.restart=()=>{
     car=fresh();setClimate(weather.mode);s.cameraMode=null;pose();
     finished=false;next=1;s.destination=route[next];s.progress="试跑  /  加速出发"
   };
   s.restart();
   s.step=(tick,input={})=>{
     s.time+=tick;
     if(finished||(!car.time&&!input.w&&!input.shift&&!car.v))return;
     advanceClimate(tick);
     driveCourse(car,input,tick,spec,course);
     const crossed=car.s>=course.n;
     if(crossed)car.s=map.loop?car.s-course.n:course.n;
     pose();
     for(const p of props){
       if(p.type==="tree"&&!car.hit&&Wilds.range(p,points[0])>3&&Wilds.range(p,m)<1.85){
         car.v*=.45;car.hit=.45;car.slip=0;pose()
       }
     }
     const time=car.time.toFixed(2)+" s";
     if(crossed){
       s.progress="完赛  /  "+time;
       s.destination=null;
       if(map.loop){car.time=0;car.lap++;next=1;s.destination=route[next]}
       else{finished=true;car.v=car.boostFx=0;car.boosting=false;pose()}
       return
     }
     if(next<route.length-1&&Wilds.range(m,s.destination)<map.width/2+4)s.destination=route[++next];
     s.progress="路点 "+next+" / "+(route.length-1)+"  ·  "+time
   }
 }
 return {show,attach}
})();
