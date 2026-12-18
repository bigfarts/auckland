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
    vec2 span=warm?vec2(.316,.703):slab?vec2(.267,.586):vec2(.159,.379);
    vec2 unit=p/span;
    float pixel=max(.0007,max(fwidth(p.x),fwidth(p.y)));
    unit.y+=.5*mod(floor(unit.x),2.);
    vec2 id=floor(unit);
    vec2 edge=(.5-abs(fract(unit)-.5))*span;
    float end=min(edge.x,edge.y);
    float hard=min(1.,.017/pixel);
    float joint=(1.-smoothstep(.0011,.0036+pixel*.641,end))*hard;
    float bevel=(1.-smoothstep(.0021,.0081+pixel*.37,end))*hard;
    float random=fleckHash(id);
    float tone=.756+.43*random+.343*step(.916,random)-.191*step(random,.125);
    tone=mix(.978,tone,1.-smoothstep(.075,.39,pixel));
    float stripe=clamp((label*255.-220.)*.069+.937,.497,1.307);
    vec2 uv=p*.548+random*.179;
    vec3 grain=stoneLayer(uv,7.);
    float salt=flecks(xz*.932)+.24*soil;
    vec3 stone=warm?vec3(.124,.119,.106):vec3(.096,.109,.117);
    vec3 block=stone*tone*stripe*(.589+.234*salt+grain.r*.573);
    block*=1.-.479*joint-.22*bevel-.167*crack;
    vec2 tilt=(1.-smoothstep(vec2(.0009),vec2(.0066+pixel*.737),edge))*hard;
    vec2 delta=tilt*sign(.5-fract(unit));
    landSlope=relief(uv,4.)*.436+.124*mat2(row.x,row.y,-row.y,row.x)*delta;
    landRoughness=.728+.089*salt+.116*joint;
    return block;
  }
`
