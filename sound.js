"use strict";
// Sound design profiles. Speeds in m/s at the simulated shift points.
const voices=[
  {label:"高转 V8",cyl:8,idle:1030,limit:9000,gears:[19,28,38,49,61,73,88],body:[.23,.43,.22,1,.19,.5,.18,.38],bite:3200,pipe:740,pop:.32},
  {label:"高亢 V12",cyl:12,idle:910,limit:8650,gears:[22,33,45,56,67,79,96],body:[.16,.22,.58,.14,.09,1,.14,.15,.35,.06,.09,.53],bite:3900,pipe:1060,pop:.52},
  {label:"水平对置六缸",cyl:6,idle:880,limit:9050,gears:[17,25,34,44,55,67,82],body:[.44,.33,1,.26,.18,.67,.18,.09,.27],bite:2450,pipe:520,pop:.24},
  {label:"双涡轮 V8",cyl:8,idle:965,limit:8450,gears:[21,32,44,56,70,84,101],body:[.52,.79,.21,1,.31,.38,.13,.19],bite:1720,pipe:380,pop:.39},
  {label:"自然吸气 V10",cyl:10,idle:930,limit:8700,gears:[20,31,43,55,67,80,94],body:[.18,.32,.14,.28,1,.24,.13,.38,.21,.71],bite:3580,pipe:920,pop:.42},
  {label:"双转子涡轮",cyl:4,idle:975,limit:8100,gears:[16,26,38,51,66],body:[.17,.32,.15,1,.21,.38,.13,.72,.11,.28,.09,.42],bite:2850,pipe:610,pop:.58},
  {label:"AMG 低沉双涡轮 V8",cyl:8,idle:815,limit:7200,gears:[17,27,39,51,63,77,91],body:[.85,.68,.31,1,.43,.26,.16,.28],bite:1450,pipe:315,pop:.48},
  {label:"四涡轮 W16",cyl:16,idle:810,limit:6800,gears:[24,39,54,70,86,103,118],body:[.62,.46,.18,.7,.19,.25,.1,1,.12,.17,.06,.29,.09,.13,.05,.34],bite:1880,pipe:330,pop:.42},
  {label:"VR38 双涡轮 V6",cyl:6,idle:850,limit:7200,gears:[18,30,43,57,72,91],body:[.68,.43,1,.32,.21,.72,.11,.16,.31],bite:2100,pipe:410,pop:.38}
];

// The dashboard and engine share the same shift points, including downshift hysteresis.
function gearFor(v,speed,gear){
  while(gear<v.gears.length-1&&speed>v.gears[gear])gear++;
  while(gear>0&&speed<v.gears[gear-1]*.83)gear--;
  return gear;
}
function revsFor(v,speed,gear,load,slip){
  return Math.min(v.limit,Math.max(v.idle+load*1650,speed/v.gears[gear]*v.limit)+Math.abs(slip)*1120);
}
function updateInstruments(b,id,controls){
  const v=voices[id];
  b.gear=gearFor(v,b.v,b.gear??0);
  b.rpm=Math.round(revsFor(v,b.v,b.gear,Number(!!(controls.w||controls.shift)&&!controls.s),b.slip));
}
function createSound(ctx){
  const time=()=>ctx.currentTime;
  function node(type,out,props={}){
    const n=ctx["create"+type]();
    for(const [key,value] of Object.entries(props)){
      if(typeof n[key]?.setValueAtTime==="function")n[key].value=value;
      else n[key]=value;
    }
    n.connect(out);return n;
  }
  const gain=(out,v=0)=>node("Gain",out,{gain:v});
  const filter=(out,type,frequency,Q=.72)=>node("BiquadFilter",out,{type,frequency,Q});
  // A Web Audio target continues converging without per-frame rescheduling.
  const targets=new WeakMap();
  function set(p,v,t=.045){
    const last=targets.get(p);
    if(last&&last.value===v&&last.duration===t)return;
    p.setTargetAtTime(v,time(),t);
    if(last){last.value=v;last.duration=t}
    else targets.set(p,{value:v,duration:t});
  }
  const volume=gain(ctx.destination),limiter=node("DynamicsCompressor",volume,{threshold:-12,knee:9,ratio:5,attack:.004,release:.16});
  // Results pause the simulation. Fade the track separately from the finish cue.
  const trackBus=gain(limiter,1),results=gain(limiter,0);
  const mix=filter(trackBus,"highpass",33),motors=gain(mix,1),ambience=gain(mix,.85);
  const echo=gain(mix),delay=node("Delay",filter(echo,"lowpass",2100),{delayTime:.18});
  motors.connect(delay);
  const hiss=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
  const samples=hiss.getChannelData(0);
  for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
  function noise(out,f,q=.7,pan=0){
    const g=gain(node("StereoPanner",out,{pan})),bp=filter(g,"bandpass",f,q);
    const src=node("BufferSource",bp,{buffer:hiss,loop:true});src.start(0,Math.random()*3.9);
    return (level,hz=f)=>{set(g.gain,level,.08);set(bp.frequency,hz,.09)};
  }
  // Finite transients disconnect themselves after the envelope decays.
  function event(out,kind,hz,endHz,peak,duration,pan=0,wait=0){
    const at=time()+wait;
    const stereo=node("StereoPanner",out,{pan}),env=gain(stereo);
    const band=kind==="noise"?filter(env,"bandpass",hz,1):null;
    const src=band?node("BufferSource",band,{buffer:hiss}):node("Oscillator",env,{type:kind,frequency:hz});
    if(band&&endHz>0){
      band.frequency.setValueAtTime(hz,at);
      band.frequency.exponentialRampToValueAtTime(endHz,at+duration);
    }
    if(src.frequency){
      src.frequency.setValueAtTime(hz,at);
      src.frequency.exponentialRampToValueAtTime(endHz,at+duration);
    }
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(peak,at+Math.min(.014,duration*.12));
    env.gain.exponentialRampToValueAtTime(.00001,at+duration);
    src.onended=()=>stereo.disconnect();
    src.start(at,kind==="noise"?Math.random()*2:0);src.stop(at+duration+.01);
  }
  // Embedded PCM works even when opening index.html directly from disk.
  const nextBreak=new Map();
  function decodePCM(encoded,rate){
    const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
    const pcm=new DataView(bytes.buffer);
    const clip=ctx.createBuffer(1,bytes.length/2,rate);
    const data=clip.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=pcm.getInt16(i*2,true)/32768;
    return clip
  }
  const woodClips=woodAudio.map(encoded=>decodePCM(encoded,48000));
  const airClips=new Map(),airSources=new Set();
  let plane=null;
  function airSource(name,level,loop=false){
    if(!airClips.has(name))airClips.set(name,decodePCM(airDropAudio[name],24000));
    const out=gain(limiter,level);
    const src=node("BufferSource",out,{buffer:airClips.get(name),loop});
    airSources.add(src);
    src.onended=()=>{airSources.delete(src);src.disconnect();out.disconnect()};
    src.start();
    return {src,out}
  }
  function stopAir(){
    for(const src of airSources)src.stop();
    airSources.clear();plane=null
  }
  function flightSound(shot,opened){
    // The normal driving mixer is suspended while selecting a drop point.
    set(trackBus.gain,0,.045);set(results.gain,0,.02);
    if(muted||document.hidden||!loudness)return;
    set(volume.gain,loudness*.76,.025);
    const t=shot.time;
    if(t<3){
      if(!plane)plane=airSource("plane",0,true);
      const away=clamp(t/3,0,1);
      set(plane.out.gain,.71*(1-away)**2,.085);
      set(plane.src.playbackRate,1-.14*away,.13)
    }else if(plane){
      plane.src.stop();plane=null
    }
    if(opened){
      airSource("chute",.94);
      window.dispatchEvent(new CustomEvent("apex-impact",{detail:260}))
    }
  }
  function touchdown(impact){
    if(muted||document.hidden||!loudness||paused)return;
    const force=clamp(impact,0,1);
    airSource("land",.52+.92*force);
    if(force>.4)window.dispatchEvent(new CustomEvent("apex-impact",{detail:220}))
  }
  function woodBreak(tree,speed,distance=0,pan=0,player=true){
    if(muted||!loudness||paused||document.hidden||distance>38)return;
    const t=time(),key=(player?2:0)+Number(tree);
    if(t<(nextBreak.get(key)??0))return;
    nextBreak.set(key,t+(tree?.26:.155));
    const stereo=node("StereoPanner",mix,{pan:clamp(pan,-.85,.85)});
    const strength=1.05+.55*Math.min(1,Math.abs(speed)/45);
    const out=gain(stereo,strength*(player?1:.33*(1-distance/38)**2));
    const src=node("BufferSource",out,{buffer:woodClips[Number(tree)],playbackRate:(tree?.93:1)+.075*(Math.random()-.5)});
    src.onended=()=>{src.disconnect();out.disconnect();stereo.disconnect()};
    if(player)window.dispatchEvent(new CustomEvent("apex-impact",{detail:tree?185:230}));
    src.start()
  }
  function crack(v,strength=1,wait=0){
    const a=v.pop*strength;
    event(motors,"noise",870,0,a*2,.14,0,wait);
    event(motors,"triangle",175,48,a*.53,.12,0,wait);
  }
  function chime(out,notes,level,spacing=.095){
    notes.forEach((hz,i)=>{
      event(out,"sine",hz,hz,level,.36,0,i*spacing);
      event(out,"sine",hz*2,hz*2,level*.21,.14,0,i*spacing);
    });
  }
  let lastBoost=false,readyArmed=false,lastLap=0,lastSecond=null,lastCargo=0;
  let lastJet=-1,passHistory=new WeakMap(),lastResult;
  function raceCues(t,reset){
    const remaining=mode==="knockout"?session.cut-session.elapsed:
      mode==="drift"?90-session.elapsed:Infinity;
    const second=Math.ceil(remaining);
    if(reset){
      lastBoost=car.boosting;lastJet=-1;readyArmed=false;
      lastLap=car.lap;lastSecond=second;passHistory=new WeakMap();
    }
    const cargo=car.cargoCue||0;
    if(!reset&&cargo>lastCargo){
      if(cargo===1){
        event(mix,"sine",910,760,.12,.21,.32);
        event(mix,"sine",910,760,.12,.21,.32,.32);
      }else{
        event(mix,"triangle",114,35,.47,.56,.44);
        event(mix,"noise",2600,170,.47,.52,.44);
        event(mix,"sine",395,345,.074,.47,.44,.08);
      }
    }
    lastCargo=cargo;
    if(car.boosting!==lastBoost&&t-lastJet>.12){
      if(car.boosting){
        event(mix,"triangle",155,47,.27,.26);
        event(mix,"noise",850,4900,.56,.32);
        event(mix,"sine",330,960,.052,.21);
      }else{
        event(mix,"noise",4300,580,.35,.36,.12);
        event(mix,"triangle",235,92,.09,.13);
      }
      lastJet=t;
    }
    lastBoost=car.boosting;
    if(car.nitro<.94)readyArmed=true;
    if(readyArmed&&car.nitro>=.9999){
      chime(mix,[880,1320],.083,.068);
      readyArmed=false;
    }
    if(car.lap>lastLap&&mode!=="knockout"&&mode!=="drift"){
      chime(mix,mode==="open"&&car.last===best?[659,831,988]:[554,740],.10);
    }
    lastLap=car.lap;
    if(second>0&&second<=3&&second!==lastSecond){
      event(mix,"sine",second===1?990:740,second===1?990:740,.13,.18);
    }
    lastSecond=second;
  }
  function passBy(b,z,x,t){
    const last=passHistory.get(b);
    const relative=Math.abs(car.v-b.v);
    if(last&&t-last.t<.25&&t>=last.next&&Math.abs(z)<8&&Math.abs(last.z)<8&&
       (z>=0)!==(last.z>=0)&&relative>4){
      const side=clamp(x*.32,-.94,.94);
      const force=clamp(relative/24,.23,1)*clamp(1-Math.abs(x)/12,0,1);
      event(mix,"noise",2100,230,.65*force,.45,side);
      event(mix,"noise",540,105,.78*force,.52,side,.026);
      event(motors,"triangle",265,83,.085*force,.35,side);
      last.next=t+.85;
    }
    if(last){last.z=z;last.t=t}
    else passHistory.set(b,{z,t,next:0});
  }
  const engines=voices.map((v,id)=>{
    const pan=node("StereoPanner",motors),level=gain(pan);
    const pipe=filter(level,"peaking",v.pipe,1.55);pipe.gain.value=4.8;
    const cutoff=filter(pipe,"lowpass",900);
    // Two crank revolutions per cycle. Uneven bank harmonics shape the exhaust.
    const layers=[0,1].map(bank=>{
      const re=new Float32Array(65),im=new Float32Array(65);
      for(let k=1;k<65;k++){
        const a=v.body[k-1]??((k%v.cyl===0?.73:k%v.cyl===v.cyl/2?.41:.069)*Math.pow(v.cyl/k,1.18));
        const phase=.14*k*bank+.24*Math.sin(k*(id+1));
        re[k]=a*Math.sin(phase);im[k]=a*Math.cos(phase);
      }
      const src=node("Oscillator",gain(cutoff,bank?.42:.72));
      src.setPeriodicWave(ctx.createPeriodicWave(re,im));src.start();
      return src;
    });
    const intake=noise(pipe,600,1.4);
    let gear=0,shiftUntil=0,lastLoad=0,rpm=v.idle;
    return (speed,load,player,distance,side,doppler,preview,reset)=>{
      if(reset){gear=0;shiftUntil=0;lastLoad=0;rpm=v.idle}
      const before=gear;
      gear=player&&preview==null&&car.gear!=null?car.gear:gearFor(v,speed,gear);
      const t=time();
      if(gear!==before&&!reset){
        shiftUntil=t+(gear>before?.105:.075);
        if(player){
          event(motors,"noise",1680,430,.18,.072,.12);
          event(motors,"triangle",gear>before?125:92,52,.105,.105,0,.023);
        }
        if(player&&gear>before&&load>.5)crack(v,.67);
      }
      const lifting=lastLoad>.55&&load<.25&&rpm>v.limit*.44;
      if(player&&lifting&&!reset){
        crack(v,1,.035);
        if(id===1||id===0)crack(v,.52,.138);
        if(id===3||id===5||id===6)event(motors,"noise",3450,0,.34,.47,.1);
      }
      lastLoad=load;
      const target=preview??revsFor(v,speed,gear,load,player?car.slip:0);
      rpm=target+Math.sin(t*13+id)*12+Math.sin(t*22)*6;
      const fraction=rpm/v.limit,cut=t<shiftUntil;
      for(let b=0;b<2;b++)set(layers[b].frequency,rpm/120*doppler*(1+b*.0017),cut?.035:.064);
      const perspective=garage?1:views[viewMode].engine;
      const amp=player?perspective:Math.min(.56,4/(distance+3))/(1+(distance/43)**2);
      set(pan.pan,side);
      set(level.gain,amp*(.19+.19*fraction+.32*load)*(cut?.32:1),.025);
      set(cutoff.frequency,(410+v.bite*(fraction*.65+load*.45))*(player?perspective:Math.max(.09,1/(1+distance*.038))));
      intake(.028+.13*load,450+fraction*v.pipe*1.7);
      return fraction;
    };
  });
  const road=noise(mix,260),windL=noise(mix,500,.55,-.75),windR=noise(mix,500,.55,.75);
  const nitroJet=noise(mix,1750,1.5);
  const jetLeft=noise(mix,1850,1.6,-.7),jetRight=noise(mix,1850,1.6,.7);
  const rivalLeft=noise(mix,1140,6,-.65),rivalRight=noise(mix,1210,6,.65);
  const gravel=noise(mix,1200),skid=noise(mix,1220,9),scrub=noise(mix,640,3);
  // Two slightly detuned tyre resonances, excited by a rough contact patch.
  const tyres=node("StereoPanner",mix),squeal=gain(tyres);
  const rasp=noise(tyres,1700,3.8);
  const tones=[1,1.036].map((multiple,i)=>{
    const voice=node("Oscillator",gain(squeal,i?.36:.64),{type:"triangle"});
    const jitter=node("BufferSource",filter(gain(voice.frequency,132),"lowpass",47),{buffer:hiss,loop:true});
    jitter.start(0,i*.47);voice.start();
    return {voice,multiple};
  });
  let sliding=false;
  function driftSound(t,v,active,reset){
    const slip=Math.abs(car.slip);
    const load=active&&!car.off?clamp((slip-.075)*2.55,0,1)*clamp((v-5)/12,0,1):0;
    const dry=1-.51*weather.rain-.85*weather.snow;
    const level=load*dry*(viewMode===cockpitView?.8:1);
    const side=clamp(-car.slip*.86,-.58,.58);
    const pitch=655+Math.min(360,6*v)+210*load+21*Math.sin(t*37)+12*Math.sin(t*79);
    if(reset||load<.065)sliding=false;
    if(!sliding&&load>.17){
      event(tyres,"sine",pitch*1.28,pitch*.92,.062*dry,.126,0);
      event(tyres,"noise",2180,0,.21*dry,.107,0);
      sliding=true;
    }
    set(tyres.pan,side,.05);
    for(const {voice,multiple} of tones)set(voice.frequency,pitch*multiple,.021);
    set(motors.gain,1-.23*level,load?.045:.12);
    set(squeal.gain,level*(.215+.036*Math.sin(53*t)+.019*Math.sin(113*t)),load?.027:.064);
    rasp(level*.8,pitch*1.72);
  }
  const turbo=noise(motors,2200,17),rumble=gain(mix);
  const bumps=node("Oscillator",rumble,{type:"triangle"});bumps.start();
  const cold=noise(ambience,940,3);
  const bedL=noise(ambience,300,.85,-.78),bedR=noise(ambience,300,.85,.78);
  const gust=noise(ambience,800,4),rain=noise(ambience,4800,.65),spray=noise(mix,2800);
  let next=0,previousCar,previousModel=-1,previousZone=-1,previousHit=0,previewStart=-10;
  // Bed gain and frequency, wind gain and frequency, engine reflections.
  const outdoor=[.068,520,.015,760,.045];
  const environments=[outdoor,[.14,295,.081,420,.26],[.103,165,.012,170,.13],
    [.134,390,.092,940,.064],[.087,182,.021,355,.12],[.095,205,.019,380,.17]];
  const indoor=[.025,160,0,200,.19];
  function scene(zone,t,speed){
    const swell=.67+.21*Math.sin(t*.69)+.12*Math.sin(t*1.71);
    const [base,hz,wind,windHz,reflection]=garage?indoor:(environments[zone]??outdoor);
    bedL(base*swell,hz*(.92+.15*swell));bedR(base*(1.32-.6*swell),hz*1.18);
    gust(wind*swell,windHz*(.84+swell*.29));
    rain(garage?0:.083*weather.rain);
    cold(garage?0:weather.snow*.094*swell,830+220*swell);
    spray(speed*(weather.rain*.14+weather.snow*.083),weather.snow>.5?1420:2800);
    set(echo.gain,reflection,.2);
    if(t<next)return;
    const side=Math.random()*1.6-.8;
    next=t+3+Math.random()*5;
    if(zone===0){
      const pitch=1900+Math.random()*950;
      for(let j=0;j<3;j++)event(ambience,"sine",pitch*(1+j*.12),pitch*.84,.016,.21,side,j*.156);
    }else if(zone===1){
      event(ambience,"noise",310,0,.29,1.55,side);
      event(ambience,"noise",1460,0,.064,.82,side,.2);
    }else if(zone===2){
      event(ambience,"sine",115,112,.052,2.6,side);
      event(ambience,"sine",173,168,.03,2.3,side);
      next+=8;
    }else if(zone===3){
      event(ambience,"noise",2300,0,.09,.31,side);
      event(ambience,"triangle",470,115,.026,.45,side,.06);
    }
  }
  let siren,rotorGain;
  function update(){
    const t=time(),zone=garage?-1:route,reset=previousModel!==selected||previousCar!==car||previousZone!==zone;
    const racing=!garage&&!inMenu,preview=t-previewStart;
    const finished=racing&&session.done;
    set(outcomeBus.gain,document.hidden||muted?0:loudness*.76,.012);
    const live=!document.hidden&&(!racing||!paused||finished)&&!muted;
    const pursuit=session.pursuit;
    if(pursuit?.air&&!rotorGain){
      rotorGain=gain(mix,0);
      const chop=gain(rotorGain,.56),pulse=node("Oscillator",gain(chop.gain,.43),{type:"sine",frequency:17.2});
      pulse.start();
      noise(chop,108,1.6)(1.3);
      noise(chop,480,.85)(.27);
      node("Oscillator",gain(chop,.13),{type:"triangle",frequency:69}).start()
    }
    if(rotorGain)set(rotorGain.gain,live&&pursuit?.air?.height?(.19+.27*(1-Math.abs(Math.cos(session.elapsed*.296)))):0,.09);
    if(pursuit&&!siren){
      const level=gain(mix,0),tone=node("Oscillator",level,{type:"triangle",frequency:660});
      tone.start();siren={level,tone}
    }
    if(siren){
      const near=live&&pursuit?Math.max(0,1-pursuit.nearest/195):0;
      set(siren.level.gain,.085*near*near,.08);
      if(near)set(siren.tone.frequency,780+245*Math.sin(t*4.8),.035)
    }
    set(volume.gain,live?loudness*.76:0,.025);
    if(!live){
      if(finished)lastResult=session;
      previousCar=null;
      return;
    }
    const pictureCar=typeof film!=="undefined"&&film?.vehicle;
    set(trackBus.gain,finished?0:pictureCar&&film.scene==="air"?.08:1,.04);
    set(results.gain,finished?1:0,.01);
    if(finished){
      if(lastResult!==session){
        lastResult=session;
        const win=session.place===1||mode==="trial"||mode==="drift";
        chime(results,win?[392,494,587,784]:[523,440,330],.17,.13);
        event(results,"noise",430,3200,.23,.65);
      }
      return;
    }
    if(reset){next=t+.55;previousHit=0;previewStart=-10}
    const v=pictureCar?pictureCar.v:racing?car.v:0,speed=Math.min(1,v/65);
    scene(zone,t,speed);
    if(racing&&!pictureCar)raceCues(t,reset);
    const deliveryRev=pictureCar&&film.scene==="wake"?Math.sin(Math.PI*film.u)**4*.72:0;
    const rev=garage&&!reset&&preview<2.6?Math.min(1,preview/.78)*Math.exp(-Math.max(0,preview-.91)*2.72):0;
    nitroJet(racing&&!paused?car.boostFx*.22:0,1250+speed*1200);
    const load=pictureCar?Math.min(.45,v/45):racing?Number(!!(keys.w||keys.shift)&&!keys.s):preview<.94?rev:0;
    const spec=voices[selected];
    let fraction=0,leftSkid=0,rightSkid=0,leftJet=0,rightJet=0;
    for(let i=0;i<engines.length;i++){
      if(i===selected&&(garage||racing)){
        fraction=engines[i](v,load,true,0,0,1,garage||deliveryRev?spec.idle+(deliveryRev||rev)*(spec.limit*.94-spec.idle):null,reset);
      }else if(i!==selected&&racing){
        const b=(pictureCar?film.cast:bots).find(b=>b.id===i);
        if(!b){engines[i](0,0,false,Infinity,0,1,null,true);continue}
        const listener=pictureCar||car;
        const z=gap(listener,b),x=b.x-listener.x,d=Math.hypot(z,x);
        if(!pictureCar)passBy(b,z,x,t);
        const tire=clamp((Math.abs(b.slip)-.11)*4,0,1)*clamp(1-d/45,0,1)**2;
        const pan=clamp(x/5,-1,1);
        const jet=b.boostFx*clamp(1-d/55,0,1)**2;
        leftJet=Math.max(leftJet,jet*(1-pan)*.5);
        rightJet=Math.max(rightJet,jet*(1+pan)*.5);
        leftSkid=Math.max(leftSkid,tire*(1-pan)*.5);
        rightSkid=Math.max(rightSkid,tire*(1+pan)*.5);
        const closing=(v-b.v)*z/Math.max(d,1);
        engines[i](b.v,b.v>1?.64:0,false,d,x/(d+1),clamp(343/(343-closing),.84,1.19),null,reset);
      }else engines[i](0,0,false,Infinity,0,1,null,true);
    }
    const dryVolume=.19*(1-.46*weather.rain-.78*weather.snow);
    jetLeft(leftJet*.16);jetRight(rightJet*.16);
    rivalLeft(leftSkid*dryVolume);
    rivalRight(rightSkid*dryVolume);
    turbo(selected===3||selected===5||selected===6||selected===7||selected===8?load*fraction*.23:0,1500+fraction*2650);
    const edge=Math.abs(car.x)-config.width/2;
    const slide=racing?clamp(Math.max(Math.abs(car.slip)*1.48,keys[" "]?.58:0,keys.s?.17:0),0,1)*Math.min(1,v/12):0;
    driftSound(t,v,racing,reset);
    const air=speed**1.65*views[viewMode].wind;
    windL(air,385+speed*460);windR(air,429+speed*450);
    road(speed*(car.off?.24:.14),180+speed*320);
    gravel(car.off?Math.sqrt(speed)*.26:0,route===3?2200:990);
    skid(slide*(car.off?.05:.33)*(1-.46*weather.rain-.78*weather.snow),1060+slide*290+63*Math.sin(t*24));
    scrub(slide*.19,580+speed*350);
    set(rumble.gain,edge>-.96&&edge<1.55?speed*.18:0);set(bumps.frequency,35+v*1.5);
    if(racing&&!reset&&car.hit>previousHit+.02){
      event(mix,"noise",570,0,.96,.37);event(mix,"triangle",147,37,.42,.34);
      event(mix,"noise",2950,0,.28,.2,0,.043);
    }
    previousModel=selected;previousCar=car;previousZone=zone;previousHit=car.hit;
  }
  // Local Sound clips share the race mixer, limiter and user volume.
  // The results screen pauses and fades the whole driving mixer.
  const outcomeBus=gain(ctx.destination);
  let outcomeSource,gridClips;
  function stopOutcome(){
    if(outcomeSource)outcomeSource.stop();
    outcomeSource=null
  }
  function outcomeCue(name){
    stopOutcome();
    if(muted||document.hidden||!loudness)return;
    loadGrid();if(!gridClips?.[name])return;
    set(outcomeBus.gain,loudness*.76,.012);
    const src=node("BufferSource",outcomeBus,{buffer:gridClips[name]});
    outcomeSource=src;
    src.onended=()=>{if(outcomeSource===src)outcomeSource=null;src.disconnect()};
    src.start()
  }
  const activeGrid=new Set();
  function loadGrid(){
    if(gridClips||typeof wildCueAudio==="undefined")return;
    gridClips=Object.fromEntries(Object.entries(wildCueAudio).map(([name,pcm])=>[name,decodePCM(pcm,24000)]))
  }
  function stopGrid(){
    for(const src of activeGrid)src.stop();
    activeGrid.clear()
  }
  function gridCue(beat,final){
    if(muted||document.hidden||paused||!loudness)return;
    loadGrid();if(!gridClips)return;
    const name=beat===0?"swap":beat===1?(final?"final":"duel"):beat===4?(final?"release":"lock"):(final?"pulse":"tick");
    if(beat===1)stopGrid();
    const out=gain(mix,[.92,.87,.37,.45,.94][beat]);
    const src=ctx.createBufferSource();
    src.buffer=gridClips[name];src.connect(out);
    src.playbackRate.value=beat===3?1.11:beat===0?1.04:1;
    activeGrid.add(src);
    src.onended=()=>{activeGrid.delete(src);src.disconnect();out.disconnect()};
    src.start()
  }
  function filmCue(cue,ending){
    if(muted||document.hidden)return;
    const bus=ending?results:mix;
    const fx=(...args)=>event(bus,...args);
    switch(cue){
      case "knock":
        for(const delay of [.35,.68,1.24]){
          fx("noise",1100,430,.18,.065,-.32,delay);
          fx("sine",380,188,.21,.14,-.32,delay);
        }break;
      case "radio":case "static":
        fx("noise",1800,3500,.1,cue==="radio"?.16:.72);
        fx("sine",880,880,.042,.09,0,.06);break;
      case "paper":fx("noise",4500,1200,.08,.44);break;
      case "wind":fx("noise",300,950,.09,2.8);break;
      case "skid":case "brake":fx("noise",2400,650,.13,1.45);break;
      case "land":fx("noise",480,80,.23,.5);fx("sine",107,44,.26,.47);break;
      case "lights":case "go":fx("sine",cue==="go"?960:480,480,.09,.2);break;
      case "ignition":fx("triangle",48,155,.1,.88);break;
      case "low":fx("sine",98,49,.16,1.9);break;
      case "soft":chime(bus,[329.63,246.94,164.81],.059,.38);break;
      case "answer":chime(bus,[246.94,329.63],.076,.19);break;
      case "start":chime(bus,[164.81,246.94,329.63],.076,.19);break;
      case "final":chime(bus,[220,329.63,440,554.37],.082,.26);break;
    }
  }
  return {update,flightSound,touchdown,stopAir,woodBreak,filmCue,gridCue,outcomeCue,stopOutcome,loadGrid,stopGrid,preview(){previewStart=time()},silence(){stopAir();stopGrid();stopOutcome();set(volume.gain,0,.012)}};
}
