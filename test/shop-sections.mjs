// Use original archived spans, path queries and full walking meshes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds} from '../src/auckland/world.js'
import {edges,corners} from '../src/auckland/roofs.js'
import {homes} from '../src/auckland/homes.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {insideArcade,retailWalk} from '../src/auckland/architecture-walk.js'
import {streetEntrances} from '../src/auckland/architecture-lobby-entry.js'
import {shopSection,shopSpans} from '../src/auckland/architecture-shop-sections.js'
import {shopElevation,currentFascia} from '../src/auckland/architecture-shop-colours.js'

const {world,get,area}=district()
const stats={rows:0,sky:0,walk:[0,0,0],doors:0,upper:0,matched:0}
const close=(a,b)=>assert(Math.abs(a-b)<.0001,a+' vs '+b)
const planArea=ring=>ring.reduce((a,[x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length]
  return a+.5*(u*z-v*x)
},0)

for(const [tile,history] of Object.entries(shopSpans)){
  const [i,j]=tile.split('_').map(Number),s=get(tile)
  const text=readFileSync(new URL('../Auckland-data/outlook/'+tile+'.js',import.meta.url),'utf8')
  const raw=gunzipSync(Buffer.from(text.split('"')[3],'base64'))
  const packed=raw.subarray(16+14*raw.readUInt32LE(8))
  const n=packed.readUInt32LE(0),size=packed.readUInt32LE(4),p=packed.subarray(8)
  const rows=registeredBuildings(i,j,p,n,size)
  const city=outlook(raw).city,live=new Set(city.index)
  function key(c,k){
    const scale=c===city?1:32
    const x=c===city?0:(i+.5)*1200,z=c===city?0:(j+.5)*1200
    return [Math.round((c.position[k*3]-x)*scale),Math.round(c.position[k*3+1]*scale),
      Math.round((c.position[k*3+2]-z)*scale),c.owner[2*k],c.owner[2*k+1],
      ...c.colour.subarray(4*k,4*k+4),...c.uv.subarray(2*k,2*k+2)].join(',')
  }
  const added=new Map()
  for(const k of live)if(k>=n){
    const token=key(city,k)
    added.set(token,(added.get(token)??0)+1)
  }
  for(const [first,count,,origin] of history.slice(2)){
    const id=origin[0],end=first+count,r=s.b.find(row=>row[0]===id)
    const q=shopSection(r),paint=shopElevation(id)
    assert(q&&paint)
    assert.equal(shopSection(origin),q)
    for(const k of [0,1,2,3,4,6,7,8,9,10,11,12,13,14]){
      const copy=structuredClone(r)
      if(k===1)copy[k][0]++
      else if(k===9)copy[k]='Different use'
      else if(k>9)copy[k]=[[-20,11]]
      else copy[k]++
      assert.equal(shopSection(copy),undefined)
    }
    const m={...pathBounds(r[1],.1,s.x,s.z),r,s,id}
    area(m.x,m.z,185)
    const outline=edges(corners(r[1],s))[q.edge]
    const {lines}=retailWalk(m,world),f=lines[q.edge]
    close((outline.cx-f.cx)*f.nx+(outline.cz-f.cz)*f.nz,q.inset)
    const doors=streetEntrances(world,m)
    const unit=doors.find(a=>currentFascia(paint,a.label))
    assert(unit?.unit.number)
    for(const patch of [{k:3},{detail:'restaurant'},{name:'Renamed'},{x:0},{z:0}]){
      assert.equal(currentFascia(paint,{...unit.label,...patch}),undefined)
    }
    for(const {e,x,z,nx,nz} of doors){
      assert.equal(e,f)
      assert(!insideArcade(m,x-nx*.39,z-nz*.39,.18,world))
      for(let d=.47;d<q.inset;d+=.22){
        const u=x+nx*d,v=z+nz*d
        assert(insideArcade(m,u,v,.18,world))
        assert(!world.blocked(u,v,.22,n=>!insideArcade(n,u,v,.22,world)),'Blocked at '+id+' d='+d)
      }
      stats.doors++
    }
    const covered=planArea(lines.map(e=>[e.x,e.z]))
    for(const level of [0,1,2]){
      const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
      let area=0,windows=0
      const face=b.face.bind(b)
      b.face=(id,tint,a,c,d,h,...extra)=>{
        if(id==='archIron'){
          const ring=[a,c,d,h]
          const footprint=planArea(ring.map(([x,,z])=>[x,z]))
          assert(footprint>0)
          area+=footprint
          for(const [x,y,z] of ring){
            const dist=(f.cx-x)*f.nx+(f.cz-z)*f.nz
            if(q.wing&&Math.abs(y-q.base-q.wing)<.001)assert(dist>q.depth-.001)
            // Rear walls can differ slightly from a parallel line at 0.1 m plan precision.
            else assert(Math.abs(q.base+q.crest-dist*q.pitch-y)<.023)
          }
        }
        if(id==='urbanGlass'&&a[1]>q.base+q.canopy){
          assert([2,3].includes(Math.floor(extra[0][0]/512)),'Shop interior upstairs')
          windows++
        }
        return face(id,tint,a,c,d,h,...extra)
      }
      homes(b)
      const mesh=b.finish()
      for(const q of mesh.labels){
        assert(q[0]&&q[9]&&q.slice(1,8).every(Number.isFinite))
        // Only shopfront labels have an optional transparent backing.
        if(q[9]!=='shopfront')assert(Number.isInteger(q[8]),q[0])
        if(q[9]==='vinyl')assert.equal(q[8],paint.sign.face)
      }
      close(area,covered)
      assert.equal(windows,paint.front.length+(paint.side?.length||0))
      if(!level)stats.upper+=windows
      for(const part of mesh.parts){
        assert(part.p.every(Number.isFinite)&&part.u.every(Number.isFinite))
        assert(part.i.every(k=>k<part.p.length/3))
        stats.walk[level]+=part.i.length/3
      }
      if(!level){
        const text=mesh.labels.filter(q=>q[9]==='vinyl')
        assert.equal(text.slice(0,paint.sign.lines??1).map(q=>q[0]).join(' '),unit.label.name)
        assert.equal(text.length,(paint.sign.lines??1)+(paint.turn?1:0))
        for(const label of text)assert.equal(label[7],paint.sign.ink)
        for(const door of doors){
          const {unit:{number},label:{name}}=door
          if(door!==unit)assert(mesh.labels.some(a=>a[0]===name&&a[9]==='shopfront'))
          if(!number)continue
          assert(mesh.labels.some(a=>a[9]==='number'&&a[0]===number&&
            Math.hypot(a[1]+b.ox-door.x,a[3]+b.oz-door.z)<.796))
        }
      }
    }
    const reg=rows.find(a=>a.first===first&&a.end===end)
    assert.equal(shopSection(reg.r),q)
    const changed=Buffer.from(p)
    changed[first]^=1
    assert(!registeredBuildings(i,j,changed,n,size)?.some(a=>a.first===first))
    for(let k=first;k<end;k++)assert(!live.has(k))
    const direct=blocks([[i,j,[r]]])
    for(const k of new Set(direct.index)){
      const token=key(direct,k)
      assert(added.get(token)>0,'Missing replacement at '+id+' '+token)
      added.set(token,added.get(token)-1)
      stats.matched++
    }
    stats.sky+=direct.index.length/3
    stats.rows++
  }
}
assert.equal(stats.rows,3)
assert.equal(stats.doors,4)
assert.equal(stats.upper,12)
assert(stats.sky<550&&stats.walk[0]<6800&&stats.walk[2]<620)
console.log(stats)
