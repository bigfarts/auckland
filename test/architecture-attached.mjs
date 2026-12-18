// node test/architecture-attached.mjs [--all]
// Check all detail tiers against the same worker data and verify that
// the old skyline has been retired only at the matched addresses.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {attachedPlan,attachedSides} from '../src/auckland/architecture-attached.js'
import {attachedHomes} from '../src/auckland/architecture-attached-shell.js'
import {terracePages} from '../src/auckland/architecture-attached-data.js'
import {oldTerraces} from '../src/auckland/architecture-attached-far.js'
import {terraceCuts} from '../src/auckland/architecture-terrace-openings.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'

const {world,sheet}=district()
const pages=Object.entries(terracePages)
const all=process.argv.includes('--all')
const tris=[0,0,0,0]
let checked=0,units=0,bays=0,replaced=0
for(const [index,[key,table]] of pages.entries()){
  if(!all&&key!=='1_-1'&&index%14)continue
  const [i,j]=key.split('_').map(Number)
  const profile=sheet(key)
  const atlas=new Map([...world.houses(profile.cx,profile.cz,600)].map(m=>[m.id,m]))
  const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
  const offset=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(offset),size=raw.readUInt32LE(offset+4)
  const bytes=raw.subarray(offset+8)
  const stale=oldTerraces(i,j,bytes,n,size,null)||[]
  assert.equal(oldTerraces(i,j,bytes,n+1,size,null),null)
  const packed=outlook(raw).city
  const used=new Uint8Array(packed.position.length/3)
  for(const k of packed.index){
    if(k>=used.length)assert.fail('Out of bounds '+key)
    used[k]=1
  }
  for(const {first,end,r} of stale){
    assert(!used.subarray(first,end).includes(1),'Previous terrace visible '+r[0])
    const g=blocks([[i,j,[r]]])
    assert(g.index.length>0&&g.position.every(Number.isFinite),'Invalid skyline '+r[0])
    const top=(r[2]+r[4])*.1
    let low=Infinity,peak=-Infinity
    for(let k=1;k<g.position.length;k+=3){
      low=Math.min(low,g.position[k]);peak=Math.max(peak,g.position[k])
    }
    assert(low<r[2]*.1&&Math.abs(top-peak)<1.38,'Implausible crest '+r[0])
    tris[3]+=g.index.length/3
    replaced++
  }
  if(stale.length){
    const copy=new Uint8Array(bytes)
    copy[stale[0].first]^=1
    assert(!(oldTerraces(i,j,copy,n,size,null)||[]).some(q=>q.first===stale[0].first))
  }
  for(const entry of table.slice(2)){
    const id=entry[3],m=atlas.get(id)
    assert(m,'Missing row '+id)
    const row=attachedPlan(world,m)
    assert(row&&row.length>=3,'No longer attached '+id)
    const sides=attachedSides(world,m)
    const count=entry.at(-1).reduce((s,v)=>s+Math.max(0,v),0)
    assert.equal(count,row.length,'Unit count '+id)
    for(const q of row){
      const {e,w,y,h,door,garage}=q
      assert(w>=3.05&&w<=11.8&&Math.abs(e.w-w)<.001&&h-y>2.36&&door,'Door geometry '+id)
      if(garage)assert(Math.abs(door.x-garage.x)>(door.w+garage.w)*.5+.212,'Jamb clearance '+id)
      const u=garage?.x??door.x
      const grade=d=>world.terrain(e.cx+u*e.nz+d*e.nx,e.cz-u*e.nx+d*e.nz)
      const expected=garage?grade(.43)+.132:Math.max(grade(.43)+.26,grade(.036)+.186)
      assert(Math.abs(y-expected)<.001,'Threshold '+id)
    }
    for(const q of sides)if(q.french){
      const f=terraceCuts(m,q).filter(t=>t.french)
      assert(f.length===1&&f[0].storey===1&&f[0].slide,'Door to balcony '+id)
      bays++
    }
    for(let level=0;level<3;level++){
      const b=new District(world,m.x-30,m.z-30,60,level,1)
      const p=corners(m.r[1],m.s)
      assert(attachedHomes(b,m,p,edges(p),entry[8]))
      for(const part of b.finish().parts){
        assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite),'Mesh '+id+' '+part.id)
        assert(!part.c.some(v=>(v&0x7c00)===0x7c00),'Colour '+id+' '+part.id)
        assert(part.i.length%3===0&&part.i.every(k=>k<part.p.length/3),'Indices '+id)
        tris[level]+=part.i.length/3
      }
    }
    units+=row.length
    checked++
  }
}
assert(checked>0&&units>=3*checked)
console.log({checked,units,bays,replaced,tris})
