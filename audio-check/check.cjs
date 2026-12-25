// Offline Web Audio smoke test. Run from the game folder with node audio-check/check.cjs.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const {OfflineAudioContext}=require("node-web-audio-api");
const {fresh,grid,newEvent,routes}=require("../sim");
const ctx=new OfflineAudioContext(2,14*44100,44100);
const car=fresh(),bot=grid()[1],session=newEvent("circuit");
const state={Float32Array,car,bots:[bot],config:{width:13},session,mode:"circuit",best:0,document:{hidden:false},
  selected:0,route:0,garage:false,inMenu:false,paused:false,muted:false,loudness:.68,
  views:[{engine:1,wind:.16}],viewMode:0,cockpitView:4,keys:{w:true},
  weather:{rain:0,snow:0},gap:(a,b)=>b.s-a.s,clamp:(x,a,b)=>Math.max(a,Math.min(x,b))};
const sound=vm.runInNewContext(fs.readFileSync("sound.js","utf8")+";createSound",state)(ctx);
function tick(frame){
  const t=frame/60;
  if(t<3)state.route=Math.floor(t*routes.length/3);
  session.elapsed=t;
  car.v=Math.min(45,12+8*t);
  car.boosting=t>=1&&t<2.6;
  car.boostFx=Number(car.boosting);
  car.nitro=t<1?1:t<2.6?1-(t-1)/4:Math.min(1,.6+(t-2.6)*.13);
  car.slip=t>4&&t<5?.35:0;
  bot.x=t<5?-2.8:2.9;
  bot.s=t<5?(3.5-t)*23:(t-6.6)*24;
  bot.v=Math.max(0,car.v+(t<5?-23:24));
  if(frame===443)car.lap++;
  if(frame===480){state.mode="knockout";session.cut=10.9}
  if(t>=10.9){session.place=1;session.done=true;state.paused=true}
  if(t>=12){
    session.done=false;state.paused=t<12.4;
    state.muted=t>=12.9&&t<13.4;
    car.boosting=true;
  }
  sound.update();
}
async function render(){
tick(0);
for(let i=1;i<840;i++)ctx.suspend(i/60).then(()=>{tick(i);return ctx.resume()});
const buffer=await ctx.startRendering();
const data={sampleRate:44100,numberOfChannels:2,length:buffer.length,
  channelData:[buffer.getChannelData(0),buffer.getChannelData(1)]};
function levels(channel,start,duration){
  let sum=0,peak=0;
  const values=channel.slice(Math.floor(start*44100),Math.floor((start+duration)*44100));
  for(const v of values){assert(Number.isFinite(v));sum+=v*v;peak=Math.max(peak,Math.abs(v))}
  return {peak,rms:Math.sqrt(sum/values.length)};
}
for(const channel of data.channelData){
  const stats=levels(channel,0,12);
  console.log(stats);
  assert(stats.rms>.005&&stats.peak<1);
  for(let i=0;i<routes.length;i++)assert(levels(channel,(i+.5)*3/routes.length,.1).rms>.005,routes[i].name);
  assert(levels(channel,11.1,.35).rms>.005);
  assert(levels(channel,12.2,.15).rms<.001);
  assert(levels(channel,12.6,.15).rms>.005);
  assert(levels(channel,13.15,.15).rms<.001);
  assert(levels(channel,13.6,.15).rms>.005);
}
const [left,right]=data.channelData;
assert(levels(left,3.5,.1).rms>levels(right,3.5,.1).rms);
assert(levels(right,6.6,.1).rms>levels(left,6.6,.1).rms);
data.length=12*44100;
data.channelData=data.channelData.map(channel=>channel.slice(0,data.length));
const bytes=await require("web-audio-engine").encoder.encode(data,{bitDepth:16});
if(!process.argv.includes("--no-export"))fs.writeFileSync("APEX-SFX.wav",Buffer.from(bytes));
}
render().catch(e=>{console.error(e);process.exitCode=1});
