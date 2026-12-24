// Standalone fits have no matching historical wall to remove.
// Verify both append guards and the exact geometry consumed by workers.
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
import {installSites,renewOutlook,newDevelopment} from '../src/auckland/architecture-renewed.js'
import {residualPages} from '../src/auckland/architecture-residual-data.js'
import {neighboursPages} from '../src/auckland/architecture-neighbours-data.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {readRegistration} from '../src/auckland/architecture-infill.js'
import {outlook,forest} from '../src/auckland/outlook-build.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {amendedCanopy} from '../src/auckland/canopy-changes.js'
import {treePage,loadChanges} from '../scripts/auckland/canopy-tables.mjs'
import {within,pathBounds} from '../src/auckland/world.js'
import records from '../scripts/auckland/residual-references.json' with {type:'json'}
import mapped from '../scripts/auckland/neighbours-references.json' with {type:'json'}

const read=(dir,key)=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+dir+'/'+key+'.js','utf8').split('"')[3],'base64'))
const {world,get,area}=district()
const selected=new Map([...records,...mapped].map(r=>[r[1],r]))
assert.equal(selected.size,records.length+mapped.length)
const changes=loadChanges()
const totals={homes:0,grouped:0,sheets:0,probes:0,triangles:0,residual:0,checks:0,checkMM:0}

const extra={...totals,paths:0,walks:0,labels:0}
for(const [key,page] of [...Object.entries(residualPages),...Object.entries(neighboursPages)]){
  const adjacent=neighboursPages[key]===page
  const score=adjacent?extra:totals
  const s=get(key)
  const {i,j}=s
  const quick=new Set(unpackSheet(read('sheets',key)).b.map(r=>r[0]))
  const raw=read('outlook',key)
  const [n,size,[prior,plans]]=readRegistration(page)
  assert.deepEqual(prior,[])
  const off=16+14*raw.readUInt32LE(8),p=raw.subarray(off+8)
  const spans=registeredBuildings(i,j,p,n,size,null)
  const includes=q=>q.first===n&&q.end===n&&q.r?.[0]===plans[0][0]
  const append=spans.find(includes)
  assert(append,'Missing skyline on '+key)
  const skyline=[append.r,...append.parts]
  assert.equal(skyline.length,plans.length)
  assert.equal(renewOutlook(i,j,p,n+1,size,null),null)
  const city=outlook(raw).city
  const ids=[]
  for(const v of city.index)if(v>=n)ids.push(v-n)
  const packed=Array.from(city.position.subarray(n*3),v=>v/32)
  const far=districtHeights([{ox:s.x+600,oz:s.z+600,batches:[['packed',{p:packed,n:[],u:[],i:ids}]]}])
  p[n]^=1
  assert(!(renewOutlook(i,j,p,n,size,null)||[]).some(includes))
  p[n]^=1
  const stale=s.b.filter(r=>!plans.some(q=>q[0]===r[0])).slice(1)
  installSites(i,j,stale)
  assert(!stale.some(r=>plans.some(q=>q[0]===r[0])))
  const view=amendedCanopy(treePage(key),changes)
  const trees=forest(i,j,view.getUint32(8,true),view)?.stem
  score.sheets++
  for(const [k,plan] of plans.entries()){
    const id=plan[0]
    const r=s.b.find(r=>r[0]===id)
    assert(quick.has(id)&&dwelling(r))
    assert.deepEqual(r,plan.slice(0,9))
    for(const field of [0,1,2,3,4,6,7,8])assert.deepEqual(skyline[k][field],r[field])
    const evidence=selected.get(id)
    const [tile,,[u,v]]=evidence
    const [probes,recent]=evidence.slice(-2)
    assert.equal(+newDevelopment(r),recent)
    score.grouped+=recent
    selected.delete(id)
    assert.equal(tile,key)
    if(adjacent){
      const [,,,kind,support]=evidence
      assert(['yes','house','detached'].includes(kind))
      const [collar,step,contrast,both,weak]=support
      const [cells,roof,tone,count,error,units]=evidence[5]
      assert(collar>=460&&collar<=670&&step>=500&&contrast>=620&&both>=400&&weak>=140)
      assert(cells>=24&&roof>=970&&tone>=687&&count>=4&&error<=330*count&&units===1)
      assert(s.d.some(a=>a[0]===u&&a[1]===v&&a[2]&&a[3]))
      score.checks+=count
      score.checkMM+=error
    }else{
      const [,,,,units,cost,[support,cover,core,tone,opt,weak,surf],[fit,check,q94],count]=evidence
      assert(units>=1&&units<=6&&cost<=1028)
      assert(support>=952&&cover>=872&&core>=952&&tone>=731&&opt>=550&&weak>=240&&surf>=610)
      assert(count>=4&&fit<=320&&check<=410&&q94<=840)
      score.checks+=count
      score.checkMM+=check*count
    }
    score.homes++
    const rect=pathBounds(r[1],.1,s.x,s.z)
    const inside=(x,z)=>within(r[1],x-s.x,z-s.z,.1)
    area(rect.x,rect.z,adjacent?250:86)
    const m=[...world.houses(rect.x,rect.z,.01)].find(m=>m.id===id)
    assert(m&&inside(s.x+u,s.z+v))
    const height=openingHeight(m,edges(corners(r[1],s)))
    for(let a=0;a<trees?.length;a+=4)assert(!inside(trees[a],trees[a+2]),'Distant tree at '+id)
    const patch=new District(world,m.a-.1,m.b-.1,Math.max(m.c-m.a,m.d-m.b)+.2,0,1)
    for(const t of correctedTrees(patch))assert(!inside(t.x,t.z),'Walking tree at '+id)
    const compare=(sample,level)=>{
      for(const [col,row,mm] of probes){
        const x=s.x+col+.5,z=s.z+row+.5
        const expected=r[2]*.1+height(x,z)
        let residual=Infinity
        sample(x,z,(_,h)=>residual=Math.min(residual,Math.abs(h-expected)))
        assert(residual<.06,'Mesh error at '+[id,level,x,z,residual])
        score.triangles++
        if(level!==0)continue
        assert(inside(x,z)&&world.blocked(x,z,.01))
        assert(!world.blocked(x,z,.18,q=>q.id!==id))
        score.residual+=Math.abs(expected-mm*.001)
        score.probes++
      }
    }
    compare(far,3)
    for(const level of [0,1,2]){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(b)
      compare(districtHeights([b]),level)
      if(level)continue
      const f=frontage(b,m)
      assert(f?.door,'Missing frontage '+id)
      if(recent)assert(['modern','terrace'].includes(f.period))
      const {x,z,nx,nz}=f.door
      assert(!world.blocked(x+nx*.37,z+nz*.37,.18),'Blocked door '+id)
      if(adjacent){
        const [,,number,street]=s.d.find(a=>a[0]===u&&a[1]===v)
        assert.equal(f.street,street)
        if(f.number){
          assert.equal(f.number,number)
          extra.labels++
        }
        const [px,pz]=world.spawn(s.x+u,s.z+v,true,street)
        assert(!world.blocked(px,pz,.48),'Blocked arrival '+id)
        const edge=frontagePlan(b,m)
        if(edge?.foot)extra.walks++
        for(const path of edge?.paths||[]){
          const {ax,az,bx,bz}=path
          const samples=Math.max(1,Math.ceil(Math.hypot(ax-bx,az-bz)*3))
          assert(Number.isFinite(samples))
          for(let j=0;j<=samples;j++){
            const a=j/samples
            assert(!world.blocked(ax+(bx-ax)*a,az+(bz-az)*a,.18,q=>q.id!==id),'Crossed house '+id)
          }
          extra.paths++
        }
      }
    }
  }
}
assert.equal(selected.size,0)
assert(totals.checkMM/totals.checks<230)
assert(totals.residual/totals.probes<.24)
console.log(totals)
assert.equal(extra.homes,mapped.length)
assert(extra.checkMM/extra.checks<260)
assert(extra.residual/extra.probes<.27)
console.log(extra)
