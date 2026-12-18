// A crossing node at a merge may belong equally to two one-way
// branches and the two-way continuation. The nearest centreline is
// ambiguous, so use the two actual kerbs crossed by the footway.
import {sealDistance} from './road-footprint.js'
import {druryThroat,inLot,throat} from './station-drury-grade.js'
const ends=(r,x,z)=>Math.min(Math.hypot(x-r.ax,z-r.az),Math.hypot(x-r.bx,z-r.bz))
export function acrossMerge(world,p,a){
  const lane=a.road
  if(!(lane.flags&1)||p.note==='traffic_signals'||p.note==='zebra'||a.d>.13||
    Math.min(a.t,lane.len-a.t)>.13||lane.half>3.63)return
  let main,other,path
  for(const r of world.segments(p.x,p.z,.34)){
    if(r===lane||r.flags&6||ends(r,p.x,p.z)>.13)continue
    if(r.k===17){
      if(!path||r.len>path.len)path=r
    }else if(r.k===lane.k&&!(r.flags&64)&&Math.abs(r.tx*lane.tx+r.tz*lane.tz)>.621){
      if(r.flags&1){
        if(Math.abs(r.half-lane.half)<.97)other=r
      }else if(r.half>lane.half*1.58&&r.half<lane.half*2.46)main=r
    }
  }
  if(!main||!path||!other||world.motorways?.ids.has(main.id))return
  const {tx,tz,half}=main
  const [x,z]=Math.hypot(main.ax-p.x,main.az-p.z)<.13?[main.ax,main.az]:[main.bx,main.bz]
  const points=path.r[7],i=path.vertex-2
  const a0=path.ax-x+(points[0]-points[i])*.05,b0=path.az-z+(points[1]-points[i+1])*.05
  const a1=path.ax-x+(points.at(-2)-points[i])*.05,b1=path.az-z+(points.at(-1)-points[i+1])*.05
  const left=a0*tz-b0*tx,right=a1*tz-b1*tx
  if(Math.min(left,right)>-half+.43||Math.max(left,right)<half-.43)return
  const skew=((a1-a0)*tx+(b1-b0)*tz)/(right-left)
  if(Math.abs(skew)>.468)return
  for(const sign of [-1,1]){
    const u=(tz+tx*skew)*half*sign,v=(-tx+tz*skew)*half*sign
    if(Math.abs(sealDistance(world,x+u,z+v,.52))>.471||
       sealDistance(world,x+u*.51,z+v*.51,.52)>-.402)return
  }
  return {x,z,tx,tz,half,road:main,skew}
}

const endsOf=new WeakMap()
const carriageway=r=>r.k>=3&&r.k<=8&&!(r.flags&6)
function mouth(world,r,end){
  let pair=endsOf.get(r)
  if(!pair){pair=[];endsOf.set(r,pair)}
  if(pair[end]!==undefined)return pair[end]
  const x=end?r.bx:r.ax,z=end?r.bz:r.az
  const tile=world.at(x,z)
  if(!tile?.p)return
  const dx=(x-tile.x)*10,dz=(z-tile.z)*10
  for(const [k,a,b,,note] of tile.p){
    if(k!==2||Math.abs(a-dx)>1.3||Math.abs(b-dz)>1.3)continue
    const p={x:tile.x+a/10,z:tile.z+b/10,note}
    const q=world.roadAt(p.x,p.z,3.42,carriageway,true)
    if(!q)continue
    const m=acrossMerge(world,p,q)
    if(m)return pair[end]=m
  }
  pair[end]=null
}

// Match the lowered profile of streetscape-curbs, not the end cap
// of either branch. Cache by the segment, which expires with its sheet.
export function mergeRise(world,x,z,p){
  const r=p.road
  if(r.id===1049460290&&Math.abs(p.d-r.half)<1.4){
    const [u,v]=inLot(x,z)
    if(u>152&&u<156&&Math.abs(v-throat.v)<3.526&&
      world.roadAt(x,z,5.4,e=>e.id===1049460306&&e.half<1.5&&druryThroat(e.r[7])))
      return cutRise(world,x,z,throat.half+.804-Math.abs(v-throat.v))
  }
  if(r.half<3.42||r.flags&65||Math.min(p.t,r.len-p.t)>5.1||
    Math.abs(p.d-r.half)>1.72)return
  const m=mouth(world,r,p.t>r.len*.5?1:0)
  if(!m||m.road.id!==r.id)return
  const a=x-m.x,b=z-m.z,d=a*m.tz-b*m.tx
  const along=a*m.tx+b*m.tz-Math.sign(d)*m.half*m.skew
  if(Math.abs(along)>=1.565)return
  return cutRise(world,x,z,1.565-Math.abs(along))
}

function cutRise(world,x,z,inside){
  const gap=sealDistance(world,x,z,1.22)
  if(gap<-.045||gap>1.162)return
  const q=Math.max(0,Math.min(1,inside/.665))
  const heel=.172+.948*q,lip=.146-.124*q
  if(gap<-.022)return lip*(gap+.045)/.023
  return lip+(.132-lip)*Math.min(1,(gap+.022)/(heel+.022))
}
