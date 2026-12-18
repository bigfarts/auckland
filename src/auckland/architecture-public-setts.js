// Joint orientation travels on the existing paint sheet. A single
// geometry-independent tag replaces thousands of strokes for each block
// and keeps the edges at full detail on the fine moving surface patch.
const hex=x=>x.toString(16).padStart(2,'0')
const heading=Math.atan2(.936154995,-.351587584)
const arc=Math.PI/174
export function settPaint(axis,value=220){
  let angle=((axis-heading)/arc)%174
  if(angle>87)angle-=174
  if(angle< -87)angle+=174
  return '#1a'+hex(value)+hex(158+Math.round(angle))
}
export const civicSetts=`
  if(abs(ids.r-.10196078)<.00784&&label>.838&&label<.919&&ids.b>.266){
    constructed=1.;
    hardstand=1.;
    float bearing=(floor(ids.b*255.+.5)-158.)*${arc.toFixed(9)}+${heading.toFixed(9)};
    vec2 row=vec2(cos(bearing),sin(bearing));
    vec2 p=mat2(row.x,-row.y,row.y,row.x)*xz;
    // Field slabs and border setts share a joint direction. The wider
    // warm-toned flags belong to the second stage of Federal Street.
    float code=floor(label*255.+.5);
    bool warm=code==232.||code==230.;
    bool slab=code==218.||code==219.||code==221.||code==223.||code==226.;
    bool exposedMix=code==229.;
    vec2 span=exposedMix?vec2(1.194,1.182):warm?vec2(.316,.703):slab?vec2(.267,.586):vec2(.159,.379);
    bool porphyry=code==231.;
    if(porphyry)span=vec2(.124,.174);
    float pixel=max(.0007,max(fwidth(p.x),fwidth(p.y)));
    // The cut stones come in several lengths. Keep each course straight
    // and stagger its joints. Exposed aggregate has straight saw cuts.
    float run=floor(p.x/span.x);
    float bond=fleckHash(vec2(run,46.719));
    if(slab)span.y*=.767+.131*floor(4.*bond);
    if(porphyry)span.y*=.856+.257*floor(3.94*bond);
    vec2 unit=p/span;
    if(!exposedMix)unit.y+=.5*mod(run,2.)+((slab||porphyry)?.291*bond:0.);
    vec2 id=floor(unit);
    vec2 edge=(.5-abs(fract(unit)-.5))*span;
    float end=min(edge.x,edge.y);
    float hard=min(1.,.017/pixel);
    float joint=(1.-smoothstep(.0011,.0036+pixel*.641,end))*hard;
    float bevel=(1.-smoothstep(.0021,.0081+pixel*.37,end))*hard;
    float random=fleckHash(id);
    float tone=.843+.268*random+.167*step(.94,random)-.148*step(random,.113);
    tone=mix(.978,tone,1.-smoothstep(.075,.39,pixel));
    float stripe=clamp((label*255.-220.)*.069+.937,.497,1.307);
    vec2 uv=p*.548+random*.179;
    vec3 grain=stoneLayer(uv,7.);
    float salt=flecks(xz*.932)+.24*soil;
    vec3 stone=warm?vec3(.109,.102,.089):vec3(.096,.109,.117);
    if(slab)stone=code==223.?vec3(.079,.089,.087):vec3(.079,.092,.103);
    vec3 block=stone*tone*stripe*(.587+.248*salt+grain.r*.536);
    if(porphyry){
      // Freyberg Square mixes dark basalt with grey and red granite.
      vec3 sett=mix(vec3(.045,.051,.056),vec3(.173,.159,.149),random);
      sett=mix(sett,vec3(.166,.055,.042),.878*step(.847,fleckHash(id+vec2(37.,19.))));
      sett=mix(sett,vec3(.112,.099,.092),smoothstep(.067,.265,pixel));
      block=sett*(.644+.346*salt+grain.r*.69);
    }
    if(exposedMix){
      // Large, warm pebbled panels on Vulcan Lane. Reuse the measured
      // aggregate sample and its relief, including at close distances.
      uv=xz/2.48;
      float quartz=clamp(dot(sand,vec3(.341,.526,.133)),.015,.597);
      block=vec3(.077,.059,.051)*(.416+1.71*quartz+.246*salt)*mix(1.,tone,.217);
    }
    float stain=smoothstep(.768,1.042,soil)*(.33+.67*crack);
    block*=1.-.473*joint-.232*bevel-.184*crack-.172*stain;
    vec2 tilt=(1.-smoothstep(vec2(.0009),vec2(.0066+pixel*.737),edge))*hard;
    vec2 delta=tilt*sign(.5-fract(unit));
    landSlope=relief(uv,4.)*(exposedMix?.774:.471)+.124*mat2(row.x,row.y,-row.y,row.x)*delta;
    landRoughness=.728+.089*salt+.116*joint;
    return block;
  }
`
