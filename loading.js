"use strict";
const raceLoading=(()=>{
  const panel=document.createElement("div");
  panel.id="raceLoading";
  panel.innerHTML=`
  <svg class="loadVista" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
<defs>
 <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#11172f"/><stop offset=".25" stop-color="#61456a"/><stop offset=".43" stop-color="#ec6860"/><stop offset=".59" stop-color="#ffbc68"/><stop offset="1" stop-color="#080a18"/></linearGradient>
 <radialGradient id="duskGlow"><stop stop-color="#fff794"/><stop offset=".41" stop-color="#ff9e4f" stop-opacity=".8"/><stop offset="1" stop-color="#ff5d42" stop-opacity="0"/></radialGradient>
 <linearGradient id="tarmac" x2="0" y2="1"><stop stop-color="#704056"/><stop offset=".35" stop-color="#241e38"/><stop offset=".85" stop-color="#090d1c"/></linearGradient>
 <pattern id="windows" width="16" height="23" patternUnits="userSpaceOnUse"><path stroke="#ffbf83" stroke-width="2" d="M0 4h5m1 10h6"/></pattern>
 <g id="overpass">
 <path fill="#22203d" d="M0 507V363H47V334H80V433H90V377H115V349H144V411H161V315H181V289H187V315H200V418H215V379H238V459H260V391H298V420H322V352H340V338H364V433H379V396H420V451H441V411H468V434H502V402H520V448H538V414H574V460H610V446H682V507Z"/>
 <path fill="url(#windows)" opacity=".64" d="M0 463V369H36V463H0Z M97 445V392H134V445ZM168 430V321H186V430ZM271 430V400H290V430ZM330 419V355H355V419ZM391 450V411H416V450ZM452 456V426H464V456Z"/>
 <path d="M-20 63Q156 250 452 253Q571 367 688 380L800 453" fill="none" stroke="#18172e" stroke-width="5"/>
 <path d="M449 238L430 487H465L460 238ZM684 374L680 496H693L690 374Z" fill="#14152a"/>
 <path d="M460 238L465 470M690 374L693 480" stroke="#ffb270" stroke-width="3"/>
 <path stroke="#28203a" stroke-width="2" d="M43 119V424M120 170V433M199 206V450M275 231V465M349 245V475M407 251V479M503 297V480M551 329V480M591 351V490M630 366V485M660 375V483M718 400V488"/>
 <path fill="#101428" d="M0 372L800 487V521H0Z"/>
 <path d="M0 376L800 487M0 407L800 490" stroke="#f99681" stroke-width="3"/>
 <path d="M0 397L800 490" stroke="#fff6d0" stroke-dasharray="21 14" stroke-width="4"/>
 <path d="M0 489L800 495 0 640Z" fill="#101321"/>
 <path d="M0 471L800 495 0 533Z" fill="#ff3d42"/>
 <path d="M0 487L800 495" stroke="#ffd3a3" stroke-width="7"/>
 <path d="M0 672L767 495 0 697Z" fill="#ffd6b4"/>
 <path d="M0 713L767 495 0 720Z" fill="#ff7052"/>
 <path d="M0 760L767 495 0 786Z" fill="#df4762"/>
 </g>
</defs>
<path fill="url(#dusk)" d="M0 0H1600V900H0Z"/>
<ellipse cx="800" cy="390" rx="650" ry="455" fill="url(#duskGlow)"/>
<path fill="#ffae86" opacity=".4" d="M0 260L370 255 481 267 654 272 0 273ZM1600 187L1327 191 1201 209 946 220 1600 212ZM504 176L610 169 697 178ZM0 311L599 303 788 310 251 320ZM866 282L1165 260 1600 267Z"/>
<circle cx="800" cy="345" r="144" fill="#fff4b0"/>
<path fill="#ffb26a" d="M630 307H970V310H630ZM630 325H970V330H630ZM630 346H970V353H630ZM630 371H970V381H630Z"/>
<path fill="#a34d62" d="M0 339L166 280 322 352 519 294 573 315 616 306 797 417 1030 316 1082 327 1307 248 1600 377V550H0Z"/>
<path fill="#533553" d="M0 270L303 401 403 366 495 382 566 361 800 460 1006 384 1070 401 1220 321 1278 356 1600 278V533H0Z"/>
<path fill="url(#tarmac)" d="M0 488H1600V900H0Z"/>
<use href="#overpass"/><use href="#overpass" transform="translate(1600 0) scale(-1 1)"/>
<path fill="#f68365" opacity=".33" d="M588 900L770 490H831L1012 900Z"/>
</svg><div class="loadDeck">
    <div class="loadHead"><b>APEX<i>///</i></b><span>CIRCUIT SERIES</span></div>
    <svg class="loadHero" viewBox="0 0 760 225" aria-hidden="true" fill="none" stroke-linejoin="round">
      <defs>
        <linearGradient id="bodySteel" x2="0" y2="1"><stop stop-color="#ffdf98"/><stop offset=".21" stop-color="#263948"/><stop offset=".48" stop-color="#68526a"/><stop offset=".6" stop-color="#152534"/><stop offset="1" stop-color="#08101b"/></linearGradient>
        <linearGradient id="loadSky" x2="0" y2="1"><stop stop-color="#ffb675"/><stop offset=".6" stop-color="#55304a"/><stop offset="1" stop-color="#0a1423"/></linearGradient>
        <g id="loadHalf">
          <path d="M380 16Q300 15 268 29L209 83 154 94Q130 101 128 137L136 195 171 207H380" fill="url(#bodySteel)" stroke="#f1a574"/>
          <path d="M381 23Q302 22 277 33L224 84H381" fill="url(#loadSky)" stroke="#8fa4b1"/>
          <path d="M255 77L297 38 376 76M281 77L336 36" stroke="#131e29" stroke-width="6"/>
          <path d="M380 107L158 98 144 115 159 150 302 146 320 155H380" fill="#09121d" stroke="#536576"/>
          <path d="M380 173L300 169 279 157 170 161 147 154 157 185 266 192 298 182H380" fill="#050c14"/>
          <path d="M132 123L129 85H110L106 48 381 50V61L121 57 122 81M276 95L291 60H308L295 95" fill="#0b121c" stroke="#6e8498" stroke-width="2"/>
          <path d="M229 185L266 183M319 190L309 209M350 190L344 209" stroke="#60717d" stroke-width="3"/>
          <g stroke="#a1b6c3" stroke-width="3"><circle cx="183" cy="177" r="11"/><circle cx="211" cy="177" r="11"/></g>
          <g class="loadLamp" stroke="#ff3726" stroke-width="6"><circle cx="194" cy="124" r="19"/><circle cx="245" cy="125" r="14"/></g>
          <path d="M21 127H164M70 119H151M105 134H167" stroke="#ff4c2b" stroke-width="2" opacity=".9"/>
        </g>
      </defs>
      <use href="#loadHalf"/><use href="#loadHalf" transform="translate(760 0) scale(-1 1)"/>
      <path d="M335 95H425" stroke="#ff5a34" stroke-width="4"/>
      <text x="380" y="147" text-anchor="middle" fill="#fff" style="font:italic bold 21px Arial;letter-spacing:5px">APEX</text>
    </svg>
    <div class="loadFooter"><div class="loadRow"><strong></strong><b></b></div>
    <div class="loadTrack" role="progressbar" aria-label="游戏加载进度" aria-valuemin="0" aria-valuemax="100"><div></div></div>
    <div class="loadTip"><b>赛道提示</b><span></span></div>
    <button hidden>重新加载</button></div>
  </div>`;
  document.body.append(panel);
  const get=q=>panel.querySelector(q),bar=get(".loadTrack"),retry=get("button");
  const trackTips=["入弯前先减速，过了弯心再逐渐加速。","出弯后摆正车头，再使用氮气冲刺。","完成单圈计时后，可以在回放里切换电视转播机位。","雨雪路面的抓地力更低，记得提前刹车。","在车库调校抓地力，找到适合自己的漂移手感。"];
  const wildTips=["连续出圈 5 秒就会淘汰，回到安全区可重置倒计时。","靠近空投 26 米内即可换车。单挑和决赛中无法拾取。","距离对手 170 米以内时，可在安全区内发起单挑。","赢得单挑后，可以换高一级的车或换走对手的车。","安全区半径缩到 1100 米时，所有幸存者进入决赛。","夺冠可获得一枚逃杀币，用来抽取车尾宠物。"];
  let kind="",timer,hideTimer,started,failed=false,finishing=false;
  function progress(n,text){
    if(failed||finishing)return;
    get("strong").textContent=text;
    get(".loadRow b").textContent=n+"%";
    bar.setAttribute("aria-valuenow",n);
    bar.firstElementChild.style.transform="scaleX("+n/100+")";
  }
  function stop(){clearInterval(timer);clearTimeout(hideTimer)}
  function show(mode,text){
    stop();kind=mode;started=performance.now();finishing=failed=false;
    panel.hidden=false;retry.hidden=true;
    get(".loadTip b").textContent=mode==="roam"?"工坊提示":mode==="wild"?"生存提示":"赛道提示";
    get(".loadHead span").textContent=mode==="roam"?"TRACK STUDIO":mode==="wild"?"BATTLE ROYALE":"CIRCUIT SERIES";
    const tips=mode==="roam"?["从第一个路点出发，按顺序通过各个路点。","暂停试跑即可返回工坊继续编辑。"]:mode==="wild"?wildTips:trackTips;
    let i=Math.floor(Math.random()*tips.length);
    const next=()=>get(".loadTip span").textContent=tips[i++%tips.length];
    next();timer=setInterval(next,4100);progress(2,text)
  }
  function ready(mode){
    if(mode!==kind||failed||finishing)return;
    progress(100,"准备就绪");finishing=true;clearInterval(timer);
    hideTimer=setTimeout(()=>{panel.hidden=true;kind=""},Math.max(180,850-(performance.now()-started)))
  }
  function fail(text,again=()=>location.reload()){
    stop();failed=true;get("strong").textContent=text;retry.hidden=false;
    retry.onclick=()=>{panel.hidden=true;kind="";failed=false;again()}
  }
  show("boot","正在启动赛车模拟器");
  const stages={
    "render.js":[7,"正在载入赛道环境"],"scenery-data.js":[30,"正在构建地形"],
    "italia-data.js":[39,"正在载入车库"],"exteriors-data.js":[63,"正在载入车辆外观"],
    "r8-rx7-data.js":[78,"正在装配车辆"],"r35-data.js":[87,"正在载入城市地标"],
    "world.js":[92,"正在初始化渲染器"],"royale.js":[97,"正在绘制首帧"]
  };
  document.addEventListener("load",e=>{
    if(kind!=="boot"||e.target.tagName!=="SCRIPT")return;
    const stage=stages[new URL(e.target.src,location.href).pathname.split("/").pop()];
    if(stage)progress(...stage)
  },true);
  document.addEventListener("error",e=>{
    if(kind==="boot"&&e.target.matches?.("script[data-boot]"))fail("游戏资源加载失败")
  },true);
  return {show,progress,ready,fail,get mode(){return kind}};
})();