// Exercise the same walkable and packed meshes as the browser workers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage,dwelling} from '../src/auckland/architecture-front.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {newDevelopment,installSites,renewOutlook,originalStamp} from '../src/auckland/architecture-renewed.js'
import {renewedPages} from '../src/auckland/architecture-renewed-data.js'
import {readRegistration} from '../src/auckland/architecture-infill.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {within,pathBounds} from '../src/auckland/world.js'
import records from '../scripts/auckland/renewed-references.json' with {type:'json'}

const read=(dir,key)=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+dir+'/'+key+'.js','utf8').split('"')[3],'base64'))
const {world,get,area}=district()
const selected=new Map(records.map(r=>[r[2][0],r]))
const owners=new Set()
const totals={additions:0,pages:0,sites:0,prior:0,plans:0,multi:0,developments:0,open:0,doors:0,batches:0,
  before:0,after:0,holdout:0,errorMM:0,checks:0,triangles:0,weightedError:0}
const surveyPoint=(s,[u,v,mm])=>[s.x+u+.5,s.z+v+.5,mm*.001]
function validate(record,q,previous,rows,s,far,key){
  const [tile,old,ways,areas,[a,b,c,d],[hit,possible],heights,controls]=record
  assert.equal(tile,key)
  assert.deepEqual(old,previous.map(r=>r[0]))
  assert.deepEqual(ways,rows.map(r=>-r[0]))
  assert.equal(controls.length,ways.length)
  assert.equal(heights.length,ways.length)
  assert(a>=Math.max(12,b*2.45)&&c>=Math.max(3,d*1.6)&&a+c>=Math.max(21,(b+d)*2.66))
  assert(possible>=14&&hit>=possible*.47&&areas[0]>=0)
  if(!old.length){
    assert(areas[0]===0&&possible>=22&&hit>=possible*.59&&heights[0][5]>=1)
    totals.additions++
  }
  totals.sites++
  totals.multi+=+(ways.length>1)
  totals.before+=c
  totals.after+=d
  totals.prior+=old.length
  const active=new Map(s.b.map(r=>[r[0],r]))
  for(const id of old)assert(!active.has(id),'Old building retained '+id)
  const inside=(r,x,z)=>within(r[1],x-s.x,z-s.z,.1)
  // Check retired ground wherever the old house extended past the new
  // one, staying clear of the walls. Existing neighbours keep colliding.
  for(const r of previous){
    const {a,b,c,d}=pathBounds(r[1],.1,s.x,s.z)
    for(let x=a+.53;x<c;x+=1)for(let z=b+.41;z<d;z+=1){
      if(!inside(r,x,z)||rows.some(n=>inside(n,x,z)))continue
      if(world.blocked(x,z,.22,m=>!old.includes(m.id)))continue
      assert(!world.blocked(x,z,.12),'Stale collision '+r[0])
      totals.open++
    }
  }
  const farRows=[q.r,...q.parts||[]]
  assert.equal(farRows.length,rows.length)
  for(const [k,[id]] of rows.entries()){
    const r=active.get(id)
    assert(!owners.has(id))
    owners.add(id)
    assert.deepEqual(r,rows[k].slice(0,9),'Stale walkable plan '+id)
    for(const field of [0,1,2,3,4,6,7,8])assert.deepEqual(farRows[k][field],r[field])
    const [pixels,support,tone,n,error]=heights[k]
    assert(pixels>=24&&support>=970&&tone>=687&&n>=4&&error<=540*n)
    totals.holdout+=n
    totals.errorMM+=error
    totals.plans++
    const rect=pathBounds(r[1],.1,s.x,s.z)
    area(rect.x,rect.z,86)
    const m=[...world.houses(rect.x,rect.z,.01)].find(m=>m.id===id)
    assert(m)
    const height=openingHeight(m,edges(corners(r[1],s)))
    const probes=controls[k].map(p=>surveyPoint(s,p))
    const compare=(sample,level)=>{
      for(const [x,z,y] of probes){
        const expected=r[2]*.1+height(x,z)
        let residual=Infinity
        sample(x,z,(_,h)=>residual=Math.min(residual,Math.abs(h-expected)))
        assert(residual<.06,'Mesh error at '+[id,level,x,z,residual])
        totals.triangles++
        if(level!==0)continue
        assert(inside(r,x,z)&&world.blocked(x,z,.01))
        totals.weightedError+=Math.abs(expected-y)
        totals.checks++
      }
    }
    totals.developments+=+newDevelopment(r)
    compare(far,3)
    for(const level of [0,1,2]){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(b)
      compare(districtHeights([b]),level)
      totals.batches++
      if(level||!dwelling(r))continue
      const f=frontage(b,m)
      assert(f?.door,'Missing accessible frontage '+id)
      if(newDevelopment(r))assert(['terrace','modern'].includes(f.period))
      const {x,z,nx,nz}=f.door
      totals.doors++
      assert(!world.blocked(x+nx*.37,z+nz*.37,.18),'Blocked front door '+id)
    }
  }
}

for(const [key,page] of Object.entries(renewedPages)){
  const s=get(key)
  const {i,j}=s
  const old=read('sheets',key)
  const source=JSON.parse(old.subarray(-old.readUInt32LE(16))).b
  const quick=new Set(unpackSheet(old).b.map(r=>r[0]))
  const raw=read('outlook',key)
  const [n,size,...groups]=readRegistration(page)
  const off=16+14*raw.readUInt32LE(8),p=raw.subarray(off+8)
  assert.equal(n,raw.readUInt32LE(off))
  assert.equal(size,raw.readUInt32LE(off+4))
  const spans=registeredBuildings(i,j,p,n,size,null)
  const city=outlook(raw).city
  const used=new Uint8Array(city.position.length/3)
  const ids=[]
  assert.equal(city.index.length%3,0)
  for(const v of city.index){
    if(v>=used.length)assert.fail('Invalid skyline index')
    used[v]=1
    if(v>=n)ids.push(v-n)
  }
  // Only the appended replacement triangles can satisfy these rays.
  const packed=Array.from(city.position.subarray(n*3),v=>v/32)
  const far=districtHeights([{ox:s.x+600,oz:s.z+600,batches:[['packed',{p:packed,n:[],u:[],i:ids}]]}])
  assert.equal(renewOutlook(i,j,p,n+1,size,null),null)
  for(const [previous,rows] of groups){
    for(const r of rows)assert(quick.has(r[0]),'Missing light sheet record '+r[0])
    if(!previous.length){
      const added=spans.find(q=>q.first===n&&q.end===n)
      assert(added,'Missing standalone AKV2 additions '+key)
      const farRows=[added.r,...added.parts]
      assert.equal(farRows.length,rows.length)
      const copy=source.slice(1)
      installSites(i,j,copy)
      assert(!copy.some(r=>rows.some(q=>q[0]===r[0])),'Changed page admits new homes')
      p[n]^=1
      assert(!(renewOutlook(i,j,p,n,size,null)||[]).some(q=>q.first===n))
      p[n]^=1
      for(const [k,r] of rows.entries()){
        const id=-r[0]
        const check=selected.get(id)
        selected.delete(id)
        const {x,z}=pathBounds(r[1],.1,s.x,s.z)
        area(x,z,100)
        validate(check,{r:farRows[k]},[],[r],s,far,key)
      }
      continue
    }
    const prior=previous.map(([id])=>source.find(r=>r[0]===id))
    const old=previous.map(q=>q[2])
    const includes=spans=>spans?.some(q=>old.includes(q.first))
    for(const [id,,first,count,,stamp] of previous){
      assert.equal(originalStamp(prior.find(r=>r[0]===id)),stamp)
      assert(!used.subarray(first,first+count).includes(1),'Obsolete distant triangles '+id)
      p[first]^=1
      assert(!includes(renewOutlook(i,j,p,n,size,null)))
      p[first]^=1
      const reserved=[{first,end:first+count}]
      assert(!renewOutlook(i,j,p,n,size,reserved).some(q=>q!==reserved[0]&&old.includes(q.first)))
    }
    // A change to any one old plan must keep the entire site intact.
    for(let k=0;k<9;k++){
      const copy=structuredClone(prior)
      const r=copy[k%copy.length]
      if(k===1)r[1][0]++
      else r[k]++
      const before=structuredClone(copy)
      installSites(i,j,copy)
      assert.deepEqual(copy,before,'Partial site replacement '+key)
    }
    const current=spans.find(q=>q.first===old[0])
    assert(current?.r,'Missing AKV2 correction '+key)
    const reference=selected.get(-rows[0][0])
    selected.delete(-rows[0][0])
    const {x,z}=pathBounds(rows[0][1],.1,s.x,s.z)
    area(x,z,100)
    validate(reference,current,prior,rows,s,far,key)
  }
  totals.pages++
}
assert.equal(selected.size,0)
assert(totals.open>0&&totals.multi>0&&totals.additions>0)
assert(totals.errorMM/totals.holdout<230)
assert(totals.weightedError/totals.checks<.24)
assert(totals.before>totals.after*10)
console.log(totals)
