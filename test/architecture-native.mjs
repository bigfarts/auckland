// node test/architecture-native.mjs [report.json]
// Pass the generator report to also replay every affected walking mesh.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {nativeRoofs as original} from '../src/auckland/architecture-native-data.js'
import {courseRoofs} from '../src/auckland/architecture-courses-data.js'
import {exposureRoofs} from '../src/auckland/architecture-exposure-data.js'
import {surveyTone} from '../src/auckland/architecture-colour.js'
import {nativeProjection,finishPackedRoofs,nativeRoofs,nativeRanges} from '../src/auckland/architecture-native.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {mixed,paints} from '../src/auckland/architecture-appearance-data.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'

const stats={roofs:0,tile:0,iron:0,axis:0,colour:0,packed:0,vertices:0,meshes:0,maxError:0}
const ranges=new Set()
const packedNeeded=([mm,axis,tone])=>mm<0||axis!=null||tone!=null

// Inverse of the WGSL projection using the actual f32 attribute.
function decode(u,mm){
  u=Math.fround(u)
  assert(u>=8064&&u<25216)
  const band=Math.round(u/256)
  assert.equal(band+144,mm)
  return (u-band*256)*.615
}
for(const [key,record] of Object.entries(nativeRoofs)){
  const [mm,axis,tone]=record,id=Number(key)
  assert(Number.isSafeInteger(id)&&!mixed[id]&&!paints[id])
  const q=appearanceFor(id)
  assert.equal(q.cover,mm<0?'tile':'iron')
  assert.equal(q.roof,tone)
  assert.equal(q.spacing,Math.abs(mm)*.001)
  assert(mm<0?-mm>=260&&-mm<=410:mm>=176&&mm<=242)
  assert.equal(appearanceFor(id,.3).across,undefined)
  if(axis!=null){
    assert.equal(appearanceFor(id,0).across,axis*.0001)
    stats.axis++
  }
  if(tone!=null)stats.colour++
  stats[q.cover]++
  stats.roofs++
}
assert(stats.tile&&stats.iron&&stats.axis&&stats.colour)
for(const [id,q] of Object.entries(courseRoofs)){
  assert(!original[id])
  assert(q.length<=2,'Unexpected colour change '+id)
}
for(const [id,q] of Object.entries(exposureRoofs)){
  assert(!original[id]&&!courseRoofs[id],'Prior finish '+id)
  assert(q.length<=2,'Unexpected colour change '+id)
}
for(let mm=176;mm<=242;mm++){
  const project=nativeProjection([mm],.8,.6,1.2)
  for(let i=-112;i<=112;i++){
    const x=.615*i,z=1.233
    const [u,v]=project(x,z)
    assert(Math.abs(decode(u,mm)-(x*.8+z*.6))<.00061)
    assert(Math.abs(v-(z*.8-x*.6)*1.2/.615)<1e-9)
  }
}

const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)
const equal=(a,b)=>bytes(a).equals(bytes(b))
for(const [key,page] of Object.entries(nativeRanges)){
  const [i,j]=key.split('_').map(Number)
  const raw=gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
  const head=16+14*raw.readUInt32LE(8),n=raw.readUInt32LE(head),size=raw.readUInt32LE(head+4)
  assert.equal(raw.readUInt32BE(0),0x414b5632)
  assert.equal(n,page[0]);assert.equal(size,page[1])
  const p=raw.subarray(head+8)
  let old
  try{
    delete nativeRanges[key]
    old=outlook(raw).city
  }finally{nativeRanges[key]=page}
  const next=outlook(raw).city
  const registered=registeredBuildings(i,j,p,n,size)
  for(const k of ['owner','position','index'])assert(equal(old[k],next[k]),key+' '+k)
  // Construct the expected result independently in the copy. An exact
  // comparison also covers all wall, neighbour and other roof bytes.
  for(let k=2;k<page.length;k+=4){
    const id=page[k],first=page[k+1],count=page[k+2],digest=page[k+3]
    const record=nativeRoofs[id]
    assert(record&&packedNeeded(record)&&!ranges.has(id))
    assert.equal(shapeHash(p,n,first,count),digest)
    ranges.add(id)
    const [mm,axis,tone]=record
    // A later plan registration can move the whole house. In that case
    // the old roof bytes are inert. Locate the new span in the active
    // stream and check both its material and direction against the record.
    const replacement=registered?.find(r=>r.first===first&&r.end>=first+count&&r.r?.[0]===id)
    if(replacement){
      const live=new Set(next.index)
      for(let t=first;t<first+count;t++)assert(!live.has(t),'old roof still visible '+id)
      const mesh=blocks([[i,j,[replacement.r]]])
      let matches=0
      const markers=new Map()
      for(const t of live)if(t>=n&&(next.colour[4*t+3]&31)===19){
        const v=next.position.subarray(3*t,3*t+3).join(',')
        const list=markers.get(v)??[]
        list.push(t)
        markers.set(v,list)
      }
      for(const k of new Set(mesh.index)){
        if((mesh.colour[k*4+3]&31)!==19)continue
        const v=[Math.round((mesh.position[k*3]-i*1200-600)*32),Math.round(mesh.position[k*3+1]*32),
          Math.round((mesh.position[k*3+2]-j*1200-600)*32)].join(',')
        assert(markers.get(v)?.some(t=>{
          const code=next.colour[t*4+3]
          if(!!(code&32)!==(mm<0))return false
          if(tone!=null&&next.colour[t*4]*65536+next.colour[t*4+1]*256+next.colour[t*4+2]!==tone)return false
          return axis==null||(code===147&&next.uv[2*t]===Math.round(60*Math.cos(axis*.0001))
            &&next.uv[2*t+1]===Math.round(60*Math.sin(axis*.0001)))
        }),'replacement finish '+id)
        matches++
      }
      assert(matches>=3)
      stats.replaced=(stats.replaced??0)+1
      continue
    }
    for(let t=first;t<first+count;t++){
      const j=4*t
      assert.equal(old.colour[j+3]&31,19)
      if(tone!=null)old.colour.set([tone>>16,(tone>>8)&255,tone&255],j)
      if(mm<0)old.colour[j+3]|=32
      if(axis!=null){
        old.colour[j+3]=147
        const angle=axis*.0001
        old.uv.set([Math.round(60*Math.cos(angle)),Math.round(60*Math.sin(angle))],2*t)
      }
      stats.packed++
    }
  }
  assert(equal(old.colour,next.colour)&&equal(old.uv,next.uv),key+' unexpected surface change')
  // An edited historic span and an already-replaced span must both
  // decline the update without touching any attributes.
  const flags=new Uint8Array(4*n),uv=new Int16Array(2*n)
  flags.fill(19)
  const changed=p.slice(0,n*16)
  const stale=Buffer.from(changed)
  for(let k=2;k<page.length;k+=4)stale[page[k+1]]^=1
  finishPackedRoofs(i,j,stale,n,size,flags,uv)
  finishPackedRoofs(i,j,p,n,size,flags,uv,[{first:0,end:n}])
  finishPackedRoofs(i,j,p,n,size+1,flags,uv)
  assert(flags.every(t=>t===19)&&uv.every(t=>t===0))
}
for(const [id,q] of Object.entries(nativeRoofs))assert.equal(ranges.has(+id),packedNeeded(q))

// Inspect the emitted stack separately. A roof material can change
// ridge flashing but must leave measured chimney placement, meshes,
// colours and openings alone.
function recordedStack(b,s,r){
  const [,u,v]=r[13],x=s.x+u*.1,z=s.z+v*.1
  let inside=false
  const result=[],place=b.at,face=b.face
  b.at=function(a,y,c,yaw,...rest){
    if(a!==x||c!==z||inside)return place.call(this,a,y,c,yaw,...rest)
    inside=true
    result.push([a,y,c,yaw])
    try{return place.call(this,a,y,c,yaw,...rest)}finally{inside=false}
  }
  b.face=function(...args){
    if(inside)result.push(args)
    return face.apply(this,args)
  }
  return result
}

if(process.argv[2]){
  const report=JSON.parse(readFileSync(process.argv[2]))
  const exposure=process.argv.includes('--exposure')
  const checked=exposure?exposureRoofs:process.argv.includes('--courses')?courseRoofs:original
  assert.deepEqual(new Set(report.map(q=>String(q[1]))),new Set(Object.keys(checked)))
  const atlas=district()
  let previous
  for(const [key,id,kind,mm,axis,tint,,,,audit,x,z,,,,swatch,,,near,far] of report){
    let stack
    if(exposure){
      assert(tint==null)
      if(audit.length!==7){
        const [,,,,,,,phase,size]=audit
        assert.equal(kind,'tile')
        assert(axis==null&&phase>=.81&&phase<=1)
        assert(size===32||size===24&&audit[2]<=.08&&audit[3]<=3)
      }
      const s=atlas.get(key)
      const plan=s.b.find(q=>q[0]===id)
      assert(plan&&surveyTone(plan,s)==null,'Conflict with a tint '+id)
      if(plan[13]?.length){
        stack=plan
        assert.equal(stack[13].length,6)
        stats.chimneys=(stats.chimneys||0)+1
      }
    }else if(audit.length>8){
      assert.equal(audit[8],'density')
      assert.equal(kind,'tile')
      assert(axis==null&&tint==null)
    }
    assert(near>=800&&far>=800,'Misaligned image and roof '+id)
    assert(audit[4]>=2&&audit[3]<=3.5,'Insufficient independent samples '+id)
    const expected=kind==='iron'?'archIron':'panTiles'
    if(previous!==key){
      const s=atlas.get(key)
      atlas.area(s.x+600,s.z+600,729)
      previous=key
    }
    for(const level of [0,1,2]){
      const b=new District(atlas.world,x-.05,z-.05,.1,level,level===2?0:1)
      const start=stats.vertices,emit=b.face
      b.face=function(material,colour,a,d,c,e,uv,...rest){
        if(material===expected&&colour===(tint??swatch)&&uv){
          const points=e?[a,d,c,e]:[a,d,c]
          const projection=points.map((v,k)=>{
            stats.vertices++
            const u=uv[k*2],w=uv[k*2+1]
            if(kind==='tile')return [u,w*mm/326]
            const local=decode(u,mm)
            const ideal=(u-256*(mm-144))*.615
            stats.maxError=Math.max(stats.maxError,Math.abs(local-ideal))
            assert(stats.maxError<.00061)
            return [ideal,w*.615]
          })
          // Main roof faces have a metric plane basis. The eave apron
          // added at closer levels extends the last pitch beyond the wall.
          if(level===2)for(let k=1;k<points.length;k++){
            const [u,w]=projection[k],v=points[k]
            const metre=Math.hypot(v[0]-a[0],v[1]-a[1],v[2]-a[2])
            assert(Math.abs(metre-Math.hypot(u-projection[0][0],w-projection[0][1]))<1e-6)
          }
        }
        return emit.call(this,material,colour,a,d,c,e,uv,...rest)
      }
      if(stack){
        const s=atlas.get(key)
        const visible=recordedStack(b,s,stack)
        const prior=new District(atlas.world,x-.05,z-.05,.1,level,level===2?0:1)
        const expected=recordedStack(prior,s,stack)
        const data=nativeRoofs[id]
        try{
          delete nativeRoofs[id]
          homes(prior)
        }finally{nativeRoofs[id]=data}
        homes(b)
        assert.deepEqual(visible,expected,'Chimney changed '+id)
        if(visible.length>1)stats.stackMeshes=(stats.stackMeshes||0)+1
      }else homes(b)
      assert(stats.vertices>start,'Missing measured roof '+id+' at L'+level)
      stats.meshes++
    }
  }
}
console.log('Native roof repeat checks passed',stats)
