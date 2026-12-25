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
    '<div class="petHint">点选已拥有的伙伴出战，再点一次收起</div><div class="petGrid">'+pets.map(p=>{
      const has=owned.includes(p.id);
      return '<button data-id="'+p.id+'" aria-pressed="'+(selected===p.id)+'" '+(has?'':'disabled')+'>'+icon(p,!has)+'<span>'+p.name+'</span></button>'
    }).join("")+'</div>'+(temporary?'<p>浏览器未能保存，当前进度仅本次有效。</p>':'');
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
 function attach(T,scene){
   const mount=new T.Group();scene.add(mount);
   const sphere=new T.SphereGeometry(1,14,10),cone=new T.ConeGeometry(1,2,12);
   const finish=new Map();
   let last=-1,head,tail,body,eyes;
   function build(p){
     mount.clear();const f=p.family,fur=p.c,trim=p.a,cream="#fff3dd",ink="#151428";
     function part(parent,color,x,y,z,w,h,d,shape=sphere){
       if(!finish.has(color))finish.set(color,new T.MeshPhongMaterial({color,shininess:color===ink?85:14,specular:color===ink?0x999999:0x222222}));
       const node=new T.Mesh(shape,finish.get(color));
       node.position.set(x,y,z);node.scale.set(w,h,d);node.castShadow=true;parent.add(node);return node
     }
     body=part(mount,fur,0,.097,-.05,.183,.123,.214);
     head=new T.Group();mount.add(head);head.position.set(0,.165,.102);
     part(head,fur,0,0,0,.179,.147,.145);
     eyes=[];
     for(const i of [-1,1]){
       part(mount,cream,i*.11,.041,.153,.068,.047,.089);
       part(head,cream,i*.035,-.041,.124,.06,.046,.025);
       const eye=part(head,ink,i*.074,.009,.132,.026,.034,.015);eyes.push(eye);
       part(eye,"#ffffff",-.26,.34,.84,.29,.26,.19);
       part(head,"#ff9b91",i*.119,-.029,.106,.024,.012,.012);
       if(f===3){
         part(head,fur,i*.083,.19,-.04,.052,.146,.044).rotation.z=-i*.21;
         part(head,trim,i*.086,.193,-.007,.029,.111,.017).rotation.z=-i*.21
       }else if(f===1){
         part(head,trim,i*.172,.063,-.014,.064,.128,.032).rotation.z=-i*.84;
         part(head,cream,i*.182,.025,-.021,.065,.059,.02)
       }else if(f===4){
         part(head,trim,i*.096,.156,-.021,.046,.087,.045,cone).rotation.z=-i*.31;
         part(mount,trim,i*.169,.149,-.11,.07,.1,.04).rotation.z=-i*.65
       }else{
         const h=f===2?.121:.088;
         part(head,fur,i*.119,.114,-.014,.076,h,.066,cone).rotation.z=-i*.28;
         part(head,trim,i*.12,.124,.021,.046,h*.71,.034,cone).rotation.z=-i*.28
       }
     }
     part(head,ink,0,-.028,.154,.018,.012,.009);
     const pattern=p.id%4;
     if(pattern===0)for(const i of [-1,0,1])part(head,trim,i*.041,.101,.098-Math.abs(i)*.006,.012,.033,.01).rotation.z=i*.22;
     if(pattern===1)for(const i of [-1,1])part(head,trim,i*.021,.09,.111,.016,.031,.01).rotation.z=-i*.48;
     if(pattern===2){
       part(head,trim,0,.093,.111,.024,.024,.009);
       for(const i of [-1,1])part(head,cream,i*.041,.09,.109,.009,.009,.006)
     }
     if(pattern===3)part(head,trim,0,.091,.112,.022,.029,.009).rotation.z=.6;
     tail=new T.Group();mount.add(tail);tail.position.set(.109,.087,-.157);
     if(f===3)part(tail,cream,.084,.031,-.043,.074,.067,.064);
     else for(let i=0;i<8;i++){
       const a=i*.32,r=(f===2?.067:.042)*(1-i*.028);
       part(tail,i>5?trim:fur,.138*Math.sin(a),.066*(1-Math.cos(a)),.089*(1-Math.cos(a)),r,r,r)
     }
   }
   return (car,mesh,t,still,rig=null,visible=true)=>{
     mount.visible=visible&&selected>=0;
     if(!mount.visible)return;
     if(selected!==last){build(pets[selected]);last=selected}
     const [z,y,angle]=(rig?roadMounts:mounts)[car.model];
     mount.position.set(0,y,z);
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
     body.scale.y=.123+.006*Math.sin(t*3);
     head.position.y=.165+.006*Math.sin(t*3-.4);
     head.rotation.z=.057*Math.sin(t*1.4)-car.steer*.056;
     tail.rotation.x=.37*Math.sin(t*3.4);
     for(const eye of eyes)eye.scale.y=t%4.25>4.1?.004:.034
   }
 }
 return {attach,award,open,get coins(){return coins},get temporary(){return temporary}}
})();
