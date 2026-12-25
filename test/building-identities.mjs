// Replay the actual street, map, packed outlook and direct skyline rows.
// A registration must also be inert if a later survey changes its source.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {district} from './district.mjs'
import {pedestrianPages} from '../src/auckland/architecture-pedestrian-covers.js'
import {identityPages} from '../src/auckland/architecture-identity-data.js'
import {applyIdentities,identitySite,identityTop,coveredBays} from '../src/auckland/architecture-identity.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {registeredBuildings,surveyBuildings} from '../src/auckland/architecture-registration.js'
import {District} from '../src/auckland/batch.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {homes} from '../src/auckland/homes.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {floorCount} from '../src/auckland/architecture-mall.js'
import {home,toVilla,unpackSheet} from '../src/auckland/archive.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'

const passages={sites:0,shopfronts:0,footway:0,contacts:0,columns:0,clearance:Infinity}
const stats={sites:0,canopies:0,direct:0,packed:0,walk:0,inferred:0,posts:0,clearance:Infinity,cast:0}
// Local decimetres along the clear part of two canopies without mapped
// footways. These are collision probes, not additions to the street map.
const corridors={
  '-1379647532':[[6142,10234],[6166,10448],[6071,10672]],
  '-1095282051':[[11592,5193],[11541,5267],[11663,5369]]
}
const {world,get,area}=district(),eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},
  gardenSteps:new GardenSteps(),groups:new Map(),obstacles:new Map(),ready:[],stats:{compile:0}
})
const read=path=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+path+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const skyline=JSON.parse(read('skyline')).skyline
const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3()
function cast(x,y,z,dy,meshes){
  const ray=new Ray(new Vector3(x,y,z),new Vector3(0,dy,0))
  stats.cast++
  let distance=Infinity
  for(const {p,i} of meshes)for(let j=0;j<i.length;j+=3){
    a.fromArray(p,3*i[j])
    b.fromArray(p,3*i[j+1])
    c.fromArray(p,3*i[j+2])
    if(ray.intersectTriangle(a,b,c,true,hit))distance=Math.min(distance,ray.origin.distanceTo(hit))
  }
  return y+dy*distance
}

function packedSheet(i,j,s,key){
  const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4)
  const mesh=buf.subarray(k+8),rows=registeredBuildings(i,j,mesh,n,size),{city}=outlook(buf)
  const occupied=new Set(city.index),p=Float32Array.from(city.position,(v,t)=>
    v/32+(t%3===0?s.x+600:t%3===2?s.z+600:0))
  return (site,m)=>{
    const [first,count]=site.span
    const span=rows.find(t=>t.first===first)
    const edited=Uint8Array.from(mesh)
    edited[first]^=1
    assert(!registeredBuildings(i,j,edited,n,size)?.some(q=>q.r?.[0]===m.id),'Wrong packed owner '+m.id)
    assert.equal(span.end,first+count)
    assert.deepEqual(span.r,m.r)
    for(let h=first;h<span.end;h++)assert(!occupied.has(h),'Stale packed mass '+m.id)
    const indices=[]
    for(let h=0;h<city.index.length;h+=3){
      const q=city.index[h]
      if(q<n||city.owner[q*2]!==Math.floor(m.x/60)||city.owner[q*2+1]!==Math.floor(m.z/60))continue
      indices.push(q,city.index[h+1],city.index[h+2])
    }
    assert(indices.length)
    stats.packed++
    return [{p,i:indices}]
  }
}

function directSheet(rows,i,j,m){
  const r=rows.find(t=>t[0]===m.id)
  assert.deepEqual({...r,5:m.r[5]},{...m.r})
  const city=blocks([[i,j,[r]]])
  const top=Math.max(...city.position.filter((v,k)=>k%3===1))
  const site=identitySite(m.r)
  assert(top>=site.level*.1-.01&&top<=site.level*.1+1.6,'Stale skyline '+m.id)
  stats.direct++
  return [{p:city.position,i:city.index}]
}

function verifySource(site,i,j){
  for(const edit of [r=>r[1][0]++,r=>r[2]++,r=>r[3]++,r=>r[6]++,r=>r[7]++,
    r=>r[9]='Revised',r=>r[10]=[[44,r[1]]],r=>r[12]=[55],r=>r[13]=[11],r=>r[14]=[8]]){
    const q=structuredClone(site.source)
    edit(q)
    const before=structuredClone(q),rows=[q]
    applyIdentities(i,j,rows)
    assert.deepEqual(rows,[before],'Stale override '+q[0])
  }
}

// Keep the two sets of sites independent, including pages that have both.
for(const [key,page] of [...Object.entries(identityPages),...Object.entries(pedestrianPages)]){
  const passage=pedestrianPages[key]===page
  const [i,j]=key.split('_').map(Number),s=get(key),coarse=unpackSheet(read('sheets/'+key))
  const sky=surveyBuildings(i,j,skyline.find(a=>a[0]===i&&a[1]===j)?.[2]||[])
  const packed=page.size&&packedSheet(i,j,s,key)
  for(const q of page.sites){
    verifySource(q,i,j)
    const id=q.source[0],r=s.b.find(t=>t[0]===id),site=identitySite(r)
    assert(site&&identitySite(coarse.b.find(t=>t[0]===id)),'Missed page '+id)
    assert.deepEqual(r[1],q.source[1])
    assert.equal(r[2],q.source[2])
    assert.equal(r[2]+r[3],q.level)
    assert.equal(r[9],q.title||'')
    assert.deepEqual(r[13],q.source[13])
    const m={...pathBounds(r[1],.1,s.x,s.z),s,r,id}
    area(m.x,m.z,260)
    if(q.levels){
      const p=profile(m)
      assert.equal(floorCount(p,r[3]*.1,r[7]),q.levels,'Shop levels '+id)
      assert.equal(Math.round(r[3]*.1/p.storey),q.levels,'Skyline levels '+id)
    }
    const far=q.span?packed(q,m):directSheet(sky,i,j,m)
    const canopy=r[6]===11,depth=q.depth??.197
    if(passage)passages.sites++
    // Only remove a second shop awning beneath an active measured cover.
    for(const [host] of q.fronts??[]){
      const shop=s.b.find(t=>t[0]===host)
      const lines=edges(corners(shop[1],s))
      const tagged=(e,house,sheet)=>{
        const unit={x:e.cx,z:e.cz,w:e.w}
        coveredBays({r:house,s:sheet,id:host},e,[unit])
        return !!unit.covered
      }
      const face=lines.find(e=>tagged(e,shop,s))
      assert(face,'No shop on measured edge '+host)
      const revised=structuredClone(shop)
      revised[1][0]++
      assert(!tagged(face,revised,s))
      assert(!tagged(face,shop,{...s,b:[q.source]}))
      passages.shopfronts++
    }
    const probes=[]
    if(canopy)for(const road of world.segments(m.x,m.z,156)){
      if(road.k!==12||road.flags&6)continue
      for(let t=.09;t<road.len;t+=.19){
        const cx=road.ax+road.tx*t,cz=road.az+road.tz*t
        if(!within(r[1],cx-s.x,cz-s.z,.1))continue
        // The original centreline passes through the edge of the
        // adjoining building on these two 1.56 m paths. Test a fixed
        // parallel course within the actual footpath at every sample.
        const offset=road.id===434946941||road.id===1247940244?-.35:0
        const x=cx+road.tz*offset,z=cz-road.tx*offset
        assert(road.half>=Math.abs(offset)+.22&&within(r[1],x-s.x,z-s.z,.1))
        const [u,v]=toVilla(x,z),y=world.terrain(x,z)
        // Two passages end at the door of a larger, intact building.
        // The final mapped points enter that footprint or its clearance.
        const host=id===-1214223590?3696157:id===-982144726?5060649:null
        if(host&&world.blocked(x,z,.22,m=>m.id===host)){
          assert(world.blocked(x,z,.22))
          passages.contacts++
          continue
        }
        eye.x=u
        eye.z=v
        const foot=app.floor(u,v,y-home.alt)
        assert(!world.blocked(x,z,.02),'Obstructed footpath '+id)
        assert(!app.blocked(u,v,foot),'Blocked player '+id)
        const clear=identityTop(site,x,z)-(q.depth??.242)-(foot+home.alt)
        assert(clear>(q.depth?1.93:2.17),'Low soffit '+id+' '+clear)
        if(passage){
          passages.footway++
          passages.clearance=Math.min(passages.clearance,clear)
        }
        stats.clearance=Math.min(stats.clearance,clear)
        probes.push([x,z])
      }
    }
    stats.walk+=probes.length
    const line=corridors[id]
    if(line)for(let n=1;n<line.length;n++){
      const [a,c]=line[n-1],[u,v]=line[n]
      const steps=Math.ceil(Math.hypot(a-u,c-v)/1.9)
      for(let k=0;k<=steps;k++){
        const x=s.x+.1*(a+(u-a)*k/steps),z=s.z+.1*(c+(v-c)*k/steps)
        assert(within(r[1],x-s.x,z-s.z,.1),'Outside canopy '+id)
        assert(!world.blocked(x,z,.02),'Blocked centre '+id)
        const [X,Z]=toVilla(x,z),foot=app.floor(X,Z,world.terrain(x,z)-home.alt)
        assert(!app.blocked(X,Z,foot),'Blocked passage '+id)
        assert(identityTop(site,x,z)-.242-foot-home.alt>2.17)
        probes.push([x,z])
        stats.inferred++
      }
    }
    const pt=probes[probes.length>>1]
    if(canopy){
      assert(pt,'Missing walk '+id)
      stats.canopies++
      const [x,z]=pt,y=identityTop(site,x,z)
      assert(Math.abs(cast(x,y+.45,z,-1,far)-y)<.021,'Missing far roof '+id)
      assert(Math.abs(cast(x,y-.45,z,1,far)-(y-depth))<.021,'Missing far soffit '+id)
    }
    for(const level of [0,1,2]){
      const batch=new District(world,m.x-.01,m.z-.01,.02,level,1)
      homes(batch)
      const packet=batch.finish()
      const ymax=Math.max(...packet.parts.map(({p})=>Math.max(...p.filter((v,k)=>k%3===1))))
      const expected=site.vault?Math.max(...site.vault.top.map(v=>v[1])):(q.crest??q.level)*.1
      if(!q.slope)assert(ymax>expected-.02&&ymax<expected+1.7,'Wrong street height '+id+' '+ymax)
      if(q.source[9])assert(packet.labels.every(t=>t[0]!==q.source[9]),'Stale lettering '+id)
      if(!canopy)continue
      assert(!packet.labels.length&&!packet.gardenSteps?.length)
      const posts=level<2&&site.posts?site.posts.reduce((s,[,n])=>s+n,0):0
      assert.equal(packet.solids.length,posts)
      if(!level)stats.posts+=posts
      if(passage&&level===0&&posts){
        app.groups.set(id,packet)
        app.reindex=true
        app.apply()
        for(const [x,z] of [...packet.solids,...probes]){
          const [u,v]=toVilla(x,z)
          eye.x=u+.44;eye.z=v+.44
          const column=packet.solids.some(([a,b])=>a===x&&b===z)
          const y=app.floor(u,v,world.terrain(x,z)-home.alt)
          assert.equal(app.blocked(u,v,y),column,'Column collision '+id)
          if(column)passages.columns++
        }
        app.groups.clear()
        app.obstacles.clear()
      }
      for(const [x,z] of packet.solids){
        assert(within(r[1],x-s.x,z-s.z,.1),'Stray post '+id)
        for(const [u,v] of probes)assert(Math.hypot(x-u,z-v)>.52,'Blocked post '+id)
      }
      const [x,z]=pt,y=identityTop(site,x,z),X=x-batch.ox,Z=z-batch.oz
      assert(Math.abs(cast(X,y+.45,Z,-1,packet.parts)-y)<.002,'Missing roof '+id)
      assert(Math.abs(cast(X,y-.45,Z,1,packet.parts)-(y-depth))<.002,'Missing soffit '+id)
    }
    stats.sites++
  }
}

for(const [key,id,level] of [['1_-2',3973249,662],['1_-8',3797280,383],['0_-1',-867897491,410],
  ['0_-1',4985259,405],['1_0',3919906,468],['1_0',3919587,363]]){
  const r=get(key).b.find(q=>q[0]===id)
  assert.equal(Math.max(r[4],...(r[10]||[]).map(v=>v[0])),level,'Actual tower changed '+id)
}
assert(stats.sites>=9&&stats.direct>=6&&stats.packed>=3&&stats.walk>=2000)
assert(passages.sites===16&&passages.shopfronts===10&&passages.footway>=4540&&passages.contacts<=17)
assert(passages.columns===149&&passages.clearance>1.94)
console.log(stats,passages)
