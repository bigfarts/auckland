// node test/architecture-hips.mjs [--all]
// Verify both the streaming survey and the historical packed shells.
// Include the CPU triangulator and the opening clearance calculation.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet} from '../src/auckland/archive.js'
import {ends} from '../src/auckland/architecture-hip-data.js'
import {hipEnds,applyHipEnds,pitchStamp} from '../src/auckland/architecture-hips.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {corners,edges,openingHeight,edgeLevel,eaveDrop,roof} from '../src/auckland/roofs.js'
import {outlook} from '../src/auckland/outlook-build.js'

const pages=Object.keys(ends)
const all=process.argv.includes('--all')
const step=Math.max(1,Math.floor(pages.length/16))
const selected=all?pages:pages.filter((_,i)=>i%step===0)
const read=(key,kind)=>{
  const path='Auckland-data/'+kind+'/'+key+'.js'
  return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}
const cross=(a,b,c)=>Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))
const tally={pages:0,roofs:0,previous:0,triangles:0,positions:0,eaves:0,fixtures:0}
function measure(r,s,reference){
  const outline=corners(r[1],s),lines=edges(outline)
  const level=openingHeight({r,s},lines)
  let area=0,count=0
  const mesh={level:3,face(material,colour,a,b,c,d){
    for(const p of d?[a,b,c,d]:[a,b,c]){
      assert(p.every(Number.isFinite))
      assert(Math.abs(p[1]-level(p[0],p[2]))<.001,'Opening disagrees with skin '+r[0])
      if(reference){
        // No part of the new hip may stand above the previous roof.
        assert(level(p[0],p[2])<reference(p[0],p[2])+.001)
        tally.positions++
      }
    }
    area+=cross(a,b,c)
    count++
    if(d){area+=cross(a,c,d);count++}
  }}
  const height=roof(mesh,outline,[],lines,r[3]*.1,r[4]*.1,r[8],r[5],false,'roof',r[12],outline,eaveDrop(r))
  const footprint=Math.abs(lines.reduce((v,e)=>v+e.x*e.v-e.u*e.z,0))
  if(!reference){
    tally.previous+=count
    return height
  }
  assert(Math.abs(height.peak-reference.peak)<.001)
  assert(Math.abs(height.wall-reference.wall)<.001)
  assert(count&&Math.abs(footprint-area)<.025,'Open or overlapping roof '+r[0])
  tally.triangles+=count
  for(const edge of lines){
    const floor=edgeLevel(edge,height)
    for(const t of edge.pitchBreaks||[0,.5,1]){
      const x=edge.x+(edge.u-edge.x)*t,z=edge.z+(edge.v-edge.z)*t
      assert(level(x,z)>=floor-.001,'Eave clearance '+r[0])
      assert(Math.abs(height(x,z)-level(x,z))<.001)
      tally.eaves++
    }
  }
  for(let j=1;j<(r[13]?.length??0);j+=5){
    const x=s.x+.1*r[13][j],z=s.z+.1*r[13][j+1]
    assert(Math.abs(height(x,z)-reference(x,z))<.022)
    tally.fixtures++
  }
  return height
}
const ids=new Set()
for(const key of selected){
  const [i,j]=key.split('_').map(Number)
  const page=hipEnds(i,j)
  const data=read(key,'roofs')
  const sheet=unpackSheet(read(key,'sheets'),false,data)
  const byID=new Map(sheet.b.map(r=>[r[0],r]))
  const survey=JSON.parse(data)
  const raw=read(key,'outlook')
  const start=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(start),p=raw.subarray(start+8)
  const spans=oldEnvelopes(i,j,p,n)
  assert(spans)
  const historic=new Map(spans.map(q=>[q.r[0],q]))
  const city=outlook(raw).city
  assert(city.index.length%3===0)
  const active=new Uint8Array(city.position.length/3)
  for(const index of city.index){
    if(index>=active.length)assert.fail('Out-of-range skyline index '+key)
    active[index]=1
  }
  let first=true
  for(const [id,q] of page){
    assert(!ids.has(id))
    ids.add(id)
    const r=byID.get(id)
    assert(r&&survey[id])
    const prior=r.slice()
    prior[12]=survey[id]
    assert.equal(pitchStamp(prior),q.stamp)
    assert.deepEqual(r[12],q.pitch)
    const diff=q.pitch.map((v,k)=>v===prior[12][k]?null:k).filter(k=>k!=null)
    assert.equal(diff.length,1)
    const k=diff[0]
    const side=(k-3)%5===0?-1:(k-4)%5===0?1:0
    assert((prior[12][k]-q.pitch[k])*side>0,'Only shorten a ridge '+id)
    const old=historic.get(id)
    assert(old&&!active.subarray(old.first,old.end).includes(1),'Duplicate or unmatched roof '+id)
    assert.deepEqual(corners(old.r[1],sheet),corners(r[1],sheet))
    for(const k of [2,3,4,6,7,8,12])assert.deepEqual(old.r[k],r[k])
    measure(r,sheet,measure(prior,sheet))
    if(first){
      const stale=prior.slice()
      stale[1]=prior[1].slice()
      stale[1][0]++
      const revised=prior.slice()
      revised[12]=prior[12].slice()
      revised[12][1]++
      const missing=prior.slice()
      missing[12]=null
      const orig=structuredClone([stale,revised,missing])
      applyHipEnds(i,j,[stale,revised,missing,r])
      assert.deepEqual([stale,revised,missing],orig)
      assert.deepEqual(r[12],q.pitch)
      // A position edit to the packed roof invalidates the historic match.
      p[old.first]^=1
      assert(!oldEnvelopes(i,j,p,n)?.some(roof=>roof.r[0]===id))
      p[old.first]^=1
      first=false
    }
    tally.roofs++
  }
  tally.pages++
}
assert(tally.roofs)
console.log(tally)
