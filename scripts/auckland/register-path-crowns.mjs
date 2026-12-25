// Bind each surveyed crown to the same obstruction in the walk and skyline.
// node scripts/auckland/register-path-crowns.mjs BASELINE WORK
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import review from './path-crowns.json' with {type:'json'}

const baseline=resolve(process.argv[2]),work=resolve(process.argv[3])
const source=file=>import(pathToFileURL(join(baseline,file)))
const {district}=await source('test/district.mjs')
const {world,get,area}=district()
const {District}=await source('src/auckland/batch.js')
const {PlantingSite}=await source('src/auckland/vegetation-sites.js')
const {sealDistance}=await source('src/auckland/road-footprint.js')
const {sidePath}=await source('src/auckland/streetscape-verge.js')
const {bridgeClearances}=await source('src/auckland/archive.js')
const {hash,within,nearSegment}=await source('src/auckland/world.js')
const {infillPage,readRegistration}=await source('src/auckland/architecture-infill.js')
const {structureStamp,laneStamp}=await source('src/auckland/architecture-plan-stamp.js')
const {vicinityStamp}=await source('src/auckland/architecture-passage-stamp.js')
const read=file=>JSON.parse(readFileSync(join(work,file)))
const fit=read('fit.json')
assert.deepEqual(fit.map(r=>r[0]),review)
const changes={},plans={},ids=new Set()
const precision=v=>+v.toFixed(3)

function crosses(r,q){
  const a=q[7]
  for(let k=2;k<a.length;k+=2){
    const x=a[k-2],z=a[k-1],dx=a[k]-x,dz=a[k+1]-z
    const n=Math.ceil(Math.hypot(dx,dz)*.25)
    for(let m=0;m<n;m++)if(within(r[1],(x+m*dx/n)*.05,(z+m*dz/n)*.05,.1))return true
  }
  return false
}

for(const [[page,id,way,,,use,archived,mapped],r,[u,v,h,rx,rz,y]] of fit){
  const s=get(page),i=s.i,j=s.j
  const active=s.b.find(t=>t[0]===id)
  assert(!ids.has(id)&&id< -1e11&&r[0]===id&&r[6]===1&&r.length===9)
  ids.add(id)
  assert(active&&!active[9]&&![10,11,13,14].some(k=>active[k]?.length))
  assert(!bridgeClearances.has(id)&&!infillPage(i,j)?.byId.has(id))
  assert.deepEqual(active.slice(0,9),r)
  const routes=s.r.filter(q=>q[0]===way&&!(q[4]&14)&&crosses(r,q))
  assert.equal(routes.length,1,'Ambiguous path '+id)
  const route=routes[0]
  assert.equal(route[1],{cycleway:11,footway:12,service:21}[use])
  assert(archived>=110&&mapped>=110&&h>4&&Math.min(rx,rz)>1.8)
  const context=vicinityStamp(s,[active],3)
  area(u,v,160)
  assert(world.blocked(u,v,0))
  // A temporary local page, without the inferred building. Keep every
  // nearby house, path and driveway in the stem clearance test.
  const local=Object.assign(Object.create(world),{tiles:new Map(world.tiles)})
  local.tiles.set(page,{...s,b:s.b.filter(m=>m!==active),houses:null,houseMasks:null,lots:null})
  assert(!local.blocked(u,v,0))
  const block=new District(local,Math.floor(u/60)*60,Math.floor(v/60)*60,60,0,1)
  const key=hash(u,v,77671)
  const form=h<6.853?'verge':key%5===1?'lime':'plane'
  const t=new PlantingSite(block,5).surveyed({x:u,z:v,h,rx,rz,y,key,dx:0,dz:0,form,kind:1,recovered:true})
  assert(t&&Math.hypot(t.x-u,t.z-v)<Math.min(h*.20,1.39),'Uncertain root '+id)
  const x=precision(t.x),z=precision(t.z),g=precision(block.ground(x,z))
  const stem=Math.max(rx,rz)*.055
  assert(within(r[1],x-s.x,z-s.z,.1)&&Math.abs(g-y)<.34)
  assert(!local.blocked(x,z,stem)&&sealDistance(local,x,z,2)>stem+.139)
  const path=local.roadAt(x,z,2,sidePath)
  assert(!path||path.d-path.road.half>stem+.039)
  const points=route[7]
  for(let k=2;k<points.length;k+=2){
    const edge=points.slice(k-2,k+2).map((a,n)=>(n%2?s.z:s.x)+a*.05)
    assert(Math.sqrt(nearSegment(x,z,...edge))>route[2]*.005+stem+.04,'Obstructed route '+id)
  }
  const crown=[u,v,precision(h+y-g),rx,rz,g,x,z]
  const q=[id,structureStamp(r),r.slice(3),active[12]??null,way,laneStamp(route),context,crown]
  ;(plans[page]??=[]).push(q)
  ;(changes[page]??=[]).push([id,r[1],null])
}

const dir=join(work,'mesh')
mkdirSync(dir,{recursive:true})
const input=join(dir,'plans.json')
writeFileSync(input,JSON.stringify(changes))
execFileSync(process.execPath,[join(baseline,'scripts/auckland/architecture-registration.mjs'),
  '--baseline='+baseline,'--output='+dir,'--changes='+input,'--report='+join(dir,'report.json')])
const report=read('mesh/report.json')
assert.equal(report.registered,ids.size)
for(const k of ['skipped','towers','reserved','walkOnly','overrides'])assert.deepEqual(report[k],[])
const data=readFileSync(join(dir,'architecture-registration-data.js'))
const {registeredPages}=await import('data:text/javascript;base64,'+data.toString('base64'))
for(const [key,rows] of Object.entries(plans)){
  // AKV2 spans are sorted by first vertex. Recover their order from the
  // checked mesh itself so each fallback crown can verify its own span.
  const [i,j]=key.split('_').map(Number)
  const raw=gunzipSync(Buffer.from(readFileSync(join(baseline,'Auckland-data/outlook',key+'.js'),'utf8').split('"')[3],'base64'))
  const page=registeredPages[key]=readRegistration(registeredPages[key])
  const start=24+raw.readUInt32LE(8)*14
  const component=k=>(raw[start+k]|raw[start+page[0]+k]<<8)<<16>>16
  const pairs=page.slice(2).map(([first,n,,source])=>{
    assert.equal(source,null)
    let x=0,z=0
    for(let k=first;k<first+n;k++){
      x+=component(k)
      z+=component(4*page[0]+k)
    }
    x=x/32/n+600+i*1200
    z=z/32/n+600+j*1200
    const picked=rows.filter(q=>Math.hypot(q[7][0]-x,q[7][1]-z)<Math.max(q[7][3],q[7][4])+3)
    assert.equal(picked.length,1,'Ambiguous AKV2 span '+key+' '+[x,z])
    return picked[0]
  })
  assert.equal(pairs.length,rows.length)
  assert.equal(new Set(pairs).size,rows.length)
  plans[key]=pairs
}
function table(name,obj){
  return 'export const '+name+'={\n'+Object.keys(obj).sort()
    .map(k=>'  '+JSON.stringify(k)+':'+JSON.stringify(obj[k])).join(',\n')+'\n}\n'
}
writeFileSync(join(work,'architecture-path-crown-data.js'),
  '// Generated by scripts/auckland/register-path-crowns.mjs. See path-crowns.md.\n'+
  table('pathCrownPlans',plans)+table('pathCrownRanges',registeredPages))
console.log({crowns:ids.size,pages:report.pages})
