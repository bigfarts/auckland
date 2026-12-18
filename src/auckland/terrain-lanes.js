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
