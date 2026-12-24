// Register jointly surveyed houses against a read-only prior checkout.
// See house-frontages.md for replay, inputs, units and data licensing.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'

const [prior,work,out]=process.argv.slice(2).map(k=>resolve(k))
const load=(root,name)=>import(pathToFileURL(join(root,name+'.js')).href)
const before=name=>load(prior,'src/auckland/'+name)
const {unpackSheet}=await before('archive')
const {corners,edges}=await before('roofs')
const {structureStamp}=await before('architecture-plan-stamp')
const {streetCladding}=await before('architecture-street-cladding-data')
const {hash,pathBounds}=await before('world')
const {withSeed}=await load(prior,'src/mesh')
const {housePeriod}=await before('architecture-front')
const {finishes}=await before('architecture-residence')
const {roofColour}=await before('homes')
const inside=JSON.parse(readFileSync(join(work,'frontages.json')))
const keys={},pages={},spans={},retire={},absent=[]
for(const row of inside){
  const [x,z]=row.base
  ;(keys[Math.floor(x/1200)+'_'+Math.floor(z/1200)]??=[]).push(row.id)
}
const raw=(key,layer)=>gunzipSync(Buffer.from(readFileSync(
  join(prior,'Auckland-data',layer,key+'.js'),'utf8').split('"')[3],'base64'))
const deci=n=>Math.round(n*10)
const cm=n=>Math.round(n*100)
function peak(roof){
  const [[l,r,a,b],planes]=roof
  const candidates=[[l,a],[l,b],[r,a],[r,b]]
  // Include every feasible intersection of the pitch and footprint lines.
  const lines=[[1,0,l],[1,0,r],[0,1,a],[0,1,b]]
  for(let i=0;i<planes.length;i++)for(let j=0;j<i;j++){
    const [d,x,z]=planes[i].map((v,k)=>v-planes[j][k])
    lines.push([x,z,-d])
  }
  for(const [i,[x,z,t]] of lines.entries())for(const [u,v,h] of lines.slice(0,i)){
    const den=x*v-z*u
    if(Math.abs(den)<1e-9)continue
    const m=(v*t-z*h)/den,n=(x*h-u*t)/den
    if(m>=l&&m<=r&&n>=a&&n<=b)candidates.push([m,n])
  }
  return Math.max(...candidates.map(([u,w])=>Math.min(...planes.map(([h,x,z])=>h+u*x+w*z))))
}

function trace(row,walls){
  return row.faces.map(({face,windows,inferred,door,garage,start=0,reverse,estimated, ...extra})=>{
    const e=walls[face],s=reverse?-1:1
    const p=row.path[face],q=row.path[(face+1)%walls.length]
    const length=Math.hypot(p[0]-q[0],p[1]-q[1])
    // Keep the measurements on the original line. Move only its origin
    // onto the decimetre lattice used by collision and packed geometry.
    const mid=(reverse?length:0)-length*.5
    const x=cm(mid-start*s)
    const horizontal=f=>s>0?[cm(f[0]),cm(f[1])]:[-cm(f[1]),-cm(f[0])]
    const light=f=>[...horizontal(f),cm(f[2]),cm(f[3]),cm(f[3]),
      f[4]?.map(z=>cm(s*z)).sort((a,b)=>a-b)??[],f[5]?.length?cm(f[5][0]):null]
    const o={x,y:cm(row.datum),windows:windows.map(light),...extra}
    assert(Math.abs(length-e.w)<.14)
    if(inferred)o.secondary=inferred.map(light)
    if(door){
      o.door=[...horizontal(door),...door.slice(2,5).map(cm),door[5]]
      if(estimated)o.estimated=true
    }
    if(garage)o.garage=[...horizontal(garage),cm(garage[2]),cm(garage[3]),garage[4]]
    return [face,[o]]
  })
}

for(const [key,ids] of Object.entries(keys)){
  const sheet=raw(key,'sheets')
  const s=unpackSheet(sheet,false,raw(key,'roofs'))
  const coarse=unpackSheet(sheet,false)
  const originals=JSON.parse(sheet.subarray(-sheet.readUInt32LE(16))).b
  const page=pages[key]={plans:[],drop:[]}
  for(const id of ids){
    const input=inside.find(v=>v.id===id)
    const {base,roofs,edge,portico,joints,pipes,rear,trim,frame,stamp:before,datum}=input
    const old=s.b.find(r=>r[0]===id),small=coarse.b.find(r=>r[0]===id)
    assert(structureStamp(old)===before&&structureStamp(small)===before)
    assert(old[2]===deci(datum)&&old[6]===1&&!old[9]&&!old[10]?.length&&!old[11]?.length&&!old[14]?.length)
    if(old[13]?.length){
      const [,u,w,a,b,rise]=old[13]
      assert.equal(old[13].length,6)
      assert.deepEqual(input.flue,[s.x+u/10,s.z+w/10,a/10,b/10,rise/10])
    }else assert(!input.flue)
    const [x,z,c,v]=base
    const ring=input.path.map(([u,w])=>[deci(x+c*u+v*w-s.x),deci(z+v*u-c*w-s.z)])
    const path=ring.slice().reverse().flat()
    const outline=corners(path,s),walls=edges(outline)
    assert.equal(edge.length,walls.length)
    const r=[id,path,old[2],deci(input.wall),deci(Math.max(...roofs.map(peak))),old[5],1,input.levels,2]
    const m={id,r,s,...pathBounds(path,.1,s.x,s.z)}
    const archived=r.slice()
    withSeed(hash(m.x,m.z,id),()=>{
      archived[5]=roofColour(old[5])
      const p=finishes(m,housePeriod(null,m),archived[5],true)
      archived[9]=[p.body,p.salt,p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
    })
    if(input.clear){
      const {id:former,stamp:digest,ring}=input.clear
      const prior=s.b.find(r=>r[0]===former)
      assert(prior&&structureStamp(prior)===digest)
      assert(prior[6]===9&&prior.length===9&&!prior[5])
      assert.deepEqual(corners(prior[1],s).flat().map(deci),ring.flat().map(deci))
      page.drop.push([former,digest,prior.slice(2)])
      ;(retire[key]??=[]).push([former,prior[1],null])
      absent.push([key,former])
    }
    const paint=streetCladding.find(q=>q[0]===id)
    assert.equal(before,paint[1])
    const surface=input.walls.map(([i,j,joint])=>{
      const wall=walls[i],prev=paint[5][j]
      const [a,b,c,d]=prev
      assert((c-a)*wall.nz-(d-b)*wall.nx>wall.w*7)
      const swatch=structuredClone(prev[4])
      if(joint)swatch[0][4][0]=cm(joint)
      return [...[wall.x,wall.z,wall.u,wall.v].map(deci),swatch]
    })
    const sections={base,roofs,joints,portico,pipes,rear,trim,frame,rim:input.rim}
    const traceRows=trace(input,walls)
    const surfaces=new Set(input.walls.map(w=>w[0]))
    const extraFaces=traceRows.filter(([k,row])=>!surfaces.has(k)&&row.some(o=>o.windows.length)).length
    const photo=input.frames.concat(input.reverseFrames??[])
    const record={id,before,original:old.slice(2),coarse:small.slice(2),stamp:structureStamp(r),r,
      edge,sections,surface,trace:traceRows,extraFaces,photo,
      owner:[Math.floor(m.x/60),Math.floor(m.z/60),archived[9][1]%59],archived}
    page.plans.push(record)
    assert.equal(structureStamp(originals.find(v=>v[0]===id)),before)
  }
}
writeFileSync(join(work,'package.json'),'{"type":"module"}')
writeFileSync(join(work,'prior.json'),JSON.stringify(keys))
writeFileSync(join(work,'retire.json'),JSON.stringify(retire))
// The original AKV2 range must still be uniquely replayable. Its old
// chimney observation is compared above and rechecked against LAS.
execFileSync(process.execPath,['scripts/auckland/architecture-registration.mjs',
  '--baseline='+prior,'--changes='+join(work,'retire.json'),'--roof='+join(work,'prior.json'),
  '--output='+work,'--report='+join(work,'claims.json')])
const report=JSON.parse(readFileSync(join(work,'claims.json')))
assert.equal(report.registered,inside.length)
assert.deepEqual(report.walkOnly,absent)
for(const k of ['towers','overrides','reserved','skipped'])assert(!report[k].length)
const {registeredPages}=await load(work,'architecture-registration-data')
for(const [key,raw] of Object.entries(registeredPages)){
  const page=spans[key]=typeof raw==='string'?JSON.parse(gunzipSync(Buffer.from(raw,'base64'))):raw
  for(const span of page.slice(2)){
    const plan=pages[key].plans.find(q=>q.id===span[3][0])
    assert(plan?.archived)
    span[3]=plan.archived
    delete plan.archived
  }
}
const header='// Generated by scripts/auckland/register-frontages.mjs. See house-frontages.md.\n'+
  '// KartaView contributor 40982 and Grab, CC BY-SA 4.0. See public/credits.txt.\n'
writeFileSync(out,header+'export const bandPages='+JSON.stringify(pages)+'\n'+
  'export const bandSpans='+JSON.stringify(spans)+'\n')
console.log(report)
