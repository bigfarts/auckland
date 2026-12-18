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
import {shapeHash} from '../../src/auckland/architecture-clearance.js'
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
import {pathBounds,hash} from '../../src/auckland/world.js'
import {nativeRoofs,nativeRanges} from '../../src/auckland/architecture-native-data.js'

const [source,output,report]=process.argv.slice(2)
assert(source&&output,'Expected measurements JSON and output module')
const selected=JSON.parse(readFileSync(source))
const read=name=>{
  const file=new URL('../../Auckland-data/'+name+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}
const fitted={},ranges={},accepted=[],skipped={},atlas=district()
for(const list of [nativeRoofs,nativeRanges])for(const key in list)delete list[key]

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

// Identify a contiguous AKV2 roof from its matching walls. Interior ridge
// triangulation can differ between existing and freshly packed pages.
// Require every eave coordinate, owner, base elevation and archived swatch.
function registeredRoof(m,p,n,swatch,color,indices,domestic,check){
  const short=(k,a)=>(p[n*a+k]|p[n*(a+1)+k]<<8)<<16>>16
  const tag=k=>p[n*11+k],roof=k=>(tag(k)&31)===19
  const {s,r}=m
  const x=k=>Math.round(6000+short(k,0)*.3125),z=k=>Math.round(6000+short(k,4)*.3125)
  const plan=corners(r[1],s).map(([a,b])=>[Math.round((a-s.x)*10),Math.round((b-s.z)*10)])
  const ring=(k,pt)=>x(k)===pt[0]&&z(k)===pt[1]
  const ownerX=Math.floor((m.x-s.x)/60)&255,ownerZ=Math.floor((m.z-s.z)/60)&255
  const tenant=1+(hash(m.x,m.z,r[0]+91)&1023)%59
  const base=Math.round((r[2]*.1-6.86)*32)
  let found
  corner:for(let body=3;body<n;body++){
    if(!roof(body-1)||roof(body)||!ring(body,plan[0])||short(body,2)!==base)continue
    let end=body
    for(let j=0;j<plan.length;j++){
      const t=tag(end)
      if(t>>5!==4||tag(end+1)!==t+32||tag(end+2)!==t+96||tag(end+3)!==t+64)continue corner
      if(!ring(end,plan[j])||!ring(end+1,plan[(j+1)%plan.length])||short(end,2)!==base)continue corner
      if(domestic&&short(end,12)!==tenant)continue corner
      end+=4
      while(end<n&&tag(end)===18)end+=4
    }
    let first=body-1
    while(first&&roof(first-1))first--
    for(let k=first;k<body;k++){
      if(p[6*n+k]!==ownerX||p[7*n+k]!==ownerZ)continue corner
      const tint=(p[8*n+k]<<16)|(p[9*n+k]<<8)|p[10*n+k]
      if(tint!==swatch&&tint!==color)continue corner
    }
    if(found)return
    found=[first,body-first,shapeHash(p,n,first,body-first)]
  }
  if(!found)return
  // Do not recolour hidden, clipped or partially replaced shapes. Require
  // a complete independent triangle list and the plan's horizontal area.
  const [first,count]=found
  const active=new Set()
  let area=0
  const xyz=k=>[s.x+600+short(k,0)/32,short(k,2)/32,s.z+600+short(k,4)/32]
  const texture=k=>short(k,12+check.channel*2)
  for(let t=0;t<indices.length;t+=3){
    const a=indices[t],b=indices[t+1],c=indices[t+2]
    const lo=Math.min(a,b,c),hi=Math.max(a,b,c)
    if(hi<first||lo>=first+count)continue
    if(lo<first||hi>=first+count)return
    active.add(a).add(b).add(c)
    const normal=(tag(a)&128)?Math.atan2(short(a,14),short(a,12))+check.channel*Math.PI*.5:undefined
    check.triangle(xyz(a),xyz(b),xyz(c),texture(b)-texture(a),texture(c)-texture(a),normal)
    const ux=short(b,0)-short(a,0),uz=short(b,4)-short(a,4)
    area+=Math.abs(ux*(short(c,4)-short(a,4))-uz*(short(c,0)-short(a,0)))/(2*32*32)
  }
  const expected=Math.abs(plan.reduce((s,[x,z],i)=>{
    const [u,v]=plan[(i+1)%plan.length]
    return s+x*v-z*u
  },0))/200
  if(active.size===count&&Math.abs(area-expected)<Math.max(0.5,0.011*expected))return found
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
  const active=registeredBuildings(i,j,p,n,size)||[]
  let indices
  for(const [source,cover,spacing,angle,tone,audit,probes] of items){
    const id=source[0],r=sheet.b.find(row=>row[0]===id)
    const miss=why=>skipped[why]=(skipped[why]||0)+1
    if(!r||JSON.stringify(r.slice(0,9))!==JSON.stringify(source.slice(0,9))){miss('changed plan');continue}
    if(appearanceFor(id)||fitted[id]){miss('previous survey');continue}
    const m={...pathBounds(r[1],.1,sheet.x,sheet.z),id,r,s:sheet}
    if(landmark(m.x,m.z,id)||hallSites[id]||surveyRoof(m)||tierRecord(m,corners(r[1],sheet))||
        r[10]?.length||r[11]?.length||r[13]?.length||r[14]?.length){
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
    active.push({first,end})
    const data=[cover==='tile'?-spacing:spacing]
    if(axis!=null||color!=null)data.push(axis)
    if(color!=null)data.push(color)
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
const data='// Generated by scripts/auckland/architecture-native.{py,mjs}.\n'+
  '// LINZ Auckland 2024 imagery, building outlines and LiDAR, CC BY 4.0.\n'+
  '// Signed millimetres (+sheet, -tile), optional axis in 1e-4 radians, sRGB.\n'+
  emit('nativeRoofs',fitted)+
  '// AKV2 vertices, indices, then [building, first, count, XYZ hash] per finish.\n'+
  emit('nativeRanges',ranges)
writeFileSync(output,data)
if(report)writeFileSync(report,JSON.stringify(accepted))
console.log({matches:accepted.length,pages:Object.keys(ranges).length,bytes:data.length,skipped})
