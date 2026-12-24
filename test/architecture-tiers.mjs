// node test/architecture-tiers.mjs [--all | --wings]
// The two planes need a common, closed step. Check every vertex in the
// worker mesh against that plane, not just the bounding box elevations.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {wingPages} from '../src/auckland/architecture-wing-data.js'
import {splitPages} from '../src/auckland/architecture-split-data.js'
import {tiers} from '../src/auckland/architecture-tier-data.js'
import {tierRows,tierRecord} from '../src/auckland/architecture-tier-plan.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {tierRoof,closeTier,tierApproach} from '../src/auckland/architecture-tier-roof.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {roofColour} from '../src/auckland/homes.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {outlook} from '../src/auckland/outlook-build.js'

const {area,world,get}=district()
const wings=process.argv.includes('--wings')
const keys=wings?Object.keys(wingPages):[...new Set([...Object.keys(tiers),...Object.keys(splitPages),...Object.keys(wingPages)])]
const all=wings||process.argv.includes('--all')
const span=Math.max(1,Math.ceil(keys.length/13))
const counts=[0,0,0]
let retained=0,unpacked=0,panels=0,joins=0,sw=0,ch=0,links=0
const area2=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])
const near=(a,b)=>Math.abs(a-b)<1e-5
function mesh(m,outline,row){
  const id=m.id,base=m.r[2]*.1,sample=openingHeight(m,edges(outline))
  const faces=[],joints=[]
  const batch={level:3,face:(name,col,a,b,c,d)=>faces.push(d?[a,b,c,d]:[a,b,c])}
  const roof=tierRoof(batch,row,outline,base,m.r[8],m.r[5])
  batch.face=(name,col,...quad)=>joints.push(quad.slice(0,4))
  closeTier(batch,roof,base,{body:0xa6a6a6})
  const walls=edges(outline)
  const target=walls.reduce((sum,e)=>sum+e.u*e.z-e.x*e.v,0)
  assert(Math.abs(roof.sides.reduce((s,e)=>s+e.w,0)-walls.reduce((s,e)=>s+e.w,0))<1e-5,'Changed perimeter '+id)
  let coverage=0
  for(const face of faces){
    const x=face.reduce((s,p)=>s+p[0],0)/face.length
    const z=face.reduce((s,p)=>s+p[2],0)/face.length
    const wing=roof.distance(x,z)>0?roof.upper:roof.lower
    for(const [x,h,z] of face){
      assert(near(h,wing.h(x,z)),'Bad vertex at '+id)
      if(Math.abs(roof.distance(x,z))>.001)
        assert(near(h-base,sample(x,z)),'Opening clearance at '+id)
    }
    for(let k=2;k<face.length;k++){
      const a=area2(face[0],face[k-1],face[k])
      assert(a<0,'Flipped tile '+id)
      coverage-=a
    }
  }
  assert(Math.abs(coverage-target)<.001,'Missing or doubled roof surface '+id)
  assert(joints.length&&joints.length<12,'Missing or fragmented seam '+id)
  const seam=roof.upper.wall
  let width=0
  for(const [a,b,c,d] of joints){
    for(const [lo,hi] of [[a,d],[b,c]]){
      const [x,y,z]=lo
      assert(near(x,hi[0])&&near(z,hi[2])&&near(y,roof.lower.h(x,z))&&near(hi[1],roof.upper.h(x,z)))
      assert(hi[1]-y>.72,'Submerged seam '+id)
    }
    width+=Math.hypot(a[0]-b[0],a[2]-b[2])
  }
  assert(near(width,seam.w),'Seam length '+id)
  joins+=joints.length
  panels+=faces.length
  if(id===-170277441360||id===3802137){
    // Relative NZVD heights at native DSM centres. The first roof
    // is lower than its neighbour, despite their shared footprint.
    const points=id<0?[[12,5,6.12],[9,4,9.03]]:[[3.3,9.6,2.64],[13.3,6.6,7.98]]
    for(const [x,z,y] of points){
      const h=sample(m.a+x,m.b+z)
      assert(Math.abs(h-y)<.7,'Survey check '+id+': '+h+' vs '+y)
    }
    if(id<0)sw++
    else ch++
  }
  return roof
}

for(let t=0;t<keys.length;t++){
  const k=Number(keys[t]),i=(k>>8)-128,j=(k&255)-128
  const page=i+'_'+j
  if(!all&&t%span&&page!=='3_-3'&&page!=='6_10')continue
  const s=get(page),rows=tierRows(i,j)
  const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+page+'.js','utf8').split('"')[3],'base64'))
  const offset=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(offset)
  const prior=oldEnvelopes(i,j,raw.subarray(offset+8),n)||[]
  const city=outlook(raw).city
  const used=new Uint8Array(city.position.length/3)
  for(const index of city.index){
    if(index>=used.length)assert.fail('Out of range index '+page)
    used[index]=1
  }
  const current=new Map(s.b.map(r=>[r[0],r]))
  const ids=new Set(wingPages[k]?.map(row=>row[0]))
  if(wings)for(const id of ids)assert(rows.has(id)&&rows.get(id).original!=null)
  for(const row of rows.values()){
    if(wings&&!ids.has(row.id))continue
    if(ids.has(row.id)){
      assert(row.id>0&&page!=='-7_-7'&&[1,2,9].includes(row.kind))
      assert(row.a%256===0||row.b%256===0)
    }
    const id=row.id,r=current.get(id)
    assert(r,'Missing survey '+id)
    const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
    const outline=corners(r[1],s)
    assert.equal(tierRecord(m,outline),row)
    const changed=outline.slice()
    changed[0]=[outline[0][0]+.2,outline[0][1]]
    assert(!tierRecord(m,changed),'Stale anchor '+id)
    const skin=mesh(m,outline,row)
    const q=prior.find(v=>v.r[0]===id)
    if(row.original!=null){
      assert(q,'Unregistered split '+id)
      assert.equal(tierRecord({r:q.r,s},outline),row)
      for(const k of [3,4,6,7,8,10,11,12,13,14]){
        const stale=r.slice()
        stale[k]=k<9?r[k]+1:[1]
        assert(!tierRecord({...m,r:stale},outline),'Stale survey '+id)
      }
      const packed=raw.subarray(offset+8)
      packed[q.first]^=1
      assert(!oldEnvelopes(i,j,packed,n)?.some(v=>v.r[0]===id),'Stale silhouette '+id)
      packed[q.first]^=1
    }
    if(q){
      assert.deepEqual(corners(q.r[1],s),outline)
      assert(!used.subarray(q.first,q.end).includes(1),'Overlapping old skyline '+id)
      unpacked++
    }
    // Every installed page must carry the same exposed wall at the
    // same position, whether patched now or already baked in the page.
    const e=skin.upper.wall
    const x=Math.round((e.x-s.x-600)*32),z=Math.round((e.z-s.z-600)*32)
    const a=Math.round(skin.lower.h(e.x,e.z)*32),c=Math.round(skin.upper.h(e.x,e.z)*32)
    let matched=false
    const at=(k,y)=>Math.abs(city.position[k*3]-x)<=1&&Math.abs(city.position[k*3+2]-z)<=1&&
      Math.abs(city.position[k*3+1]-y)<=1
    for(let k=q?n:0;k+3<used.length;k++){
      if(!used[k]||city.colour[k*4+3]!==18)continue
      if(at(k,a)&&at(k+3,c)){matched=true;break}
    }
    assert(matched,'Missing split level in skyline '+id)
    area(m.x,m.z,126)
    const source=frontage({region:world},m,edges(outline))
    const landing=stepPlan(world,m,source)
    const {layout:f,steps,joined}=tierApproach(source,landing,skin.sides)
    if(row.original!=null)assert.equal(f,source,'New split at entrance '+id)
    if(f!==source){
      const unchanged=(e,u,v,t)=>near(e.cx+e.nz*u,v.cx+v.nz*t)&&near(e.cz-e.nx*u,v.cz-v.nx*t)
      for(const name of ['door','garage','service'])if(source[name]){
        assert(unchanged(source.front,source[name].t,f.front,f[name].t),'Moved opening '+id)
      }
      if(landing)for(const name of ['x','l','r','originX'])if(landing[name]!=null){
        assert(unchanged(landing.e,landing[name],steps.e,steps[name]),'Moved landing '+id)
      }
    }
    const front=skin.sides.find(e=>e.x===f.front.x&&e.z===f.front.z)
    if(joined){
      assert(row.original==null)
      assert(!joined.lower.tier.style&&near(joined.lower.w+joined.upper.w,f.front.w))
    }else assert(front&&front.u===f.front.u&&front.v===f.front.v,'Split entrance '+id)
    for(const o of [f.door,f.garage])if(o){
      for(const t of [-.5,0,.5]){
        const head=skin(o.x+t*o.w*o.nz,o.z-t*o.w*o.nx)-r[2]*.1-o.y
        assert(head>2.1,'Short door '+id)
      }
      links++
    }
    for(let level=0;level<3;level++){
      const b=new District(world,m.x,m.z,36,level,1)
      withSeed(hash(m.x,m.z,id),()=>residence(b,m,outline,edges(outline),r[2]*.1,null,roofColour(r[5])))
      for(const p of b.finish().parts){
        assert(p.p.every(Number.isFinite)&&p.u.every(Number.isFinite))
        assert(p.i.every(k=>3*k<p.p.length))
        counts[level]+=p.i.length/3
      }
    }
    retained++
  }
}
assert(retained>0)
if(wings)assert.equal(retained,Object.values(wingPages).flat().length)
else assert(sw&&ch)
console.log({retained,unpacked,joins,panels,links,counts})
