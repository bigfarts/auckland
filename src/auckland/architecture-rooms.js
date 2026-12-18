// A terrace door and a little sash should not see the same room through
// different aspect ratios. Pack metre dimensions and a stable room number
// into integer multiples of two on the existing UV channel. Original UVs
// in [0,1] still address the aperture. An awning light inherits its parent
// coordinates even when opened. No extra buffer or texture is required.
import {hash} from './world.js'
import {windowTreatments} from './architecture-textiles.js'

export function roomCoordinates(b,from,m,win){
  const pane=b.batches.get('housePane')
  if(!pane||pane.u.length===from)return
  const {u,p}=pane
  const key=hash(win.x,win.y,m.id+364+(m.roomSalt||0))&1023
  const shape=m.period==='villa'?1:m.bungalow?2:m.modern?3:0
  const room=2*(1+key+1024*shape+(win.sliding?4096:0)+(win.obscure?8192:0))
  for(let i=from;i<u.length;i+=8){
    const at=i*1.5
    const width=Math.hypot(p[at]-p[at+3],p[at+2]-p[at+5])
    const height=Math.hypot(p[at]-p[at+9],p[at+1]-p[at+10],p[at+2]-p[at+11])
    const W=Math.min(127,Math.round(24*width/Math.max(.02,u[i+2]-u[i])))
    const H=Math.min(95,Math.round(24*height/Math.max(.02,u[i+7]-u[i+1])))
    // The top nine whole bits of a Float32 are free on a full sheet.
    // Partial panes need the fractional V coordinate, including sashes
    // and tilted fanlights. Keep their original precision and tenant ID.
    const bars=i===from&&u[i+1]===0&&u[i+7]===1?win.glassBars||0:0
    const tag=2*(1+W+128*H+16384*bars)
    // A raised sash looks into the very same room. Preserve its key
    // and encode the unglazed portion in the next aperture type bit.
    const gap=u[i+1]===-2
    for(let j=i;j<i+8;j+=2){
      u[j]+=room+(gap?32768:0)
      u[j+1]+=tag+(gap?2:0)
    }
  }
}

export const apertureVertex=`
  #include <begin_vertex>
  vec2 fields=floor(.5*uv);
  casement=uv-2.*fields;
  vec2 code=max(fields-1.,vec2(0.));
  float bars=floor(code.y/16384.);
  vec2 metres=mod(vec2(code.y,floor(code.y/128.)),128.)/24.;
  roomData=vec4(mod(code.x,1024.),floor(code.x/1024.),metres+8.*vec2(mod(bars,8.),floor(bars/8.)));
`

// Room intersection, return-wall shadows, furniture, sheers and fittings.
// Geometry and exposure are in metres and scene-linear RGB, respectively.
// A small angular lobe and the rolling street reflection are added on the
// outside of the glass after evaluating the room.
export const roomInterior=`
  vec3 outM=normalize(transpose(mat3(viewMatrix))*normal);
  vec3 upM=vec3(0.,1.,0.);
  vec3 spanM=normalize(cross(upM+vec3(.00001,0.,0.),outM));
  vec3 toEye=normalize(transpose(mat3(viewMatrix))*vViewPosition);
  float facing=max(.074,abs(dot(toEye,outM)));
  vec2 ray=-vec2(dot(toEye,spanM),toEye.y)/facing;
  vec2 st=casement-.5;
  bool measured=roomData.z>.031;
  float keyM=measured?floor(roomData.x+.5):floor(1024.*fract(dot(vColor.rgb,vec3(53.474,147.592,69.557))));
  bool openSash=roomData.y>=16.;
  float typeM=mod(floor(roomData.y+.5),16.);
  bool doorM=mod(typeM,8.)>=4.;
  bool obscureM=typeM>=8.;
  bool sashM=mod(typeM,4.)==1.;
  bool metalM=mod(typeM,4.)==3.;
  float seed=tenantRandom(vec2(keyM+.37,.731));
  float dye=tenantRandom(vec2(7.04,keyM+.22));
  float weave=tenantRandom(vec2(keyM+.52,19.728));
  vec2 opening=measured?mod(roomData.zw,8.):vec2(1.771,1.518);
  vec2 barsM=floor(roomData.zw/8.);
  float baysM=barsM.x<4.?1.+barsM.x:1.;
  float offsetM=barsM.x<4.?0.:.5+(barsM.x<6.?-1.:1.)*(2.+mod(barsM.x,2.))/16.;
  float railM=sashM?.5:barsM.y/64.;
  vec2 origin=vec2((seed-.5)*.473,doorM?-.133:.136-.131*weave);
  vec2 metric=st*opening+origin;
  vec2 interiorHalf=max(.5*opening+abs(origin)+vec2(.294,.066),vec2(1.738+.637*dye,1.28+(sashM?.217:.084)));
  vec2 reach=(interiorHalf-metric*sign(ray))/max(abs(ray),vec2(.00003));
  float depthM=3.194+1.096*seed;
  float back=min(depthM,min(reach.x,reach.y));
  vec2 hit=metric+back*ray;
  vec2 aa=clamp(fwidth(casement),vec2(.0001),vec2(.077));
  float pix=clamp(dot(aa,opening)*.51,.002,.091);
  // Remove the low glazing tint from the direct term before tracing
  // sunlight onto cloth. The original shadow map still shades the opening.
  vec3 daylight=reflectedLight.directDiffuse/max(vec3(.039),vColor.rgb);
  float sunlit=smoothstep(.022,.793,dot(daylight,vec3(.26,.663,.077)));
  float side=step(reach.x,min(reach.y,depthM));
  float ceiling=step(reach.y,min(depthM,reach.x))*step(0.,hit.y);
  float floorHit=step(reach.y,min(depthM,reach.x))*(1.-step(0.,hit.y));
  float wallHit=1.-ceiling-floorHit;
  float along=mix(hit.x,back-depthM*.516,side);
  float wallEdge=min(interiorHalf.y-abs(hit.y),mix(interiorHalf.x-abs(hit.x),depthM-back,side));
  float enclosure=.571+.429*smoothstep(.015,.524,wallEdge);
  float roomAO=mix(1.,enclosure,wallHit)*(.643+.357*smoothstep(.024,.671,back));
  float paintLight=.784+.329*dye;
  vec3 plaster=mix(vec3(.022,.024,.024),vec3(.039,.033,.026),seed);
  vec3 colour=plaster*paintLight*(1.-.313*side);
  colour=mix(colour,vec3(.057,.054,.049)*(.741+.317*weave),ceiling);
  colour=mix(colour,vec3(.016,.011,.008),floorHit);

  // Opaque curtain panels hide the furniture behind them. Resolve
  // coverage first and keep transmission through fabric at night.
  ${windowTreatments}

  // Original light bakes. Place furniture relative to a real floor,
  // and preserve silhouettes in front of the solid side and rear walls.
  float roomDetail=1.-smoothstep(.021,.065,pix);
  vec3 furnishing=vec3(1.);
  if(roomDetail>.001&&!obscureM&&(fabric<1.||nightLevel>.002)){
    float plan=floor(3.*fract(keyM*.61803399));
    float seatingM=weave<.247||plan==1.?58.:59.;
    float flipM=seed<.5?1.:-1.;
    float translation=(fract(keyM*.87635)-.5)*.813;
    vec2 anchor=vec2(metric.x*flipM+translation,metric.y+interiorHalf.y);
    vec2 slope=ray*vec2(flipM,1.);
    vec4 fitM=fitWall(plan,anchor,slope,depthM,back);
    bool cabinetM=fitM.w>.5;
    float rearM=cabinetM?1.:wallHit*(1.-side);
    float rearSpan=pix*(.919+.279*length(ray));
    // The orthogonal return is a separate wall. Crop a doorway or a
    // bookcase reveal near the far corner. A third of returns are bare.
    if(!cabinetM&&side>.5&&wallHit>.5&&dye>.331){
      float nearEnd=depthM-back;
      plan=dye>.751?1.:2.;
      fitM.xy=vec2(plan==1.?2.334-nearEnd:nearEnd-2.477,hit.y+interiorHalf.y);
      rearM=1.-smoothstep(1.951,2.517,nearEnd);
      rearSpan*=1.27;
    }
    if(rearM>.001){
      vec4 panelM=homeLayer(55.+plan,fitM.xy,rearSpan);
      float warmthM=fract(keyM*.137499);
      vec3 warmM=mix(vec3(.926,1.02,1.092),vec3(1.091,.987,.843),warmthM);
      float cheekM=fitM.w==2.?.634:fitM.w==4.?.463:1.;
      vec3 albedoM=panelM.rgb*warmM*cheekM;
      if(fitM.w==3.)albedoM=plan==0.?vec3(.754,.714,.667):vec3(.478,.278,.143);
      if(fitM.w==4.)albedoM=vec3(.116,.103,.096);
      float edgeM=1.-smoothstep(2.43,2.565,abs(fitM.x));
      float blendM=roomDetail*rearM*edgeM;
      vec3 wallsM=(vec3(.0037)+.068*albedoM)*(1.-.249*side)*paintLight;
      colour=mix(colour,wallsM,blendM);
      furnishing=mix(furnishing,vec3(.088)+albedoM*1.267,blendM);
    }

    // The furnishings on the near plane reveal the wall behind them
    // as the observer walks past. Do not project them through a side.
    float frontD=1.118+.888*dye;
    if(frontD<back-.016){
      vec2 frontM=anchor+frontD*slope;
      frontM.x-=translation*1.678;
      frontM.x*=weave<.537?-1.:1.;
      vec4 piece=homeLayer(seatingM,frontM,pix*1.077);
      float overlap=1.-smoothstep(2.34,2.541,abs(frontM.x));
      float maskM=roomDetail*overlap*piece.a;
      vec3 fabricTone=mix(vec3(.711,.939,1.081),vec3(1.131,.821,.602),seed);
      vec3 frontFinish=piece.rgb*fabricTone+vec3(.017);
      colour=mix(colour,frontFinish*(.083+.029*weave),maskM);
      furnishing=mix(furnishing,frontFinish*1.147,maskM);
    }
  }
  colour*=roomAO;

  // Ceiling and pendant lights are physical volumes in the room. During
  // the day only the shade reflects the ambient sky. At night a diffuser
  // receives emission from that room's own occupancy schedule.
  float light=0.;
  if(dye>.718&&(fabric<1.||nightLevel>.002)){
    vec2 lampM=metric+ray*(1.604+seed)-vec2(.682-1.773*weave,.803+.123*dye);
    float radius=.138-.227*lampM.y;
    float shadeM=max(abs(lampM.y)-.094,abs(lampM.x)-radius);
    float coverM=(1.-smoothstep(-pix,pix,shadeM))*step(1.557+seed,back);
    float cord=(1.-smoothstep(.003,.006+pix,abs(lampM.x)))*step(.091,lampM.y)*step(1.607+seed,back);
    colour=mix(colour,vec3(.071,.055,.035)*(.914+.384*lampM.y),coverM);
    colour*=1.-.447*cord;
    light=coverM*(.56+.674*(1.-smoothstep(-.101,-.022,lampM.y)));
  }

  colour=mix(colour,clothLight,fabric);
  colour=mix(colour,vec3(.127,.124,.118)*(.764+.566*beam),scrim);

  // Intersect the sight line with the inner edge of the lining. Its
  // return hides cloth, lamps and room surfaces at oblique angles, but
  // leaves the reflection on the front of the glass undisturbed.
  float roomView=1.;
  if(measured&&!obscureM){
    vec2 atLining=st*opening+ray*min(.098,depthC-.008);
    vec2 clearance=.5*opening-.018-abs(atLining);
    float insideM=min(clearance.x,clearance.y);
    roomView=smoothstep(-pix*.61,pix*.61,insideM);
    float sillM=clearance.y<clearance.x?(atLining.y>0.?.47:1.78):1.;
    vec3 liningM=vec3(.043,.041,.038)*sillM*(.744+.429*sunlit);
    float occlusion=.532+.468*smoothstep(-.01,.128,insideM);
    colour=mix(liningM,colour*occlusion,roomView);
  }
  // Each sheet bows slightly between its own supports. Keep the
  // reflected environment and Fresnel energy continuous within a pane.
  float paneX=fract(casement.x*baysM-offsetM)-.5;
  vec3 reflection=reflect(-toEye,outM);
  reflection+=(metalM?.0016:.0038)*(spanM*paneX+upM*(st.y+.329*paneX));
  float gloss=.00258+.00247*seed;
  float patterned=1.;
  if(obscureM){
    // Rolled glass in the leaf, fanlight and side lights. Filter narrow
    // flutes into the diffuse transmission at normal walking distance.
    float detailGlass=1.-smoothstep(.002,.013,pix);
    vec2 ripple=sin(metric*vec2(483.,518.)+sin(metric.yx*91.3)*1.716);
    float flutes=mix(ripple.x*ripple.y,sin(437.*metric.x),step(.636,seed));
    patterned=1.+detailGlass*.17*flutes;
    reflection+=detailGlass*(spanM*flutes+upM*ripple.x*.41)*.009;
    colour=mix(colour,vColor.rgb*(.216+.091*sunlit),.833)*patterned;
    gloss=.0031+.0032*dye;
  }
  vec3 glow=min(vec3(4.1),windowView(reflection,outM,vViewPosition,gloss));
  if(weatherMode<.5)glow=max(glow,vec3(.176,.264,.335)*smoothstep(.03,.69,reflection.y));
  // The rear coating in a sealed unit contributes less reflection
  // than two more fully transparent interfaces. The diffuse veil of
  // exposed panes is strongest at high sky angles.
  float layers=metalM?2.39+.449*dye:sashM?1.947:1.983+.242*seed;
  float openM=smoothstep(.032,.377,reflection.y)*smoothstep(.027,.39,glow.b-glow.r);
  float energyM=dot(glow,vec3(.221,.695,.084));
  glow=mix(glow,vec3(energyM),(.293+.217*weave)*openM);
  float coat=paneReflectance(facing,layers);
  vec3 glazing=mix(vec3(.817,.953,.967),vec3(1.,.992,.941),dye);
  outgoingLight=(.105*outgoingLight+colour)*(1.-coat)+glazing*glow*coat;
  float litPane=smoothstep(.002,.184,sunlit)*smoothstep(.001,.153,NdotL);
  outgoingLight+=sunnyPane(reflection,facing,.124,litPane)*.684;
  if(openSash){
    coat=0.;
    outgoingLight=1.181*colour;
  }
  if(nightLevel>.002&&roomView>0.){
    vec2 ceilingUV=vec2(hit.x-(.74-1.72*weave),back-(1.53+.58*dye));
    float lampD=dot(ceilingUV,ceilingUV);
    if(dye<=.718)light=(1.-smoothstep(.055-pix,.078+pix,sqrt(lampD)))*ceiling;
    vec3 source=tenancy(11.,keyM,vec2(0.),0.);
    // Finite ceiling and reading lights. The pool on a back wall
    // broadens with distance. Keep the warm cast off the frame, fabric
    // and shadowed return and let a brighter spot catch the ceiling.
    float heightM=interiorHalf.y-hit.y;
    float bounce=.113+.181*weave;
    float pool=.951/(1.24+.391*lampD+.443*heightM*heightM);
    float wash=.63/(.794+.16*pow(abs(along+seed*1.34-.378),2.)+.961*pow(abs(hit.y-.513),2.));
    float lampSide=.38+.62*(1.-side);
    float ceilingSpread=.936/(1.+2.14*lampD)+.097;
    float fill=bounce+pool+mix(wash*lampSide,ceilingSpread,ceiling);
    fill*=roomAO*(.994-.521*floorHit-.181*side);
    vec3 finishM=mix(vec3(1.07,.99,.907),vec3(.79,.931,1.062),seed);
    finishM*=furnishing;
    vec3 roomLight=finishM*fill*(.81+.17*dye);
    vec3 diffuser=(.178+pool*.336)*fold*(linen*5.16+.396);
    roomLight=mix(roomLight,diffuser,fabric*translucency);
    roomLight=mix(roomLight,vec3(.262,.253,.227),.837*scrim);
    float bulb=light*(1.-.937*fabric)*(1.-.702*scrim)*(dye>.718?3.52:3.09);
    if(obscureM)roomLight=mix(roomLight,vec3(.374,.343,.301),.886)*patterned;
    outgoingLight+=source*(roomLight+(obscureM?0.:bulb))*(1.-.783*coat)*roomView;
  }
  if(measured&&!openSash&&!doorM){
    // Frame and glass are different surfaces. Measure the shadow of the
    // glazing bead in metres so that a wide picture window retains the
    // same rim as a narrow sash. Integrate the seal in the last pixels.
    vec2 edgeM=(.5-abs(st))*opening;
    float rebate=min(edgeM.x,edgeM.y);
    if(barsM.x+barsM.y>0.){
      float postM=(.5-abs(paneX))*opening.x/baysM;
      float transomM=abs(casement.y-railM)*opening.y;
      rebate=min(rebate,min(postM,transomM)-.018);
    }
    float filterM=max(.001,pix*.52);
    float sealM=smoothstep(.006-filterM,.012+filterM,rebate);
    float occluded=smoothstep(.003,.091+filterM,rebate);
    float headM=.767+.233*smoothstep(.0,.168+filterM,(.5-st.y)*opening.y);
    outgoingLight*=(.336+.664*sealM)*(.689+.311*occluded)*headM;
  }else outgoingLight*=.501+.499*smoothstep(-.016,.033,.5-max(abs(st.x),abs(st.y)));
  #include <opaque_fragment>
`
