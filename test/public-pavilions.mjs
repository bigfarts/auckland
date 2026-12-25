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
import {unpackSheet} from '../src/auckland/archive.js'
import {pavilionPages} from '../src/auckland/architecture-pavilion-data.js'
import {applyPavilions,pavilionRanges,pavilionSurvey} from '../src/auckland/architecture-pavilion-plan.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {containerShell} from '../src/auckland/architecture-container.js'
import {retractableShell} from '../src/auckland/architecture-retractable.js'
import {walkingProbe} from './open-paving-probes.mjs'

const {get,world,area}=district()
const plaza=walkingProbe(world,area)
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

function canopy(m,level,mesh){
  const {r,s}=m,q=pavilionSurvey(r).awning,ring=corners(r[1],s)
  const b=new District(world,mesh.x,mesh.z,60,level,1)
  assert(retractableShell(b,m))
  const detail=b.finish()
  if(q.glazed){
    const arms=detail.solids.filter(p=>p[2]<.12&&p[3]<.12)
    assert.equal(arms.length,3)
    assert.equal(detail.solids.length-arms.length,m.id===-165243322648?2:1)
    for(const solid of detail.solids){
      assert(mesh.solids.some(a=>a.every((v,i)=>v===solid[i])))
    }
    const glass=detail.parts.find(p=>p.id==='screenGlass')
    positions(glass.p,glass.i,ring,mesh.x,mesh.z,1,22.03,22.16)
    assert(detail.parts.reduce((n,p)=>n+p.i.length/3,0)<[690,650,380][level])
    return
  }
  assert.equal(detail.solids.length,2*(q.bays+1))
  for(const solid of detail.solids){
    assert(mesh.solids.some(a=>a.every((v,i)=>v===solid[i])))
    assert(solid[2]<.07&&solid[3]<.07)
  }
  const triangles=detail.parts.reduce((n,p)=>n+p.i.length/3,0)
  assert(triangles<[720,418,324][level])
  for(const p of detail.parts)assert(p.p.every(Number.isFinite))
  const painted=mesh.parts.find(p=>p.id==='paint')
  positions(painted.p,painted.i,ring,mesh.x,mesh.z,1,6.099,6.801)
  assert(!world.blocked(m.x,m.z,.25),'Closed beneath the cover')
  assert(!world.blocked(1128.3,-1480.8,.25),'Ghost house on Market Square')
  assert(world.blocked(1121,-1462,.25),'Lost adjacent venue')
}

for(const [key,page] of Object.entries(pavilionPages)){
  const s=get(key),archive=read('outlook/'+key),city=outlook(archive,false).city
  const start=16+14*archive.readUInt32LE(8),p=archive.subarray(start+8)
  const n=archive.readUInt32LE(start),size=archive.readUInt32LE(start+4)
  const raw=read('sheets/'+key),original=JSON.parse(raw.subarray(-raw.readUInt32LE(16))).b
  const light=unpackSheet(raw)
  for(const site of page.sites){
    const id=site.r[0],r=s.b.find(q=>q[0]===id)
    assert.deepEqual(r,site.r)
    assert.deepEqual(light.b.find(q=>q[0]===id),site.r)
    assert.equal(pavilionSurvey(r),site)
    const [first,len]=site.span
    const lookup=()=>registeredBuildings(s.i,s.j,p,n,size)?.find(q=>q.first===first)
    assert.deepEqual(lookup(),{first,end:first+len,r})
    assert(!city.index.some(i=>i>=first&&i<first+len))
    p[first]^=1
    assert(!lookup(),'Changed span must survive')
    p[first]^=1
    const ranges=pavilionRanges(s.i,s.j,[{first,end:first+len,r}])
    assert(!ranges.slice(2).some(q=>q[0]===first))
    if(page.sites.length===1)assert.equal(ranges.length,2)
    const old=[id,original.find(q=>q[0]===id)[1],...site.original]
    function attempt(change={},extra=[],a=s.a){
      const q=Object.assign(structuredClone(old),change)
      const objects={b:[q,...extra],a,d:s.d}
      if(site.host)objects.b.push(s.b.find(q=>q[0]===site.host[0]))
      if(site.neighbour)objects.b.push(s.b.find(q=>q[0]===site.neighbour[0]))
      applyPavilions(s.i,s.j,objects)
      return objects.b[0]
    }
    assert.deepEqual(attempt(),r)
    assert.deepEqual(attempt({},[],[]),old)
    if(site.host){
      const data={a:s.a,b:[structuredClone(old)]}
      applyPavilions(s.i,s.j,data)
      assert.deepEqual(data.b,[old])
    }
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
      if(site.awning)canopy(m,level,mesh)
    }
    // Leave the waterfront, pass beneath the cover and return through
    // the clear eastern bay. No claim about legal access beyond mapped paving.
    if(id===4034185)plaza.walk(s,old,{7:[22639,18070,22467,18561,22621,18615,22793,18125]},53)
    count++
  }
}
assert(plaza.stats().maxStep<.03)
console.log({pavilions:count,verifiedCorners:vertices,...plaza.stats()})
