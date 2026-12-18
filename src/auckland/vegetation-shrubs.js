// Isolated low returns on the street side of residential parcels.
// Each belongs to a patch of vegetation, not to an individual plant.
// scripts/auckland/vegetation-shrubs.py fits position, axis, two
// dimensions, height and cover. The planting mix remains an estimate.
import data from './vegetation-shrubs-data.js'
import {hash,jitterSeed,clamp,nearSegment,within,pathBounds} from './world.js'
import {usableRoad} from './streetscape-verge.js'
import {survey} from './streetscape-survey.js'
import {nearFixture,gardenWalls} from './vegetation-hedgerows.js'
import {parkingSurface} from './parking-surface.js'

const patches=new WeakMap()
export function gardenGroups(s){
  if(!s)return []
  let rows=patches.get(s)
  if(rows)return rows
  rows=[]
  patches.set(s,rows)
  const code=data[s.i+'_'+s.j]
  if(!code)return rows
  const buf=atob(code)
  for(let i=0;i<buf.length;i+=5){
    const a=buf.charCodeAt(i)+256*buf.charCodeAt(i+1)+65536*buf.charCodeAt(i+2)
    const shape=buf.charCodeAt(i+3),size=buf.charCodeAt(i+4)
    const theta=(shape&15)*Math.PI/16
    const x=s.x+.3*((a&4095)+.5),z=s.z+.3*((a>>12)+.5)
    rows.push({x,z,tx:Math.cos(theta),tz:Math.sin(theta),height:.6+.06*(shape>>4),
      length:1.95+.35*(size&15),width:1.5+.5*((size>>4)&7),dense:size>=128})
  }
  return rows
}

// Keep stalls and their associated clearance, including unmarked
// surface parking. The ordinary path solver handles marked driveways,
// frontage bays and entrance paths. Only build this list for a block
// with a surviving measurement.
function surrounds(site){
  const {block:b,world}=site,{posts,points,lines}=survey(b,4)
  const {walls}=site.lotWalls??=gardenWalls(b,world)
  const lots=[],pad=b.size*.5+2.3
  for(const s of world.near(b.cx,b.cz,pad)){
    const {areas,sites}=parkingSurface(s)
    function consider(p){
      const {a,b:z,c,d}=pathBounds(p,.1,s.x,s.z)
      if(a>b.cx+pad||c<b.cx-pad||z>b.cz+pad||d<b.cz-pad)return
      lots.push({p,x:s.x,z:s.z})
    }
    for(let i=0;i<areas.length;i++)if(areas[i])consider(s.a[i][2])
    for(const [,,p] of sites)consider(p)
  }
  return {lots,points:posts.concat(points),edges:lines.filter(e=>e.k<=8).concat(walls)}
}

export function gardenGap(site,x,z,r){
  if(!site.vacant(x,z,r)||!site.clear(x,z,r,r+.18)||site.paved(x,z))return false
  const {lots,points,edges}=site.groupEdges??=surrounds(site)
  for(const p of points)if((p.x-x)**2+(p.z-z)**2<(r+.381)**2)return false
  for(const e of edges){
    const pad=e.k===7||e.kind==='hedge'?.761:e.k===6?.34:.182
    if(nearSegment(x,z,e.ax,e.az,e.bx,e.bz)<(r+pad)**2)return false
  }
  for(const {x:ox,z:oz,p} of lots){
    const u=(x-ox)*10,v=(z-oz)*10
    if(within(p,u,v))return false
    for(let j=0,k=p.length-2;j<p.length;k=j,j+=2)
      if(nearSegment(u,v,p[k],p[k+1],p[j],p[j+1])<100*r*r)return false
  }
  if(site.paved(x+r,z)||site.paved(x-r,z)||site.paved(x,z+r)||site.paved(x,z-r))return false
  return !nearFixture(site,x,z,r)
}

// Species are ambiguous at this resolution. Use a small
// palette per patch. Dense, upright groups favour evergreen shrubs.
// Looser, lower clusters have room for flowers and arching leaves.
// Auckland Botanic Gardens recommends 70–100 cm spacing for
// broadleaf. Use a less regular, lower tier on the untrimmed side.
// https://www.aucklandbotanicgardens.co.nz/garden-advice/what-to-grow/hedges/
const upright=['hebe','griselinia','hebe','camellia','griselinia','flax','griselinia']
const low=['hebe','astelia','flax','hebe','hydrangea','flax','iris','griselinia']
const base=['sedge','lily','astelia','hebe','sedge','iris']
const colours=[
  [.961,.979,.903],[.911,.923,.844],[.952,1.024,.952],[.992,1.017,.893],
  [.934,1.012,.814],[1.049,.977,.773],[.887,.947,.943]
]

function clearBank(site,x,z,r){
  const {block:b}=site
  for(const t of b.crowns){
    if(t.balcony||t.cluster!==undefined)continue
    const gap=r+(t.h>3.48?.219:.672*Math.max(t.rx,t.rz))
    if((t.x+b.ox-x)**2+(t.z+b.oz-z)**2<gap*gap)return false
  }
  const edge=r*.922
  if(site.bedRadius(x,z,edge)<edge)return false
  if(site.probe(x,z,site.elevation(x,z),edge)>.177)return false
  for(const h of site.rim)if(Math.abs(h)>.441*edge)return false
  return true
}

function fill(site,place,g){
  const {block:b,world}=site
  const {x,z,tx,tz,height,length,width,dense}=g
  const a=world.roadAt(x,z,14.24,usableRoad)
  if(!a||!(a.road.flags&128)||a.d<a.road.half+1.136)return
  // A sparse return the height of a residential screen may include
  // a vine draped over the rail. Require a viable central root in
  // that case, instead of inferring a plant beside the screen.
  if(!dense&&height>=1.19&&!gardenGap(site,x,z,.449*height))return
  const key=hash(x,z,83835),rnd=jitterSeed(key)
  const collection=dense||height>1.127?upright:low
  const main=collection[key%collection.length]
  const edge=base[key%base.length]
  const tone=colours[(key>>>4)%colours.length]
  const light=rnd(6.404,9.016),phase=rnd(0,Math.PI*2)
  const pitch=main==='griselinia'?.91:main==='hebe'?.743:1.147
  const reach=clamp(.462*height+.074*width,.543,.905)
  const span=Math.max(0,length*.5-reach-.238)
  const n=clamp(Math.round(2*span/pitch)+1,1,7)
  const spread=Math.max(0,width*.5-reach-.138)
  const side=key&1?1:-1
  // Bend the axis within the measured width. Keep each group identical
  // on both sides of a block edge, even if one end meets a path.
  for(let i=0;i<n;i++){
    const u=n>1?span*((2*i)/(n-1)-1):0
    const v=spread*(.308*Math.sin(phase+1.923*i)+.237*side)
    const extra=width>2.157&&(i===(n>>1)||rnd()<.657)
    for(let k=0;k<=(extra?1:0);k++){
      const s=u+rnd(-.107,.107)
      const t=k?-side*(spread+.276)*rnd(.761,1.06):v
      const X=x+tx*s-tz*t,Z=z+tz*s+tx*t
      const form=k?edge:main
      const h=height*(k?rnd(.478,.694):rnd(.867,1.048))
      const r=k?Math.min(.632,.896*h):reach*rnd(.907,1.037)
      const margin=1.163*r+.061
      if(!b.covers(X,Z)||!clearBank(site,X,Z,margin)||!gardenGap(site,X,Z,margin))continue
      if(place(site,form,X,Z,h,r,{light,hue:tone,exclusive:true,margin,
        bed:true,spread:margin,wall:margin+.18}))b.crowns.at(-1).cluster=key
    }
  }
}

export function gardenGroupsIn(site,place){
  const {block:b,world}=site
  const reach=b.size*.5+4.79
  for(const s of world.near(b.cx,b.cz,reach))for(const g of gardenGroups(s)){
    if(Math.abs(g.x-b.cx)>reach||Math.abs(g.z-b.cz)>reach)continue
    fill(site,place,g)
  }
}
