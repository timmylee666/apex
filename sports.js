"use strict";
// All measurements in metres. Positive Z points towards the rear axle.
function sportsCar(T,id,env,art,distant=false,exteriorOnly=false,driverView=false){
  const root=new T.Group(),wheels=[],spec=fleet[id],sv=id===1,rs=id===2,p1=id===3;
  const V=T.Vector3,pi=Math.PI,{sin,cos,sqrt,abs,exp,pow}=Math;
  const mix=(a,b,t)=>a+(b-a)*t,gauss=(x,s)=>exp(-(x*x)/(s*s));
  const coat=(color,metalness=.38,roughness=.29,opts={})=>new T.MeshStandardMaterial({color,metalness,roughness,envMap:env,envMapIntensity:1.25,side:T.DoubleSide,...opts});
  const paint=new T.MeshPhysicalMaterial({color:spec.paint,metalness:.49,roughness:.175,clearcoat:1,clearcoatRoughness:.09,envMap:env,envMapIntensity:1.45,side:T.DoubleSide});
  const glass=coat(0x263b50,.72,.104,{transparent:true,opacity:sv?.82:.67,depthWrite:false,side:T.FrontSide});
  const carbon=coat(0x12151a,.44,.34),black=coat(0x050609,.04,.78),leather=coat(0x242631,.04,.77);
  const silver=coat(0xd7dde5,.89,.18),steel=coat(0x63676c,.78,.46),rubber=coat(0x151619,0,.86);
  const alloy=coat(rs?0xd91c39:sv?0x282930:0x36343b,rs?.54:.75,.24),caliper=coat(rs?0x292a2d:p1?0xff6810:0xd5130c);
  const lights=coat(0x9b000a,.27,.21,{emissive:0xff0011}),lens=coat(0x263445,.84,.085);
  const graphite=coat(0x30333b,.64,.24);
  const opticGlass=coat(0x091221,.53,.11);
  const white=new T.MeshBasicMaterial({color:0xfff7df,side:T.DoubleSide});
  function add(g,m,x=0,y=0,z=0,parent=root){
    const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function oval(m,x,y,z,a,b,c,parent){
    const obj=add(new T.SphereGeometry(1,distant?10:24,distant?6:14),m,x,y,z,parent);obj.scale.set(a,b,c);return obj;
  }
  function box(m,x,y,z,a,b,c,parent){
    return add(new T.BoxGeometry(a,b,c),m,x,y,z,parent);
  }
  function tube(m,points,r=.006,parent=root,segments=24){
    const curve=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
    return add(new T.TubeGeometry(curve,distant?Math.max(4,Math.ceil(segments*.4)):segments,r,distant?4:7,false),m,0,0,0,parent);
  }
  function gridMesh(m,n,k,fn,flip=false,parent=root){
    if(distant&&!m.map){n=Math.max(2,Math.ceil(n*.32));k=Math.max(1,Math.ceil(k*.32))}
    const pos=[],idx=[];
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      pos.push(...fn(i/n,j/k));
      if(i*j){
        const a=j*(n+1)+i,b=a-n-1;
        idx.push(b-1,b,a,b-1,a,a-1);
      }
    }
    if(flip)idx.reverse();
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();return add(g,m,0,0,0,parent);
  }
  function sample(rows,z){
    let j=0;
    while(j<rows.length-2&&rows[j+1][0]<z)j++;
    const b=rows[j],c=rows[j+1],a=rows[j-1]||b,d=rows[j+2]||c;
    const span=c[0]-b[0],t=clamp((z-b[0])/span,0,1);
    return b.map((v,k)=>mix(v,c[k],t*t*(3-2*t))+span*t*(1-t)*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-v)/(d[0]-b[0])));
  }
  function seq(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n))}
  // Stations: z, width, centreline, wheel shoulder, shoulder crease.
  const stations=sv?
    [[-2.39,.909,.42,.48,.398],[-2.16,.979,.493,.542,.472],[-1.86,1.001,.558,.65,.553],[-1.36,1.013,.639,.781,.725],[-.92,.966,.721,.777,.711],[-.32,.94,.759,.769,.7],[.28,.94,.795,.826,.74],[.87,1.029,.879,.933,.793],[1.37,1.045,.926,.956,.814],[1.94,1.017,.906,.938,.795],[2.10,1.006,.88,.912,.764],[2.38,.965,.811,.839,.748]]:
    rs?[[-2.265,.805,.495,.563,.421],[-2.108,.899,.538,.624,.462],[-1.91,.932,.59,.762,.534],[-1.65,.948,.65,.816,.627],[-1.25,.954,.708,.837,.737],[-.79,.916,.746,.788,.705],[-.13,.884,.756,.762,.682],[.45,.925,.764,.818,.72],[1.077,.994,.83,.921,.784],[1.36,.996,.868,.914,.807],[1.916,.966,.868,.889,.78],[2.243,.898,.822,.824,.711],[2.292,.875,.793,.798,.683]]:
    [[-2.287,.768,.378,.47,.355],[-2.037,.917,.463,.58,.426],[-1.811,.963,.537,.712,.536],[-1.322,.992,.632,.814,.742],[-.91,.942,.701,.779,.707],[-.389,.883,.744,.717,.621],[0,.878,.743,.733,.649],[.56,.953,.763,.818,.71],[1.16,1.014,.886,.936,.82],[1.44,1.016,.874,.948,.82],[1.922,.973,.806,.895,.752],[2.24,.923,.762,.838,.67],[2.292,.901,.738,.794,.646]];
  const nose=stations[0][0],tail=stations.at(-1)[0],axle=spec.wheelbase/2;
  function wheelPivot(d,z){
    const pivot=new T.Group(),hub=new T.Group();
    const offset=sample(stations,z)[1]-(z<0?.128:.151)-.016;
    pivot.position.set(d*offset,.355,z);root.add(pivot);pivot.add(hub);wheels.push(pivot);
    pivot.userData.rotor=hub;
    return hub;
  }
  // The imported shell needs steering pivots but no hidden cockpit geometry.
  if(exteriorOnly){
    for(const d of [-1,1])for(const z of [-axle,axle])wheelPivot(d,z);
    return {root,wheels,paint,lights,steeringParts:[],exteriorOnly};
  }
  function bend(z,u){
    return z+(sv?.175:.25)*u*u*gauss(z-nose,.44)-(rs?.18:.123)*u*u*gauss(tail-z,.35);
  }
  // Keep a continuous painted shoulder above the full wheel opening.
  function shoulder(z,h){
    const delta=abs(abs(z)-axle);
    if(delta>=.43)return h;
    const clearance=.355+sqrt(.43**2-delta**2);
    return h+Math.max(0,clearance-h)+Math.max(0,.064-abs(clearance-h))**2/.256;
  }
  function deck(z,x){
    const [,w,h,f,b]=sample(stations,z),u=abs(x);
    const crest=sv?.816:rs?.79:.803;
    const v=u/crest;
    let y=u<crest?h+(f-h)*(sv?pow(v,3.6):v*v*(3-2*v)*v*v):f-(f-b)*pow((u-crest)/(1-crest),sv?1.42:2.55);
    if(p1)y-=.058*gauss(u-.282,.123)*gauss(z+1.79,.31);
    if(sv)y+=.019*gauss(u-.32,.055)*gauss(z+1.8,.57);
    y-=.026*gauss(u-.53,.082)*gauss(z+1.67,.486);
    y-=.065*gauss(u-.57,.118)*gauss(z-1.674,.592)*(rs?.2:1);
    if(u>crest)y+=(shoulder(z,b)-b)*((u-crest)/(1-crest))**2;
    // Keep the hood continuous between the fender crests in the driver view.
    if(driverView&&z<-.65&&u<crest){
      const blend=Math.exp(-(((z+(rs?1.28:1.46))/.51)**2));
      y+=Math.max(0,f-.015-y)*blend*(1-(u/crest)**6);
    }
    return [w*x,y,bend(z,u)];
  }
  function arch(z){
    const delta=abs(abs(z)-axle);
    return delta<.389?.355+sqrt(.389**2-delta**2):.135;
  }
  function flank(z,t,d){
    const [,w,,,h]=sample(stations,z),bottom=arch(z);
    const door=gauss(z-.19,.79);
    const cut=p1?.15*gauss(z-.31,.5)*gauss(t-.52,.26):sv?.114*gauss(z-.59,.31)*gauss(t-.44,.26):0;
    const scallop=.028*gauss(t-.74,.16)*gauss(z-.81,.89);
    const x=w+.019*sin(t*pi)-.05*t*t-.046*door*sin(t*pi)-scallop-cut;
    return [mix(x,w+.003,clamp((.465-abs(abs(z)-axle))/.076,0,1)*t*t)*d,mix(shoulder(z,h),bottom,t),bend(z,1)-.031*t*gauss(z-nose,.25)];
  }
  function face(u,t,rear){
    const z=rear?tail:nose,[x,y,depth]=deck(z,u);
    return [x*(1-.044*t*t),mix(y,.135,t),depth+(rear?1:-1)*(.033*sin(pi*t)-.032*t)];
  }
  function onFace(u,y,rear,offset=.005){
    const top=deck(rear?tail:nose,u)[1],v=face(u,(top-y)/(top-.135),rear);
    v[2]+=rear?offset:-offset;return v;
  }
  function over(z,x,h=.004){const p=deck(z,x);p[1]+=h;return p}
  function trace(m,fn,r=.003,n=40){return tube(m,seq(n,fn),r,root,n)}
  // Finely sampled curved body with open wheel wells and a recessed cockpit.
  const front=rs?-1.036:sv?-1.287:-1.308,back=rs?1.72:sv?1.44:1.56;
  function cutout(z){return .68*clamp((z-front)/.33,0,1)*clamp((back-z)/.61,0,1)}
  for(const d of [-1,1]){
    gridMesh(paint,246,68,(u,v)=>{
      const z=mix(nose,tail,u);return deck(z,d*mix(cutout(z),1,v));
    },d<0);
    const limits=[nose,-axle-.389,-axle+.389,axle-.389,axle+.389,tail];
    for(let i=0;i<5;i++){
      const well=i%2===1;
      gridMesh(paint,well?88:56,32,(u,v)=>{
        const z=well?mix(limits[i],limits[i+1],.5-.499999*cos(pi*u)):mix(limits[i],limits[i+1],u);
        const p=flank(z,v,d);
        if(!well&&v===1)p[1]=.135;
        return p;
      },d<0);
    }
    for(const center of [-axle,axle]){
      const rim=(u,v)=>{
        const a=pi*u,z=center+.389*cos(a);
        const outer=z+v*.026*cos(a);
        return [d*(sample(stations,outer)[1]+.004+.005*sin(v*pi)-.009*v),.355+(.389+v*.026)*sin(a),bend(outer,1)];
      };
      gridMesh(paint,72,8,rim);
      gridMesh(black,72,4,(u,v)=>{const p=rim(u,0);p[0]-=d*v*.31;return p});
      trace(carbon,u=>rim(u,0),.009,60);
      // Keep the liner clear of the tyre as the suspension moves.
      gridMesh(black,56,6,(u,v)=>{
        const a=pi*u,r=.386+.026*v;
        return [d*(sample(stations,center)[1]-.103-.25*v),.355+r*sin(a),center+r*cos(a)];
      });
      for(const end of [-1,1]){
        gridMesh(black,4,6,(u,v)=>{
          const z=center+.389*end;
          return [d*(sample(stations,z)[1]-.333*u),.135+.223*v,bend(z,1)];
        });
      }
    }
    // Blend the bumper ends into the outer quarter panels.
    for(const rear of [true,false]){
      const z=rear?tail:nose;
      gridMesh(paint,9,40,(u,t)=>{
        const a=flank(z,t,d),b=face(d,t,rear);
        return [mix(a[0],b[0],u)+d*.008*sin(u*pi),mix(a[1],b[1],u),mix(a[2],b[2],u)];
      });
    }
    // Doors, side sills and recessed side ducts.
    const door=(z,t,off=.005)=>{const p=flank(z,t,d);p[0]+=off*d;return p};
    // Sample the seam on the curved door skin even across the deep side scoop.
    const seam=[[-.804,.007],[-.776,.493],[-.676,.81],[-.518,.862],[.335,.817],[.524,.623],[.63,.24],[.675,.01]];
    trace(black,u=>{
      const k=Math.min(6,Math.floor(7*u)),a=seam[k],b=seam[k+1];
      return door(mix(a[0],b[0],u*7-k),mix(a[1],b[1],u*7-k),.003);
    },.0034,100);
    trace(black,u=>door(mix(-.802,.674,u),.013),.004);
    gridMesh(carbon,44,9,(u,v)=>{
      const z=(u-.5)*(2*axle-.756);return [d*(sample(stations,z)[1]-.075+.122*v),.129+.064*v+.041*u**4,z];
    });
    gridMesh(paint,56,10,(u,v)=>{
      const z=(u-.5)*(2*axle-.83),p=door(z,.832,.002);
      const flare=sin(pi*u)**.4;
      return [mix(p[0],d*(sample(stations,z)[1]+.031),v*flare),mix(p[1],.161+.025*u,v),z];
    });
    const handle=door(.354,.118,.008);
    oval(carbon,...handle,.015,.019,.087);oval(silver,handle[0]+d*.008,handle[1],handle[2],.012,.009,.061);
    // Follow the inset door surface from the sill to the intake lip.
    const duct=(u,v)=>{
      if(sv){
        const t=.06+.708*v;
        return door(mix(.495-.185*v,.94-.335*v,u),t+.058*(1-u),.014);
      }
      if(rs)return door(.536+.258*u,.126+.057*u+v*.464*pow(sin(pi*u),.44),.015);
      const z=mix(-.683,.919,u);
      return door(z,.41-.392*u+v*.582*pow(sin(pi*u),.48),.013);
    };
    gridMesh(p1?carbon:black,56,22,duct);
    trace(sv?black:carbon,u=>duct(u,0),.009);
    trace(carbon,u=>duct(u,1),.011);
    if(sv){
      trace(carbon,u=>duct(1,u),.026);
      trace(paint,u=>duct(0,u),.016);
    }
    if(p1){
      // Sculpt the upper door blade over the recessed carbon tub.
      gridMesh(carbon,52,8,(u,v)=>{
        const p=duct(u,.43*v);
        p[0]+=d*(.004+.057*sin(pi*u)*v*v);
        return p;
      });
      trace(black,u=>{const p=duct(u,.43);p[0]+=d*(.004+.057*sin(pi*u));return p},.009);
    }
    if(!distant){
      // Shadow line and polished edge of the rocker extension.
      trace(carbon,u=>{
        const z=mix(-axle+.414,axle-.41,u);
        return [d*(sample(stations,z)[1]+.041),.152+.037*u**4,z];
      },.016,52);
      trace(graphite,u=>{
        const z=mix(-axle+.414,axle-.41,u);
        return [d*(sample(stations,z)[1]+.054),.155+.037*u**4,z];
      },.003,52);
    }
    // Hood shut lines and nose vents.
    trace(black,u=>over(mix(nose+(rs?.209:sv?.281:.198),front-.115,u),d*(rs?.523:(sv?.468:.41)+u*.16)),.004);
    if(rs){
      const vent=(u,v)=>over(-1.84+.489*u,d*(.122+.312*v*(1-.351*u)+.104*u),.006);
      gridMesh(carbon,24,12,vent);
      trace(black,u=>vent(u,0),.007);
      gridMesh(carbon,32,6,(u,v)=>{
        const p=vent(u,.035);p[1]+=v*.076*sin(pi*u)**.65;return p;
      });
      trace(carbon,u=>vent(u,.96),.009);
    }else if(sv){
      gridMesh(black,22,6,(u,v)=>over(nose+.084+.054*v+.025*u,d*(.106+.229*u),.007));
    }else{
      trace(paint,u=>over(-2.05+.635*u,d*(.125+.136*u),.006),.009);
    }
    trace(black,u=>over(mix(back,tail-.122,u),d*(.474+.091*u)),.004);
  }
  // Wrap the corners and lower edges with a tapered splitter and a rear diffuser.
  for(const d of [-1,1]){
    for(const end of [true,false]){
      const z=end?tail:nose;
      gridMesh(carbon,36,12,(u,v)=>{
        const p=flank(z+(end?-1:1)*u*.49,1,d);
        return [p[0]+d*(.024-v*.058),p[1]-.031*v,p[2]];
      });
    }
  }
  for(const end of [true,false])gridMesh(paint,92,32,(u,v)=>face(u*2-1,v,end),end);
  box(black,0,.126,0,1.46,.044,4.21);
  // Separate curved windshield, rear screen, roof rails and quarter windows.
  const peak=sv?1.141:rs?1.309:1.202;
  const roofStart=sv?-.353:rs?-.304:-.378,roofEnd=rs?.785:.526;
  function canopy(z,u){
    const s=clamp((z-front)/(roofStart-front),0,1),r=clamp((back-z)/(back-roofEnd),0,1);
    const v=Math.min(s,r),center=(z-roofStart)/(roofEnd-roofStart);
    const rim=.808-(rs?.047:.104)*(2-s-r)-.099*(1-r);
    const edge=deck(z,rim/sample(stations,z)[1]);
    const mid=peak-.044*(2*clamp(center,0,1)-1)**2;
    const h=mix(edge[1],mid,1-(1-v)**(sv?1.14:1.52));
    const a=abs(u);
    return [u*(rim+.005),mix(h,edge[1]+.011,.104*a*a+.896*a**(rs?6:8)),z+(1-s)*(.24*a*a)-.19*(1-r)*a*a];
  }
  // Close the gap between the curved glass base and the lower hood.
  gridMesh(paint,92,16,(u,v)=>{
    const q=2*u-1,p=canopy(front,q);
    const base=deck(front-.218,p[0]/sample(stations,front-.218)[1]);
    return [p[0],mix(base[1]-.004,p[1]-.003,v*v*(2-v)),mix(base[2],p[2],v)];
  });
  const glazed=glass.clone();glazed.side=T.DoubleSide;glazed.forceSinglePass=true;
  gridMesh(glazed,68,92,(u,v)=>canopy(mix(front,back,u),v*2-1));
  const roof=(u,v)=>{const p=canopy(mix(roofStart,roofEnd,u),(v*2-1)*.756);p[1]+=.009;return p};
  gridMesh(p1?carbon:paint,42,34,roof);
  if(!distant){
    // Wiper blades and lower ceramic border follow the curved windscreen.
    const screen=(u,v,h)=>{
      const p=canopy(front+v,u);
      p[1]+=h;p[2]-=.006;
      return p;
    };
    if(driverView){
      // Bridge the curved windshield sill to the dashboard.
      // Preserve the baked shading's material batches and vertex order.
      gridMesh(black,60,4,(u,v)=>{
        const q=2*u-1,p=canopy(front,q);
        return [mix(p[0],q*.78,v),mix(p[1]+.005,.793-.038*q*q,v),mix(p[2],-.66,v)];
      });
    }else gridMesh(black,60,4,(u,v)=>screen(1.68*u-.84,.006+.045*v,.006));
    for(const d of [-1,1]){
      const blade=trace(black,u=>screen(d*(.023+.707*u),.086-.027*u,.012),.009,26);
      const arm=trace(graphite,u=>screen(d*(.693-.372*u),.041+.034*u,.017),.007,18);
      // Drop only the static wiper triangles. Their vertices still consume shading bytes.
      if(driverView){blade.geometry.setIndex([]);arm.geometry.setIndex([])}
      trace(black,u=>canopy(mix(roofStart,roofEnd,u),d*.737),.006,36);
    }
  }
  for(const d of [-1,1]){
    trace(carbon,u=>canopy(mix(front,back,u),d),.018);
    trace(paint,u=>canopy(mix(front,back,u),d*(.95-.196*sin(pi*u)**.52)),p1?.036:.027,62);
    trace(carbon,u=>canopy(mix(roofEnd-.18,roofEnd+.065,u),d*mix(.74,1,u)),.019);
    gridMesh(paint,28,12,(u,v)=>{
      const p=canopy(mix(roofEnd+.005,back,u),d*mix(.68,.987,v));p[1]+=.011;return p;
    });
    // Side window seals and quarter-light divider.
    const pillar=rs?.314:p1?.222:.339;
    gridMesh(carbon,16,5,(u,v)=>{
      const p=canopy(pillar+.135*u+.058*v,d*(.751+.246*u));
      p[0]+=.008*d;p[1]+=.007;return p;
    });
    trace(black,u=>canopy(mix(front+.04,roofStart,u),d*(.852-.102*u)),.013);
    trace(black,u=>canopy(mix(roofEnd,back-.08,u),d*(.721+.247*u)),.014);
    // Mirror stem, painted shell and inset reflective glass.
    tube(carbon,[[.796*d,.752,-.63],[.937*d,.791,-.609],[1.024*d,.84,-.599]],.018);
    oval(carbon,1.041*d,.865,-.581,.127,.058,.079);
    oval(rs?paint:carbon,1.042*d,.88,-.594,.126,.051,.07);
    oval(silver,1.042*d,.866,-.522,.099,.039,.014);
    if(!distant){
      trace(black,u=>[d*(1.041+.126*cos(2*pi*u)),.866,-.581+.078*sin(2*pi*u)],.004);
      trace(silver,u=>[d*(1.041+.12*cos(.22+1.17*u)),.867,-.581-.08*sin(.22+1.17*u)],.004,18);
    }
    const x=d*.368;
    oval(black,x,.414,.024,.258,.097,.37);
    const seat=oval(leather,x,.721,.314,.231,.348,.089);seat.rotation.x=.188;
    oval(black,x,.991,.382,.137,.125,.073);
    for(const q of [-1,1]){
      oval(black,x+q*.191,.709,.222,.071,.265,.116).rotation.x=.225;
      tube(caliper,[[x+.081*q,.946,.325],[x+.082*q,.844,.252],[x+.062*q,.49,.13]],.012);
    }
  }
  for(const z of [roofStart,roofEnd])trace(carbon,u=>canopy(z,(u*2-1)*.756),.013);
  if(p1){
    oval(carbon,0,peak+.006,.207,.159,.058,.359);
    oval(black,0,peak+.026,-.099,.098,.026,.043);
  }
  if(!distant){
  // Interior door linings, instrument binnacle, dash vents and stitched seats.
  for(const d of [-1,1]){
    oval(black,(p1?.624:.716)*d,.54,.016,.048,.181,.672);
    tube(leather,[[.747*d,.676,-.604],[.751*d,.718,.019],[.732*d,.714,.65]],.025);
    for(const q of [-1,1]){
      trace(steel,t=>[d*.368+q*.163,.597+.262*t,.208+.068*t],.002,16);
    }
    for(let j=0;j<5;j++){
      const cy=.691+.036*j;
      tube(black,[[d*.368-.126,cy,.235],[d*.368,cy-.024,.222],[d*.368+.126,cy,.235]],.005);
    }
  }
  oval(black,-.361,.777,-.542,.221,.122,.139);
  for(let i=0;i<3;i++){
    const x=-.36+.098*(i-1);
    add(new T.CircleGeometry(.044,32),black,x,.792,-.419);
    add(new T.TorusGeometry(.044,.003,6,28),silver,x,.792,-.417);
    tube(caliper,[[x,.791,-.414],[x-.026,.817,-.414]],.002);
  }
  for(const x of [-.616,.235,.603]){
    add(new T.TorusGeometry(.035,.006,8,28),silver,x,.728,-.421);
    for(let j=-1;j<=1;j++)box(black,x,.728+j*.016,-.419,.065,.006,.01);
  }
  }
  box(black,0,.267,0,1.53,.079,2.38);box(black,0,.565,.759,1.48,.553,.065);
  oval(leather,0,.679,-.662,.763,.119,.29);box(carbon,0,.485,-.09,.202,.16,.856);
  const steeringParts=[add(new T.TorusGeometry(.144,.018,12,48),leather,-.36,.787,-.357)];
  steeringParts[0].rotation.x=-.29;
  steeringParts.push(oval(carbon,-.36,.781,-.357,.072,.061,.03));
  for(const a of [0,pi,pi*1.5])steeringParts.push(tube(steel,[[-.36,.78,-.357],[-.36+.13*cos(a),.78+.128*sin(a),-.357]],.015));
  box(lens,0,.783,-.523,.226,.126,.025);
  // Recessed mesh grilles follow the bumper rather than projecting flat cards.
  const tex=document.createElement("canvas");tex.width=64;tex.height=112;
  const ctx=tex.getContext("2d");ctx.fillStyle="#030407";ctx.fillRect(0,0,64,112);
  for(const [x,y] of [[0,0],[64,0],[32,56],[0,112],[64,112]]){
    ctx.beginPath();for(let j=0;j<7;j++)ctx.lineTo(x+37*sin(pi*j/3),y+37*cos(pi*j/3));
    ctx.strokeStyle="#464951";ctx.lineWidth=5;ctx.stroke();
  }
  const weave=new T.CanvasTexture(tex);weave.colorSpace=T.SRGBColorSpace;weave.wrapS=weave.wrapT=T.RepeatWrapping;
  const grille=coat(0xffffff,.22,.66,{map:weave});
  function inset(fn,w,h,trim=carbon){
    const m=gridMesh(grille,32,12,fn),uv=[];
    for(let j=0;j<=12;j++)for(let i=0;i<=32;i++)uv.push(i*w/32,j*h/12);
    m.geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    for(const t of [0,1]){
      trace(trim,u=>fn(u,t),.012,24);trace(trim,v=>fn(t,v),.012,12);
    }
  }
  if(sv&&!distant){
    for(const d of [-1,1]){
      const mesh=gridMesh(grille,32,18,(u,v)=>{
        const p=flank(mix(.477-.19*v,.892-.322*v,u),.092+.643*v+.058*(1-u),d);
        p[0]+=.021*d;return p;
      });
      const uv=[];
      for(let j=0;j<=18;j++)for(let i=0;i<=32;i++)uv.push(i*.375,j*.66);
      mesh.geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    }
  }
  for(const end of [false,true]){
    gridMesh(carbon,90,9,(u,v)=>{
      const p=onFace((u*2-1)*1.03,.124+.054*u*(1-u),end,v*(end?.046:.088));p[1]-=.024*v;return p;
    });
    trace(carbon,u=>onFace(u*2-1,.138,end,.044),.022);
  }
  // Model-specific front apertures, splitters and blades.
  if(rs){
    inset((u,v)=>onFace((u*2-1)*(.678-.079*v),.155+.211*v,false,.019),48,6);
    add(new T.PlaneGeometry(.492,.109),art.decal("S  GO 5017","#e6e6dc","#121416",86),0,.405,nose-.05).rotation.y=pi;
  }else if(p1){
    gridMesh(carbon,84,14,(u,v)=>{
      const a=u*2-1;
      return onFace(a*(.63+.32*v),.139+.212*v+.034*a*a*v,false,.023);
    });
    inset((u,v)=>onFace((u*2-1)*(.534-.189*v),.143+.122*v,false,.036),38,4);
  }else{
    inset((u,v)=>onFace((u*2-1)*(.42+.146*v),.156+.19*v,false,.016),34,5);
  }
  for(const d of [-1,1]){
    if(sv){
      inset((u,v)=>onFace(d*mix(.411+.148*v,.839+.123*sin(pi*v),u),.16+.025*u+v*(.193+.031*u),false,.02),16,5);
      trace(paint,u=>onFace(d*(.409+.171*u),.148+.217*u,false,.049),.022);
      gridMesh(carbon,32,6,(u,v)=>onFace(d*(.178+.741*u),.249+.016*u-.014*v,false,.035+.081*v));
    }else if(rs){
      inset((u,v)=>onFace(d*(.571+.347*u-.053*v),.151+.232*v,false,.022),14,6);
      trace(carbon,u=>onFace(d*(.56+.292*u),.387,false,.037),.022);
      trace(silver,u=>onFace(d*(.61+.202*u),.387,false,.058),.004);
    }else{
      trace(carbon,u=>onFace(d*.951*u,.349+.038*u*u,false,.036),.016);
      trace(black,u=>onFace(d*(.58+.35*u),.16+.179*u,false,.041),.022);
    }
    if(!distant){
      // Front splitter fences and bumper-to-fender shut lines.
      trace(black,u=>over(nose+(rs?.189:sv?.205:.122)+.076*u*u,d*u*(rs?.523:sv?.468:.41),.005),.003);
      if(rs){
        gridMesh(carbon,22,7,(u,v)=>onFace(d*(.937-.047*v+.037*u),.145+.251*v,false,.029+u*.023));
        trace(black,u=>onFace(d*(.594+.299*u),.393,false,.042),.012);
      }
      if(sv){
        gridMesh(carbon,22,5,(u,v)=>onFace(d*(.336+.142*v+.023*u),.144+.103*v,false,.04+.078*u));
        trace(paint,u=>onFace(d*(.51+.428*u),.146+.012*u,false,.09),.009);
      }
    }
    // Curved recessed headlight housings and separate LED optics.
    if(rs){
      // Conformal oval bezels around four recessed optical modules.
      const optic=(x,z,h)=>[d*(.669+.143*x-.017*z),.713+.116*z-.015*x+h,-1.938+.154*z+.035*x];
      // Bridge the regular lens perimeter down to the compound fender surface.
      gridMesh(paint,72,12,(u,v)=>{
        const x=cos(u*2*pi),z=sin(u*2*pi);
        const inner=optic(x*1.04,z*1.04,.009);
        const outer=over(-1.971+.273*z,d*(.715+.258*x-.025*z),.001);
        const t=v*v*(3-2*v);
        return [mix(inner[0],outer[0],v),mix(inner[1],outer[1],t),mix(inner[2],outer[2],v)];
      });
      const polar=(u,r,h)=>optic(r*cos(u*2*pi),r*sin(u*2*pi),h);
      gridMesh(carbon,72,6,(u,v)=>polar(u,1.054-.125*v,.005+.012*sin(pi*v)));
      gridMesh(lens,72,16,(u,v)=>polar(u,v,.012+.028*(1-v*v)));
      trace(silver,u=>polar(u,.96,.018),.0038,72);
      trace(graphite,u=>polar(u,.881,.027),.007,72);
      gridMesh(opticGlass,56,12,(u,v)=>polar(u,.849*v,.032+.009*(1-v*v)));
      for(const x of [-1,1])for(const y of [-1,1]){
        const projector=(u,r,h)=>optic(.387*x+r*cos(u*2*pi),.36*y+r*sin(u*2*pi),h);
        gridMesh(silver,32,5,(u,v)=>projector(u,.241*v,.044));
        gridMesh(lens,32,6,(u,v)=>projector(u,.204*v,.046+.013*(1-v*v)));
        trace(graphite,u=>projector(u,.162,.054),.004,32);
        gridMesh(white,24,3,(u,v)=>projector(u,.087*v,.061));
        trace(silver,u=>projector(.15+.39*u,.13,.059),.002,12);
      }
      const cover=glazed.clone();cover.opacity=.19;cover.roughness=.052;
      gridMesh(cover,72,18,(u,v)=>polar(u,v,.021+.072*(1-v*v)));
    }else{
      const lamp=(u,v,h=.015)=>{
        const z=sv?-2.225+.333*u+.111*v*(1-u):-2.143+.377*u;
        const x=sv?.644+.211*u:.528+.291*sin(2.09*u);
        return over(z,d*(x+(.5-v)*(sv?.028+.251*(1-u)**.68:.013+.255*sin(pi*u)**.68)),h);
      };
      gridMesh(lens,34,16,(u,v)=>lamp(u,v));
      const cover=glazed.clone();cover.opacity=.21;cover.roughness=.052;
      gridMesh(cover,42,16,(u,v)=>lamp(u,v,.026+.028*sin(pi*v)*sin(pi*u)));
      for(const e of [0,1])trace(carbon,v=>lamp(e,v),.006);
      for(const e of [0,1])trace(carbon,u=>lamp(u,e),.007);
      if(sv){
        // Forked light guide and a single recessed projector.
        trace(white,u=>lamp(.045+.324*u,.155+.33*u,.024),.009);
        trace(white,u=>lamp(.369+.483*u,.485-.22*u,.024),.009);
        trace(white,u=>lamp(.369-.215*u,.485+.406*u,.024),.009);
        for(let j=0;j<4;j++)oval(silver,...lamp(.045,.21+.15*j,.018),.009,.007,.009);
      }else{
        trace(white,u=>lamp(.026+.927*u,.18-.063*sin(pi*u),.026),.009);
        trace(white,u=>lamp(.953-.46*u,.18+.713*sin(u*pi/2),.027),.009);
        trace(paint,u=>lamp(.035+.427*u,.952-.273*u,.022),.013);
        trace(black,u=>lamp(.069+.39*u,.849-.254*u,.033),.005);
      }
      const optic=(u,v,h)=>lamp((sv?.48:.644)+.122*v*cos(u*pi*2),
        (sv?.716:.488)+.189*v*sin(u*pi*2),h);
      gridMesh(silver,32,5,(u,v)=>optic(u,v,.023));
      gridMesh(opticGlass,32,7,(u,v)=>optic(u,.823*v,.024+.011*(1-v*v)));
      trace(silver,u=>optic(u,.65,.031),.0017,28);
      trace(white,u=>optic(.49+.27*u,.53,.034),.002,12);
    }
    if(rs)for(let j=0;j<6;j++){
      const z=-1.486+j*.069;
      gridMesh(carbon,16,6,(u,v)=>over(z+v*.062,d*(.741+.176*u),.003+.024*v*sin(pi*u)));
      gridMesh(black,16,3,(u,v)=>over(z+.062,d*(.741+.176*u),.003+.024*v*sin(pi*u)));
    }
    const z=tail;
    if(sv){
      inset((u,v)=>onFace(d*(.058+.909*u),.464+u*.061+v*(.254-.038*u),true,.016),38,6);
      for(let j=0;j<3;j++){
        const x=.301+.196*j;
        for(const k of [-1,1])trace(lights,u=>onFace(d*(x+.103*u),.642+k*.059*u,true,.043),.011,9);
        trace(lights,u=>onFace(d*(x-.077*u),.642,true,.043),.012,9);
      }
    }else if(rs){
      trace(carbon,u=>onFace(d*u,.695+.014*u,true,.012),.049);
      trace(lights,u=>onFace(d*u,.706+.009*u,true,.053),.013);
      trace(lights,u=>onFace(d*(.644+.341*u),.682+.021*u,true,.052),.008);
      inset((u,v)=>onFace(d*(.707+.217*u),.281+u*.024+v*.146,true,.017),9,4);
    }else{
      const edge=(u,v)=>onFace(d*(.045+.926*u),.288+.131*u**5+v*(.438-.107*u**5),true,.018);
      inset(edge,38,11);
      const arc=[[.138,.711],[.552,.746],[.789,.757],[.923,.698],[.952,.563],[.858,.461],[.716,.408]];
      const path=arc.map(([x,y])=>onFace(x*d,y,true,.044));
      tube(carbon,path,.039);tube(lights,path.map(([x,y,z])=>[x,y,z+.037]),.012);
    }
    trace(carbon,u=>onFace(d*u,.225+.089*u**3,true,.019),.065);
    for(let j=0;j<4;j++){
      const x=d*(.182+j*.164);
      const depth=onFace(x,.15,true)[2];
      gridMesh(carbon,14,4,(u,v)=>[x,.109+v*.09+.035*u*u,depth+.058-.321*u]);
      tube(carbon,[[x,.105,depth+.058],[x,.106,depth-.069],[x,.14,depth-.258]],.007);
    }
  }
  function exhaust(x,y,r){
    const z=tail+.064;
    add(new T.CylinderGeometry(r,r,.117,48),carbon,x,y,z-.039).rotation.x=pi/2;
    add(new T.TorusGeometry(r,.009,10,48),silver,x,y,z+.019);
    add(new T.CircleGeometry(r*.896,48),black,x,y,z+.018);
  }
  if(p1)exhaust(0,.554,.106);
  else for(const d of [-1,1])exhaust(d*(sv?.151:.093),sv?.469:.282,sv?.085:.076);
  // Taper each diffuser vane to the curvature of the undertray.
  gridMesh(carbon,64,14,(u,v)=>{
    const p=onFace((u*2-1)*.963,.134+v*.052,true,.036);
    return [p[0],p[1]-.047*sin(v*pi),p[2]-.446*(1-v)];
  });
  for(const d of [-1,1]){
    const center=rs?.412:.455;
    inset((u,v)=>onFace(d*(center+.405*u),.281+.033*u+v*(rs?.109:.121),true,.019),18,4);
    trace(lights,u=>onFace(d*(.697+.151*u),.419+.018*u,true,.029),.009,16);
    if(sv){
      trace(paint,u=>onFace(d*(.334+.294*u),.439+.028*u,true,.024),.012);
    }
  }
  const branding=art.decal(sv?"Lamborghini":rs?"P O R S C H E":"McLaren","#090a0d","#eeeeee",rs?47:63);
  add(new T.PlaneGeometry(rs?.52:.324,.078),branding,0,sv?.655:rs?.61:.706,tail+.058);
  add(new T.PlaneGeometry(.364,.092),art.decal(sv?"SVJ   63":rs?"GT3   RS":"P1   01","#efede1","#171921",78),0,sv?.302:rs?.461:.346,tail+.055);
  // Body panel joints at the bumper, marker lights and carbon sill inlays.
  for(const d of [-1,1]){
    if(rs)trace(black,u=>over(nose+.209+.037*u,d*(.523+.477*u)),.0025);
    const marker=flank(-axle-.525,.296,d);
    oval(caliper,marker[0]+.005*d,marker[1],marker[2],.006,.011,.052);
    for(let j=0;j<3;j++){
      trace(carbon,u=>{
        const p=flank(axle+.482+u*.264,.32+j*.089,d);
        p[0]+=.009*d;p[1]+=.022*u;return p;
      },.008,16);
    }
    const p=flank(-.655,.183,d);
    oval(silver,p[0]+.007*d,p[1],p[2],.005,.014,.024);
  }
  // Wrap graphics onto the quarter panels so they follow the sheet metal.
  if(!distant&&!p1){
    const vinyl=art.decal(rs?"GT3 RS":"SVJ","#00000000",rs?"#ac1029":"#14151a",111);
    vinyl.side=T.DoubleSide;
    for(const d of [-1,1]){
      const side=(z,t,offset)=>{
        const p=flank(z,t,d);p[0]+=offset*d;return p;
      };
      if(rs){
        for(const [z0,z1] of [[-.798,-.542],[.365,.776]]){
          gridMesh(alloy,28,3,(u,v)=>side(mix(z0,z1,u),.627+.107*v,.013));
        }
      }
      const graphic=gridMesh(vinyl,44,8,(u,v)=>{
        const a=d>0?1-u:u;
        if(rs)return side(-.587+.99*a,.559+.239*v,.017);
        const p=deck(1.12+.631*a,d*(.893+.101*v));
        p[1]+=.006;p[0]+=d*.006;return p;
      });
      const uv=[];
      for(let j=0;j<=8;j++)for(let i=0;i<=44;i++)uv.push(i/44,1-j/8);
      graphic.geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    }
  }
  // Rear aerofoil with curved chord, end plates, struts and deck cooling slots.
  const wy=sv?1.061:rs?1.31:1.162,span=rs?1.005:sv?.972:.864;
  function wing(u,v){
    const a=u*2-1;
    return [span*a,wy+(p1?.062*cos(pi*a)**2-.023:sv?-.073*a*a:.016*a*a)+.036*(v-.36)**2-.012*sin(pi*v),1.798+.357*v+.094*a*a];
  }
  gridMesh(carbon,68,18,wing);
  trace(carbon,u=>wing(u,0),.014);
  trace(carbon,u=>wing(u,1),.016);
  if(!distant){
    gridMesh(carbon,68,12,(u,v)=>{
      const p=wing(u,v);p[1]-=.019+.018*sin(pi*v);return p;
    });
    trace(graphite,u=>{const p=wing(u,.96);p[1]+=.003;return p},.003,68);
  }
  if(rs)gridMesh(carbon,60,9,(u,v)=>{const p=wing(u,v);p[1]-=.088;return p});
  for(const d of [-1,1]){
    if(sv||rs){
      gridMesh(carbon,20,10,(u,v)=>[d*span,wy+(sv?-.098:-.063)+(sv?.091:.161)*v+.026*u,1.843+.465*u-.076*v]);
      tube(sv?paint:carbon,[[d*.421,.84,1.752],[d*.447,wy-.078,1.904],[d*.47,wy,1.975]],.034);
      tube(carbon,[[d*.421,.869,1.941],[d*.445,wy-.036,1.961]],.027);
    }else{
      box(carbon,.516*d,.978,1.971,.055,.327,.082);
      box(steel,.516*d,1.082,1.972,.036,.097,.086);
      trace(paint,u=>{const p=wing(u*.5+(d>0?.5:0),1);p[1]-=.014;return p},.009);
    }
    if(!distant){
      // Close the airfoil tips and fit hinge pins at each support.
      gridMesh(carbon,30,6,(u,v)=>{
        const p=wing(d>0?1:0,u);
        p[1]-=.021*v;return p;
      });
      const x=sv?.456:rs?.465:.516;
      const y=wing(.5+x/(2*span),.42)[1]-.033;
      box(carbon,d*x,y,1.966,.066,.071,.118);
      for(const z of [1.936,1.996]){
        add(new T.CylinderGeometry(.012,.012,.08,12),steel,d*x,y,z).rotation.z=pi/2;
      }
    }
    for(let j=0;j<(rs?10:7);j++){
      const z=rs?1.743+j*.037:1.518+j*.054;
      gridMesh(carbon,15,4,(u,v)=>over(z+v*.032,d*(.056+u*(rs?.415:.539)),.014+.015*v));
    }
  }
  // Tires and brakes use the steering pivot. Only the wheel and rotor spin.
  for(const d of [-1,1])for(const z of [-axle,axle]){
    const hub=wheelPivot(d,z),pivot=hub.parent,width=z<0?.128:.151;
    const ring=(m,r,s,x)=>{add(new T.TorusGeometry(r,s,distant?4:8,distant?28:80),m,d*x,0,0,hub).rotation.y=pi/2};
    const disc=(m,r,h,x,n=64)=>{add(new T.CylinderGeometry(r,r,h,n),m,d*x,0,0,hub).rotation.z=pi/2};
    const section=[[-1,.264],[-1.036,.286],[-1.01,.317],[-.94,.342],[-.774,.355],[.774,.355],[.94,.342],[1.01,.317],[1.036,.286],[1,.264]];
    for(let j=0;j<section.length-1;j++){
      gridMesh(rubber,104,3,(u,v)=>{
        const [x,r]=section[j],[xx,rr]=section[j+1],a=u*2*pi;
        return [mix(x,xx,v)*width,mix(r,rr,v)*sin(a),mix(r,rr,v)*cos(a)];
      },false,hub);
    }
    // Recessed lateral tread pattern and concentric shoulder ridges.
    if(!distant)for(let i=0;i<54;i++)for(const side of [-1,1]){
      gridMesh(black,7,2,(u,v)=>{
        const a=(i+.06*v+.19*u)*pi/27,r=.35518-.007*pow(u,9);
        return [width*side*(.425+.446*u),r*sin(a),r*cos(a)];
      },false,hub);
    }
    if(!distant)for(let j=-2;j<3;j++)ring(black,.354,.0029,width*j*.303);
    ring(black,.323,.002,width);ring(black,.284,.003,width*1.039);
    ring(alloy,.257,.014,width);ring(alloy,.266,.003,width+.009);
    disc(black,.258,.131,width-.132);
    disc(steel,.216,.022,width-.064);
    ring(silver,.213,.003,width-.052);
    disc(carbon,.111,.032,width-.047);
    if(!distant)for(let j=0;j<40;j++)for(let k=0;k<3;k++){
      const a=pi*(j+k*.26)/20,r=.147+.024*k;
      add(new T.CircleGeometry(.005,7),black,d*(width-.051),sin(a)*r,cos(a)*r,hub).rotation.y=d*pi/2;
    }
    oval(caliper,d*(width-.043),.015,z<0?.169:-.169,.032,.114,.05,pivot);
    if(!distant){
      // Turned rotor edges, bell fasteners, valve stem and caliper bridge.
      for(const r of [.123,.129,.207])ring(steel,r,.0018,width-.051);
      for(let j=0;j<12;j++){
        const a=pi*j/6;
        add(new T.CylinderGeometry(.006,.006,.009,6),silver,d*(width-.038),.098*sin(a),.098*cos(a),hub).rotation.z=pi/2;
      }
      for(const side of [-1,1])oval(caliper,d*(width-.037),.015+.053*side,z<0?.168:-.168,.033,.049,.047,pivot);
      add(new T.CylinderGeometry(.006,.007,.035,10),black,d*width,-.238,0,hub);
      add(new T.CylinderGeometry(.007,.007,.011,10),silver,d*width,-.222,0,hub);
    }
    const count=rs?10:sv?5:6;
    for(let j=0;j<count;j++)for(const q of [-1,1]){
      const a=2*pi*j/count;
      gridMesh(alloy,24,12,(u,v)=>{
        const branch=sv?.049+.282*clamp((u-.23)*1.72,0,1):
          rs?.044+.157*u**1.43:.081+.13*u;
        const r=.042+.218*u,angle=a+q*branch+(p1?.038*u:0);
        const w=(rs?.008:sv?.013:.009)*(1.56-.62*u)*cos(v*2*pi);
        return [d*(width+.014-.032*sin(pi*u)+.012*sin(v*2*pi)),r*cos(angle)-w*sin(angle),r*sin(angle)+w*cos(angle)];
      },false,hub);
    }
    if(!distant){
      ring(graphite,.274,.0025,width+.005);
      ring(alloy,.247,.003,width+.002);
      if(sv)for(let j=0;j<count;j++){
        const a=2*pi*j/count;
        for(const sign of [-1,1]){
          const points=[[.138,.161],[.179,.257],[.225,.333],[.254,.331]];
          tube(steel,points.map(([r,t])=>{
            const b=a+sign*t,u=(r-.042)/.218;
            return [d*(width+.026-.032*sin(pi*u)),r*cos(b),r*sin(b)];
          }),.0026,hub,9);
        }
        const p=a+pi/count;
        tube(alloy,[-1,0,1].map(q=>[d*(width-.002),.213*cos(p+q*.306),.213*sin(p+q*.306)]),.008,hub,8);
      }
      // Stationary brake bridge, visible through the spinning spokes.
      for(const q of [-1,1]){
        box(caliper,d*(width-.025),q*.054,(z<0?1:-1)*.169,.014,.083,.067,pivot);
        box(steel,d*(width-.016),q*.056,(z<0?1:-1)*.169,.004,.006,.036,pivot);
      }
      disc(rs?steel:graphite,.029,.056,width,12);
      disc(black,.021,.058,width,24);
      ring(steel,.022,.002,width+.029);
    }
    disc(alloy,.064,.037,width);disc(black,.038,.05,width);
    ring(rs?black:steel,.034,.004,width+.026);
    for(let i=0;i<5;i++){
      const a=2*pi*i/5;
      add(new T.CylinderGeometry(.007,.007,.012,6),silver,d*(width+.023),.049*sin(a),.049*cos(a),hub).rotation.z=pi/2;
    }
  }
  // Batch rigid pieces using the same finish, preserving separate steering and spin axes.
  function batch(parent){
    const groups=new Map();
    for(const child of [...parent.children]){
      if(!child.isMesh){batch(child);continue}
      if(child.material.map||steeringParts.includes(child))continue;
      if(!groups.has(child.material))groups.set(child.material,[]);
      groups.get(child.material).push(child);
    }
    for(const [material,parts] of groups){
      let count=0,indices=0;
      for(const part of parts){count+=part.geometry.attributes.position.count;indices+=part.geometry.index?.count??part.geometry.attributes.position.count}
      const position=new Float32Array(count*3),normal=new Float32Array(count*3),index=count>65535?new Uint32Array(indices):new Uint16Array(indices);
      let i=0,k=0;
      for(const part of parts){
        part.updateMatrix();const geo=part.geometry;geo.applyMatrix4(part.matrix);
        const {position:p,normal:n}=geo.attributes;position.set(p.array,3*i);normal.set(n.array,3*i);
        const a=geo.index?.array;
        for(let j=0;j<(a?.length??p.count);j++)index[k++]=i+(a?a[j]:j);
        i+=p.count;parent.remove(part);geo.dispose();
      }
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.BufferAttribute(position,3));g.setAttribute("normal",new T.BufferAttribute(normal,3));
      g.setIndex(new T.BufferAttribute(index,1));
      const m=add(g,material,0,0,0,parent);m.castShadow=material===paint||material===rubber||material===carbon;
    }
  }
  batch(root);
  return {root,wheels,paint,lights,rubber,carbon,leather,glazed,steeringParts};
}


