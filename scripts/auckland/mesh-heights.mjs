// Offline ray survey of the same indexed triangles consumed by the viewer.
// See mesh-heights.md for the sampling design and limitations.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,createReadStream} from 'node:fs'
import {createInterface} from 'node:readline'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {homes} from '../../src/auckland/homes.js'
import {pathBounds,within} from '../../src/auckland/world.js'
import {standPlan,standPeak} from '../../src/auckland/architecture-grandstand-plan.js'
import {structureStamp} from '../../src/auckland/architecture-plan-stamp.js'
import {frontage,dwelling} from '../../src/auckland/architecture-front.js'
import {attachedPlan} from '../../src/auckland/architecture-attached.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {profile} from '../../src/auckland/architecture-elevation.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {packedDormers} from '../../src/auckland/architecture-dormer-plan.js'
import {packedArrays} from '../../src/auckland/architecture-solar.js'
import {outlook} from '../../src/auckland/outlook-build.js'
import {roofFixtures} from '../../src/auckland/outlook-roof-fixtures.js'
import {rays} from './roof-compound-surface.mjs'

const mm=y=>Number.isFinite(y)?Math.round(y*1000):null
const empty=n=>new Float64Array(n).fill(-Infinity)

function decode(name){
  const file=new URL('../../Auckland-data/'+name+'.js',import.meta.url)
  if(existsSync(file))return gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
}

// The wide skyline is drawn together with the packed sheet. Many towers
// are intentionally absent from the latter. Index the actual skyline
// triangles by their projected extent, including cross-tile faces.
let skyline
function wide(){
  if(skyline)return skyline
  const {city}=outlook(decode('skyline'),true)
  const {position:p,index}=city
  const pages=new Map()
  for(let k=0;k<index.length;k+=3){
    const x=index[k],y=index[k+1],z=index[k+2]
    const a=3*x,b=3*y,c=3*z
    const left=Math.floor(Math.min(p[a],p[b],p[c])/1200),right=Math.floor(Math.max(p[a],p[b],p[c])/1200)
    const top=Math.floor(Math.min(p[a+2],p[b+2],p[c+2])/1200),bottom=Math.floor(Math.max(p[a+2],p[b+2],p[c+2])/1200)
    for(let i=left;i<=right;i++)for(let j=top;j<=bottom;j++){
      const key=i+'_'+j
      if(!pages.has(key))pages.set(key,[])
      pages.get(key).push(x,y,z)
    }
  }
  return skyline={p,pages}
}

function packed(key,sheet,points){
  const raw=decode('outlook/'+key)
  const {city,i,j}=raw?outlook(raw):{i:sheet.i,j:sheet.j}
  assert.equal(key,i+'_'+j)
  const format=!city?'empty':city.position instanceof Int16Array?'AKV2':'AKV1'
  const fittings=city&&roofFixtures({
    x:sheet.x,z:sheet.z,b:sheet.b.filter(r=>r[13]?.length),
    solar:packedArrays(sheet),dormers:packedDormers(sheet)
  },city)
  const {p,pages}=wide()
  const levels=empty(points.length),horizon=new Uint8Array(points.length)
  for(let start=0;start<points.length;start+=32768){
    const subset=points.slice(start,start+32768),beam=rays(subset,'levels')
    if(format==='AKV2')beam.mesh(city.position,city.index,600,600,1/32)
    else if(city)beam.mesh(city.position,city.index,-sheet.x,-sheet.z)
    if(fittings)beam.mesh(fittings.position,fittings.index,600,600,1/32)
    levels.set(beam.error(),start)
    const keys=new Set(subset.map(([u,v])=>(i+Math.floor(u/1200))+'_'+(j+Math.floor(v/1200))))
    for(const name of keys){
      const triangles=pages.get(name)
      if(triangles)beam.mesh(p,triangles,-sheet.x,-sheet.z)
    }
    const hits=beam.error()
    for(let k=0;k<hits.length;k++)if(hits[k]>levels[start+k])horizon[start+k]=1
    levels.set(hits,start)
  }
  return {levels,format,horizon}
}

function walking(world,m,points,level){
  const block=new District(world,m.x-.01,m.z-.01,.02,level,2)
  homes(block)
  const mesh=block.finish()
  let faces=0
  const beam=points.length?rays(points,'levels'):null
  for(const part of mesh.parts){
    faces+=part.i.length/3
    if(beam)beam.mesh(part.p,part.i,block.ox-m.s.x,block.oz-m.s.z)
  }
  return {faces,levels:beam?.error()||[]}
}

function role(world,m){
  const {r}=m
  const row=attachedPlan(world,m)
  if(row)return ['terrace','attached',row.length]
  if(dwelling(r)){
    const f=frontage({region:world},m)
    if(f?.units?.length>1)return ['terrace','units',f.units.length]
    if(measuredRow(m))return ['terrace','section']
    return [f?.period==='terrace'?'terrace style':'house',f?.period]
  }
  if(r[6]===9)return ['outbuilding']
  if(r[6]===11||r[6]===13)return ['shelter']
  const p=profile(m)
  return [p.residential?'apartments':'nonresidential',p.form]
}

// Exclude ambiguous overlap from the primary height estimate. The packed
// triangles are indexed per sheet, not per feature. A second footprint can
// therefore obscure a building on the same ray even at a valid sample.
function overlaps(world,m,points){
  const {s,x,z}=m
  const radius=.5*Math.max(m.c-m.a,m.d-m.b)+1
  const result=[]
  const others=[...world.houses(x,z,radius,true)].filter(v=>v.id!==m.id)
  for(const [i,[u,v]] of points.entries()){
    const px=s.x+u,pz=s.z+v
    if(others.some(p=>{
      if(px<p.a||px>p.c||pz<p.b||pz>p.d)return false
      const inside=path=>within(path,px-p.s.x,pz-p.s.z,.1)
      return inside(p.r[1])&&!p.r[11]?.some(inside)
    }))result.push(i)
  }
  return result
}

export function measureSheet(atlas,rows){
  const {get,area,world}=atlas,key=rows[0].key
  const s=get(key)
  assert(s&&rows.every(q=>q.key===key),key)
  const positions=rows.map(q=>q.probes.map(([u,v])=>[u+.5,v+.5]))
  const far=packed(key,s,positions.flat())
  let cursor=0
  return rows.map((q,k)=>{
    const points=positions[k],id=q.id
    const r=s.b.find(a=>a[0]===id)
    assert(r&&structureStamp(r)===q.stamp,'Plan changed '+key+' '+id)
    const bounds=pathBounds(r[1],.1,s.x,s.z),{x,z}=bounds
    area(x,z,180+.5*Math.max(bounds.c-bounds.a,bounds.d-bounds.b))
    const owners=[...world.houses(x,z,.01)]
    const m=owners.find(m=>m.id===id)
    assert(m,'Missing walking owner '+key+' '+id)
    const crowd=owners.length>1
    const excluded=overlaps(world,m,points)
    const near=walking(world,m,points,0)
    const mid=walking(world,m,points,2)
    const wide=far.horizon.subarray(cursor,cursor+q.interior).reduce((n,v)=>n+v,0)
    const levels=points.map((_,j)=>[mm(near.levels[j]),mm(mid.levels[j]),mm(far.levels[cursor++])])
    const [use,form,units]=role(world,m)
    const stand=r[6]===11&&standPlan(r,s)
    const a=recoverRoof(r),b=surveyedEaves(s,a)
    const road=world.roadAt(x,z,75,t=>t.name&&t.k<=10&&!(t.flags&6))
    return {key,id,stamp:q.stamp,x:+x.toFixed(2),z:+z.toFixed(2),use,form,units,
      street:road?.road.name,kind:r[6],style:a[8],storeys:r[7],base:r[2],peak:stand?Math.round(10*standPeak(stand)):a[4],
      wall:a[3],eaves:a!==b,format:far.format,wide,faces:[near.faces,mid.faces],
      crowd,excluded,levels}
  })
}

async function run(file){
  const atlas=district()
  const input=createInterface({input:createReadStream(file),crlfDelay:Infinity})
  let group=[],pages=0,count=0
  function flush(){
    if(!group.length)return
    const result=measureSheet(atlas,group)
    for(const row of result)process.stdout.write(JSON.stringify(row)+'\n')
    count+=group.length
    group=[]
    if(++pages%100===0)console.error({pages,count})
  }
  for await(const line of input){
    const row=JSON.parse(line)
    if(group.length&&group[0].key!==row.key)flush()
    group.push(row)
  }
  flush()
  console.error({pages,count})
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await run(process.argv[2])
