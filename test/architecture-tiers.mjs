// node test/architecture-tiers.mjs [--all | --wings] [--gable-returns <samples.json>] [--front-returns <fronts.json>]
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
import {tierFacets} from '../src/auckland/architecture-tier-facets.js'
import {tierRows,tierRecord} from '../src/auckland/architecture-tier-plan.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {tierRoof,closeTier,tierApproach} from '../src/auckland/architecture-tier-roof.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {roofColour} from '../src/auckland/homes.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'

const {area,world,get}=district()
const wings=process.argv.includes('--wings')
const sample=wings?Object.keys(wingPages):[...new Set([...Object.keys(tiers),...Object.keys(splitPages),...Object.keys(wingPages)])]
const keys=wings?sample:[...new Set([...sample,...Object.keys(tierFacets)])]
const all=wings||process.argv.includes('--all')
const span=Math.max(1,Math.ceil(sample.length/13))
const counts=[0,0,0]
let gables=0,superseded=0,retained=0,unpacked=0,panels=0,joins=0,sw=0,ch=0,links=0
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
    const wing=roof.distance(x,z)<0?roof.lower:
      roof.joint?.distance(x,z)<0?roof.head.lower:roof.upper
    for(const [x,h,z] of face){
      assert(near(h,wing.h(x,z)),'Bad vertex at '+id)
      if(Math.abs(roof.distance(x,z))>.001&&(!roof.joint||Math.abs(roof.joint.distance(x,z))>.001))
        assert(near(h-base,sample(x,z)),'Opening clearance at '+id)
    }
    for(let k=2;k<face.length;k++){
      const a=area2(face[0],face[k-1],face[k])
      assert(a<0,'Flipped tile '+id)
      coverage-=a
    }
  }
  assert(Math.abs(coverage-target)<.001,'Missing or doubled roof surface '+id)
  assert(joints.length&&joints.length<(roof.upper.joints?9*roof.upper.joints.length:12),'Missing or fragmented seam '+id)
  const seam=roof.upper.wall
  let width=0,exposed=0
  const start=roof.head?.upper.wall
  let end=start
  for(const [a,b,c,d] of joints){
    if(start&&Math.abs(roof.joint.distance(a[0],a[2]))<.001){
      assert(near(a[0],end.x)&&near(a[2],end.z),'Broken gable return '+id)
      for(const [lo,hi] of [[a,d],[b,c]]){
        const [x,y,z]=lo
        assert(near(x,hi[0])&&near(z,hi[2])&&near(y,roof.head.lower.h(x,z)))
        assert(near(hi[1],roof.upper.h(x,z))&&hi[1]>=y-1e-5)
      }
      exposed+=Math.hypot(a[0]-b[0],a[2]-b[2])
      end={x:b[0],z:b[2]}
      continue
    }
    for(const [lo,hi] of [[a,d],[b,c]]){
      const [x,y,z]=lo
      assert(near(x,hi[0])&&near(z,hi[2])&&near(y,roof.lower.h(x,z))&&near(hi[1],roof.upper.h(x,z)))
      assert(hi[1]-y>.72,'Submerged seam '+id)
    }
    width+=Math.hypot(a[0]-b[0],a[2]-b[2])
  }
  if(start){
    assert(exposed>3&&exposed<start.w)
    // The two roofs coincide all the way from the end of the vertical
    // return to the corner, so the rest of the seam needs no infill.
    for(let j=0;j<=20;j++){
      const x=end.x+(start.u-end.x)*j/20,z=end.z+(start.v-end.z)*j/20
      assert(near(roof.upper.h(x,z),roof.head.lower.h(x,z)))
    }
  }
  assert(near(width,roof.upper.joints?.reduce((w,e)=>w+e.w,0)??seam.w),'Seam length '+id)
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
  const ordinary=all||t<sample.length&&(t%span===0||page==='3_-3'||page==='6_10')
  if(!ordinary&&!tierFacets[k])continue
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
    if(wings&&!ids.has(row.id)||!ordinary&&!tierFacets[k]?.includes(row))continue
    if(ids.has(row.id)){
      assert(row.id>0&&page!=='-7_-7'&&[1,2,9].includes(row.kind))
      assert(row.a%256===0||row.b%256===0)
    }
    const id=row.id,active=current.get(id),q=prior.find(v=>v.r[0]===id)
    assert(active,'Missing survey '+id)
    // When a signed facade replaces an earlier split, test both. The
    // previous tier still has to close against its original perimeter.
    const replacement=bandSurvey(active)
    if(replacement){
      superseded++
      assert(q&&!tierRecord({s,r:active},corners(active[1],s)),'Stale tier on registered wall '+id)
      // The active roof and walls must appear together, still indexed,
      // in the same order as a fresh pack of the replacement alone.
      const size=raw.readUInt32LE(offset+4)
      const applied=registeredBuildings(i,j,raw.subarray(offset+8),n,size,prior)
      const fit=applied.find(v=>v.first===q.first&&v.end===q.end)
      assert.equal(bandSurvey(fit.r),replacement)
      const direct=blocks([[i,j,[fit.r]]])
      const centre=[s.x+600,0,s.z+600]
      const points=Int16Array.from(direct.position,(v,k)=>Math.round((v-centre[k%3])*32))
      const starts=[]
      for(let l=n;l+points.length/3<=used.length;l++)
        if(points.every((v,k)=>city.position[3*l+k]===v))starts.push(l)
      assert.equal(starts.length,1,'Missing or repeated replacement '+id)
      assert(direct.index.length>0&&direct.index.every(v=>used[starts[0]+v]))
    }
    const r=replacement?q.r:active
    const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
    const outline=corners(r[1],s)
    assert.equal(tierRecord(m,outline),row)
    const changed=outline.slice()
    changed[0]=[outline[0][0]+.2,outline[0][1]]
    assert(!tierRecord(m,changed),'Stale anchor '+id)
    const skin=mesh(m,outline,row)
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
    for(const e of skin.upper.joints??[skin.upper.wall]){
      const x=Math.round((e.x-s.x-600)*32),z=Math.round((e.z-s.z-600)*32)
      const a=Math.round(skin.lower.h(e.x,e.z)*32),c=Math.round(skin.upper.h(e.x,e.z)*32)
      let matched=false
      const at=(k,y)=>Math.abs(city.position[k*3]-x)<=1&&Math.abs(city.position[k*3+2]-z)<=1&&
        Math.abs(city.position[k*3+1]-y)<=1
      for(let k=q?n:0;k+3<used.length;k++){
        if(!used[k]||city.colour[k*4+3]!==18)continue
        if(at(k,a)&&at(k+3,c)){matched=true;break}
      }
      assert.equal(matched,!replacement,'Unexpected split level in skyline '+id)
    }
    if(row.turns){
      assert.equal(skin.upper.joints.length,row.turns.length+1)
      const file=process.argv.indexOf('--front-returns')
      if(file!==-1){
        const sample=JSON.parse(readFileSync(process.argv[file+1],'utf8'))[id]
        const old=openingHeight({...m,s:{...s,tierRecords:new Map()}},edges(outline))
        // First array is a spatial hold-out across both tiers. The
        // second is the front strip, including some training returns.
        assert.deepEqual(sample.map(p=>p.length),id===4100183?[336,118]:[300,278])
        for(const [i,points] of sample.entries()){
          const err=f=>points.map(([x,z,h])=>Math.abs(f(x,z)-h)).sort((a,b)=>a-b)
          const priorError=err(old)
          const actual=err((x,z)=>skin(x,z)-r[2]*.1)
          const avg=a=>a.reduce((s,x)=>s+x,0)/a.length
          const near=actual.filter(y=>y<=.10).length
          console.log('Front',id,points.length,avg(priorError),avg(actual),actual[actual.length>>1],near)
          assert(avg(actual)<(i?.7:.37)*avg(priorError))
          assert(avg(actual)<(i?.35:.15)&&actual[actual.length>>1]<.041)
          assert(near>points.length*(i?.85:.9))
        }
      }
    }
    if(id===4100186){
      assert(row.gable)
      const file=process.argv.indexOf('--gable-returns')
      if(file!==-1){
        const points=JSON.parse(readFileSync(process.argv[file+1],'utf8'))
        const prior=openingHeight({...m,s:{...s,tierRecords:new Map()}},edges(outline))
        const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
        const old=points.map(([x,z,h])=>Math.abs(prior(x,z)-h))
        const now=points.map(([x,z,h])=>Math.abs(skin(x,z)-r[2]*.1-h)).sort((a,b)=>a-b)
        assert.equal(now.length,331)
        console.log('Gable check',now.length,'mean',mean(old),mean(now),'median',now[165],
          'within 10 cm',now.filter(x=>x<=.1).length)
        assert(mean(now)<.2&&mean(now)<mean(old)*.5&&now[165]<.04)
      }
      const points=new Set()
      for(let k=n;k<used.length;k++)if(used[k]&&city.colour[4*k+3]===147){
        points.add(city.position.subarray(3*k,3*k+3).join(','))
      }
      // Check a ridge on each of the three roof parts at the skyline
      // distance. Check both measured openings below the street eave.
      const f=edges(outline)[0]
      const local=(u,d)=>[f.x+u*f.nz-d*f.nx,f.z-u*f.nx-d*f.nz]
      for(const [u,d,y] of [[1.87,0,5.20],[4.36,0,5.37],[9.26,-.67,6.67],
        [8.20,.23,7.16],[6.5,6.2,7.96],[1.95,13.78,3.85],[8.34,16.53,2.65]]){
        const [x,z]=local(u,d)
        assert(Math.abs(skin(x,z)-r[2]*.1-y)<.024)
      }
      for(const [u,d,y] of [[9.26,-1.74,6.675],[8.2,-.27,7.165],[1.95,13.46,3.85]]){
        const [x,z]=local(u,d)
        const a=(x-s.x-600)*32,b=(z-s.z-600)*32,c=(r[2]*.1+y)*32
        assert([...points].some(t=>{
          const [x,y,z]=t.split(',').map(Number)
          return Math.abs(x-a)<2&&Math.abs(z-b)<3&&Math.abs(y-c)<1
        }),'Missing skyline ridge '+u)
      }
    }
    area(m.x,m.z,126)
    const source=frontage({region:world},m,edges(outline))
    const landing=stepPlan(world,m,source)
    if(tierFacets[k]?.includes(row)){
      gables++
      const prior={...m,s:{...s,tierRecords:new Map()}}
      const entry=frontage({region:world},prior,edges(outline))
      for(const field of ['door','garage','service'])assert.deepEqual(source[field],entry[field],field+' '+id)
      assert.deepEqual(landing,stepPlan(world,prior,entry))
    }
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
if(!wings)assert.equal(gables,Object.values(tierFacets).flat().length)
assert(retained>0)
if(wings)assert.equal(retained,Object.values(wingPages).flat().length)
else assert(sw&&ch)
console.log({retained,superseded,gables,unpacked,joins,panels,links,counts})
