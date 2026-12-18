import {bridgeCoordinate,bridgePoint} from './crossing.js'

// Stokes Point, Te Ōnewa. The deck obscures the lidar returns here.
// The public DTM interpolates a long uniform ramp between the high
// foreshore and the tidal platform on both sides of the roadway.
// Reconstruct just this missing lip from the two visible returns,
// the ends of OSM cliff 945992106 and the silhouette from the wharf.
// Chainage, offset and local elevation of the rim, in metres.
export const stokesEdge=[
  [1085.3,-23.95,12.13],[1078.4,-20.43,12.43],[1074.13,-19.18,12.59],
  [1067.74,-19.49,12.88],[1063.48,-20.26,13.03],[1059.4,-20.48,13.21],
  [1052.37,-20.12,13.25],[1049.26,-20.31,13.3],[1044.45,-19.3,13.31],
  [1041.73,-18.19,13.35],[1038.34,-17.55,13.22],[1035.17,-16.47,13.23],
  [1033.36,-15.21,13.08],[1032.91,-11.84,12.99],[1033.72,-9.05,12.72],
  [1036.5,-6.36,11.72],[1040.91,-4.02,10.58],[1044.48,-.62,9.35],
  [1047.94,4.36,7.37],[1051.66,9.24,5.94],[1056.43,13.18,5.49],
  [1063.38,16.78,7.44],[1070.19,18.43,9.64],[1077.29,19.18,11.31],
  [1084.81,22.41,12.11]
]
const sections=[]
let length=0
for(let i=1;i<stokesEdge.length;i++){
  const [s,r,h]=stokesEdge[i-1],[s1,r1,h1]=stokesEdge[i]
  const a=s1-s,b=r1-r,d=Math.hypot(a,b)
  sections.push({s,r,h,ds:a/d,dr:b/d,d,dh:(h1-h)/d,offset:length})
  length+=d
}
const smooth=t=>t>=1?1:t<=0?0:t*t*(3-2*t)
export function pointRim(distance){
  const span=sections.find(p=>distance<p.offset+p.d)||sections.at(-1)
  const k=Math.min(span.d,Math.max(0,distance-span.offset))
  const [x,z]=bridgePoint(span.s+span.ds*k,span.r+span.dr*k)
  return {x,z,y:span.h+span.dh*k}
}
export const rimLength=length

function closest(u,v){
  let best=121,facing=0,h=0,offset=0
  for(const q of sections){
    const a=u-q.s,c=v-q.r
    const along=Math.min(q.d,Math.max(0,a*q.ds+c*q.dr))
    const x=a-along*q.ds,z=c-along*q.dr
    const d=x*x+z*z
    if(d>=best)continue
    best=d
    facing=a*q.dr-c*q.ds
    h=q.h+along*q.dh
    offset=q.offset+along
  }
  const d=(facing>=0?1:-1)*Math.sqrt(best)
  return {d,h,offset}
}
export function stokesPoint(x,z,raw){
  const [s,r]=bridgeCoordinate(x,z)
  if(s<1021||s>1084||r< -32||r>30)return raw
  const {d,h,offset}=closest(s,r)
  if(d>=7.97||d<=-10.4)return raw
  const weight=smooth((1083.7-s)*.091)*smooth((10.4+d)/6.28)*smooth((7.97-d)/6.329)
  const across=d+.186*Math.sin(offset*.617)+.056*Math.sin(offset*4.738)
  const shelf=.76+.049*across+.164*Math.sin(s*.33+r*.448)+.051*Math.sin(r*1.578)
  const floor=shelf+Math.min(.094,Math.max(-.25,(raw-.762)*.061))
  const crest=h+Math.max(0,across)*.127
  const steep=smooth((across+1.88)*.487)
  const y=floor+(crest-floor)*steep
  return raw+weight*(y-raw)
}
