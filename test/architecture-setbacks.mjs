// node test/architecture-setbacks.mjs [--all]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash,pathBounds,within} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {setbacks} from '../src/auckland/architecture-setback-data.js'
import {setbackRows,setbackRecord,setbackRing} from '../src/auckland/architecture-setback-plan.js'
import {setbackRoof,setbackWall} from '../src/auckland/architecture-setback-roof.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {roofColour} from '../src/auckland/homes.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {oldEnvelopes} from '../src/auckland/architecture-recovery-far.js'
import {outlook} from '../src/auckland/outlook-build.js'

const {area,world,get}=district()
const keys=Object.keys(setbacks)
const all=process.argv.includes('--all')
const counts=[0,0,0]
let visited=0,pages=0,doors=0,faces=0,walls=0
const area2=path=>path.reduce((sum,[x,z],i)=>{
  const [u,v]=path[(i+1)%path.length]
  return sum+x*v-z*u
},0)

for(const [index,key] of keys.entries()){
  if(!all&&index%Math.ceil(keys.length/14)!==0)continue
  pages++
  const [i,j]=key.split('_').map(Number)
  const s=get(key),rows=setbackRows(i,j)
  const raw=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
  const base=16+14*raw.readUInt32LE(8)
  const n=raw.readUInt32LE(base),packed=raw.subarray(base+8)
  const old=oldEnvelopes(i,j,packed,n)||[]
  const city=outlook(raw).city
  const used=new Uint8Array(city.position.length/3)
  for(const index of city.index){
    assert(index<used.length)
    used[index]=1
  }
  const current=new Map(s.b.map(r=>[r[0],r]))
  for(const [id,row] of rows){
    const r=current.get(id)
    const m={...pathBounds(r[1],.1,s.x,s.z),id,s,r}
    const outline=corners(r[1],s),cap=setbackRing(row,outline)
    assert.equal(setbackRecord(m,outline),row,'Unknown floor '+id)
    assert(area2(cap)<0&&area2(outline)<area2(cap))
    for(const [x,z] of cap)assert(within(r[1],x-s.x,z-s.z,.1),'Escaped footprint '+id)
    const stale=outline.slice()
    stale[0]=[outline[0][0]+.1,outline[0][1]]
    assert.equal(setbackRecord(m,stale),undefined)
    for(const k of [2,3,4,6,7,8,10,11,12,13,14]){
      const q=r.slice()
      q[k]=k<10?r[k]+1:[1]
      assert(!setbackRecord({...m,r:q},outline),'Stale survey '+id)
    }
    const prior=old.find(q=>q.r[0]===id)
    assert(prior,'Missing skyline '+id)
    assert.equal(setbackRecord({s,r:prior.r},outline),row)
    assert(!used.subarray(prior.first,prior.end).includes(1),'Overlapping skyline '+id)
    if(!visited||!all){
      packed[prior.first]^=1
      assert(!oldEnvelopes(i,j,packed,n)?.some(q=>q.r[0]===id))
      packed[prior.first]^=1
    }
    const base=r[2]*.1,lines=edges(outline),sample=openingHeight(m,lines)
    const panels=[]
    const b={level:3,face:(material,c,a,b,d,e)=>panels.push(e?[a,b,d,e]:[a,b,d])}
    const lower=setbackRoof(b,row,outline,lines,base,r[8],r[5])
    const {upper}=lower.setback
    const coverage=[0,0]
    for(const poly of panels){
      const high=poly[0][1]>base+row.low.peak+.335
      const cover=high?upper:lower
      for(const [x,y,z] of poly)assert(Math.abs(cover(x,z)-y)<.0001,'Roof mismatch '+id)
      const a=-area2(poly.map(([x,y,z])=>[x,z]))
      assert(a>-.000001,'Inverted roof '+id)
      coverage[Number(high)]+=a
      faces++
    }
    assert(Math.abs(coverage[0]+area2(outline))<.002,'Hole in apron '+id)
    assert(Math.abs(coverage[1]+area2(cap))<.002,'Hole in main roof '+id)
    for(const e of lower.setback.walls){
      const {h,start,foot}=setbackWall(lower,e,base)
      assert(h>start+.84&&foot<row.low.wall)
      for(const t of [0,.5,1,...lower.bends?.(e)??[]]){
        const x=e.x+t*(e.u-e.x),z=e.z+t*(e.v-e.z)
        assert(upper(x,z)>lower(x,z)+.85)
        assert(start>=lower(x,z)-base-.317)
      }
      walls++
    }
    // Confirm a modelled upper wall is active in the far mesh.
    const edge=lower.setback.walls[0]
    const x=Math.round((edge.x-s.x-600)*32),z=Math.round((edge.z-s.z-600)*32)
    const y=Math.round((setbackWall(lower,edge,base).h+base)*32)
    let match=false
    for(let k=n;k<used.length;k++){
      const a=k*3
      if(used[k]&&Math.abs(city.position[a]-x)<=1&&Math.abs(city.position[a+1]-y)<=1&&Math.abs(city.position[a+2]-z)<=1){
        match=true
        break
      }
    }
    assert(match,'Upper skyline missing '+id)
    area(m.x,m.z,148)
    const f=frontage({region:world},m,lines)
    const steps=stepPlan(world,m,f)
    for(const o of [f.door,f.garage||f.wing?.garage,f.service])if(o){
      const sill=o===f.door?Math.max(o.y,steps?.y??o.y):o.y
      for(const t of [-.5,0,.5]){
        const x=o.x+t*o.w*o.nz,z=o.z-t*o.w*o.nx
        const h=sample(x,z)
        assert(Math.abs(h+base-lower(x,z))<.0001)
        assert(h-sill>2.139,'Obstructed opening '+id)
      }
      doors++
    }
    for(let level=0;level<3;level++){
      const b=new District(world,m.x,m.z,36,level,1)
      withSeed(hash(m.x,m.z,id),()=>residence(b,m,outline,edges(outline),base,null,roofColour(r[5])))
      const parts=b.finish().parts
      assert(parts.length)
      for(const p of parts){
        assert(p.p.every(Number.isFinite)&&p.n.every(Number.isFinite)&&p.u.every(Number.isFinite))
        assert(p.i.every(k=>3*k<p.p.length))
        counts[level]+=p.i.length/3
      }
    }
    visited++
  }
}
assert(visited>0&&doors>0)
console.log({pages,visited,doors,faces,walls,counts})
