// A terrace door and a little sash should not see the same room through
// different aspect ratios. Pack metre dimensions and a stable room number
// into integer multiples of two on the existing UV channel. Original UVs
// in [0,1] still address the aperture. An awning light inherits its parent
// coordinates even when opened. No extra buffer or texture is required.
import {hash} from './world.js'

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
    const tag=2*(1+W+128*H)
    for(let j=i;j<i+8;j+=2){u[j]+=room;u[j+1]+=tag}
  }
}

export const apertureVertex=`
  #include <begin_vertex>
  vec2 fields=floor(.5*uv);
  casement=uv-2.*fields;
  vec2 code=max(fields-1.,vec2(0.));
  roomData=vec4(mod(code.x,1024.),floor(code.x/1024.),mod(code.y,128.)/24.,floor(code.y/128.)/24.);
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
  float typeM=floor(roomData.y+.5);
  bool doorM=typeM>=4.;
  bool obscureM=typeM>=8.;
  bool sashM=mod(typeM,4.)==1.;
  bool metalM=mod(typeM,4.)==3.;
  float seed=tenantRandom(vec2(keyM+.37,.731));
  float dye=tenantRandom(vec2(7.04,keyM+.22));
  float weave=tenantRandom(vec2(keyM+.52,19.728));
  vec2 opening=measured?roomData.zw:vec2(1.771,1.518);
  vec2 origin=vec2((seed-.5)*.473,doorM?-.133:.136-.131*weave);
  vec2 metric=st*opening+origin;
  vec2 interiorHalf=max(.5*opening+abs(origin)+vec2(.294,.066),vec2(1.738+.637*dye,1.28+(sashM?.217:.084)));
  vec2 reach=(interiorHalf-metric*sign(ray))/max(abs(ray),vec2(.00003));
  float depthM=3.194+1.096*seed;
  float back=min(depthM,min(reach.x,reach.y));
  vec2 hit=metric+back*ray;
  vec2 aa=clamp(fwidth(casement),vec2(.0001),vec2(.077));
  float pix=clamp(dot(aa,opening)*.51,.002,.091);
  float channel=.5-max(abs(st.x),abs(st.y));
  float sunlit=smoothstep(.019,.254,dot(outgoingLight,vec3(.32,.6,.08)));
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

  // Mat board and print on the back or side wall. Some rooms have an
  // open doorway and others a low shelf, viewed at their own depth.
  vec2 artwork=vec2(along+weave*1.624-.812,hit.y-.161);
  float rim=max(abs(artwork.x),abs(artwork.y)*(dye>.43?1.43:.883));
  float featureWall=1.-abs(side-step(.641,seed));
  float frame=(1.-smoothstep(.418-pix,.418+pix,rim))*wallHit*featureWall*step(.229,seed);
  float matting=frame*(1.-smoothstep(.391-pix,.391+pix,rim));
  float printM=frame*(1.-smoothstep(.332-pix,.332+pix,rim));
  float horizonM=smoothstep(-.162,.067,artwork.y-.14*artwork.x);
  vec3 ink=mix(vec3(.016,.017,.012),vec3(.026,.035,.041),horizonM);
  colour=mix(colour,vec3(.008,.007,.005),frame);
  colour=mix(colour,vec3(.054,.049,.041),matting);
  colour=mix(colour,ink,printM);
  float doorway=max(abs(along-(seed>.49?1.206:-1.204))-.374,hit.y-.74);
  float recessM=(1.-smoothstep(-pix,pix,doorway))*wallHit*step(.529,dye);
  colour*=1.-.709*recessM;
  vec2 shelf=metric+ray*(depthM-.397);
  float frontEdge=max(abs(shelf.x+seed-1.223)-.804,shelf.y+.401);
  float cupboard=(1.-smoothstep(-pix,pix,frontEdge))*step(depthM-.407,back);
  float timberM=.741+.249*smoothstep(.011,.091,abs(fract(2.24*shelf.x+.13)-.5));
  colour=mix(colour,vec3(.017,.012,.009)*timberM,cupboard);
  // A low couch occupies a separate plane nearer to the window.
  // Project its arms and cushions independently of the far cabinet.
  float nearM=1.314+.479*seed;
  vec2 lounge=metric+nearM*ray;
  lounge.x+=weave*1.086-.693;
  float arms=smoothstep(.631,.781,abs(lounge.x));
  float backrest=max(abs(lounge.x)-.943,lounge.y+.368+.177*arms-.064*dye);
  float sofaM=(1.-smoothstep(-pix,pix,backrest))*step(nearM,back)*step(.37,weave);
  float stitchM=smoothstep(.002,.027+pix,abs(abs(lounge.x)-.314));
  vec3 textile=mix(vec3(.011,.014,.014),vec3(.024,.018,.012),seed);
  colour=mix(colour,textile*(.641+.359*stitchM),sofaM);
  colour*=roomAO;

  // Ceiling and pendant lights are physical volumes in the room. During
  // the day only the shade reflects the ambient sky. At night a diffuser
  // receives emission from that room's own occupancy schedule.
  vec2 lampM=metric+ray*(1.604+seed)-vec2(.682-1.773*weave,.803+.123*dye);
  float lampX=.74-1.72*weave;
  float lampZ=1.53+.58*dye;
  vec2 ceilingUV=vec2(hit.x-lampX,back-lampZ);
  float lampD=dot(ceilingUV,ceilingUV);
  float ceilingDisk=1.-smoothstep(.055-pix,.078+pix,sqrt(lampD));
  float light=ceilingDisk*ceiling;
  if(dye>.718){
    float radius=.138-.227*lampM.y;
    float shadeM=max(abs(lampM.y)-.094,abs(lampM.x)-radius);
    float coverM=(1.-smoothstep(-pix,pix,shadeM))*step(1.557+seed,back);
    float cord=(1.-smoothstep(.003,.006+pix,abs(lampM.x)))*step(.091,lampM.y)*step(1.607+seed,back);
    colour=mix(colour,vec3(.071,.055,.035)*(.914+.384*lampM.y),coverM);
    colour*=1.-.447*cord;
    light=coverM*(.56+.674*(1.-smoothstep(-.101,-.022,lampM.y)));
  }

  // Ray through the fabric to the sun. Light through a sash is clipped
  // by the actual aperture and its meeting rail, and darkens at the hem.
  vec2 cloth=st+ray*vec2(.127,.148)/opening;
  float NdotL=dot(outM,sunVector);
  vec2 sunRay=vec2(dot(spanM,sunVector),sunVector.y)/max(.053,NdotL);
  vec2 screenPos=cloth+sunRay*.132/opening;
  vec2 beamXY=smoothstep(vec2(0.),vec2(.054)+aa,vec2(.5)-abs(screenPos));
  float beam=beamXY.x*beamXY.y*sunlit*smoothstep(.001,.19,NdotL);
  if(sashM)beam*=.37+.63*smoothstep(.014,.037+aa.y,abs(screenPos.y));
  float seam=cloth.x*opening.x*(54.+18.*seed);
  float attenuation=1.-smoothstep(.01,.089,aa.x*opening.x);
  float wave=sin(seam+.518*sin(seam*.71)+.312*cloth.y);
  float fold=.737+attenuation*(.216*wave+.051*sin(seam*2.41+.783));
  float gather=smoothstep(.16,.55,abs(cloth.y-.046));
  float edgeM=abs(cloth.x-.186*(dye-.491))+.053*(1.-gather);
  float centreM=.034+.432*weave;
  float fabric=smoothstep(centreM-aa.x,centreM+aa.x,edgeM);
  float translucency=.81;
  vec3 linen=mix(vec3(.074,.072,.063),vec3(.19,.177,.156),seed);
  if(weave<.113)linen*=vec3(.618,.723,.791);
  if(dye<.353||metalM&&dye>.904){
    float height=st.y+ray.y*.061/opening.y;
    float rho=fract(25.4*opening.y*height);
    float blur=smoothstep(.007,.033,aa.y*opening.y);
    float slat=mix(smoothstep(.024,.128,rho)*(1.-smoothstep(.837,.917,rho)),.788,blur);
    float edge=.54-seed*.976;
    float blind=smoothstep(edge-aa.y,edge+aa.y,height);
    fabric=blind*slat;
    fold=mix(.612+.426*rho,.891,blur);
    linen=mix(vec3(.109,.091,.068),vec3(.186,.187,.169),weave);
    float lift=1.-smoothstep(.003,.005+aa.x,abs(abs(cloth.x)-.322));
    fold*=1.-.172*lift;
    translucency=.74;
  }else if(dye<.482){
    float draw=cloth.y-(.448-.86*seed);
    fabric=smoothstep(-aa.y,aa.y,draw);
    fold=.902-.288*(1.-smoothstep(.005,.023+aa.y,abs(draw-.009)));
    translucency=.921;
  }else if(dye<.658){
    // Translucent inner net, set off the heavier curtain so the two
    // fabrics do not move together as the viewer passes by.
    float sheer=st.x+ray.x*.071/opening.x;
    float net=.236+.084*attenuation*sin(sheer*118.*opening.x);
    colour=mix(colour,vec3(.114,.107,.094),net);
  }
  vec3 clothLight=linen*fold*(.477+.211*sunlit+.633*beam);
  colour=mix(colour,clothLight,fabric);
  colour*=.592+.408*smoothstep(.001,.067,channel);
  vec3 reflection=reflect(-toEye,outM);
  reflection+=(metalM?.0016:.0038)*(spanM*st.x+upM*(st.y+.329*st.x));
  float gloss=.00156+.00193*seed;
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
  float layers=metalM?3.42+.57*dye:sashM?2.:2.08+.39*seed;
  float coat=paneReflectance(facing,layers);
  vec3 glazing=mix(vec3(.817,.953,.967),vec3(1.,.992,.941),dye);
  outgoingLight=(.105*outgoingLight+colour)*(1.-coat)+glazing*glow*coat;
  float litPane=smoothstep(.002,.184,sunlit)*smoothstep(.001,.153,NdotL);
  outgoingLight+=sunnyPane(reflection,facing,.124,litPane)*.684;
  if(nightLevel>.002){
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
    finishM=mix(finishM,vec3(.138,.149,.168),frame);
    finishM=mix(finishM,vec3(.827,.811,.792),matting);
    finishM=mix(finishM,ink*11.2,printM);
    finishM*=1.-.804*recessM;
    finishM=mix(finishM,vec3(.288,.171,.101)*timberM,cupboard);
    finishM=mix(finishM,textile*(8.33+5.74*stitchM),sofaM);
    vec3 roomLight=finishM*fill*(.81+.17*dye);
    vec3 diffuser=(.178+pool*.336)*fold*(linen*5.16+.396);
    roomLight=mix(roomLight,diffuser,fabric*translucency);
    float bulb=light*(1.-.937*fabric)*(dye>.718?3.52:3.09);
    if(obscureM)roomLight=mix(roomLight,vec3(.374,.343,.301),.886)*patterned;
    outgoingLight+=source*(roomLight+(obscureM?0.:bulb))*(1.-.783*coat);
  }
  outgoingLight*=.501+.499*smoothstep(-.016,.033,channel);
  #include <opaque_fragment>
`
