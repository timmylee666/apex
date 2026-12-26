"use strict";
const roomsUI=(()=>{
 const dlg=$("#rooms"),status=$("#roomStatus"),code=$("#roomCode"),name=$("#roomName");
 const endpoint=["8765","8080"].includes(location.port)&&["localhost","127.0.0.1"].includes(location.hostname)?"http://127.0.0.1:8766/api/room":"/api/room";
 const controls=["w","s","a","d"," ","shift"];
 let misses=0,state=null,timer,epoch=0,original=null,received=0,rows="",busy=false;
 const me=()=>state.players.find(p=>p.id===state.id);
 let course=0;
 const cards=routes.map((r,i)=>{
   const points=r.path.line.filter((_,j)=>j%5===0);
   const xs=points.map(p=>p.x),ys=points.map(p=>-p.z);
   const left=Math.min(...xs),top=Math.min(...ys);
   const w=Math.max(...xs)-left,h=Math.max(...ys)-top;
   const unit=Math.max(w/106,h/48);
   const path=points.map((_,j)=>((xs[j]-left-w/2)/unit).toFixed(1)+","+((ys[j]-top-h/2)/unit).toFixed(1));
   const card=document.createElement("button");
   card.innerHTML='<svg viewBox="-60 -30 120 60" aria-hidden="true"><polygon points="'+path.join(" ")+'" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><circle cx="'+path[0].split(",")[0]+'" cy="'+path[0].split(",")[1]+'" r="4" fill="#ffb653" stroke="#132238"/></svg><b>'+r.name+'</b><span>'+(r.path.n/1000).toFixed(2)+' km</span>';
   card.onclick=()=>choose(i);
   $("#roomMaps").append(card);
   return card
 });
 function choose(i){
   course=i;
   cards.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
   $("#roomCourse").textContent="创建房间　/　"+routes[i].name+" · "+climates[weather.mode].name+" · "+fleet[selected].name
 }
 function open(){
   name.value=read("apex-room-name","")||"";
   choose(route);
   $("#roomForm").hidden=false;$("#lobby").hidden=true;
   status.textContent="建房前点选地图，天气沿用主菜单设置。相同车型将自动分配其他车辆。";
   dlg.showModal()
 }
 function roster(){
   const host=state.players[0].id===state.id;
   const result=state.over;
   $("#roomForm").hidden=true;$("#lobby").hidden=false;
   $("#roomID").textContent=result?"比赛成绩":"房间 "+state.code;
   const preview=$("#roomMapPreview");
   if(preview.dataset.route!==String(state.route)){
     preview.dataset.route=state.route;
     preview.innerHTML=cards[state.route].innerHTML
   }
   $("#roomTrack").textContent=climates[state.weather].name+"　·　"+state.players.length+" / 4";
   const list=[...state.players];
   if(result)list.sort((a,b)=>(a.rank||9)-(b.rank||9));
   const text=list.map((p,i)=>[result?p.rank?"P"+p.rank:"—":i===0?"房主":"车手",p.name+(p.id===state.id?"（你）":""),fleet[p.model].name,result?p.rank?format(p.time):p.left?"已退出":"未完赛":p.ready?"已准备":"等待中"]);
   if(rows!==JSON.stringify(text)){
     rows=JSON.stringify(text);
     $("#roomList").replaceChildren(...text.map(row=>{
       const line=document.createElement("div");
       row.forEach(item=>{const tag=document.createElement("span");tag.textContent=item;line.append(tag)});
       return line
     }))
   }
   $("#roomReady").hidden=result;$("#roomLaunch").hidden=!host||result;
   $("#roomReady").textContent=me().ready?"取消准备":"准备";
   $("#roomLaunch").disabled=state.players.length<2||state.players.some(p=>!p.ready);
   $("#roomInvite").hidden=result;
   $("#roomLink").value=state.url||location.origin+"/?room="+state.code;
   status.textContent=result?"本局已结束，退出后可重新建房。":state.players.length<2?"等待好友加入，至少需要 2 人。":host?"全员准备后即可发车。":"准备后等待房主发车。";
 }
 function begin(){
   original={selected,route,mode,tune,climate:weather.mode};
   dlg.close();inMenu=garage=false;mode="open";route=state.route;selectTrack(route);setClimate(state.weather);
   selected=me().model;tune={...fleet[selected]};Object.assign(config,tune);
   car=fresh();bots=[];session=newEvent(mode);session.online=true;
   best=0;playback=lapTape=null;nav.classList.remove("driving");
   $("#restart").hidden=true;$("#pauseTitle").textContent="联机比赛仍在进行";
   pause(false);sample(true)
 }
 function restore(){
   if(!original)return;
   ({selected,route,mode,tune}=original);selectTrack(route);setClimate(original.climate);Object.assign(config,tune);
   original=null;$("#restart").hidden=false;$("#pauseTitle").textContent="比赛已暂停";
   home()
 }
 function leave(){
   clearTimeout(timer);epoch++;busy=false;
   if(state)fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"leave",code:state.code,token:state.token}),keepalive:true}).catch(()=>{});
   misses=0;state=null;rows="";if(dlg.open)dlg.close();restore()
 }
 function sample(snap=false){
   const age=Math.min(.12,(performance.now()-received)/1000);
   session.elapsed=Math.max(0,state.elapsed+age);
   const rivals=[];
   for(const p of state.players){
     if(p.left||p.rank&&p.id!==state.id)continue;
     const local=p.id===state.id;
     const b=local?car:bots.find(x=>x.id===p.model)||fresh(),c=p.car;
     const prev=b.s,offset=b.x;
     Object.assign(b,c,{id:p.model,color:fleet[p.model].paint,spec:fleet[p.model]});
     const target=c.s+c.v*Math.cos(c.angle)*age;
     if(!snap&&!p.rank&&Math.abs(prev-target)<15){
       b.s=prev+(target-prev)*.42;b.x=offset+(c.x-offset)*.42
     }
     if(!local)rivals.push(b)
   }
   bots=rivals;
   const self=me();
   session.netRank=self.rank||1+state.players.filter(p=>p.rank||!p.left&&p.car.s>self.car.s).length;
   session.netCount=state.players.length;
   session.netText=misses?"正在重新连接…":state.elapsed<0?"发车倒计时　"+Math.ceil(-state.elapsed):self.rank?"第 "+self.rank+" 名完赛　·　等待其他车手":state.remaining!==null?"冲线剩余 "+state.remaining+" 秒":"";
   weather.elapsed=session.elapsed%160;advanceClimate(0)
 }
 function update(){
   if(!original||!state)return;
   sample();updateInstruments(car,selected,keys)
 }
 async function request(op){
   if(busy&&(op==="sync"||!state))return;
   clearTimeout(timer);
   const seq=++epoch;
   busy=true;
   const input=paused?0:controls.reduce((v,k,i)=>v|(keys[k]?1<<i:0),0);
   const data=state?{op,code:state.code,token:state.token,ready:!me().ready,input}:
     {op,code:code.value.trim(),name:name.value,model:selected,route:course,weather:weather.mode};
   if(!state)storeValue("apex-room-name",name.value);
   const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),4000);
   try{
     const response=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:abort.signal});
     const next=await response.json();
     if(epoch!==seq)return;
     if(!response.ok){
       if(op==="sync")throw Error(next.error);
       status.textContent=next.error;return
     }
     misses=0;state=next;received=performance.now();
     if(state.over){
       restore();roster();if(!dlg.open)dlg.showModal()
     }else if(state.running){
       if(!original)begin()
     }else roster()
   }catch(err){
     if(seq!==epoch)return;
     if(state&&op==="sync"&&++misses<3){
       status.textContent="正在重新连接…";session.netText="正在重新连接…";return
     }
     leave();open();status.textContent="无法连接房间，请确认已连接同一局域网，房间服务已启动。"
   }finally{
     clearTimeout(timeout);
     if(seq===epoch){
       busy=false;
       if(state&&!state.over)timer=setTimeout(()=>request("sync"),misses?350:state.running?45:550)
     }
   }
 }
 $("#roomEntry").onclick=open;
 $("#roomExit").onclick=leave;
 dlg.oncancel=e=>{e.preventDefault();leave()};
 $("#roomCreate").onclick=()=>request("create");
 $("#roomJoin").onclick=()=>{if(/^\d{6}$/.test(code.value.trim()))request("join");else status.textContent="请输入 6 位房间码"};
 $("#roomReady").onclick=()=>request("ready");
 $("#roomLaunch").onclick=()=>request("start");
 $("#roomCopy").onclick=async()=>{
   const field=$("#roomLink");field.focus();field.select();
   let copied=true;
   try{await navigator.clipboard.writeText(field.value)}catch{copied=document.execCommand("copy")}
   $("#roomCopy").textContent=copied?"已复制":"请手动复制";
   setTimeout(()=>$("#roomCopy").textContent="复制邀请",1600)
 };
 window.addEventListener("pagehide",()=>{if(state)leave()});
 const invite=new URLSearchParams(location.search).get("room");
 if(/^\d{6}$/.test(invite)){code.value=invite;open()}
 return {update,leave,get racing(){return !!original}}
})();