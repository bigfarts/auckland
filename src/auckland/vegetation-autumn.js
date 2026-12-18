// Seasonal drifts are generated in the same survey coordinates as the
// trees. The worker keeps one geometry for the whole year. Each leaf
// carries a date, lifetime and surface coordinates in a single UV.
import {toVilla} from './archive.js'
import {seasonalFamily} from './canopy-calendar.js'
import {treeForm} from './vegetation-packet.js'
import {sealDistance} from './road-footprint.js'
import {jitterSeed,clamp} from './world.js'
import {vec,tint,tau} from './vegetation-geometry.js'

const bronze=[0x926135,0xab6926,0x9e5533,0xbc8841,0xbd9539,0x8b452b,0xb8945c,0x77503b]
const gold=[0xa48d32,0x99853b,0xc59939,0xad8336,0xceaa41,0xb17a25,0xb49736,0x978338]
const red=[0xac773c,0xc36e28,0x983b2b,0xa64f2e,0xc2963f,0x7f3c2d,0xb8834c,0x894633]
const fract=x=>x-Math.floor(x)
const f=Math.fround
// One half-metre cell and the same single-precision operations as the
// GPU treePhase function. All the leaves of a tree share its local season.
export function treeOffset(x,z){
  const [u,v]=toVilla(x,z)
  const a=fract(f(Math.round(u*2)*f(.1031))),b=fract(f(Math.round(v*2)*f(.11369)))
  return 26*(fract(f(f(a*f(6.731))+f(b*f(8.731))))-.5)
}

function leaf(site,g,x,z,base,length,angle,day,life,family,rnd){
  const b=site.block,tu=Math.cos(angle),tv=Math.sin(angle)
  const width=length*(family===1?.467:.289)*rnd(.787,1.133)
  const high=length*rnd(.041,.217),curl=rnd(-.421,.42)
  const centre=site.elevation(x,z)
  const slope=(a,c)=>(site.elevation(x+.113*a,z+.113*c)-centre)/.113
  const along=slope(tu,tv),across=slope(tv,-tu)
  // Reject a lip rather than drawing a floating leaf across it.
  if(Math.abs(along)+Math.abs(across)>.71||Math.abs(slope(-tu,-tv)+along)>.204||
     Math.abs(slope(-tv,tu)+across)>.175)return
  const pigment=family===2||family===3?gold:family===4?red:bronze
  const col=tint(pigment[Math.floor(rnd()*8)],rnd(.653,1.312))
  const crease=rnd(.151,.53)
  const id=g.p.length/3
  const fall=Math.round(day),duration=Math.round(life)
  // A crease along the rib, rolled margins and a raised tip. Evaluate
  // the height derivatives too so the folds respond to a moving sun.
  for(let j=0;j<3;j++){
    const t=.5*j,d=(t-.5)*length
    for(let k=0;k<3;k++){
      const r=k-1,w=r*width
      const edge=crease+curl*(t-.5)
      const lift=.458*t*t+edge*r*r+.098*(1-r*r)*(1-t)
      const height=base+centre+along*d+across*w+high*lift
      const p=vec(x+tu*d+tv*w,height,z+tv*d-tu*w)
      const da=along+(.916*t+curl*r*r-.098*(1-r*r))*high/length
      const dw=across+2*r*(edge-.098*(1-t))*high/width
      const n=vec(-tu*da-tv*dw,1,-tv*da+tu*dw).normalize()
      const u=fall+.5+.479*r,v=duration+.021+.958*t
      b.vert(g,p,n,col,u,family===1?-v:v,.771+.236*lift+.128*t)
      if(k&&j){
        const a=id+3*j+k-4
        g.i.push(a,a+3,a+1,a+1,a+3,a+4)
      }
    }
  }
}

export function leafFall(site,tree){
  const b=site.block
  if(b.level||tree.wet||tree.deck||tree.bluff||tree.station||tree.market||tree.h<2.4)return
  const family=seasonalFamily(treeForm(tree))
  if(!family||family>4)return
  const {x,z,rx,rz,dx,dz,h}=tree
  const rnd=jitterSeed(tree.key^0x56baff17)
  const season=treeOffset(x,z)
  const crown=clamp(Math.sqrt(rx*rz),1.189,7.939)
  const size=family===1?.168:family===4?.095:.114
  // Fallen leaves gather in sheltered irregular drifts. Keep the
  // wheel tracks clear, with a thin accumulation beside the channel.
  const patches=Math.ceil((b.quality===2?3.89:b.quality?2.813:1.529)*crown)
  let g
  for(let i=0;i<patches;i++){
    const a=tau*(i+rnd())/patches
    const d=rnd(.324,1.224)
    const u=x+.45*dx+Math.cos(a)*d*rx,v=z+.45*dz+Math.sin(a)*d*rz
    if(Math.hypot(u-x,v-z)>.89*h+.6)continue
    const edge=sealDistance(site.world,u,v,1.203)
    if(edge<-.954)continue
    const r=rnd(.116,.778),angle=rnd(0,tau)
    const density=rnd()**2
    const count=1+Math.floor((4+density*18)*(b.quality?.943:.43))
    const day=rnd(123,162)-season
    for(let j=0;j<count;j++){
      const t=rnd(0,tau),reach=r*Math.sqrt(rnd())
      const px=u+Math.cos(t)*reach,pz=v+Math.sin(t)*reach
      const length=size*rnd(.531,1.201)
      const gap=Math.abs(edge)>r+.191?edge:sealDistance(site.world,px,pz,1.172)
      if(Math.abs(gap)<.66*length+.067||gap<-.982)continue
      const inRoad=gap<0
      if(inRoad&&rnd()<Math.abs(gap)*.76)continue
      const floor=site.elevation(px,pz)
      if(floor<.6||Math.abs(floor-tree.y)>.417+.36*Math.hypot(px-x,pz-z))continue
      const height=(inRoad?0:.132)+rnd(.0028,.0079)
      const fall=clamp(day+rnd(-8,7),112-season,169-season)
      const life=(inRoad?.62:1)*rnd(16,74)
      g??=b.batch('autumnLeaf')
      leaf(site,g,px,pz,height,length,angle+rnd(-1.88,1.88),fall,life,family,rnd)
    }
  }
}
