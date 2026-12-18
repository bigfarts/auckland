// archAisle is already batched with lamps and indoor portals. Reserve
// negative U ranges for display plinths, floors, ceiling tiles and stock.
// All fittings reuse the shopfront atlas. One extra sampler in the aisle
// pass only. Unmarked arcade floor and vestibule UVs are unchanged.
export const fitoutShader=`
  vec2 aislePoint=vec2(-hallUV.x,hallUV.y);
  float finish=floor(aislePoint.x/128.);
  aislePoint.x-=128.*finish;
  bool imageA=(finish>=8.&&finish<40.)||finish>=64.;
  vec3 tint=vColor.rgb;
  vec2 d=clamp(.53*fwidth(aislePoint),vec2(.0006),vec2(.22));
  float upLight=.44;
  float trading=smoothstep(6.42,8.38,localHours)-smoothstep(20.42,22.08,localHours);
  float activeAisle=.241+.759*max(trading,.0);
  if(!imageA&&(finish>=40.||finish==7.)){
    // Grazing textile fibres, the piping of a cushion and a broad
    // sheen from the ceiling. Derivatives fade the thread pattern at
    // distance instead of leaving a moving moiré on a shopfront.
    vec3 normalA=transpose(mat3(viewMatrix))*normal;
    float topA=max(.0,normalA.y);
    float wrapLight=.144+.167*topA+.043*normalA.z-.029*normalA.x;
    float edgeA=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.3);
    vec2 weave=aislePoint*vec2(617.,659.);
    float detailA=1.-smoothstep(.0013,.009,max(d.x,d.y));
    float thread=sin(weave.x)*sin(weave.y)*.079+.045*cos(weave.x*.41+weave.y*.51);
    if(finish==40.){
      float woodline=aislePoint.x+.003*cos(aislePoint.y*13.7);
      float grainA=.054*sin(woodline*252.)+.029*sin(woodline*411.);
      tint*=1.+detailA*grainA;
      upLight=wrapLight+.028;
    }else{
      float crease=cos(aislePoint.x*44.71+1.3*sin(aislePoint.y*2.91));
      float ripples=sin(aislePoint.x*113.89+sin(aislePoint.y*13.91));
      float smoothA=1.-smoothstep(.009,.049,d.x+d.y);
      float fabric=1.+detailA*thread+smoothA*(.068*crease+.029*ripples);
      if(finish==41.){
        vec2 quilt=mat2(.7071,-.7071,.7071,.7071)*aislePoint/.123;
        vec2 grooves=.5-.5*cos(quilt*6.283);
        fabric*=1.-.193*smoothA*pow(max(grooves.x,grooves.y),5.);
      }
      if(finish==43.)fabric+=smoothA*.122*crease;
      tint*=max(.54,fabric);
      upLight=wrapLight+.063+.079*edgeA;
    }
  }else if(finish>=8.){
    vec2 origin=stockOrigin(finish-(finish>=64.?64.:8.));
    vec2 cell=stockCell;
    vec2 coords=clamp(aislePoint,vec2(.0039,.0078),vec2(.9961,.9922));
    // Keep ink and jar rims clear when the viewer is closer than a
    // metre from the window. Limit the correction to magnified texels.
    bool goodsA=finish==9.||finish==15.||finish==28.||finish==34.;
    if(goodsA){
      vec2 extentA=vec2(textureSize(shopStock,0))*cell;
      vec2 weightA=1.-smoothstep(vec2(.472),vec2(1.31),2.*d*extentA);
      vec2 fractionA=fract((origin+coords)*extentA-.5);
      coords+=.84*weightA*fractionA*(1.-fractionA)*(2.*fractionA-1.)/extentA;
    }
    vec4 art=textureGrad(shopStock,(origin+coords)*cell,
      dFdx(aislePoint)*cell,dFdy(aislePoint)*cell);
    tint*=mix(vec3(.091,.086,.078),art.rgb,art.a);
    // Under-shelf lighting in a chiller or product display.
    upLight=goodsA?.376:.293;
  }else if(finish>=5.){
    // A continuous diffuser and warm textile pendant shade.
    float lens=finish==5.?1.:.49;
    tint*=1.-.094*abs(2.*fract(aislePoint.y)-1.);
    upLight=lens;
    outgoingLight*=.103;
  }else{
    vec2 q=aislePoint/(finish==2.?vec2(.503):vec2(.601));
    vec2 f=abs(fract(q-.5)-.5);
    vec2 a=smoothstep(vec2(.0012),vec2(.004)+d,min(f,vec2(.5)));
    float noiseA=fract(52.982*fract(dot(floor(aislePoint*162.),vec2(.06711,.00584))));
    float fine=1.-smoothstep(.008,.057,d.x+d.y);
    float grit=1.+fine*(noiseA-.5)*(finish==2.?.361:.157);
    float seam=.879+.121*a.x*a.y;
    vec2 lamp=abs(fract(aislePoint/vec2(2.44,2.76)+.5)-.5)*vec2(2.44,2.76);
    float pool=1./(1.+1.88*dot(lamp,lamp));
    if(finish==1.||finish==2.){
      float fibre=finish==2.?mix(.924,1.,step(1.,mod(dot(floor(q),vec2(1.)),2.))):1.;
      tint*=grit*seam*fibre;
      upLight=.157+.124*pool;
    }else if(finish==3.){
      tint*=grit*seam;
      upLight=.083+.124*pool;
    }else{
      vec2 marginA=.5-abs(aislePoint-.5);
      float contactA=smoothstep(.004,.202,min(marginA.x,marginA.y));
      tint*=grit*(1.-.864*contactA);
      upLight=.172;
      outgoingLight*=1.-.914*contactA;
    }
  }
  // Practical lighting is sheltered from cloud cover. A dark closed
  // showroom still receives exterior illumination and a low safety light.
  vec3 lampA=tint*vec3(1.,.969,.898)*upLight;
  vec3 directA=outgoingLight*(imageA?.045:.328);
  outgoingLight=directA+lampA+luminous(lampA*activeAisle);
`
