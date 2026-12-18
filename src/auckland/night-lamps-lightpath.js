// Te Ara I Whiti. In the source the old off-ramp is two viaducts with
// the ramp approaches cut off where they meet bare earth. The resin and
// the eastern bank of lights continue through the short intervening cut.
// NZTM centre samples for way 290776106, fitted above the outer edge of
// the BA32 surveyed ground profile. Units are 5 cm in plan, 1 cm upward.
const link=[
  11725,-2691,4763,11681,-2628,4736,11637,-2564,4711,
  11594,-2500,4694,11556,-2433,4689,11517,-2366,4694,
  11483,-2297,4709,11434,-2194,4739,11375,-2069,4772,
  11346,-2007,4788,11288,-1868,4819,11229,-1729,4866,
  11162,-1560,4894,11128,-1475,4912,11096,-1399,4926,
  11048,-1289,4944,11018,-1218,4961,10988,-1147,4978,
  10958,-1076,4993,10928,-1005,5008,10898,-933,5027,
  10869,-862,5051,10839,-791,5083
]
const oldRamp=341356646
export function lightpathLines(lines){
  const approach=lines.find(r=>r[0]===290776108)
  const northern=lines.find(r=>r[0]===290776105)
  const southern=lines.find(r=>r[0]===oldRamp)
  if(!approach||!northern||!southern)return lines
  // One line means common tangents across the old joins, and a single
  // chainage for the LEDs. Keep the newer Canada Street bridge separate.
  const points=[]
  for(const row of [approach,northern]){
    const p=row[7]
    for(let i=p.length-3;i>=3;i-=3)points.push(p[i],p[i+1],p[i+2])
  }
  points.push(...link.slice(0,-3),...southern[7])
  const deck=[...southern.slice(0,7),points]
  return lines.filter(r=>r[0]!==290776108&&r[0]!==290776105&&r[0]!==290776106)
              .map(r=>r===southern?deck:r)
}

// 300 individually addressable luminaires along the city side. Derive
// both the physical posts and their projection origins from one survey.
// https://www.landlab.studio/work/te-ara-i-whiti-light-path
export function* lightpathPosts({a,b,d,route}){
  const pitch=route.id===oldRamp?route.len/300:1.32
  const first=route.id===oldRamp?.5:0
  for(let i=Math.ceil(a.len/pitch-first);(i+first)*pitch<b.len;i++){
    const u=(i+first)*pitch
    const f=(u-a.len)/d
    yield {x:a.x+f*(b.x-a.x),z:a.z+f*(b.z-a.z),y:a.y+f*(b.y-a.y),
      nx:a.nx+f*(b.nx-a.nx),nz:a.nz+f*(b.nz-a.nz),u}
  }
}

function* lightpathSegments(bridges){
  if(!bridges)return
  // Only tiles touching the converted motorway carry an LED strip.
  for(let i=8;i<=11;i++)for(let j=-5;j<=4;j++){
    const list=bridges.owners.get(i*32768+j)
    if(!list)continue
    for(const piece of list)if(piece.route.id===oldRamp)yield piece
  }
}

export function* lightpathLenses(bridges){
  for(const piece of lightpathSegments(bridges)){
    const h=2.548,r=piece.route.half+.04-.069-.106+h*.021
    for(const p of lightpathPosts(piece)){
      yield [p.x+p.nx*r,p.z+p.nz*r,p.y+.052+h,h,Math.atan2(-p.nx,-p.nz),p.u]
    }
  }
}

// Warm lamps on the soffit in streetscape-underpasses.js. The height
// over the lower roadway is estimated from its profile, while the actual
// lens position is taken from the upper deck.
export function* underpassLights(bridges){
  for(const {a,b,d} of lightpathSegments(bridges)){
    if(a.z<68||a.z>297)continue
    for(let u=Math.ceil(a.len/9)*9;u<b.len;u+=9){
      const t=(u-a.len)/d
      const x=a.x+t*(b.x-a.x),z=a.z+t*(b.z-a.z),y=a.y+t*(b.y-a.y)-1.491
      const below=47.17+.0085*(z-68)
      yield [x,z,y,y-below,Math.atan2(a.z-b.z,b.x-a.x)]
    }
  }
}
