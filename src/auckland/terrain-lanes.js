// Per-vertex lane coordinates for bridgeRoad. Width and offset are
// independent of the scanned asphalt UVs. Lane centres are half integers.
// Strength fades out as a lane opens into a junction or a shared surface.
export function laneAt(b,coordinate,width,count,strength=1){
  const mesh=b.batch('bridgeRoad')
  const lining=mesh.lining??=[]
  lining.push(coordinate,width,count,strength)
}
export function deckLanes(b,l,r,half,count,centre=0){
  const width=2*half/count
  // No distinct wheel paths where the survey lacks sensible lane data.
  const weight=width<2.28||width>5.48?0:1
  for(const x of [l,l,r,r])laneAt(b,(x-centre+half)/width,width,count,weight)
}

// The median separates two carriageways with different lane counts.
// Interpolate the two inner edges independently of the two gutters.
// Mapping the median itself to a single lane index keeps the coordinate
// continuous even when a triangle straddles the covered part of the seal.
export function dividedLanes(b,sections,station,v,n,m,weight=1){
  let i=1
  while(i<sections.length-1&&station>sections[i][0])i++
  const a=sections[i-1],d=sections[i]
  const f=Math.max(0,Math.min(1,(station-a[0])/(d[0]-a[0])))
  const at=j=>a[j]+(d[j]-a[j])*f
  const l=at(1),p=at(2),q=at(3),r=at(4)
  const left=(p-l)/n,right=(r-q)/m
  const width=v<=p?left:v>=q?right:(left+right)*.5
  const k=v<p?(v-l)/left:v>q?n+(v-q)/right:n
  laneAt(b,k,width,n+m,weight)
}

// Connectors, abutment saddles and the K Road tapers use the shared
// road batch without lane coordinates. Apply the same seal correction
// to just these pale infills, keeping separate cycleways and paths.
export const deckGain=[.660,.727,.906]
export function deckInfills(b,start){
  const c=b.batches.get('road')?.c
  if(!c)return
  for(let i=start;i<c.length;i+=3){
    if(Math.min(c[i],c[i+1],c[i+2])<.70)continue
    c[i]*=deckGain[0]
    c[i+1]*=deckGain[1]
    c[i+2]*=deckGain[2]
  }
}

// Only the white road markings emitted by the deck builder. They are
// opaque strips with a separate wear shader, so integrate the light lost
// to exposed seal here. Dust and abrasion vary along an entire stroke.
// Positions are in metres. Undo the district shift to keep adjoining
// strips continuous. Special coatings, coloured lines and joints stay put.
export function deckInk(b,start=0){
  const marks=b.batches.get('stripe')
  if(!marks)return
  const {c,p}=marks,x0=b.ox??0,z0=b.oz??0
  for(let i=start;i<c.length;i+=3){
    const r=c[i],g=c[i+1],blue=c[i+2]
    if(g<.408||Math.abs(g-r)>.062||Math.abs(g-blue)>.152)continue
    const x=p[i]+x0,z=p[i+2]+z0
    const coat=.676+.062*Math.sin(.704*x+.47*z)+.057*Math.cos(.154*x-.297*z)
    const light=(.24*r+.66*g+.10*blue)*coat
    c[i]=.986*light
    c[i+1]=light
    c[i+2]=.981*light
  }
}
