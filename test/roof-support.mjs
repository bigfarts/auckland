// node test/roof-support.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {measureSheet} from '../scripts/auckland/mesh-heights.mjs'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'
import {plateSurvey} from '../src/auckland/architecture-plate-plan.js'
import {checkedPlant} from '../src/auckland/architecture-plant-check.js'
import {supportedTier,supportedEnvelope,packedSupports} from '../src/auckland/architecture-support.js'
import {supports,supportedRanges} from '../src/auckland/architecture-support-data.js'
import {plateHousing} from '../src/auckland/architecture-plate-finish.js'
import {within,nearSegment} from '../src/auckland/world.js'

const read=name=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+name+'.js','utf8').split('"')[3],'base64'))
const atlas=district()
const pages=new Set(Object.keys(supportedRanges))
const pending=new Set(Object.keys(supports).map(Number))
let checked=0,direct=0
for(const [i,j,raw] of JSON.parse(read('skyline')).skyline){
  for(const r of surveyBuildings(i,j,raw))if(pending.has(r[0])){
    assert(supportedTier(r))
    pages.add(i+'_'+j)
    direct++
  }
}

function boxes(group){
  const result=[]
  if(!group.length)return result
  const t=group[0]*Math.PI/720,c=Math.cos(t),s=Math.sin(t)
  for(let k=1;k<group.length;k+=5){
    const [x,z,w,d,h]=group.slice(k,k+5).map(v=>v*.1)
    result.push({slot:(k-1)/5,x,z,h,inside:(u,v)=>
      Math.abs(c*(u-x)+s*(v-z))<=w*.5+.5&&Math.abs(c*(v-z)-s*(u-x))<=d*.5+.5})
  }
  return result
}

function refined(points,y,angle,record){
  const [,,x,z,width,depth,tone,du,dv]=record
  const center=y+record[1]*.1
  const t=angle*Math.PI/720,c=Math.cos(t),s=Math.sin(t)
  const point=(u,h,v)=>[x*.1+c*u-s*v,h,z*.1+s*u+c*v]
  const top=(u,v)=>center+(du*u+dv*v)*.001
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=width*a*.04,v=depth*b*.04
    const [x,h,z]=point(u,top(u,v),v)
    points.push([x-.5,z-.5,h,'slope'])
  }
  for(let level=0;level<4;level++){
    let covers=0
    const batch={level,face(material,col,...corners){
      if(material!=='roof')return
      assert.equal(col,tone)
      covers++
      for(const [a,h,b] of corners.slice(0,4)){
        const dx=a-x*.1,dz=b-z*.1
        assert(Math.abs(h-top(c*dx+s*dz,c*dz-s*dx))<1e-5)
      }
    }}
    plateHousing(batch,{center:y,point},width*.1,depth*.1,record[1]*.1,tone,null,du*.001,dv*.001)
    assert.equal(covers,1)
  }
}

function probes(r){
  const original=structuredClone(r)
  const [stamp,tier,seat,changes,extra]=supportedTier(r)
  assert(!plateSurvey(r)&&!checkedPlant(r))
  for(const k of [2,3,10,13]){
    const stale=structuredClone(r)
    if(k===10)stale[k][tier-1][0]++
    else if(k===13)stale[k][1]++
    else stale[k]++
    assert(!supportedTier(stale))
    assert.equal(supportedEnvelope(stale),stale)
  }
  const next=supportedEnvelope(r)
  assert(stamp&&seat<r[10][tier-1][0])
  const y=(r[2]+seat)*.1
  const path=r[10][tier-1][1]
  assert.deepEqual(r,original)
  original[10][tier-1][0]=seat
  assert.deepEqual(original,next)
  const units=r[13].slice(),points=[]
  for(const change of changes)if(change.length>2){
    units.splice(1+5*change[0],4,...change.slice(2,6))
    refined(points,y,units[0],change)
  }
  const older=boxes(units),added=boxes(extra)
  for(const q of older){
    if(!within(path,q.x,q.z,.1))continue
    const h=changes.find(([i])=>i===q.slot)
    points.push([q.x-.5,q.z-.5,y+(h?h[1]*.1:q.h),'original'])
  }
  for(const q of added){
    assert(!older.some(v=>v.inside(q.x,q.z)))
    points.push([q.x-.5,q.z-.5,y+q.h,'additional'])
  }
  for(let i=1;i<added.length;i++){
    const a=(added[i-1].x+added[i].x)*.5,b=(added[i-1].z+added[i].z)*.5
    if(within(path,a,b,.1)&&![...older,...added].some(q=>q.inside(a,b)))
      points.push([a-.5,b-.5,y,'separation'])
  }
  const count=points.length
  const x=path.filter((v,k)=>!(k%2)).map(v=>v*.1)
  const z=path.filter((v,k)=>k%2).map(v=>v*.1)
  for(let a=Math.min(...x)+1;a<Math.max(...x)&&points.length<count+20;a+=2.17)
    for(let b=Math.min(...z)+1;b<Math.max(...z)&&points.length<count+20;b+=1.97){
      if(!within(path,a,b,.1)||!within(r[1],a,b,.1))continue
      if([...older,...added].some(q=>q.inside(a,b)))continue
      if(x.some((u,i)=>nearSegment(a,b,u,z[i],x[(i+1)%x.length],z[(i+1)%x.length])<.95))continue
      points.push([a-.5,b-.5,y,'deck'])
    }
  assert(count&&points.length>count)
  return points
}

function guard(key){
  const page=supportedRanges[key]
  if(!page)return
  const [i,j]=key.split('_').map(Number)
  const b=read('outlook/'+key),offset=16+14*b.readUInt32LE(8)
  const n=b.readUInt32LE(offset),size=b.readUInt32LE(offset+4),p=b.subarray(offset+8)
  assert.equal(page[0],n)
  assert.equal(page[1],size)
  const pos=new Int16Array(n*3),uv=new Int16Array(n*2)
  const update=rows=>packedSupports(i,j,p,n,size,rows,pos,uv)
  for(const [first,count,,changes] of page.slice(2)){
    pos[first*3+1]=changes[0]
    const unchanged=()=>{
      assert.equal(pos[first*3+1],changes[0])
      assert(!uv.some(v=>v))
    }
    update([{first,end:first+count}])
    unchanged()
    p[first]^=1
    update()
    unchanged()
    p[first]^=1
    update()
    assert.equal(pos[first*3+1],changes[1])
  }
}

for(const key of pages){
  guard(key)
  const s=atlas.get(key)
  const rows=s.b.filter(r=>pending.delete(r[0])).map(r=>{
    const points=probes(r)
    return {key,id:r[0],stamp:structureStamp(r),probes:points,interior:points.length}
  })
  for(const [k,result] of measureSheet(atlas,rows).entries()){
    for(const [j,levels] of result.levels.entries()){
      if(result.excluded.includes(j))continue
      const [,,height,role]=rows[k].probes[j]
      assert(levels.every(v=>v!=null&&Math.abs(v*.001-height)<.04),
        'height '+[result.id,role,height,...levels])
      checked++
    }
  }
}
assert(!pending.size&&checked>0&&direct>0)
console.log({plans:Object.keys(supports).length,direct,checked})
