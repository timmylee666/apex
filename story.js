"use strict";
let film=null;
// Each cut has its own duration, camera, scene, dialogue and sound cue.
// Distances are metres along the chapter's circuit, not simulation time.
const reels=[
  [
    [4.6,"detail","letter","三年后","清空车库的最后一天，我捡到一封信。","paper"],
    [4.2,"orbital","parked","你","姐，纽约又寄来邀请函了。","start"],
    [4.4,"follow","pines","林遥","钥匙在遮阳板后面。试试还能不能点着。","ignition"],
    [4.8,"pass","forest","你","仪表上还留着你最后一次的圈速。"],
    [4.6,"sweep","grid","林遥","先跑完这一圈。别盯着我的数字。","radio"]
  ],[
    [3.8,"ridge","ravine","赤岩峡谷","周岑把一张旧存储卡放在了引擎盖上。","low"],
    [4.6,"dash","archive","行车记录仪　/　音轨 02","画面坏了。声音还在。","static"],
    [4.4,"tape","archive","周岑","听，三下。有人在敲我的车窗。","knock"],
    [4.4,"rear","shadow","你","她说，那天是变速箱出了故障。","radio"],
    [4.5,"parallel","shadow2","周岑","可她是自己踩下刹车的。"],
    [3.8,"roadside","exit","周岑","追上我。下一段录音，在终点听。","start"]
  ],[
    [4.4,"vertical","snow","冰湖冬训场","林遥用手指在雪地里画了两条线。","wind"],
    [4.6,"low","slide","林遥","一条是周岑的车辙。另一条，是我的。"],
    [4.2,"vertical","slide2","林遥","我把车尾甩出去，让后面的人看见刹车灯。","skid"],
    [4.5,"tail","stop","你","你横在赛道上，就为了挡在他前面？","brake"],
    [5.2,"circle","stop","林遥","雪会把车辙盖住。人不会忘。","soft"]
  ],[
    [4.2,"sweep","bund","上海　/　雨夜","三年前，车队的电台断了十七秒。","static"],
    [3.9,"rear","ramp","你","指挥台，七号车准备上桥。","radio"],
    [3.4,"side","launch","林遥","回正。油门到底。","ignition"],
    [4.8,"flight","air","备用频道　/　07","……","hush"],
    [3.9,"landing","land","你","七号车落地。听得到吗？","land"],
    [4.8,"front","escape","林遥","听见了。这次我一直都在。","answer"]
  ],[
    [4.4,"detail","ticket","北京　/　资格赛","两张机票，单程。登机人一栏还空着。","paper"],
    [4.2,"pair","line","周岑","要是输了，你打算拿那两张票怎么办？","radio"],
    [3.6,"starter","lights","你","你先追上我再问。","lights"],
    [4.2,"chase","race","长安街　/　试跑","绿灯亮起，两台引擎同时咆哮。","go"],
    [3.8,"parallel","race2","周岑","不错。下次见面，换条更长的路。"],
    [4.5,"finish","race3","林遥","试跑结束。现在，拿下正赛资格。","answer"]
  ],[
    [4.8,"city","square","曼哈顿　/　决赛日","时代广场的大屏幕，突然切到三年前的录像。","low"],
    [4.4,"dash","memory","档案 07　/　三年前","前方有车失控。所有车手，减速！","static"],
    [4.8,"witness","wreck","周岑","我被卡在车里。她停在了我和车流之间。","brake"],
    [4.6,"rescue","rescue","林遥　/　旧录音","听得到就敲三下。我不走。","knock"],
    [4.4,"harbor","river","曼哈顿　/　现在","周岑把那段录像，送给了看台上的每个人。","answer"],
    [4.8,"grid","grid","林遥","七号车，今天我们一起过线。","start"]
  ],[
    [4,"finish","victory","纽约　/　终点","冲过终点，耳机忽然安静下来。","soft"],
    [5,"rear","coast","","","hush"],
    [6,"harbor","sunset","",""],
    [6,"orbitEnd","still","",""],
    [4.8,"detail","still","林遥","抱歉，刚刚去抱了周岑。欢迎回来，七号车。","answer"],
    [5.6,"rise","friends","第二天　/　车库门口","招收新车手。第一课，学会什么时候停下。","final"]
  ]
];
reels.push([
  [3.6,"key","handover","林遥","你还记得那封信吗？信封里还有一样东西。","paper"],
  [3.6,"lamps","lamps","你","这把钥匙……是给我的？","radio"],
  [4.6,"reveal","reveal","林遥","七号车归队。你的新车，也该上路了。","final"],
  [3.8,"tailLight","wake","周岑","别急着走，先让我听听这十六个缸。","ignition"],
  [4.6,"pull","pull","你","指挥台，七号车请求出发。","answer"],
  [4.5,"drive","drive","林遥","收到。前面一路畅通。","go"]
]);
function startFilm(index,title,ending=false){
  if(!world||matchMedia("(prefers-reduced-motion: reduce)").matches){if(index===6)campaign.deliver();else if(ending)home();return}
  const reel=reels[index],rival=grid(selected,0)[0];
  film={index,ending,t:0,shot:-1,vehicle:fresh(),title,view:viewMode,rival,cast:[],
    reel,duration:reel.reduce((sum,c)=>sum+c[0],0)};
  viewMode=0;$("#film").hidden=false;
  $("#filmPlace").textContent=index===7?"主线通关奖励　 /　 W16":(ending?"尾声":"第 0"+(index+1)+" 章")+"　 /　"+routes[route].name;
  $("#filmTitle").textContent=title;
  $("#filmSkip").textContent=touch?"跳过　›":"跳过　SPACE ›";
  pause(false);updateFilm(0);
}
function endFilm(){
  if(!film)return;
  const {ending,view,index}=film;
  film=null;viewMode=view;$("#film").hidden=true;
  $("#film").removeAttribute("data-look");
  if(index===6)campaign.deliver();else if(ending)home();else pause(false);
}
function updateFilm(dt){
  if(!film||document.hidden)return;
  const f=film;
  f.t+=dt;
  if(f.t>=f.duration){endFilm();return}
  let local=f.t,shot=0;
  while(shot<f.reel.length-1&&local>=f.reel[shot][0])local-=f.reel[shot++][0];
  const [duration,camera,scene,speaker,line,cue]=f.reel[shot];
  const u=clamp(local/duration,0,1);
  f.u=u;f.camera=camera;f.scene=scene;
  if(shot!==f.shot){
    f.shot=shot;
    const archive=["archive","memory","wreck","rescue"].includes(scene);
    $("#film").dataset.look=archive?"archive":scene;
    $("#filmCard").hidden=shot!==(f.index===7?2:f.index===0||f.index===4?1:0);
    $("#filmSpeaker").textContent=speaker;
    $("#filmLine").textContent=line;
    $("#filmProp").hidden=scene!=="letter"&&scene!=="ticket"&&scene!=="handover";
    $("#filmProp").className=scene;
    $("#filmProp").innerHTML=scene==="handover"?"<i>07</i><span>CHIRON</span>":scene==="letter"?"<em>NYC　/　INVITATIONAL</em><strong>07</strong><b>林遥　收</b><small>MANHATTAN　·　RETURN ENTRY</small>":scene==="ticket"?"<em>BOARDING PASS　 /　 02</em><strong>PEK → JFK</strong><b>北京　　纽约</b><small>GATE 07　　　　SEAT 07A · 07B</small>":"";
    $("#filmReadout").hidden=!(archive||scene==="lights"||camera==="flight"||f.index===6&&shot>0&&shot<4);
    $("#filmWave").hidden=camera!=="tape";
    $("#filmMission").textContent=f.index===7?"已收入车库　 /　 Bugatti Chiron":f.ending?"APEX　 /　 07　　完":$("#storyGoal").textContent.split("\n")[1];
    $("#filmMission").hidden=shot!==f.reel.length-1;
    if(cue)sound?.filmCue?.(cue,f.ending);
  }
  if(!$("#filmReadout").hidden){
    const clock=f.ending?f.t-4:f.index===1?f.t-3.8:f.t-4.8;
    const code=String(Math.floor(clock)).padStart(2,"0")+"."+String(Math.floor(clock*100)%100).padStart(2,"0");
    const lights=Math.min(3,1+Math.floor(local/1.2));
    if(scene==="lights"&&lights>1&&f.lights!==lights)sound?.filmCue?.("lights",false);
    f.lights=lights;
    $("#filmReadout").textContent=scene==="lights"?"● ".repeat(lights):camera==="flight"?"慢镜头　× 0.2":(f.ending?"频道 07　/　":"● REC　 CAM 07　 ")+code;
  }
  if(camera==="tape")$("#filmWave").style.setProperty("--play",u*100+"%");
  if(scene==="handover")$("#filmProp").style.transform="translate(-50%,-50%) perspective(700px) rotateY("+(-36+u*48)+"deg) rotate("+(-22+u*17)+"deg) scale("+(.78+.25*u)+")";
  if(scene==="ticket"||scene==="letter")$("#filmProp").style.transform="translate(-50%,-50%) rotate("+(-6+u*5)+"deg) scale("+(.88+.15*u)+")";
  const continuous=["air","land","launch","race","race2","race3","slide2"].includes(scene);
  $("#filmFade").style.opacity=Math.max(0,continuous?0:1-local*4,shot===f.reel.length-1?1-(duration-local)*2:0);
  $("#filmProgress").style.transform="scaleX("+f.t/f.duration+")";
  filmAction(f,local);
}
function filmAction(f,t){
  const b=f.vehicle,r=f.rival,u=f.u,ease=u*u*(3-2*u);
  f.cast=[];
  function pose(c,s,v,x=0,slip=0,brake=false){
    c.s=s;c.v=v;c.x=x;c.slip=slip;c.angle=0;c.flight=null;c.time=f.t;
    c.motion.travel.fill(s);c.motion.braking=brake;
    c.motion.steering=clamp(Math.atan(track.at(s).curve*config.wheelbase)-slip*.6,-.5,.5);
    c.motion.roll=clamp(-track.at(s).curve*2+slip*.04,-.05,.05);
    c.motion.pitch=brake?-.023:0;
  }
  function pair(s,v,x,angle=0){pose(r,s,v,x,angle);f.cast=[r]}
  switch(f.scene){
    case "handover":case "lamps":case "reveal":case "wake":
      pose(b,143,0,0,0,f.scene==="wake");break;
    case "pull":pose(b,143+3.5*t*t,7*t);break;
    case "drive":pose(b,217.06+32.2*t,32.2);break;
    case "letter":case "parked":pose(b,4,0);break;
    case "pines":pose(b,4+t*t*3,6*t);break;
    case "forest":pose(b,62+25*t,25);break;
    case "ravine":pose(b,88+28*t,28);break;
    case "archive":pose(b,295,0,-2,0,true);break;
    case "shadow":case "shadow2":case "exit":{
      const s=568+(f.t-12.8)*23;pose(b,s,23,-2);pair(s+6-1.2*(f.t-12.8),21.8,2);break;
    }
    case "snow":pose(b,18+19*t,19);break;
    case "slide":case "slide2":{
      const a=f.t-4.4;pose(b,101.6+17*a,17,2.7*Math.sin(a*.8),.54*Math.sin(a*.81+.4));break;
    }
    case "stop":pose(b,299,0,-.4,1.13,true);break;
    case "bund":pose(b,135+28*t,28);break;
    case "ramp":pose(b,2243+30*t,30);break;
    case "launch":pose(b,2360+96*u,28.24);break;
    case "air":{
      const time=1.08*u;pose(b,bridge.lip+30*time,30);
      b.flight={height:3.2+6*time-6*time*time,pitch:Math.atan2(6-12*time,30)};break;
    }
    case "land":{
      const time=1.08+t;pose(b,bridge.lip+30*time,30);
      const height=3.2+6*time-6*time*time;
      if(height>deckHeight(b.s))b.flight={height,pitch:Math.atan2(6-12*time,30)};
      else b.motion.pitch=-.05*Math.exp(-t*4)*Math.sin(t*20);
      break;
    }
    case "escape":pose(b,2605+28*t,28);break;
    case "line":case "lights":case "ticket":pose(b,dragStart,0,-3.25);pair(dragStart,0,3.25);break;
    case "race":case "race2":case "race3":{
      const a=f.t-12.2;
      const run=k=>k*(a<7?a*a:49+14*(a-7));
      const v=Math.min(a,7)*7;
      pose(b,dragStart+run(3.5),v,-3.25);pair(dragStart+run(3.43),v*.98,3.25);break;
    }
    case "square":pose(b,4+22*t,22);break;
    case "memory":pose(b,1660+23*t,23);pair(b.s+18,18,2,.55);break;
    case "wreck":case "rescue":{
      const a=f.scene==="wreck"?ease:1;
      pose(b,1761+26*(2*a-a*a),12*(1-a),1.4*a,1.19*a,true);pair(1794,0,3,-.68);break;
    }
    case "river":pose(b,1820+18*t,18);break;
    case "victory":pose(b,track.n-56+26*t,26);break;
    case "coast":pose(b,48+26*t-2.3*t*t,26-4.6*t,0,0,true);break;
    case "sunset":pose(b,1830+14*t,14);break;
    case "still":case "friends":pose(b,87,0,-2);pair(87,0,2);break;
    default:pose(b,car.s,0,car.x);f.cast=bots;
  }
}

function filmCamera(camera,p,b){
  const {u,camera:shot,index}=film,w=Math.min(2.2,Math.max(1,1/camera.aspect));
  const {sin,cos}=track.at(b.s);
  // Rig coordinates relative to the road tangent. Keep both lanes in frame on narrow screens.
  function rig(back,side,y,lead=0,aim=.63,fov=46,shift=0){
    camera.fov=fov;
    camera.position.set(p.x-sin*back+cos*side,p.y+y,p.z+cos*back+sin*side);
    camera.lookAt(p.x+sin*lead+cos*shift,p.y+aim,p.z-cos*lead+sin*shift);
  }
  function trackside(s,x,y){
    const a=track.at(s);
    camera.position.set(a.x+x*a.cos,y,-a.z+x*a.sin);
    camera.fov=clamp(430*w/camera.position.distanceTo(p),16,79);
    camera.lookAt(p.x,p.y+.62,p.z);
  }
  switch(shot){
    case "key":rig(-3.4,-.5+u,.65,-2,.46,28);break;
    case "lamps":rig((-3-2*u)*w,.8-.8*u,.68,-1.35,.6,40);break;
    case "reveal":rig((-5.6+3.7*u)*w,(2.5+4*u)*w,1+1.1*u,0,.57,42);break;
    case "tailLight":rig(3.9*w,-1.3+2.6*u,.67,-1.9,.57,34);break;
    case "pull":rig((6+2*u)*w,-2.6+2*u,.65+u,1,.5,51);break;
    case "drive":rig((-6-6*u)*w,2-4*u,1+5*u,0,.6,48);break;
    case "detail":rig(-3.7,-1.6+2*u,1.2,-1,.62,37);break;
    case "orbital":rig((-6+3*u)*w,1+4*u,1.8-u);break;
    case "follow":rig((6+3*u)*w,2-2*u,1+2*u,u*5,.6,54);break;
    case "pass":trackside(122,6,.8);break;
    case "sweep":rig((14-6*u)*w,5-8*u,10-7*u,4);break;
    case "ridge":rig(-12*w,6-4*u,15-9*u,-1,.7,53);break;
    case "dash":rig(-1.45,0,1.46,15,.9,72);break;
    case "tape":rig(4*w,-2+u,.83,-1,.6,36);break;
    case "rear":rig(6*w,-1.8+2*u,1.5+u,3,.6,56);break;
    case "parallel":rig(6-12*u,6-b.x,2+u+9*(w-1),0,.7,60,-b.x);break;
    case "roadside":trackside(806,-6,1.75);break;
    case "vertical":rig(1,0,(index===2&&film.shot===0?26-16*u:11+8*u)*w,0,0,43);break;
    case "low":rig(-6*w,3-6*u,.46,0,.45,52);break;
    case "tail":rig(1+2*u,-4*w,.9,-.5,.65,35);break;
    case "circle":case "orbitEnd":{
      const a=(shot==="circle"?1:-1)*u*2.65;
      rig(6*w*Math.cos(a),6*w*Math.sin(a),1+3*u);break;
    }
    case "side":rig((5-3*u)*w,-4,1.8,1,.64,59);break;
    case "flight":rig((2-6*u)*w,5*w,1.2-2*u,0,.6,52);break;
    case "landing":rig(7*w,1,.65+2*u,2,.6,55);break;
    case "front":rig((-5-5*u)*w,-2,1+4*u);break;
    case "pair":rig((-13+4*u)*w,3.25,4-3*u,0,.6,53,3.25);break;
    case "starter":rig(9*w,3.25,.5+u,0,.5,59,3.25);break;
    case "chase":rig((11-3*u)*w,3.25,7-5*u,2,.6,61,3.25);break;
    case "finish":trackside(index===4?dragStart+402.336:0,-7,2.3);break;
    case "city":rig(10*w,2,19-16*u,6,1,66);break;
    case "witness":rig(7*w,3,3+5*u,5,.8,56);break;
    case "rescue":rig(-3.5,5.5,8*w-2*u,3.5,.7,57,.8);break;
    case "harbor":rig(17*w,-6+9*u,9+7*u,5,1,49);break;
    case "grid":rig((-18+10*u)*w,-3+6*u,6-5*u,-2,.7,55);break;
    case "rise":rig((7+10*u)*w,2,2+24*u,0,.7,47,2);break;
  }
}

function createCampaign(){
  const chapters=[
    {title:"卷帘门下的信",route:0,mode:"trial",weather:0,
      intro:"车队解散第三年，你回去清空车库。卷帘门下塞着一封纽约邀请函，收件人是姐姐林遥，上一届七号车的车手。她把车钥匙推到你手边。",
      quote:"林遥　“我坐指挥台。先让我听听，你还记不记得在哪儿松油门。”",
      goal:"跑完松岭一圈，靠右避开倒树。",radio:"林遥　前面倒树，走右边",
      pass:()=>car.hazardLap===1&&!car.hazardHit,
      win:"林遥翻过邀请函。背面有一行铅笔字，落款是当年撞毁赛车的对手周岑。\n“七号车停下来的那十七秒，我还记得。”",
      hint:"起跑后保持在右侧车道，等出现「成功避让」再回到中间。"},
    {title:"十七秒",route:1,mode:"trial",weather:0,
      intro:"周岑约你在峡谷碰面。他的行车记录仪只拍到一片尘土，声音却很清楚。轮胎擦过碎石，有人解开安全带，又有人在敲车窗。",
      quote:"周岑　“你姐说你认得她的路线。那就跟着她留下的分段计时跑。”",
      goal:"105 秒内跑完一圈。落石区靠左通过。",radio:"周岑　左边留了条路",
      pass:()=>session.elapsed<=105&&!car.hazardHit&&car.hazardLap===1,
      win:"录音最后，林遥在喊周岑的名字。她明明说过，自己那天是因为变速箱坏了才退赛。",
      hint:"避开右侧落石，出弯回正后再用氮气。两项条件都要达成。"},
    {title:"雪地里的车辙",route:3,mode:"drift",weather:3,
      intro:"冬训场上，林遥把雪里的两道轮印画在纸上。她让你试着在失去抓地力时把车尾甩向外侧，再把车头送回出口。三年前，她也是这样把七号车横在了赛道上。",
      quote:"林遥　“他卡在车里。后面的车看不见他，但看得见我的尾灯。”",
      goal:"90 秒内累计获得 500 漂移分。",radio:"林遥　短点漂移，及时回正",
      pass:()=>car.score>=500,
      win:"林遥把那张纸折起来。原来她停在周岑身前，替他挡住了后车。你第一次问她，还想不想回纽约。",
      hint:"先加速，入弯时同时转向并短按漂移。出界或碰撞时不会得分。"},
    {title:"空白的声道",route:2,mode:"trial",weather:2,
      intro:"上海雨夜，车队的老工程师送来一支备用电台。录音里只剩林遥的呼叫，指挥台始终沉默。你们把电台接回赛车，约好在断桥两端试一次通话。",
      quote:"林遥　“到桥头喊我一声。这回我一定回答。”",
      goal:"成功飞越断桥并完成一圈。允许重新助跑。",radio:"林遥　七号车，收到",
      pass:()=>car.bridgeResult===1,
      win:"落地的瞬间，耳机里传来姐姐的笑声。三年前她在无线电里等了十七秒，没人告诉她该怎么做。这次，你请她做领队。",
      hint:"在桥前回正车头，保持 90 km/h 以上。落桥后可以重新助跑。"},
    {title:"并排起跑",route:4,mode:"drag",weather:0,
      intro:"纽约组委会允许七号车重返发车区，条件是通过北京的资格测试。隔壁车道的周岑摘下头盔，冲你竖起大拇指。副驾驶座上放着两张去纽约的机票。",
      quote:"周岑　“别看我。看灯。”",
      goal:"长安街 402 米直线赛，先于对手冲线。",radio:"林遥　绿灯亮起，全油门",
      pass:()=>!session.dnf&&session.place===1,
      win:"计时屏亮起。林遥在报名表的车手栏写下你的名字，在领队栏签下自己的名字。",
      hint:"倒计时时按住油门，起步后按住氮气。也可以回车库升级发动机。"},
    {title:"七号车，过线",route:5,mode:"circuit",weather:0,
      intro:"曼哈顿，最后一站。发车前，周岑把当年的车载录像交给了赛事解说。大屏幕上，七号车的刹车灯在尘雾里亮了十七秒。看台上有人举起一块手写的「谢谢你，07」。",
      quote:"林遥　“最后一圈，过了码头别关电台。我想听你冲线。”",
      goal:"三圈跑进前三名，最后一圈靠左避开坠落的集装箱。",radio:"林遥　最后一圈，码头靠左",
      pass:()=>session.place<=3&&car.hazardLap===3&&!car.hazardHit,
      win:"你冲过终点，耳机里静了十七秒。然后是林遥带着笑意的声音。\n“刚才我去抱了周岑。欢迎回来，七号车。”\n\n第二天，车库的卷帘门又升了起来。门口贴了一张新告示。\n「招收新车手。第一课，学会什么时候停下。」",
      hint:"前三名即可。最后一圈在码头前提前并入左车道，沿绿色箭头通过。"}
  ];
  const book=$("#storyBook"),result=$("#storyResult"),next=$("#storyNext"),tabs=$("#storyTabs");
  const key="apex-story-07-v1";
  let cleared=clamp(Math.floor(Number(read(key,0))||0),0,chapters.length);
  let active=-1,selectedChapter=0,previous=null;
  const number=i=>String(i+1).padStart(2,"0");
  function badge(){
    const earned=cleared===chapters.length;
    const option=$("#modelSelect").options[rewardId];
    option.disabled=!earned;
    option.textContent="Bugatti Chiron"+(earned?"":"　·　主线通关解锁");
    $("#delivery").hidden=!earned;
    $("#delivery").textContent=read("apex-chiron-delivered",false)?"重温交车仪式　·　Bugatti Chiron":"领取通关奖励　·　Bugatti Chiron";
    $("#storyOpen strong").textContent=cleared===chapters.length?"已通关":cleared+" / "+chapters.length+"　›";
  }
  function show(i){
    if(i>cleared||!chapters[i])return;
    selectedChapter=i;
    const c=chapters[i];
    [...tabs.children].forEach((b,j)=>{
      b.disabled=j>cleared;b.dataset.done=j<cleared;
      b.setAttribute("aria-pressed",String(j===i));
      b.textContent=(j<cleared?"✓ ":"")+number(j);
    });
    $("#storyPlace").textContent="第 "+number(i)+" 章　/　"+routes[c.route].name;
    $("#storyTitle").textContent=c.title;
    $("#storyMap").replaceChildren($("#tracks").children[c.route].querySelector("svg").cloneNode(true));
    $("#storyIntro").textContent=c.intro;
    $("#storyQuote").textContent=c.quote;
    $("#storyInfo").textContent=[modes[c.mode].name,climates[c.weather].name,tune.name].join("　/　");
    $("#storyTarget").textContent=c.goal;
    $("#storyRace").textContent=(i<cleared?"重玩本章":"开始本章")+"　→";
    if(!book.open)book.showModal();
    book.scrollTop=0;
  }
  chapters.forEach((c,i)=>{
    const b=document.createElement("button");b.onclick=()=>show(i);
    b.setAttribute("aria-label","第 "+(i+1)+" 章");tabs.append(b);
  });
  $("#storyOpen").onclick=()=>show(Math.min(cleared,chapters.length-1));
  $("#delivery").onclick=()=>campaign.deliver();
  $("#storyClose").onclick=()=>book.close();
  $("#storyRace").onclick=()=>{
    book.close();
    previous??={mode,route,difficulty,climate:weather.mode};
    active=selectedChapter;
    const c=chapters[active];
    mode=c.mode;route=c.route;difficulty=0;
    selectTrack(route);setClimate(c.weather);start();
    startFilm(active,c.title);
  };
  $("#filmSkip").onclick=endFilm;
  next.onclick=()=>active===chapters.length-1?startFilm(6,"明天，车库见",true):show(active+1);
  badge();
  return {
    deliver(){
      if(cleared!==chapters.length)return;
      book.close();
      previous??={mode,route,difficulty,climate:weather.mode};
      if(!read("apex-chiron-delivered",false)){
        storeValue("apex-chiron-delivered",true);
        storeValue("apex-selected",rewardId);
        selected=rewardId;tune=setup(selected);
        badge();
      }else{
        previous.selection={selected,tune};
        selected=rewardId;tune=setup(selected);
      }
      route=2;selectTrack(route);setClimate(0);
      inMenu=false;session=newEvent("open");bots=[];
      startFilm(7,"BUGATTI  CHIRON",true);
    },
    begin(){
      result.hidden=true;next.hidden=true;
      const c=chapters[active];
      $("#storyGoal").hidden=!c;
      if(c)$("#storyGoal").textContent=number(active)+"　"+c.title+"\n"+c.goal;
    },
    radio(){
      const c=chapters[active];
      if(!c||session.done||session.storyRadio)return;
      if(active===5?car.lap<3:session.elapsed<2)return;
      session.storyRadio=true;session.notice=c.radio;session.noticeUntil=session.elapsed+3.2;
    },
    finish(){
      const c=chapters[active];
      if(!c)return;
      const passed=c.pass(),end=active===chapters.length-1;
      if(passed){
        cleared=Math.max(cleared,active+1);storeValue(key,cleared);badge();
      }
      result.hidden=false;
      result.querySelector("b").textContent=number(active)+"　"+c.title+"　/　"+(passed?(end?"主线完结":"本章完成"):"目标未达成");
      result.querySelector("p").textContent=passed?c.win:c.goal+"\n"+c.hint;
      next.hidden=!passed;
      if(passed&&end)result.querySelector("p").textContent+="\n\n已解锁　·　布加迪凯龙 Bugatti Chiron";
      next.textContent=end?"观看尾声与交车仪式　→":"下一章　·　"+chapters[active+1].title+"　→";
      result.parentElement.scrollTop=0;
    },
    leave(){
      if(!previous)return;
      if(previous.selection)({selected,tune}=previous.selection);
      ({mode,route,difficulty}=previous);selectTrack(route);setClimate(previous.climate);
      previous=null;active=-1;result.hidden=next.hidden=$("#storyGoal").hidden=true;
    }
  };
}
