// node test/public-pavilions.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {pathBounds} from '../src/auckland/world.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {pavilionPages} from '../src/auckland/architecture-pavilion-data.js'
import {applyPavilions,pavilionRanges,pavilionSurvey} from '../src/auckland/architecture-pavilion-plan.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {containerShell} from '../src/auckland/architecture-container.js'

const {get,world,area}=district()
const read=page=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+page+'.js','utf8').split('"')[3],'base64'))
let count=0,vertices=0

function positions(p,index,ring,ox,oz,scale,lo,hi){
  const pending=new Set(ring)
  for(const n of index){
    const x=ox+p[n*3]/scale,y=p[n*3+1]/scale,z=oz+p[n*3+2]/scale
    if(y<lo||y>hi)continue
    for(const q of pending)if(Math.hypot(q[0]-x,q[1]-z)<.031)pending.delete(q)
  }
  assert(!pending.size,'Missing corners '+[...pending])
  vertices+=ring.length
}

function kiosk(m,level,mesh){
  const {r,s}=m,q=pavilionSurvey(r),service=q.container
  const ring=corners(r[1],s),walls=edges(ring),e=walls[service.edge]
  const b=new District(world,mesh.x,mesh.z,60,level,1)
  assert(containerShell(b,m,ring,walls,r[2]*.1))
  const detail=b.finish()
  const signs=mesh.labels.filter(q=>q[9]==='marquee')
  assert.equal(signs.length,level===2?0:1)
  assert(!mesh.labels.some(q=>String(q[0]).toLowerCase().includes('container in the square')))
  if(level<2){
    const [text,x,y,z,yaw,width]=signs[0]
    assert.equal(text,'BAR & CAFE')
    assert(Math.hypot(x+mesh.x-e.cx,z+mesh.z-e.cz)<.06&&width<e.w)
    assert(y>24.48&&y<25.62&&Math.abs(yaw-e.yaw)<1e-6)
  }
  const triangles=detail.parts.reduce((n,p)=>n+p.i.length/3,0)
  assert(triangles<[2400,510,95][level])
  for(const p of detail.parts)assert(p.p.every(Number.isFinite))
  const roof=detail.parts.find(p=>p.id==='archIron')
  positions(roof.p,roof.i,ring,mesh.x,mesh.z,1,23.8,25.03)
  assert(world.blocked(m.x,m.z,.17))
  assert(!world.blocked(e.cx+e.nx*.79,e.cz+e.nz*.79,.21))
  assert(!world.blocked(1193.8,-450.7,.17),'Ghost at former corner')
}

for(const [key,page] of Object.entries(pavilionPages)){
  const s=get(key),archive=read('outlook/'+key),city=outlook(archive,false).city
  const start=16+14*archive.readUInt32LE(8),p=archive.subarray(start+8)
  const n=archive.readUInt32LE(start),size=archive.readUInt32LE(start+4)
  const raw=read('sheets/'+key),original=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  for(const site of page.sites){
    const id=site.r[0],r=s.b.find(q=>q[0]===id)
    assert.deepEqual(r,site.r)
    assert.equal(pavilionSurvey(r),site)
    const [first,len]=site.span
    const lookup=()=>registeredBuildings(s.i,s.j,p,n,size)?.find(q=>q.first===first)
    assert.deepEqual(lookup(),{first,end:first+len,r})
    assert(!city.index.some(i=>i>=first&&i<first+len))
    p[first]^=1
    assert(!lookup(),'Changed span must survive')
    p[first]^=1
    assert.equal(pavilionRanges(s.i,s.j,[{first,end:first+len,r}]).length,2)
    const old=[id,original.find(q=>q[0]===id)[1],...site.original]
    function attempt(change={},extra=[],a=s.a){
      const q=Object.assign(structuredClone(old),change)
      const objects={b:[q,...extra],a,d:s.d}
      if(site.host)objects.b.push(s.b.find(q=>q[0]===site.host[0]))
      applyPavilions(s.i,s.j,objects)
      return objects.b[0]
    }
    assert.deepEqual(attempt(),r)
    assert.deepEqual(attempt({},[],[]),old)
    assert.deepEqual(attempt({},[[101,r[1],r[2]]]),old)
    for(const change of [{9:'New tenant'},{2:17},{6:2},{12:[0]},{13:[2]},{1:r[1]}])
      assert.deepEqual(attempt(change),Object.assign(structuredClone(old),change))
    const {x,z}=pathBounds(r[1],.1,s.x,s.z)
    const ring=corners(r[1],s)
    positions(city.position,city.index,ring,s.x+600,s.z+600,32,r[2]*.1+1.68,(r[2]+r[4])*.1+.04)
    area(x,z,375)
    const m=[...world.houses(x,z,.05)].find(q=>q.id===id)
    assert(m)
    for(const level of [0,1,2]){
      const tile=new District(world,60*Math.floor(x/60),60*Math.floor(z/60),60,level,1)
      homes(tile)
      const mesh=tile.finish()
      if(site.container)kiosk(m,level,mesh)
    }
    count++
  }
}
console.log({pavilions:count,verifiedCorners:vertices})
