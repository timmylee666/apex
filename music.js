"use strict";
// An imported track stays in this browser. Local files never leave the device.
(()=>{
  const dialog=$("#musicPanel"),input=$("#trackFile"),level=$("#trackLevel"),status=$("#trackStatus");
  const player=new Audio();
  player.loop=true;
  const original="Huangpu-After-Dark.wav";
  let source="",active=false,changed=false;
  function info(){
    status.textContent=(player.paused?"已暂停":"循环播放")+" · "+(source===original?"原创电子配乐 · 02:00":"本地音乐");
  }
  const db=new Promise((resolve,reject)=>{
    const req=indexedDB.open("apex-soundtrack",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("tracks");
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  async function cache(file){
    const conn=await db;
    return new Promise((resolve,reject)=>{
      const tx=conn.transaction("tracks",file?"readwrite":"readonly");
      const store=tx.objectStore("tracks");
      const req=file?store.put(file,"custom"):store.get("custom");
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  // Temporarily lower both built-in and imported music without changing user settings.
  let duckUntil=0,recovery=0;
  function mixVolume(){
    const t=clamp((performance.now()-duckUntil)/380,0,1);
    const levelNow=level.valueAsNumber/100;
    // Reduce loud tracks more, leaving quieter background settings intact.
    const underHit=Math.min(levelNow*.82,.20);
    const blend=duckUntil?t*t*(3-2*t):1;
    const music=underHit+(levelNow-underHit)*blend;
    player.volume=clamp(loudness*music*(inMenu||garage||paused?1:.72),0,1)
  }
  function recover(){
    const done=performance.now()>=duckUntil+380;
    if(done)duckUntil=0;
    mixVolume();
    recovery=done?0:requestAnimationFrame(recover)
  }
  window.addEventListener("apex-impact",e=>{
    duckUntil=Math.max(duckUntil,performance.now()+e.detail);
    mixVolume();
    if(!recovery)recovery=requestAnimationFrame(recover)
  });
  function sync(){
    mixVolume();
    if(!source||!active||muted||document.hidden||!player.volume){player.pause();return}
    if(player.paused&&!player.error)player.play().catch(e=>{
      if(e.name==="NotAllowedError")status.textContent="点击游戏画面开始播放";
    });
  }
  function attach(file){
    if(source&&source!==original)URL.revokeObjectURL(source);
    source=file?URL.createObjectURL(file):original;
    player.src=source;
    $("#musicTitle").textContent=file?file.name:"江岸追光";
    $("#musicTitle").style.overflowWrap="anywhere";
    status.textContent=file?"自选音乐":"原创电子配乐 · 02:00 · 128 BPM";
    sync();
  }
  player.onplaying=player.onpause=info;
  player.onerror=()=>status.textContent="无法播放，请选择可用的音频文件";
  level.value=clamp(Number(read("apex-music",32)),0,100);
  level.oninput=()=>{storeValue("apex-music",level.valueAsNumber);sync()};
  attach(null);
  const custom=read("apex-custom-track",false);
  cache().then(file=>{if(custom&&file&&!changed)attach(file)}).catch(()=>{});
  $("#originalTrack").onclick=()=>{
    changed=true;storeValue("apex-custom-track",false);
    if(source!==original)attach(null);
  };
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    input.value="";
    const test=new Audio(),url=URL.createObjectURL(file);
    try{
      await new Promise((ok,fail)=>{test.onloadedmetadata=ok;test.onerror=fail;test.src=url});
    }catch{status.textContent="文件不可播放，请重新选择";return}
    finally{URL.revokeObjectURL(url)}
    changed=true;active=true;attach(file);
    try{await cache(file);if(player.src===source&&source!==original)storeValue("apex-custom-track",true)}catch{status.textContent="音乐仅本次生效，浏览器未允许保存"}
  };
  $("#musicOpen").onclick=()=>dialog.showModal();
  $("#musicClose").onclick=()=>dialog.close();
  $("#chooseTrack").onclick=()=>input.click();
  for(const type of ["keydown","pointerdown","click"])addEventListener(type,()=>{
    if(!active||player.paused){active=true;sync()}
  },{capture:true});
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("apex-volume",sync);
  window.addEventListener("apex-scene",sync);
})();