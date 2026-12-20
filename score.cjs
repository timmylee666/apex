// Huangpu After Dark / 江岸追光. Offline stereo score, no samples.
// Rebuild with node score.cjs. All event tails wrap into the first bar.
const fs=require("node:fs");
const sr=48000,step=5625,N=64*16*step,pi=Math.PI*2;
const bus=()=>[new Float32Array(N),new Float32Array(N)];
const drums=bus(),music=bus(),send=bus();
const {sin,exp,min,max,tanh}=Math;
let seed=118;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
function play(track,start,len,amp,pan,fn,fx=0){
  const n=Math.floor(sr*len),offset=Math.round(step*start)+N;
  const l=amp*Math.sqrt(1-pan),r=amp*Math.sqrt(1+pan);
  for(let i=0;i<n;i++){
    const j=(offset+i)%N,x=fn(i/sr)*min(1,(n-i)/260);
    track[0][j]+=x*l;track[1][j]+=x*r;
    if(fx){send[0][j]+=x*l*fx;send[1][j]+=x*r*fx}
  }
}
function note(at,key,duration,amp,pan,type){
  const f=440*2**((key-69)/12),len=duration*step/sr;
  const pad=type==="pad",lead=type==="lead",bass=type==="bass";
  const rel=pad?.63:lead?.24:bass?.028:.13;
  const attack=pad?.25:lead?.014:.003;
  play(music,at,len+rel,amp,pan,t=>{
    const env=min(1,t/attack)*exp(-max(0,t-len)*5/rel);
    const p=pi*f*t;
    if(bass){
      const bite=.25+.68*exp(-t*20);
      return env*tanh(1.25*sin(p)+bite*(.6*sin(2*p)+.32*sin(3*p)+.14*sin(5*p))+.12*sin(4*p))*(.8+.2*exp(-t*8));
    }
    if(pad)return env*(.43*sin(p)+.34*sin(p*1.003)+.26*sin(p*.995)+.18*sin(2*p+.6*sin(3*t))+.08*sin(p*3.002));
    if(lead){
      const a=p+.094*sin(32*t)*min(1,t*4);
      return env*(.6+.4*exp(-t*6))*(.55*sin(a+.6*exp(-t*14)*sin(2*a))+.27*sin(a*.996)+.28*sin(a*1.004)+.22*sin(2*a)+.11*sin(3*a));
    }
    return env*exp(-t*10)*(.84*sin(p+1.35*exp(-t*18)*sin(p*2))+.2*sin(2.006*p)+.09*sin(4.005*p));
  },bass?0:pad?.28:lead?.76:.59)
}
function kick(at,v){
  play(drums,at,.42,.75*v,0,t=>min(1,t*1500)*tanh(1.5*sin(pi*(46*t+2.1*(1-exp(-t*44))+.34*(1-exp(-t*440))))+.36*noise()*exp(-340*t))*exp(-t*10))
}
function clap(at,v){
  let low=0,hi=0;
  play(drums,at,.34,.36*v,0,t=>{
    const w=noise();low+=.46*(w-low);hi+=.084*(w-hi);
    return (low-hi)*(t<.031?exp(-t%.0105*180):1.12*exp(-(t-.031)*17))+.47*sin(pi*(179*t+.46*(1-exp(-t*80))))*exp(-t*23)
  },.44)
}
function hat(at,open,v,p){
  let last=0;
  play(drums,at,open?.28:.075,v,p,t=>{
    const x=noise(),h=x-last;last=x;
    return (h+.18*sin(39111*t)*sin(26701*t))*exp(-t*(open?19:81))*min(1,2200*t)
  },.18)
}
const chords=[
 [30,54,57,61,68],[30,54,57,61,64],
 [26,50,57,61,66],[26,50,57,61,64],
 [33,52,57,61,71],[33,52,57,61,68],
 [28,52,56,59,66],[28,52,56,59,64]
];
const theme=[
 [[0,73,3],[3,76,2],[6,78,5],[12,73,2],[14,71,2]],
 [[2,69,3],[6,68,2],[9,66,5]],
 [[0,69,3],[4,73,2],[7,76,4],[12,73,3]],
 [[2,71,3],[6,69,5],[13,64,2]],
 [[0,68,2],[3,69,3],[6,73,5],[12,76,2],[14,78,2]],
 [[0,80,4],[6,76,2],[9,73,5]],
 [[0,71,3],[4,68,2],[6,64,3],[11,66,3]],
 [[0,68,5],[7,71,3],[12,73,2],[14,76,2]]
];
for(let b=0;b<64;b++){
  const at=b*16,k=b%8,section=b>>3,drop=[2,3,5,6].includes(section),breakdown=section===4;
  const [root,...keys]=chords[k];
  const rest=k===7&&[1,3,4,6,7].includes(section);
  keys.forEach((m,i)=>note(at,m,15.4,.064,[.52,-.65,.74,-.37][i],"pad"));
  if(!breakdown&&b<62){
    for(let i of [0,4,8,12]){
      if(rest&&i>=12)break;
      if(section||b>=4||i%8===0)kick(at+i,section?.92:.66);
      if(i%8&&b>=4)clap(at+i+.045,.9);
      hat(at+i+2,true,drop?.104:.067,.24);
      if(section&&b<60){
        hat(at+i+.99,false,.043,-.38);hat(at+i+3.08,false,.054,-.2);
      }
    }
    if(k%2===1&&section&&!rest)clap(at+15,.27);
    if(rest&&section!==7)for(let j=0;j<4;j++)clap(at+12+j*.75,.36+j*.12);
  }
  if(breakdown||b<4||b>=62)note(at,root,13,.16,0,"bass");
  else for(const [i,n,d] of [[0,0,1.6],[2,0,1.75],[5,12,.8],[6,0,1.74],[8,0,1.6],[10,0,1.82],[13,7,.78],[14,0,1.69]]){
    if(!rest||i<12)note(at+i,root+n,d,n?.19:.34,0,"bass")
  }
  const seq=[0,2,1,3,2,1,3,2];
  for(let j=0;j<8;j++){
    if((rest&&j>=6)||(!drop&&j%3===1))continue;
    note(at+j*2+(j%2?.045:0),keys[seq[j]]+(j%3===0?12:0),1.6,drop?.071:.105,j%2?.48:-.46,"bell")
  }
  if(drop||section===4||section===0&&k<4){
    for(const [i,key,d] of theme[k]){
      if(rest&&i>=12)continue;
      const pitch=(section===3||section===6)&&k===7?key-2:key;
      note(at+i,pitch,d,drop?.156:.124,.045,drop?"lead":"bell");
      if(section===6&&d>=3)note(at+i,pitch-12,d,.084,-.27,"lead")
    }
  }
  if(k===7&&section<7){
    let slow=0,quick=0;
    play(drums,at-16,3.75,.15,0,t=>{
      const w=noise(),a=t/3.75;
      slow+=.024*(w-slow);quick+=(.025+.7*a*a)*(w-quick);
      return (quick-slow)*a*a
    },.6)
  }
  if(!k){hat(at,true,.15,-.44);hat(at+.03,true,.12,.47)}
}
// Stereo dotted-eighth echo and diffuse, filtered room tails.
for(let ch=0;ch<2;ch++){
  for(const [delay,g] of [[3,.32],[6,.175],[9,.088],[12,.046],[15,.022]]){
    const src=send[ch^(delay%2)];let z=0;
    for(let i=0;i<N;i++){z+=.32*(src[i]-z);music[ch][(i+delay*step)%N]+=z*g}
  }
  for(const n of [1523,1999,2591,3527]){
    const len=n+ch*194,loop=new Float32Array(len);let z=0;
    for(let j=-sr*2;j<N;j++){
      const i=(N+j)%N,p=(j+sr*2)%len;
      z+=.41*(loop[p]-z);loop[p]=send[ch][i]+z*.72;
      if(j>=0)music[ch][i]+=z*.098;
    }
  }
}
const out=Buffer.alloc(44+N*4);
out.write("RIFF");out.writeUInt32LE(out.length-8,4);out.write("WAVEfmt ",8);out.writeUInt32LE(16,16);
out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(sr,24);out.writeUInt32LE(sr*4,28);
out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write("data",36);out.writeUInt32LE(N*4,40);
let power=0,peak=0;
for(let i=0;i<N;i++){
  const phase=i%(4*step)/sr;
  const duck=1-(i>=512*step&&i<640*step?.09:.63)*exp(-phase*13)*min(1,phase*540);
  for(let c=0;c<2;c++){
    const x=.95*tanh(1.34*(music[c][i]*duck+drums[c][i]));
    power+=x*x;peak=max(peak,Math.abs(x));out.writeInt16LE(Math.round(x*32767),44+4*i+2*c)
  }
}
fs.writeFileSync("Huangpu-After-Dark.wav",out);
console.log({seconds:N/sr,peak,rms:Math.sqrt(power/(2*N))});