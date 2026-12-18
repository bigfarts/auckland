// Verify both directions on Taurarua, the two road flights, headland,
// Parnell Baths approach and gallery. All coordinates are NZVD2016 metres.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {Stream} from '../src/auckland/stream.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {tauraPoint as point,tauraLocal as local,tauraPaths,tauraLevel,
  bathPoint,bathLocal,bathStair} from '../src/auckland/terrain-taurarua.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {tauraFence} from '../src/auckland/terrain-taurarua-rails.js'
import {tauraruaMesh} from '../src/auckland/terrain-taurarua-mesh.js'

const {world,area}=district()
area(3781,-790,240)
const eye={x:0,y:0,z:0}
const path=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),view:{camera:{position:eye}},
  gardenSteps:{at:()=>-Infinity,rebuild(){}},stats:{compile:0},ready:[],reindex:true,groups:new Map()
})
const tiles=new Map()
function owner(x,z,level){
  const i=Math.floor(x/60),j=Math.floor(z/60),id=(i*65536+j)*3+level
  if(!tiles.has(id))tiles.set(id,new District(world,60*i,60*j,60,level,1))
  return tiles.get(id)
}
function build(level){
  const current=new Set()
  for(const list of world.bridges.owners.values())for(const s of list){
    if(!s.route.taurarua)continue
    const p=s.a.taura,b=owner((p.a.x+p.b.x)*.5,(p.a.z+p.b.z)*.5,level)
    current.add(b)
    tauraruaMesh(b,p)
  }
  if(!level)for(const b of current)path.groups.set(b,{solids:b.obstacles})
  const levels=new Map()
  // Separate spatial buckets keep the ray checks cheap at stair density.
  for(const b of current){
    const ray=districtHeights([b])
    for(let i=b.ox-60;i<=b.ox+60;i+=60)for(let j=b.oz-60;j<=b.oz+60;j+=60){
      const k=i*65536+j
      if(!levels.has(k))levels.set(k,[])
      levels.get(k).push(ray)
    }
  }
  return (x,z,hit)=>{
    const k=Math.floor(x/60)*60*65536+Math.floor(z/60)*60
    for(const ray of levels.get(k))ray(x,z,hit)
  }
}
const rays=[build(0),build(1),build(2)]
// The separate fence records used to put timber rails down the
// middle of the stairs. Replay the same physical obstacles as a walk.
const edges=new Set()
for(let i=61;i<=64;i++)for(let j=-14;j<=-12;j++){
  const b=new District(world,i*60,j*60,60,0,1),s=survey(b)
  boundaries(b,s)
  for(const l of s.lines)if(l.k===4&&tauraFence(l)==='deck')edges.add(l)
  path.groups.set(b,{solids:b.obstacles})
}
path.apply(1)
assert(edges.size>=22)
const r=x=>Math.round(x*1000)/1000
let probes=0,walked=0,bounce=0,above=-Infinity,gap=0

function pos(p,t,v){
  const {a,b}=p
  return [a.x+v*a.nx+t*(b.x-a.x+v*(b.nx-a.nx)),a.h+(b.h-a.h)*t,a.z+v*a.nz+t*(b.z-a.z+v*(b.nz-a.nz))]
}

// Check the real tread heights at detailed tiers and interpolated
// ramps in relief. The glass rail at the lookout closes the outer tip.
for(const {pieces} of tauraPaths.values())for(const p of pieces){
  for(const v of p.slot?[-.932]:[-.887,0,.887]){
    const n=Math.ceil(p.d/.159)
    for(let i=0;i<n;i++){
      const t=(i+.423)/n,[x,y,z]=pos(p,t,v)
      if(p.end&&p.kind==='deck'&&p.d*(1-t)<.24)continue
      const has=world.bridges.at(x,z,world.terrain(x,z),y)
      assert(has?.walk&&Math.abs(has.height+.052-y)<.003,'Deck mismatch '+[p.kind,x,z,y])
      for(const level of [0,1,2]){
        const expected=level<2&&p.count?
          p.a.h+(p.b.h-p.a.h)*(p.a.h>p.b.h?Math.floor(t*p.count):Math.ceil(t*p.count))/p.count:y
        let support=Infinity
        rays[level](x,z,(kind,h)=>{
          support=Math.min(support,Math.abs(h-expected))
          assert(h<expected+.048||h>expected+1.95,'Walk obstruction '+[kind,x,z,h,p.kind,v,level])
        })
        gap=Math.max(gap,support)
        assert(support<.023,'Missing tread '+[level,p.kind,x,z])
        if(level<2){
          const g=groundAt(owner(x,z,level),x,z)+.132
          above=Math.max(above,g-expected)
          assert(g-expected<.019,'Terrain above stair '+[level,p.kind,x,z,g,expected])
        }
        probes++
      }
    }
  }
}

function walk(name,points,offset){
  for(const vertices of [points,points.slice().reverse()]){
    const [sx,sh,sz]=vertices[0],[a,c]=toVilla(sx,sz)
    let prev=path.floor(a,c,sh-home.alt)+home.alt
    for(let i=1;i<vertices.length;i++){
      const [x,h,z]=vertices[i-1],[X,H,Z]=vertices[i]
      const steps=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.107))
      for(let j=0;j<=steps;j++){
        const q=j/steps,s=x+q*(X-x),w=z+q*(Z-z),y=h+q*(H-h)
        const [u,v]=toVilla(s,w)
        const blocked=path.blocked(u,v,prev-home.alt),actual=path.floor(u,v,prev-home.alt)+home.alt
        assert(!blocked,'Blocked '+[name,offset,s,w,y])
        assert(Math.abs(actual-y)<.067,'Path height '+[name,s,w,actual,y])
        bounce=Math.max(bounce,Math.abs(actual-prev))
        walked++
        eye.x=u;eye.z=v;eye.y=actual+1.67-home.alt
        prev=actual
      }
    }
  }
}
function route(ids,v){
  const list=ids.flatMap(id=>tauraPaths.get(id).pieces)
  return [...list.map(p=>pos(p,0,v)),pos(list.at(-1),1,v)]
}
for(const off of [-.618,0,.618]){
  const deck=route([223210053],off)
  deck.pop()
  deck.push(point(68.047,off,tauraLevel(68.047)))
  walk('park',[[3790.05,17.528,-754.4],[3791.3,17.628,-753.25],[3792.731,18.019,-748.75],
    [3794.15,18.431,-744.25],[3792.16,18.517,-740.8],...route([371691043],off),
    [3773.9,25.24,-713],[3771.14,25.398,-709.12]],off)
  walk('head',route([1214249390,48983465],off).reverse().concat(deck),off)
  for(const [name,u,a,b] of [['inland',41.256,1214249389,223210052],['sea',65.272,1377088767,223210051]]){
    const x=u-off
    walk(name,[point(x,0,tauraLevel(x)),...route([a,b],off),point(x,16,3.112)],off)
  }
  const parts=tauraPaths.get(823308921).pieces
  const gallery=parts.map(p=>pos(p,0,p.i===4||p.i===5?-.94:off))
  gallery.push(pos(parts.at(-1),1,off))
  walk('gallery',[point(-.195-off,0,9.96),...route([1214249391,1020160680,1246214206],off),...gallery],off)
  walk('red',[bathPoint(5.9,-1.584-off*.48),pos(bathStair,0,off*.48),pos(bathStair,1,off*.48)],off)
}
assert(walked>18000&&bounce<.086)
for(const v of [-.78,0,.78]){
  const [x,h,z]=point(68.339,v,tauraLevel(68.339))
  const [a,c]=toVilla(x,z)
  assert(path.blocked(a,c,h-home.alt),'Missing end barrier')
}
// Probe the two footways, cycleway and arterial below the three spans.
// Include the diamond-shaped steel stems at both path edges.
const lanes=new Set()
let beneath=0,ceiling=Infinity,beyond=0
for(const p of world.segments(3817,-806,55)){
  if(![119880449,204999697,294268757,1059198197].includes(p.id))continue
  const road=p.k===3
  for(let i=0,n=Math.ceil(p.len/.144);i<=n;i++){
    const v=i/n
    for(const off of road?[-6,-3,3,6]:[-.38,0,.38]){
      const x=p.ax+(p.bx-p.ax)*v+p.tz*off,z=p.az+(p.bz-p.az)*v-p.tx*off
      const [,d]=local(x,z)
      if(Math.abs(d)>11.8)continue
      const [a,c]=toVilla(x,z)
      const expected=world.terrain(x,z)+(road?0:.132)
      const h=path.floor(a,c,expected-home.alt)+home.alt
      assert(!path.blocked(a,c,h-home.alt),'Blocked underpass '+[p.id,x,z,off])
      assert(Math.abs(h-expected)<.14,'Jump to upper level '+[p.id,x,z,h])
      rays[0](x,z,(kind,y)=>{
        if(y<=h+.075)return
        assert(y-h>(road?4.7:2.02),'Soffit '+[p.id,kind,x,z,y-h])
        if(road)ceiling=Math.min(ceiling,y-h)
        beyond++
      })
      lanes.add(p.id)
      beneath++
    }
  }
}
assert(lanes.size===4&&beneath>2100&&beyond>650&&Number.isFinite(ceiling))
console.log('Point Resolution / Taurarua',{probes,walked,beneath,ceiling:r(ceiling),
  edges:edges.size,bounce:r(bounce),above:r(above),gap:r(gap)})
