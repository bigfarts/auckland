// node scripts/auckland/tint-volumes.mjs --baseline=/path/to/prior --work=/tmp/volumes
// Run against the pre-fit viewer with the same archived survey sheets.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {sectionPeak} from '../../src/auckland/architecture-wing-math.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'

const arg=key=>process.argv.find(q=>q.startsWith('--'+key+'='))?.split('=')[1]
const prior=arg('baseline'),work=arg('work')
assert(prior&&work,'Supply --baseline and --work')
const load=(root,name)=>import(pathToFileURL(resolve(root,name+'.js')))
const before=name=>load(prior,'src/auckland/'+name)
const {unpackSheet}=await before('archive')
const {oldEnvelopes}=await before('architecture-recovery-far')
const {finishes}=await before('architecture-residence')
const {roofColour}=await before('homes')
const {housePeriod}=await before('architecture-front')
const {corners}=await before('architecture-rings')
const {hash,pathBounds}=await before('world')
const {withSeed}=await load(prior,'src/mesh')
const {wallTints}=await before('architecture-wall-tints-data')
const raw=(key,part)=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+part+'/'+key+'.js','utf8')
  .split('"')[3],'base64'))
const controls=JSON.parse(readFileSync(new URL('tint-volumes.json',import.meta.url)))
// Match the contrast to a registered pale panel in the same plane.
// Invert only the monotone SDR daylight shoulder from film.wgsl.js.
// The result is an approximate material input, never a change of light.
function exposure(tone,{photo,panel,surface,infill}){
  const linear=n=>((n/255+.055)/1.055)**2.4
  function inverse(n){
    const y=linear(n)
    const a=2.245*(1-y),b=.142-.761*y,c=-.241*y
    return (Math.sqrt(b*b-4*a*c)-b)/(2*a)
  }
  return [16,8,0].reduce((colour,shift,k)=>{
    const target=infill[k]*photo[k]/panel[k]
    const albedo=linear(tone>>shift&255)*inverse(target)/inverse(surface[k])
    assert(albedo>.00313&&albedo<1)
    return colour*256+Math.round(255*(1.055*albedo**(1/2.4)-.055))
  },0)
}

const keys={},pages={},spans={}
for(const {id,stamp,sheet:key,path,edge,panel,contrast,...fit} of controls){
  const [i,j]=key.split('_').map(Number)
  const a=raw(key,'sheets'),sheet=unpackSheet(a,false,raw(key,'roofs'))
  const prev=sheet.b.find(r=>r[0]===id)
  assert.equal(structureStamp(prev),stamp)
  const base=unpackSheet(a,false).b.find(r=>r[0]===id)
  assert.equal(structureStamp(base),stamp)
  const tint=wallTints.find(t=>t[0]===id)
  assert.equal(tint[1],stamp)
  const [x,z,c,s]=fit.base
  const dm=v=>Math.round(v*10)
  assert(Math.abs(Math.hypot(c,s)-1)<1e-7)
  const ring=path.map(([u,w])=>[dm(x+c*u+s*w-sheet.x),dm(z+s*u-c*w-sheet.z)]).reverse().flat()
  const peak=sectionPeak(fit.roofs),shape=prev[8]
  const r=[id,ring,prev[2],dm(fit.wall),dm(peak),prev[5],1,2,shape]
  const m={id,r,s:sheet,...pathBounds(ring,.1,sheet.x,sheet.z)}
  const ac=r.slice()
  ac[5]=roofColour(r[5])
  const p=withSeed(hash(m.x,m.z,id),()=>finishes(m,housePeriod(null,m),ac[5],true))
  ac[9]=[p.body,p.salt,p.period==='villa'?11:p.brick?15:p.bungalow?13:12]
  const owner=[Math.floor(m.x/60),Math.floor(m.z/60),p.salt%59]
  const ends=row=>corners(row[1],sheet).slice(panel,panel+2).flat().map(dm)
  assert.deepEqual(ends(prev),tint.slice(7,11))
  assert.equal(edge.length,path.length)
  const row={id,before:stamp,original:prev.slice(2),coarse:base.slice(2),
    stamp:structureStamp(r),r,owner,panel:ends(r),edge,sections:{...fit,levels:2},archived:ac}
  if(contrast)row.coating=exposure(tint[11],contrast)
  // Only named contiguous faces carry this particular veneer round a
  // corner. Compile their own surveyed positions for the skyline and map.
  const lines=corners(r[1],sheet)
  for(const [i,face] of Object.entries(fit.capture.returns??{})){
    const n=Number(i)
    assert(n!==panel&&n>=0&&n<lines.length)
    const [x,z]=lines[n],[u,v]=lines[(n+1)%lines.length]
    face.ends=[x,z,u,v].map(dm)
    for(const [l,h] of face.lights)assert(l>0&&h>l&&h<Math.hypot(u-x,v-z))
    const body=row.coating??tint[11]
    face.finish={...fit.capture.finish,body}
    face.tone=body
    if(face.upper){
      const {top,body:pale,wallCourse}=face.upper,weight=top/fit.wall
      assert(weight>0&&weight<1)
      face.finish={...fit.capture.finish,body:pale,wallCourse,material:'siding',brick:false,
        lower:{top,body,paint:{...face.finish,modern:true}}}
      face.tone=[16,8,0].reduce((sum,k)=>sum+(
        Math.round((body>>k&255)*weight+(pale>>k&255)*(1-weight))<<k),0)
      delete face.upper
    }
  }
  ;(keys[key]??=[]).push(id)
  ;(pages[key]??={plans:[]}).plans.push(row)
}

mkdirSync(work,{recursive:true})
writeFileSync(join(work,'package.json'),'{"type":"module"}')
writeFileSync(join(work,'prior.json'),JSON.stringify(keys))
writeFileSync(join(work,'retire.json'),'{}')
execFileSync(process.execPath,['scripts/auckland/architecture-registration.mjs',
  '--baseline='+prior,'--changes='+join(work,'retire.json'),'--roof='+join(work,'prior.json'),
  '--output='+work,'--report='+join(work,'claims.json')])
const report=JSON.parse(readFileSync(join(work,'claims.json')))
assert.equal(report.registered,controls.length)
assert.deepEqual(report.overrides,[['12_11',4100454]])
for(const k of ['towers','reserved','walkOnly','skipped'])assert.deepEqual(report[k],[])
const {registeredPages}=await load(work,'architecture-registration-data')
for(const [key,blob] of Object.entries(registeredPages)){
  const page=spans[key]=typeof blob==='string'?JSON.parse(gunzipSync(Buffer.from(blob,'base64'))):blob
  for(const span of page.slice(2)){
    const q=pages[key].plans.find(q=>q.id===span[3][0])
    assert(q?.archived)
    if(report.overrides.some(([k,id])=>k===key&&q.id===id)){
      const [i,j]=key.split('_').map(Number)
      const bytes=raw(key,'outlook')
      const start=16+14*bytes.readUInt32LE(8),n=bytes.readUInt32LE(start)
      const old=oldEnvelopes(i,j,bytes.subarray(start+8),n).find(q=>q.first===span[0])
      assert(old&&old.end===old.first+span[1]&&!old.parts&&old.r[0]===q.id)
      span.push(old.r)
    }
    span[3]=q.archived
    delete q.archived
  }
}
const header='// Generated by scripts/auckland/tint-volumes.mjs. See wall-tints.md.\n'
writeFileSync('src/auckland/architecture-tint-volumes-data.js',header+
  'export const fittedPages='+JSON.stringify(pages)+'\n'+
  'export const fittedSpans='+JSON.stringify(spans)+'\n')
console.log(report)
