"use strict";
const wildPets=(()=>{
 const pets=[
  ["橘子汽水","ff982f","fff1bc","✦"],["月光奶盖","e2edff","87a6ff","☽"],["黑糖团子","524865","ffc787","◆"],["桃花酥","ffa1bd","fff1df","♥"],
  ["薄荷精灵","38dfb2","e0ff96","✧"],["星河精灵","7370ed","9bfaff","★"],["暖阳精灵","ffbd36","fffcb8","☀"],["冰川精灵","65c4ff","e7ffff","❄"],
  ["赤焰狐","ff623e","ffde95","♦"],["雪原狐","e6fdff","58cfda","✳"],["暮云狐","b893fa","ffd9f8","☾"],["青竹狐","55bc88","fff1a0","♣"],
  ["草莓兔","ff7392","ffe8cc","♡"],["奶油兔","fff1ce","f6967e","✿"],["蓝莓兔","8788ff","ffbae7","✦"],["抹茶兔","adc965","faf8c1","☘"],
  ["熔岩幼龙","b34445","ffbd3d","✴"],["海盐幼龙","2184be","80ffdf","◇"],["翡翠幼龙","1db790","fbf57e","✷"],["极夜幼龙","514289","db9eff","✹"]
 ].map(([name,c,a,mark],id)=>({id,name,c:"#"+c,a:"#"+a,mark,family:Math.floor(id/4)}));
 const key="apex-royale-pets-v1",entry=document.querySelector("#petsEntry");
 const dialog=document.querySelector("#petsDialog");
 let display=read("apex-pet-display","small");
 if(!["small","mini","off"].includes(display))display="small";
 let saved=read(key,{}),busy=false,temporary=false;
 const owned=Array.from(new Set((Array.isArray(saved.owned)?saved.owned:[]).filter(i=>Number.isInteger(i)&&pets[i])));
 let selected=owned.includes(saved.selected)?saved.selected:-1;
 let coins=Number.isSafeInteger(saved.coins)&&saved.coins>0?saved.coins:0;
 function badge(){entry.querySelector("span").textContent=coins+" 枚逃杀币　›"}
 function save(){
   const data={owned,selected,coins};storeValue(key,data);
   try{temporary=localStorage.getItem(key)!==JSON.stringify(data)}catch{temporary=true}
   badge();invalidateFrame()
 }
 badge();
 const awarded=new WeakSet();
 function award(s){
   if(s.me.rank!==1||s.finishers[0]!==s.me||awarded.has(s))return;
   awarded.add(s);coins++;save()
 }
 function icon(p,egg){
   const {c,a,mark,family:f}=p;
   const ears=[
     "M16 46L13 9L43 29","M25 39Q-6 40 4 12Q27 13 32 38","M18 55Q1 27 13 5L44 30","M26 42C-6-7 35-15 39 33","M16 41L6 10L31 25L38 5L43 34"
   ][f];
   return '<svg aria-hidden="true" viewBox="0 0 100 100" style="color:'+c+'">'+(egg?
    '<path d="M50 4C25 4 9 49 14 71C22 105 79 105 86 71C91 49 75 4 50 4" fill="'+c+'"/><path d="M16 65 Q50 103 84 65Q80 96 50 96T16 65" fill="#13163a33"/><path d="M29 35Q35 19 45 16" fill="none" stroke="#fff9" stroke-width="7" stroke-linecap="round"/><path d="M15 67L30 76L49 65L70 76L86 67" stroke="'+a+'" stroke-width="6" fill="none"/><text x="50" y="58" text-anchor="middle" font-size="32" fill="#122437">'+mark+'</text>':
    '<path id="petEar'+p.id+'" d="'+ears+'" fill="'+a+'"/><path transform="translate(100 0)scale(-1 1)" d="'+ears+'" fill="'+a+'"/><ellipse cx="50" cy="57" rx="42" ry="35" fill="'+c+'"/><ellipse cx="50" cy="72" rx="22" ry="14" fill="#fff3db"/><g fill="#172039"><circle cx="32" cy="55" r="6"/><circle cx="68" cy="55" r="6"/><path d="M44 66H56L50 72Z"/></g><g fill="white"><circle cx="34" cy="53" r="2"/><circle cx="70" cy="53" r="2"/></g><text x="50" y="44" font-size="22" text-anchor="middle" fill="'+a+'">'+mark+'</text>')+'</svg>'
 }
 function show(hatched=null){
   const full=owned.length===pets.length;
   const active=hatched||pets[selected];
   dialog.innerHTML='<div class="petTop"><div><small>APEX　 /　 MOUNTAIN ROYALE</small><h2>车尾伙伴　<em>'+owned.length+' / 20</em></h2></div><button aria-label="关闭" id="petClose">×</button></div>'+
    '<div class="petShowcase"><div class="petHero">'+(active?icon(active,false):icon(pets[5],true))+'</div><div><b>'+(active?(hatched?"孵化成功 · ":"已出战 · ")+active.name:"赢下冠军，带伙伴上路")+'</b><p>大逃杀冠军 +1 枚逃杀币<br>每次随机孵化一只未拥有的宠物</p></div></div>'+
    '<div class="petWallet"><strong>◈　'+coins+' 枚逃杀币</strong><button id="petDraw" '+(full||!coins?"disabled":"")+'>'+(full?"已集齐":"抽宠物蛋 · 1 币")+'</button></div>'+
    '<div class="petSize" role="group" aria-label="驾驶时显示"><span>驾驶时显示</span><button data-size="small">小巧</button><button data-size="mini">迷你</button><button data-size="off">隐藏</button></div>'+
    '<div class="petHint">点选已拥有的伙伴出战，再点一次收起</div><div class="petGrid">'+pets.map(p=>{
      const has=owned.includes(p.id);
      return '<button data-id="'+p.id+'" aria-pressed="'+(selected===p.id)+'" '+(has?'':'disabled')+'>'+icon(p,!has)+'<span>'+p.name+'</span></button>'
    }).join("")+'</div>'+(temporary?'<p>浏览器未能保存，当前进度仅本次有效。</p>':'');
   const sizes=dialog.querySelectorAll("[data-size]");
   function refreshSizes(){for(const b of sizes)b.setAttribute("aria-pressed",b.dataset.size===display)}
   for(const b of sizes)b.onclick=()=>{
     display=b.dataset.size;storeValue("apex-pet-display",display);refreshSizes();invalidateFrame()
   };
   refreshSizes();
   dialog.querySelector("#petClose").onclick=()=>dialog.close();
   dialog.querySelector("#petDraw").onclick=draw;
   for(const b of dialog.querySelectorAll("[data-id]:enabled"))b.onclick=()=>{
     if(busy)return;const id=Number(b.dataset.id);
     selected=selected===id?-1:id;save();show()
   }
   if(hatched)dialog.querySelector(".petHero").classList.add("petReveal")
 }
 function draw(){
   if(!coins||busy||owned.length===pets.length)return;
   const pool=pets.filter(p=>!owned.includes(p.id)),p=pool[Math.floor(Math.random()*pool.length)];
   busy=true;coins--;owned.push(p.id);selected=p.id;save();
   const section=dialog.querySelector(".petShowcase");
   section.innerHTML='<div class="petHero petShake">'+icon(p,true)+'</div><b>蛋壳裂开了…</b>';
   dialog.querySelector("#petDraw").disabled=true;
   dialog.querySelector("strong").textContent="◈　"+coins+" 枚逃杀币";
   dialog.scrollTop=0;
   setTimeout(()=>{busy=false;if(dialog.open)show(p)},matchMedia("(prefers-reduced-motion: reduce)").matches?50:950)
 }
 function open(){show();dialog.showModal();dialog.scrollTop=0}
 entry.onclick=open;
 // Local longitudinal position, deck height and rake in the same frame as the car meshes.
 const mounts=[
  [2.015,1.224,0],[1.89,.948,.07],[2.07,1.012,0],[1.89,1.015,.23],[1.92,1.076,.06],
  [2.04,1.208,0],[1.96,1.25,0],[1.82,.851,.02],[1.91,.969,-.05],[1.83,.977,.32],
  [1.83,.965,.075],[1.76,.956,.12],[1.98,1.192,0],[1.67,.781,.36],[1.85,.91,.2],
  [1.78,.968,-.06],[2.06,1.051,0],[1.79,.874,.13],[1.94,1.092,.14],[1.82,.839,.19]
 ];
 const roadMounts=[10,11,12,13,14,15,null,17].map(id=>id===null?[2.035,1.066,.12]:mounts[id]);
 roadMounts.push([2.155,1.351,-.1]);
 function attach(T,scene){
   const mount=new T.Group();scene.add(mount);
   const sphere=new T.SphereGeometry(1,16,11),cone=new T.ConeGeometry(1,2,16);
   const material=new T.MeshPhongMaterial({vertexColors:true,shininess:13,specular:0x171822});
   let last=-1,head,tail,body,eyes;
   // Bake the static features into four independently animated, vertex-coloured meshes.
   function build(p){
     for(const mesh of [body,head,eyes,tail])if(mesh)mesh.geometry.dispose();
     mount.clear();
     const f=p.family,fur=p.c,trim=p.a,cream="#fff3dd",ink="#171327";
     const dark=new T.Color(fur).multiplyScalar(.39);
     const fluff=new T.Color(fur).lerp(new T.Color(cream),.48);
     function group(){return {pos:[],norm:[],rgb:[],idx:[]}}
     const face=group(),paws=group(),gaze=group(),plume=group();
     function part(dst,color,x,y,z,w,h,d,rz=0,rx=0,shape=sphere){
       const g=shape.clone().scale(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z);
       const offset=dst.pos.length/3,c=new T.Color(color);
       dst.pos.push(...g.attributes.position.array);dst.norm.push(...g.attributes.normal.array);
       for(let j=0;j<g.attributes.position.count;j++){
         const shade=.84+.16*g.attributes.normal.getY(j);
         dst.rgb.push(c.r*shade,c.g*shade,c.b*shade)
       }
       for(const j of g.index.array)dst.idx.push(j+offset);
       g.dispose()
     }
     function mesh(parent,src,x,y,z){
       const g=new T.BufferGeometry();
       for(const [attr,values] of [["position",src.pos],["normal",src.norm],["color",src.rgb]])
         g.setAttribute(attr,new T.Float32BufferAttribute(values,3));
       g.setIndex(src.idx);
       const node=new T.Mesh(g,material);node.position.set(x,y,z);node.castShadow=true;
       parent.add(node);return node
     }
     part(paws,fur,0,.089,-.044,.167,.098,.207);
     part(paws,fluff,0,.079,.037,.161,.074,.12);
     part(face,fur,0,0,0,.177,.134,.143);
     for(const i of [-1,1]){
       part(paws,fur,i*.123,.051,-.095,.063,.053,.1);
       part(paws,cream,i*.103,.033,.16,.067,.035,.081);
       for(let j=-1;j<=1;j++)part(paws,fluff,i*.104+j*.026,.033,.225,.015,.021,.02);
       part(face,cream,i*.036,-.042,.121,.063,.041,.026);
       part(gaze,ink,i*.077,0,.13,.028,.032,.015);
       part(gaze,trim,i*.077,-.007,.138,.021,.022,.009);
       part(gaze,ink,i*.077,.001,.144,.015,.022,.007);
       part(gaze,"#ffffff",i*.077-.007,.013,.151,.008,.009,.004);
       part(face,"#ff938b",i*.119,-.023,.105,.024,.011,.011);
       part(face,dark,i*.081,.053,.118,.026,.005,.006,-i*.15);
       if(f===3){
         // Drooping ears point backwards along the rear deck.
         part(face,fur,i*.132,.114,-.069,.056,.153,.046,-i*.92,-.89);
         part(face,trim,i*.143,.126,-.049,.034,.121,.036,-i*.92,-.89)
       }else if(f===1){
         part(face,trim,i*.168,.056,-.013,.057,.108,.036,-i*.94);
         part(face,cream,i*.179,.022,-.02,.057,.041,.024);
         part(face,fluff,i*.216,.103,.012,.022,.049,.012,-i*.94);
         part(paws,trim,i*.136,.139,-.134,.067,.03,.112,-i*.3)
       }else if(f===4){
         part(face,trim,i*.096,.124,-.025,.044,.083,.044,-i*.3,-.48,cone);
         part(face,cream,i*.107,.155,-.04,.029,.05,.03,-i*.3,-.48,cone);
         for(let j=0;j<3;j++)part(paws,j===0?trim:dark,i*(.161+j*.023),.14-j*.022,-.107,.03,.077,.066,-i*.69,-.7,cone)
       }else{
         const h=f===2?.103:.078;
         part(face,f===2?dark:fur,i*.116,.098,-.01,.077,h,.066,-i*.36,-.18,cone);
         part(face,f===2?cream:"#ffa9a3",i*.121,.105,.026,.044,h*.64,.031,-i*.36,-.18,cone);
         for(let j=0;j<2;j++)part(face,f===2?cream:dark,i*.141,-.025-j*.02,.074,.039,.006,.01,i*(.16-j*.36))
       }
     }
     part(face,ink,0,-.027,.152,.019,.013,.01);
     part(face,"#ffbcc0",-.004,-.022,.16,.008,.004,.003);
     if(p.id%4===0)for(const i of [-1,0,1])part(face,trim,i*.04,.093,.098-Math.abs(i)*.007,.011,.03,.009,i*.28,-.65);
     if(p.id%4===1)for(const i of [-1,1])part(face,trim,i*.018,.083,.11,.016,.028,.009,-i*.51,-.45);
     if(p.id%4===2){
       part(face,trim,0,.085,.112,.023,.023,.01);
       for(const i of [-1,1])part(face,cream,i*.042,.082,.105,.009,.009,.006)
     }
     if(p.id%4===3)for(const i of [-1,1])part(face,trim,0,.085,.11,.012,.034,.01,i*.78,-.55);
     if(f===3)part(plume,cream,.055,.018,0,.059,.058,.06);
     else{
       const path=new T.CatmullRomCurve3([[0,0,0],[.076,.015,-.018],[.121,.061,.009],[.117,.074,.111],[.069,.075,.174]].map(a=>new T.Vector3(...a)));
       const tube=new T.TubeGeometry(path,20,1,10,false);
       const pos=tube.attributes.position,norm=tube.attributes.normal;
       for(let i=0;i<pos.count;i++){
         const t=Math.floor(i/11)/20,thick=(f===2?.057:.032)*(.74+.45*Math.sin(t*Math.PI))*(1-.96*t**8);
         const v=path.getPointAt(t).addScaledVector(new T.Vector3().fromBufferAttribute(norm,i),thick);
         plume.pos.push(...v.toArray());
         const c=new T.Color(t>.72?trim:f===0&&t>.35&&t<.5?dark:fur);
         plume.rgb.push(c.r,c.g,c.b)
       }
       plume.norm.push(...norm.array);plume.idx.push(...tube.index.array);tube.dispose()
     }
     body=mesh(mount,paws,0,0,0);head=mesh(mount,face,0,.141,.105);
     eyes=mesh(head,gaze,0,.002,0);tail=mesh(mount,plume,.108,.068,-.141)
   }
   return (car,mesh,t,still,rig=null,visible=true)=>{
     const preview=!!car.preview;
     mount.visible=visible&&selected>=0&&(preview||display!=="off");
     if(!mount.visible)return;
     if(selected!==last){build(pets[selected]);last=selected}
     const [z,y,angle]=(rig?roadMounts:mounts)[car.model]??royaleModels[car.model].mount;
     const scale=preview?.93:display==="mini"?.51:.74;
     mount.scale.setScalar(scale);
     mount.position.set(.32,y-.005,z);
     mount.quaternion.copy(mesh.quaternion);
     if(rig){
       const pivot=rig.bodyPivot;
       mount.position.y-=rig.bodyOrigin;
       mount.position.applyQuaternion(pivot.quaternion).add(pivot.position);
       mount.quaternion.multiply(pivot.quaternion)
     }
     mount.position.applyQuaternion(mesh.quaternion).add(mesh.position);
     mount.rotateX(angle);
     if(still)t=0;
     body.scale.y=1+.035*Math.sin(t*3);
     head.position.y=.147+.004*Math.sin(t*3-.4);
     head.rotation.z=.041*Math.sin(t*1.4)-(still?0:car.steer*.04);
     head.rotation.y=-.13+.06*Math.sin(t*.96);
     head.rotation.x=-.17-angle*.62+.023*Math.sin(t*1.8);
     tail.rotation.x=.17*Math.sin(t*3.4);
     eyes.scale.y=1-.93*Math.max(0,1-Math.abs(t%4.25-4.1)/.108)
   }
 }
 return {attach,award,open,get hatched(){return owned.length},get coins(){return coins},get temporary(){return temporary}}
})();
