// Read once per active parcel sheet. Each run refers to one straight
// frontage. It never propagates around a corner or to the next title.
import pages from './streetscape-edge-data.js'

const cache=new WeakMap()
export function gardenEdges(tile){
  if(cache.has(tile))return cache.get(tile)
  const source=pages[tile.i+'_'+tile.j]
  const rows=source&&tile.parcels?.length?decode(source,tile):undefined
  cache.set(tile,rows)
  return rows
}

function decode(source,tile){
  const raw=atob(source),bytes=tile.parcels
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const read=i=>raw.charCodeAt(i)
  const expected=read(0)|read(1)<<8|read(2)<<16|read(3)<<24
  const guides=new Map(),hedges=[]
  let i=4,k=-10,stamp=2166136261,item,dx,dz,length
  while(i<raw.length){
    let shift=0,code=0,c
    do{
      c=read(i++)
      if(!Number.isFinite(c)||shift>21)return
      code|=(c&127)<<shift
      shift+=7
    }while(c&128)
    // Positive deltas advance through the ten-byte parcel records.
    // A zero delta adds a disjoint run to the previous frontage.
    const step=code>>>2,kind=code&3
    if(step){
      k+=step*10
      if(k+10>bytes.length||bytes[k+8]!==1||bytes[k+9]!==0)return
      for(let j=k;j<k+10;j++)stamp=Math.imul(stamp^bytes[j],16777619)
      dx=(view.getInt16(k+4,true)-view.getInt16(k,true))*.05
      dz=(view.getInt16(k+6,true)-view.getInt16(k+2,true))*.05
      length=Math.hypot(dx,dz)
      item={open:kind===0,hint:0,runs:[]}
      guides.set(k,item)
      if(!kind)continue
    }else if(!item||item.open||!kind)return
    const a=read(i++)/8,b=read(i++)/8
    if(!Number.isFinite(b)||b<=a||b>length+.063||a<(item.runs.at(-1)?.[1]??0))return
    if(kind===2){
      const hint=read(i++)
      if((hint&63)<14||(hint&63)>55||item.runs.length&&hint!==item.hint)return
      item.hint=hint
    }else if(item.hint)return
    item.runs.push([a,b])
    if(kind!==3)continue
    const height=read(i++)*.05,shape=read(i++)
    if(height<1||height>3.16||i>raw.length)return
    const tx=dx/length,tz=dz/length
    const x=tile.x+view.getInt16(k,true)*.05+tx*(a+b)*.5
    const z=tile.z+view.getInt16(k+2,true)*.05+tz*(a+b)*.5
    const shiftBy=((shape&15)-8)*.15,depth=.8+.2*(shape>>4&7)
    // An offset hedge can stand just inside a rail or garden wall.
    // Its mere presence is not evidence that the fence is missing.
    const behind=Math.abs(shiftBy)>=depth*.4
    if(behind)item.runs.pop()
    else (item.planted??=[]).push([a,b])
    // A wide, high shelf can include the palms and trees immediately
    // behind a clipped hedge. Use a continuous face where that shelf
    // stays centred on the front line, with room for the lower leaves.
    const clipped=!behind&&height>=1.9&&depth>=1.96&&Math.abs(shiftBy)<.68
    hedges.push({x,z,tx,tz,length:b-a,height,shift:shiftBy,depth,natural:!!(shape&128)&&!clipped,
      edge:true,behind,clipped})
  }
  if(stamp===expected)return {guides,hedges}
}

// Surveyed panels occupy only their resolved runs. Open and planted
// strips instead cut the inferred fence. Work in the actual clipped
// section frame, accounting for the road reversing the parcel direction.
export function trimGarden(edge,p,gaps,lo,hi){
  const {ax,az,tx,tz,apron,profile}=p
  const start=edge.distance(ax,az),step=tx*edge.tx+tz*edge.tz
  const {hint,runs}=profile
  let next=lo
  for(let j=0;j<runs.length;j++){
    const [a,b]=runs[step<0?runs.length-1-j:j]
    const left=start+(step<0?b:a)*step,right=start+(step<0?a:b)*step
    if(hint){
      gaps.cut(next,left)
      next=right
    }else{
      // A short mineral strip can be the same drive that rangeCuts
      // has already removed. Do not widen it twice for endpoint errors
      // below half the diagonal of the original one-metre pixels.
      if(b-a<4.3&&!gaps.result().some(([l,r])=>l<right-.70&&r>left+.70))continue
      gaps.cut(left-.08,right+.08)
    }
  }
  if(hint)gaps.cut(next,hi)
  if(apron){
    const centre=start+(apron&127)*.25*step,half=apron&128?1.75:1.49
    gaps.cut(centre-half,centre+half)
  }
}

// A planted edge may have a freestanding letterbox. Intersect the
// planted interval with the drive, path, building and street clearances
// before the inferred panels disappear. Prefer the roomier gate side.
export function hedgePost(world,edge,p,free,t){
  const start=edge.distance(p.ax,p.az),step=p.tx*edge.tx+p.tz*edge.tz
  let best,score=-Infinity
  for(const [a,b] of p.profile.planted){
    const left=start+(step<0?b:a)*step,right=start+(step<0?a:b)*step
    for(const [lo,hi] of free){
      const l=Math.max(lo,left),r=Math.min(hi,right)
      if(r-l<.875)continue
      const u=Math.max(l+.367,Math.min(r-.367,t)),d=Math.abs(u-t)
      if(d<.969||d>1.63)continue
      if(p.apron&&Math.abs(u-start-(p.apron&127)*.25*step)<(p.apron&128?2.098:1.847))continue
      const rank=Math.min(r-l,4.2)-d*2
      if(rank<=score)continue
      const x=edge.x+edge.tx*u,z=edge.z+edge.tz*u
      if(world.blocked(x,z,.405))continue
      let blocked=false
      for(const v of world.trees(x,z,1.1))if(v.h>2.88&&Math.hypot(v.x-x,v.z-z)<.737){
        blocked=true
        break
      }
      if(blocked)continue
      best=u
      score=rank
    }
  }
  return best
}
