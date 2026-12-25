"use strict";
// Linear-light render, quarter-resolution bloom, depth-aware contact and film response.
function compositor(T,renderer,scene,camera){
  const supported=renderer.capabilities.isWebGL2&&renderer.extensions.has("EXT_color_buffer_float");
  windshield.supported=supported;
  const target=(depth=false)=>new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthBuffer:depth,depthTexture:depth?new T.DepthTexture(1,1,T.UnsignedIntType):null
  });
  const frame=target(true),light=target(),blur=target(),quadScene=new T.Scene();
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2));
  quadScene.add(quad);
  const px=new T.Vector2(),step=new T.Vector2();
  function pass(code,params){
    const uniforms={};
    for(const [name,value] of Object.entries(params))uniforms[name]={value};
    return new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 v;\n'+code});
  }
  const glass=new T.CanvasTexture(windshield.layer);
  let glassWidth=0,glassHeight=0;
  glass.generateMipmaps=false;glass.minFilter=T.LinearFilter;
  const glow=pass(`
    uniform sampler2D source;
    uniform vec2 stepSize;
    uniform bool extract;
    vec3 tap(vec2 p){
      vec3 c=min(texture2D(source,p).rgb,vec3(9.));
      if(!extract)return c;
      float lum=max(c.r,max(c.g,c.b));
      return c*smoothstep(.72,2.3,lum);
    }
    void main(){
      vec3 sum=tap(v)*.227027;
      for(int s=-1;s<=1;s+=2){
        vec2 a=float(s)*stepSize;
        sum+=tap(v+a*1.384615)*.316216+tap(v+a*3.230769)*.07027;
      }
      gl_FragColor=vec4(sum,1.);
    }`,{source:frame.texture,stepSize:step,extract:true});
  const color=pass(`
    uniform sampler2D image,depthMap,bloom,glass;
    uniform bool wet;
    uniform vec2 px;
    uniform vec2 clipPlane;
    uniform float speed,exposure,night,full,ultra;
    uniform vec3 grade;
    float distanceAt(vec2 p){
      return clipPlane.x/(1.-texture2D(depthMap,p).r*(1.-clipPlane.x/clipPlane.y));
    }
    float brightness(vec3 c){
      float l=dot(c,vec3(.2126,.7152,.0722));
      return sqrt(l/(1.+l));
    }
    // Follow the edge tangent so thin wires remain legible against the sky.
    vec3 edgeResolve(vec2 uv,vec3 center){
      vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
      float n=brightness(texture2D(image,uv+y).rgb),s=brightness(texture2D(image,uv-y).rgb);
      float e=brightness(texture2D(image,uv+x).rgb),w=brightness(texture2D(image,uv-x).rgb);
      float lum=brightness(center);
      float low=min(lum,min(min(n,s),min(e,w))),high=max(lum,max(max(n,s),max(e,w)));
      float contrast=high-low;
      if(contrast<max(.046,.18*high))return center;
      vec2 tangent=vec2(n-s,w-e);
      tangent/=max(.01,length(tangent));
      vec2 delta=tangent*px*.77;
      vec3 pair=.5*(texture2D(image,uv+delta).rgb+texture2D(image,uv-delta).rgb);
      float detail=abs(lum-.25*(n+s+e+w))/contrast;
      return mix(center,pair,clamp(.25+detail*.62,.28,.81));
    }
    float noise2(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){
      vec2 offset=v-vec2(.5,.51);
      float d=distanceAt(v);
      vec3 c=texture2D(image,v).rgb;
      if(d>1.55)c=edgeResolve(v,c);
      float strength=speed*smoothstep(.215,.59,length(offset))*smoothstep(2.,7.,d);
      if(strength>.002){
        for(int j=1;j<=5;j++)c+=texture2D(image,v-offset*(.004*float(j)*strength)).rgb;
        c/=6.;
      }
      if(full>.5&&d<65.){
        float occ=0.;
        float a=noise2(gl_FragCoord.xy)*6.283;
        vec2 axis=vec2(cos(a),sin(a));
        float radius=clamp(.082*float(textureSize(depthMap,0).y)/d,2.,16.);
        for(int j=0;j<6;j++){
          axis=mat2(.5,.866025,-.866025,.5)*axis;
          vec2 r=axis*px*radius*(.38+.12*float(j));
          float l=distanceAt(v+r),h=distanceAt(v-r);
          float curve=d-(l+h)*.5;
          occ+=smoothstep(.008,.075,curve)*(1.-smoothstep(.18,.86,max(abs(l-d),abs(h-d))));
        }
        c*=1.-.079*occ;
      }
      vec3 halo=texture2D(bloom,v).rgb;
      if(ultra>.5){
        // Blend a wider highlight halo without lifting the black level.
        vec2 reach=px*vec2(16.,9.);
        vec3 wide=texture2D(bloom,v+reach).rgb+texture2D(bloom,v-reach).rgb;
        reach.y=-reach.y;
        wide+=texture2D(bloom,v+reach).rgb+texture2D(bloom,v-reach).rgb;
        halo+=.076*wide;
      }
      c+=halo*mix(.15,.34,night);
      if(wet&&d>.68&&v.y>.35){
        vec4 bead=texture2D(glass,v);
        if(bead.a>.01){
          if(bead.b<.48)c=mix(c,bead.rgb*.18,bead.a);
          else{
            vec2 n=bead.rg*2.-1.;
            float height=clamp((bead.b-.608)*2.55,0.,1.);
            vec2 aspect=vec2(px.x/px.y,1.);
            // Refract the scene back towards the lens centre. A second
            // sample picks up the bright sky or street lamps on the rim.
            vec2 uv=clamp(v-n*aspect*(.012+.034*height),.001,.999);
            vec3 lens=texture2D(image,uv).rgb+.34*texture2D(bloom,uv).rgb;
            vec2 reflected=clamp(v+aspect*vec2(n.x*.08,.11-n.y*.13),.001,.999);
            vec3 light=min(vec3(4.),texture2D(image,reflected).rgb+.55*texture2D(bloom,reflected).rgb);
            float rim=1.-smoothstep(.12,.66,height);
            float glint=1.-smoothstep(.04,.27,length(n-vec2(-.32,.54)));
            vec3 water=lens*(.93-.52*rim)+light*(.055+.35*rim+.82*glint);
            water+=vec3(.78,.9,1.)*(.24*glint+.15*max(0.,-n.y)*rim);
            c=mix(c,water,.84*bead.a);
          }
        }
      }
      c*=exposure*grade;
      c*=1.-.36*dot(offset,offset);
      // Filmic highlight roll-off, with luminance-dependent saturation.
      c=max(vec3(0.),c-.003);
      c=c*(1.63*c+.24)/(c*(1.59*c+.88)+.27);
      float y=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(y),c,1.065);
      c+=vec3(.003,.007,.014)*(1.-smoothstep(0.,.2,y));
      gl_FragColor=vec4(clamp(c,0.,1.),1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(noise2(gl_FragCoord.xy)-.5)/255.;
    }`,{clipPlane:new T.Vector2(),glass,wet:false,image:frame.texture,depthMap:frame.depthTexture,bloom:blur.texture,px,ultra:0,speed:0,night:0,full:1,exposure:1,grade:new T.Vector3()});
  const size=new T.Vector2();
  function draw(material,dest){
    quad.material=material;renderer.setRenderTarget(dest);renderer.render(quadScene,screen);
  }
  let previous=-1;
  return function composite(show,view=scene,lens=camera,driver=null){
    windshield.composited=supported&&quality!==0;
    if(!supported||quality===0){renderer.render(view,lens);return}
    renderer.getDrawingBufferSize(size);
    const w=size.x,h=size.y;
    if(frame.width!==w||frame.height!==h||previous!==quality){
      previous=quality;
      frame.dispose();frame.samples=quality>=2?Math.min(4,renderer.capabilities.maxSamples):0;
      frame.setSize(w,h);light.setSize(Math.ceil(w/4),Math.ceil(h/4));blur.setSize(light.width,light.height);
      px.set(1/w,1/h);
    }
    renderer.setRenderTarget(frame);renderer.render(view,lens);
    const g=glow.uniforms;
    g.source.value=frame.texture;g.extract.value=true;step.set(1/light.width,0);draw(glow,light);
    g.source.value=light.texture;g.extract.value=false;step.set(0,1/light.height);draw(glow,blur);
    const u=color.uniforms;
    u.clipPlane.value.set(lens.near,lens.far);
    u.wet.value=!driver&&windshield.wet;
    if(windshield.dirty){
      const {width,height}=windshield.layer;
      if(width!==glassWidth||height!==glassHeight){
        glass.dispose();glassWidth=width;glassHeight=height;
      }
      glass.needsUpdate=true;
    }
    u.ultra.value=Number(quality===3);
    u.speed.value=show||paused?0:(clamp((car.v-22)/52,0,1)+.46*car.boostFx*clamp(car.v/34,0,1))*(quality===3?.54:1);
    u.night.value=Number(!garage&&route===2);u.full.value=Number(quality>=2);
    u.exposure.value=garage?1.15:[1.06,1.12,1.19,1.08,1.04,1.07][route];
    u.grade.value.set(...[[1.04,1.01,.99],[1.04,1,.96],[1,.99,1.035],[.99,1.02,1.08],[1.035,1.01,.975],[1.04,1,.98]][garage?0:route]);
    if(driver){
      u.speed.value=paused?0:clamp((Math.abs(driver.v)-31)/55,0,1)*.45;
      u.night.value=0;u.exposure.value=1.06;u.grade.value.set(1.035,1.012,1.0);
    }
    draw(color,null);
  };
}

