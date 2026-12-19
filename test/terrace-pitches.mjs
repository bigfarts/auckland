// node test/terrace-pitches.mjs
// Compare the actual triangle streams over the fitted roofs in all
// four ranges, including the replacement from the old packed pages.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {terracePages} from '../src/auckland/architecture-attached-data.js'
import {attachedPlan} from '../src/auckland/architecture-attached.js'
import {attachedRoof,attachedPitch} from '../src/auckland/architecture-attached-roofs.js'
import {crossPitches} from '../src/auckland/architecture-terrace-pitches.js'
import {oldTerraces} from '../src/auckland/architecture-attached-far.js'
import {corners,edges,pitchStations} from '../src/auckland/roofs.js'
import {blocks} from '../src/auckland/outlook-build.js'

const {world,sheet}=district()
const totals={blocks:0,units:0,crests:0,spans:0,triangles:0}
function guard(r,shape){
  assert(!r[12]?.length,'Would replace a surveyed roof')
  const changed=r.slice()
  changed[1]=r[1].slice()
  changed[1][1]++
  assert.equal(attachedPitch(changed),r[12])
  for(const i of [0,2,3,4,6,7,8]){
    const other=r.slice()
    other[i]++
    assert.equal(attachedPitch(other),r[12])
  }
  const next=r.slice()
  next[15]=false
  assert.equal(attachedPitch(next),r[12])
  next[15]=true
  next[12]=shape.slice(0,6)
  assert.equal(attachedPitch(next),next[12])
}

function check(mesh,lines,skin,m){
  const {p,i}=mesh,{s,r,id}=m
  const area=Math.abs(lines.reduce((sum,e)=>sum+e.x*e.v-e.u*e.z,0))*.5
  const point=k=>[p[3*k]+s.x,p[3*k+1],p[3*k+2]+s.z]
  let projected=0
  for(let j=0;j<i.length;j+=3){
    const [x,y,z]=point(i[j]),[u,v,w]=point(i[j+1]),[a,b,c]=point(i[j+2])
    projected+=Math.abs((u-x)*(c-z)-(w-z)*(a-x))*.5
    assert(Math.abs((y+v+b)/3-skin((x+u+a)/3,(z+w+c)/3))<.002,'Crossed crease '+id)
  }
  assert(Math.abs(projected-area)<.001,'Hole or overlap '+id)
  assert(Math.abs(skin.wall-(r[2]+r[3])*.1)<1e-6)
  assert(Math.abs(skin.peak-(r[2]+r[4])*.1)<.601)
  for(const e of lines){
    const cuts=pitchStations(e,skin)
    const height=t=>skin(e.x+(e.u-e.x)*t,e.z+(e.v-e.z)*t)
    for(let j=1;j<cuts.length;j++){
      const l=cuts[j-1],h=cuts[j]
      assert(Math.abs((height(l)+height(h))*.5-height((l+h)*.5))<.002,'Broken eave '+id)
      totals.spans++
    }
  }
  totals.triangles+=i.length/3
}

for(const [key,table] of Object.entries(terracePages)){
  const sites=table.slice(2).filter(q=>crossPitches[q[3]])
  if(!sites.length)continue
  const d=sheet(key)
  const atlas=new Map([...world.houses(d.cx,d.cz,600)].map(m=>[m.id,m]))
  const [i,j]=key.split('_').map(Number)
  const url=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
  const buf=gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
  const at=16+14*buf.readUInt32LE(8)
  const old=oldTerraces(i,j,buf.subarray(at+8),buf.readUInt32LE(at),buf.readUInt32LE(at+4),null)
  for(const entry of sites){
    const m=atlas.get(entry[3]),{s,id,r}=m
    const parts=attachedPlan(world,m)
    const far=old?.find(v=>v.r[0]===id)
    assert(far,'Recheck packed page '+id)
    const shape=crossPitches[id].at(-1)
    guard(r,shape)
    assert.equal(attachedPitch(r),shape)
    assert.equal(attachedPitch(far.r),shape)
    let first
    for(let level=0;level<3;level++){
      const b=new District(world,s.x,s.z,1200,level,1)
      const outline=corners(r[1],s),lines=edges(outline)
      const skin=attachedRoof(b,m,outline,lines,parts,entry[8])
      const q=b.batches.get('archIron')
      if(level===0){
        check(q,lines,skin,m)
        first=q
      }else{
        assert.deepEqual(q.p,first.p)
        assert.deepEqual(q.i,first.i)
      }
    }
    const g=blocks([[i,j,[far.r]]])
    const indices=g.index.filter(k=>(g.colour[4*k+3]&127)===19)
    assert.equal(indices.length,first.i.length,'Roof triangles in skyline '+id)
    const offset=[s.x,0,s.z]
    for(let n=0;n<indices.length;n++)for(let k=0;k<3;k++){
      const near=first.p[3*first.i[n]+k]+offset[k]
      assert(Math.abs(g.position[3*indices[n]+k]-near)<.002,'Skyline discontinuity '+id)
    }
    totals.blocks++
    totals.units+=parts.length
    totals.crests+=(shape.length-1)/5
  }
}
assert.equal(totals.blocks,Object.keys(crossPitches).length)
assert(totals.blocks>1&&totals.crests>=3*totals.blocks)
console.log(totals)
