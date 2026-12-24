// Each survey of unmeasured segments is bound to its source geometry.
// Never extend a clear interval past the end of a title chord.
import curves from './streetscape-curve-data.js'
import pages from './streetscape-open-data.js'
import {gardenAxis} from './vegetation-garden-axis.js'

export function clearDivisions(tile,joined=false){
  const page=tile.i+'_'+tile.j
  const source=joined?curves[page]:pages[page]?.[0]
  if(!source)return
  const raw=atob(source),view=tile.parcels,cuts=new Map()
  const read=i=>raw.charCodeAt(i)
  const expected=read(0)|read(1)<<8|read(2)<<16|read(3)<<24
  let k=-10,stamp=2166136261
  for(let i=4;i<raw.length;){
    let shift=0,delta=0,b
    do{
      b=read(i++)
      if(!Number.isFinite(b)||shift>21)return
      delta|=(b&127)<<shift
      shift+=7
    }while(b&128)
    const step=delta>>>2
    if(step){
      k+=step*10
      if(k+10>view.length||view[k+8]!==(joined?1:2))return
      if(joined?view[k+9]===0||view[k+9]>3:view[k+9]!==0)return
      for(let j=k;j<k+10;j++)stamp=Math.imul(stamp^view[j],16777619)
      cuts.set(k,[])
    }else if(k<0)return
    const a=delta&2?read(i++)*.25:0,c=delta&1?read(i++)*.25:Infinity
    const row=cuts.get(k)
    if(!(a>=0&&c>a&&a>=(row.at(-1)??0)))return
    row.push(a,c)
  }
  if(stamp===expected)return cuts
}

// Apply the intervals after all existing width, drive, door and building
// checks. Cutting a panel can never create a new span inside a blocked one.
export function* clearSpans(p,l,r){
  const end=p.length*.5
  for(let i=0;i<p.clear.length;i+=2){
    const a=p.clear[i]-end,c=p.clear[i+1]-end
    if(c<=l)continue
    if(a>=r)break
    if(a-l>.854)yield {p,l,r:a}
    l=c
    if(l>=r)return
  }
  if(r-l>.854)yield {p,l,r}
}

// A curved street front can cross several source chords. Match both
// endpoints to this exact wall plane before projecting the cut. Stem,
// driveway and passage gaps already carved into the wall cannot shrink.
export function trimCurve(q,e,links,pieces,gaps,wide){
  const guide=q.lot.guide
  if(q.yard||q.unit||q.observed||q.f.slab||guide.height||guide.coping||
     guide.crest||guide.frontHint||guide.sideBands||guide.profile)return
  let changed=false
  for(const p of links){
    if(Math.abs(e.normal(p.ax,p.az))>.025||Math.abs(e.normal(p.bx,p.bz))>.025)continue
    const origin=e.distance(p.ax,p.az),step=e.tx*p.tx+e.tz*p.tz
    if(Math.abs(step)<.999)continue
    for(let i=0;i<p.curve.length;i+=2){
      const a=origin+step*p.curve[i],c=origin+step*Math.min(p.length,p.curve[i+1])
      gaps.cut(Math.min(a,c),Math.max(a,c))
      changed=true
    }
  }
  if(!changed)return
  const kept=gaps.result().filter(([a,c])=>wide(a,c)&&pieces.some(([l,r])=>l<=a&&r>=c))
  pieces.splice(0,pieces.length,...kept)
  return true
}

const masks=new WeakMap()
function plantMasks(tile){
  if(masks.has(tile))return masks.get(tile)
  const source=pages[tile.i+'_'+tile.j]?.[1]
  if(!source)return
  const raw=atob(source),map=new Map(),read=i=>raw.charCodeAt(i)
  if(raw.length%7)return
  for(let i=0;i<raw.length;i+=7){
    const key=(read(i)|read(i+1)<<8|read(i+2)<<16|read(i+3)<<24)>>>0
    const mask=read(i+4)|read(i+5)<<8|read(i+6)<<16
    if(mask>=1<<19||map.has(key))return
    map.set(key,mask)
  }
  masks.set(tile,map)
  return map
}

export function openBed(lot,offset,wide,n){
  if(lot.yard||lot.observed||lot.unit)return 0
  const map=plantMasks(lot.m.s)
  return map?.get(gardenAxis(lot,offset,wide,n).key)??0
}

// Keep seed order intact, including the occasional lower border. Reserve
// the clear band until corner beds are done so lilies and flax don't grow
// back in place of the omitted shrubs. Surveyed planting was fitted first.
export function clearGarden(site,lot,offset,wide,n){
  const mask=openBed(lot,offset,wide,n)
  if(!mask)return
  const {x,z,tx,tz,nx,nz}=lot
  for(let j=0;j<n;j++){
    if(!(mask>>j&1))continue
    const first=j
    while(j+1<n&&mask>>(j+1)&1)j++
    const t=((first+j+1)/n-1)*wide
    const strip=site.screens??=[]
    strip.push({x:x+tx*t+nx*offset,z:z+tz*t+nz*offset,tx,tz,along:(j+1-first)*wide/n,across:.62})
  }
}
