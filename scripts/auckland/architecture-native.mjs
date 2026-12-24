// After architecture-native.py, run from the application root.
// node scripts/auckland/architecture-native.mjs measurements.json data.js
//
// Match the original plan and the exact historic AKV2 geometry, never
// transfer the finish to the nearest footprint or a similarly sized roof.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {registeredRoof} from './roof-registration.mjs'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {registeredBuildings} from '../../src/auckland/architecture-registration.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {hallSites} from '../../src/auckland/architecture-hall-data.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {surveyRoof} from '../../src/auckland/architecture-roof-survey.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {corners} from '../../src/auckland/roofs.js'
import {homes,roofColour} from '../../src/auckland/homes.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import {pathBounds} from '../../src/auckland/world.js'
import {nativeRoofs,nativeRanges} from '../../src/auckland/architecture-native.js'
import {surveyTone} from '../../src/auckland/architecture-colour.js'
import {previous} from './roof-spans.mjs'
import {nativeRoofs as initial,nativeRanges as pages} from '../../src/auckland/architecture-native-data.js'
import {courseRoofs,courseRanges} from '../../src/auckland/architecture-courses-data.js'
import {airportVolumes} from '../../src/auckland/airport-grid.js'
import {landingVolumes} from '../../src/auckland/ferry-volumes.js'
import {campusVolumes} from '../../src/auckland/university-volumes.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'

const exposure=process.argv.includes('--exposure')
const extra=exposure||process.argv.includes('--courses')
const [source,output,report]=process.argv.slice(2)
assert(source&&output,'Expected measurements JSON and output module')
const selected=JSON.parse(readFileSync(source))
const second=process.argv.indexOf('--overview')
if(second>=0){
  assert(extra)
  const high=new Set(Object.values(selected).flat().map(([r])=>r[0]))
  const low=JSON.parse(readFileSync(process.argv[second+1]))
  for(const [key,items] of Object.entries(low)){
    const page=selected[key]??=[]
    for(const q of items)if(!high.has(q[0][0]))page.push(q)
  }
}
// Later image batches may contribute another side of a building that
// already had a proposal. Keep the earlier decision in either case.
const density=process.argv.indexOf('--density')
if(density>=0){
  assert(second>=0)
  const known=new Set(Object.values(selected).flat().map(([r])=>r[0]))
  const next=JSON.parse(readFileSync(process.argv[density+1]))
  for(const [key,items] of Object.entries(next)){
    const page=selected[key]??=[]
    for(const q of items)if(!known.has(q[0][0])){
      assert(q[1]==='tile'&&q[5].length===8)
      q[5].push('density')
      page.push(q)
      known.add(q[0][0])
    }
  }
}
const read=name=>{
  const file=new URL('../../Auckland-data/'+name+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const fitted={},ranges={},accepted=[],skipped={},atlas=district()
for(const list of [nativeRoofs,nativeRanges])for(const key in list)delete list[key]
if(extra){
  Object.assign(nativeRoofs,initial)
  Object.assign(nativeRanges,pages)
  if(exposure){
    Object.assign(nativeRoofs,courseRoofs)
    for(const [key,layer] of Object.entries(courseRanges)){
      const prior=pages[key]
      if(prior)assert.deepEqual(prior.slice(0,2),layer.slice(0,2))
      nativeRanges[key]=prior?prior.concat(layer.slice(2)):layer
    }
  }
}

// A correct plan axis modulo a quarter turn is insufficient. Project
// each actual observation into both the walking and AKV2 triangles. A
// gable/hip disagreement can turn an otherwise strong signal by 90°.
// Metric UVs give the plane's gradient. Direction-coded AKV2 faces store
// their transverse unit vector instead. Flat sheets get an optical axis.
function orientation(cover,axis,probes){
  const errors=new Float64Array(probes.length).fill(Infinity)
  const channel=cover==='iron'?0:1
  function triangle(a,b,c,du,dv,direction){
    const x=b[0]-a[0],z=b[2]-a[2],u=c[0]-a[0],v=c[2]-a[2]
    const det=x*v-z*u
    if(Math.abs(det)<.00001)return
    const angle=axis!=null?axis*.0001:direction??Math.atan2(x*dv-u*du,v*du-z*dv)
    for(let k=0;k<probes.length;k++){
      const [px,pz,expected]=probes[k]
      const dx=px-a[0],dz=pz-a[2]
      const i=(v*dx-u*dz)/det,j=(x*dz-z*dx)/det
      if(i<-.0001||j<-.0001||i+j>1.0001)continue
      const error=Math.abs(Math.sin(angle-expected))
      if(error<errors[k])errors[k]=error
    }
  }
  function score(){
    const passed=errors.filter(error=>error<Math.sin(10*Math.PI/180)).length
    return Math.round(1000*passed/errors.length)
  }
  function medianError(){
    const radians=Math.asin(errors.slice().sort()[Math.floor(errors.length/2)])
    return Math.round(radians*180000/Math.PI)/1000
  }
  return {triangle,channel,score,medianError}
}

// Reject bespoke architecture. A raw use code is insufficient since a
// civic facade, undercroft or attached shop can dispatch its own roof.
function ordinary(m,swatch,check){
  const b=new District(atlas.world,m.x-.05,m.z-.05,.1,2,1)
  const area=new Map(),emit=b.face
  b.face=function(material,tone,a,c,d,e,uv,...args){
    if(material==='archIron'||material==='panTiles'){
      const surface=(p,q)=>Math.abs((p[0]-a[0])*(q[2]-a[2])-(q[0]-a[0])*(p[2]-a[2]))*.5
      const key=tone===swatch?material:'special'
      const t=check.channel
      if(tone===swatch&&uv){
        check.triangle(a,c,d,uv[t+2]-uv[t],uv[t+4]-uv[t])
        if(e)check.triangle(a,d,e,uv[t+4]-uv[t],uv[t+6]-uv[t])
      }
      area.set(key,(area.get(key)||0)+surface(c,d)+(e?surface(d,e):0))
    }
    return emit.call(this,material,tone,a,c,d,e,uv,...args)
  }
  homes(b)
  const [main]=[...area].sort((a,b)=>b[1]-a[1])
  if(main&&main[1]>=44&&main[0]!=='special')return main[0]
}

// Some otherwise ordinary homes have a measured chimney. Require
// independent support outside its entire footprint plus the 4.8 m
// sampling window and filter halo. Do not admit plant or extensions.
function clearOfStack(r,s,probes){
  const fixture=r[13]
  if(!dwelling(r)||fixture.length!==6)return false
  const [,a,b,w,d,rise]=fixture
  if(w!==9||d!==7||rise<=0)return false
  const x=s.x+a*.1,z=s.z+b*.1,limit=2.86+.05*Math.hypot(w,d)
  const clear=probes.filter(([u,v])=>Math.max(Math.abs(u-x),Math.abs(v-z))>limit)
  if(clear.length<10)return false
  return [0,1].some(k=>{
    const axis=clear.map(pt=>pt[k]).sort((a,b)=>a-b)
    return axis[axis.length-2]-axis[1]>=5.7
  })
}

// Bespoke walls can dispatch an ordinary-looking roof without accepting
// a measured projection. Inspect the rendered metric repeat before packing.
function projects(m,swatch,data){
  const mm=data[0],expected=mm<0?'panTiles':'archIron'
  const b=new District(atlas.world,m.x-.05,m.z-.05,.1,2,0)
  const emit=b.face
  let valid=true,seen=false
  b.face=function(material,tone,a,c,d,e,uv,...args){
    if(tone===swatch&&(material==='archIron'||material==='panTiles')){
      if(material!==expected||!uv){valid=false;return}
      seen=true
      for(const [k,v] of (e?[a,c,d,e]:[a,c,d]).entries()){
        const u=uv[k*2]
        if(mm>0&&Math.round(Math.fround(u)/256)+144!==mm)valid=false
        const x=(u-uv[0])*(mm<0?1:.615)
        const z=(uv[k*2+1]-uv[1])*(mm<0?-mm/326:.615)
        const length=Math.hypot(v[0]-a[0],v[1]-a[1],v[2]-a[2])
        if(Math.abs(length-Math.hypot(x,z))>=1e-6)valid=false
      }
    }
    return emit.call(this,material,tone,a,c,d,e,uv,...args)
  }
  nativeRoofs[m.id]=data
  try{homes(b)}finally{delete nativeRoofs[m.id]}
  return valid&&seen
}

for(const [key,items] of Object.entries(selected)){
  const [i,j]=key.split('_').map(Number)
  const sheet=atlas.get(key)
  atlas.area(sheet.x+600,sheet.z+600,729)
  const raw=read('outlook/'+key)
  if(!raw||raw.readUInt32BE(0)!==0x414b5632)continue
  const head=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(head),size=raw.readUInt32LE(head+4)
  const p=raw.subarray(head+8,head+8+n*16+size)
  const active=extra?previous(i,j,p,n,size):registeredBuildings(i,j,p,n,size)||[]
  const solar=exposure&&solarPage(sheet.x,sheet.z)
  if(extra)for(let k=2;k<nativeRanges[key]?.length;k+=4){
    const first=nativeRanges[key][k+1]
    active.push({first,end:first+nativeRanges[key][k+2]})
  }
  let indices
  for(const [source,cover,spacing,angle,tone,audit,probes] of items){
    const id=source[0],r=sheet.b.find(row=>row[0]===id)
    const miss=why=>skipped[why]=(skipped[why]||0)+1
    if(!r||JSON.stringify(r.slice(0,9))!==JSON.stringify(source.slice(0,9))){miss('changed plan');continue}
    if(extra&&(tone!=null||surveyTone(r,sheet)!=null)){miss('survey colour');continue}
    if(exposure&&(solar?.has(id)||attachedCandidate(r)||airportVolumes(id)||campusVolumes(id)||landingVolumes(id))){
      miss('specialized');continue
    }
    if(appearanceFor(id)||fitted[id]){miss('previous survey');continue}
    const m={...pathBounds(r[1],.1,sheet.x,sheet.z),id,r,s:sheet}
    if(landmark(m.x,m.z,id)||hallSites[id]||surveyRoof(m)||tierRecord(m,corners(r[1],sheet))||
        r[10]?.length||r[11]?.length||r[14]?.length||
        r[13]?.length&&!(exposure&&clearOfStack(r,sheet,probes))){
      miss('specialized');continue
    }
    if(Math.hypot(m.c-m.a,m.d-m.b)>67){miss('extent');continue}
    indices??=outlook(raw).city.index
    // The ordinary renderer falls back to a seeded colour on a green
    // canopy. Do not treat that as a measured roof colour.
    const leaves=c=>((c>>8)&255)>1.122*(c>>16)&&((c>>8)&255)>1.224*(c&255)
    if(leaves(r[5])){miss('canopy');continue}
    const swatch=roofColour(r[5])
    const color=tone&&!leaves(tone)?roofColour(tone):null
    const axis=r[8]===0?angle:null
    const near=orientation(cover,axis,probes),far=orientation(cover,axis,probes)
    const was=ordinary(m,swatch,near)
    if(!was){miss('custom roof');continue}
    const match=registeredRoof(m,p,n,swatch,color,indices,dwelling(r),far)
    if(!match){miss('unmatched');continue}
    const close=near.score(),distant=far.score()
    if(close<800||distant<800){miss('direction');continue}
    const [first,count,stamp]=match,end=first+count
    if(active.some(q=>q.first<end&&q.end>first)){miss('other registration');continue}
    const data=[cover==='tile'?-spacing:spacing]
    if(axis!=null||color!=null)data.push(axis)
    if(color!=null)data.push(color)
    if(exposure&&!projects(m,swatch,data)){miss('projection');continue}
    active.push({first,end})
    fitted[id]=data
    if(data[0]<0||data.length>1){
      const page=ranges[key]??=[n,size]
      page.push(id,first,count,stamp)
    }
    accepted.push([key,id,cover,spacing,axis,color,first,count,stamp,audit,
      m.x,m.z,r[6],r[8],!!r[12]?.length,swatch,dwelling(r),was,close,distant,near.medianError(),far.medianError()])
  }
}

function emit(name,object){
  const rows=Object.entries(object).map(([k,value])=>'  '+JSON.stringify(k)+':'+JSON.stringify(value))
  return 'export const '+name+'={\n'+rows.join(',\n')+'\n}\n'
}
const generator=exposure?'architecture-exposure.py and architecture-native.mjs --exposure':
  extra?'architecture-courses.py and architecture-native.mjs --courses':'architecture-native.{py,mjs}'
const data='// Generated by scripts/auckland/'+generator+'.\n'+
  '// LINZ Auckland 2024 imagery, building outlines and LiDAR, CC BY 4.0.\n'+
  '// Signed millimetres (+sheet, -tile), optional axis in 1e-4 radians, sRGB.\n'+
  emit(exposure?'exposureRoofs':extra?'courseRoofs':'nativeRoofs',fitted)+
  '// AKV2 vertices, indices, then [building, first, count, XYZ hash] per finish.\n'+
  emit(exposure?'exposureRanges':extra?'courseRanges':'nativeRanges',ranges)
writeFileSync(output,data)
if(report)writeFileSync(report,JSON.stringify(accepted))
console.log({matches:accepted.length,pages:Object.keys(ranges).length,bytes:data.length,skipped})
