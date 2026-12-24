// node test/architecture-bands.mjs [reserved.json [baseline-checkout]]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {Ray,Vector3} from '../vendor/three/three.core.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {stoopHeight} from '../src/auckland/architecture-steps.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {gardenPath} from '../src/auckland/streetscape-garden.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {Stream} from '../src/auckland/stream.js'
import {district} from './district.mjs'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {bandPages,bandSpans} from '../src/auckland/architecture-band-data.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'

const samples=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[]
const load=async name=>import(pathToFileURL(resolve(process.argv[3],'src/auckland/'+name+'.js')).href)
const raw=(where,key)=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+where+'/'+key+'.js',
  import.meta.url),'utf8').split('"')[3],'base64'))
const {world,area}=district()
const eye={}
const app=Object.assign(Object.create(Stream.prototype),{
  world,view:{camera:{position:eye}},marina:{},traffic:{used:false},trains:{},gardenSteps:new GardenSteps()
})
const stats={shells:0,gables:0,windows:0,doors:0,stairs:0,probes:0,maxRise:0}
const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3()
const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
function height(mesh,x,z){
  ray.origin.set(x,80,z)
  let y=-Infinity
  for(const {p,i} of mesh)for(let j=0;j<i.length;j+=3){
    A.fromArray(p,i[j]*3)
    B.fromArray(p,i[j+1]*3)
    C.fromArray(p,i[j+2]*3)
    if(ray.intersectTriangle(A,B,C,true,hit))y=Math.max(y,hit.y)
  }
  return y
}
function skyline(city,s,owner){
  const p=Float64Array.from(city.position),idx=[]
  for(let j=0;j<city.index.length;j+=3){
    const t=city.index[j]
    if((city.colour[t*4+3]&127)!==19||city.owner[2*t]!==owner[0]||city.owner[2*t+1]!==owner[1])continue
    idx.push(t,city.index[j+1],city.index[j+2])
  }
  if(city.position instanceof Int16Array)for(let k=0;k<p.length;k++)
    p[k]=p[k]/32+(k%3===0?s.x+600:k%3===2?s.z+600:0)
  assert(idx.length>0)
  return [{p,i:idx}]
}
const errors={before:[],shared:[],walk:[],packed:[],direct:[]}
async function prior(key,id){
  const {unpackSheet}=await load('archive')
  const {corners,edges}=await load('roofs')
  const {residence}=await load('architecture-residence')
  const {roofColour}=await load('homes')
  const {pathBounds}=await load('world')
  const s=unpackSheet(raw('sheets',key),false,raw('roofs',key))
  const r=s.b.find(v=>v[0]===id)
  const m={id,s,r,...pathBounds(r[1],.1,s.x,s.z)}
  const b=new District(world,m.x-30,m.z-30,60,0,1),path=corners(r[1],s)
  withSeed(hash(m.x,m.z,m.id),()=>residence(b,m,path,edges(path),r[2]*.1,null,roofColour(r[5])))
  const parts=b.finish().parts.filter(q=>q.id==='archIron'||q.id==='panTiles')
  assert(parts.length)
  return (x,z)=>height(parts,x-b.ox,z-b.oz)
}

for(const [key,page] of Object.entries(bandPages)){
  const [i,j]=key.split('_').map(Number)
  const panorama=outlook(raw('outlook',key)).city
  for(const plan of page.plans){
    const x=(plan.owner[0]+.5)*60,z=(plan.owner[1]+.5)*60
    area(x,z,172)
    const m=[...world.houses(x,z,100)].find(q=>q.id===plan.id)
    assert(m)
    assert.equal(bandSurvey(m.r),plan)
    const edit=m.r.slice()
    edit[1]=edit[1].slice()
    edit[1][0]++
    assert.equal(bandSurvey(edit),undefined)
    for(const [id] of page.drop)assert(!m.s.b.some(r=>r[0]===id))
    const archived=bandSpans[key].slice(2).find(span=>span[3]?.[0]===m.id)[3]
    const city=blocks([[i,j,[archived]]])
    const packed=skyline(panorama,m.s,plan.owner),direct=skyline(city,m.s,plan.owner)
    const before=process.argv[3]&&await prior(key,m.id)
    const path=corners(m.r[1],m.s),levels=openingHeight(m,edges(path))
    const pts=path.slice()
    for(let k=0;k<plan.extra.length;k+=2)pts.push([m.s.x+plan.extra[k]*.1,m.s.z+plan.extra[k+1]*.1])
    for(const [a,b,c,d,heel,peak,gable] of plan.wing){
      const [x,z]=[0,1].map(k=>(pts[a][k]+pts[b][k]+pts[c][k]+pts[d][k])/4)
      const y=gable?peak*.01:(heel+peak)*.005
      assert(Math.abs(levels(x,z)+m.r[2]*.1-y)<.033)
      assert(Math.abs(height(packed,x,z)-y)<.053)
      assert(Math.abs(height(direct,x,z)-y)<.033)
      stats.gables+=gable
      stats.shells++
    }
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
    const f=frontage(b,m),units=f.units
    assert.equal(units?.length,plan.trace.flatMap(q=>q[1]).filter(q=>q.door).length)
    stats.doors+=units.length
    stats.windows+=plan.trace.flatMap(q=>q[1]).reduce((n,o)=>n+o.windows.length,0)
    homes(b)
    const yard=frontagePlan(b,m)
    for(const q of [yard,...yard?.terraces||[]])if(q?.entry)gardenPath(b,q)
    const data=b.finish()
    for(const q of data.parts){
      for(const a of [q.p,q.n,q.c,q.u])assert(a.every(Number.isFinite))
    }
    const roofs=data.parts.filter(q=>q.id==='archIron')
    assert(roofs.length)
    for(const [id,x,z,target] of samples)if(id===plan.id){
      const y=height(roofs,x-b.ox,z-b.oz)
      errors.walk.push(Math.abs(y-target))
      errors.packed.push(Math.abs(height(packed,x,z)-target))
      errors.direct.push(Math.abs(height(direct,x,z)-target))
      if(before){
        const previous=before(x,z)
        errors.before.push(Math.abs(previous-target))
        if(Number.isFinite(previous))errors.shared.push(Math.abs(y-target))
      }
    }
    app.gardenSteps.rebuild([data])
    const solids=data.solids.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
    app.obstacles={get:()=>solids}
    for(const {steps:s,door} of units){
      const {count,run,rise,e,depth,y,base}=s
      assert(Math.abs(s.x-door.t)<1e-6)
      const point=(t,a=0)=>[door.x+e.nx*t+e.nz*a,door.z+e.nz*t-e.nx*a]
      // Follow the tread axis on a turning landing. The straight-ahead
      // line passes through the front rail of a side-entry court.
      const turn=s.turn||0
      const at=(t,side=0)=>turn?point(s.originZ-turn*side,turn*t):point(t,side)
      const start=turn?(s.originX-s.x)*turn:depth
      for(let k=0;k<=count;k++){
        const [x,z]=at(start+(k?k-.5:-.5)*(run||.2))
        const h=base+y-k*rise
        assert(Math.abs(stoopHeight(world,m,x,z)-h)<.001)
        const paint=data.parts.filter(q=>q.id==='paint')
        assert(Math.abs(height(paint,x-b.ox,z-b.oz)-h)<.021,'Missing tread '+door.x)
        stats.stairs++
      }
      const entry=turn?0:.435,end=start+count*run+.13
      for(const sign of [1,-1])for(const side of [0,-.163,.163]){
        let prior=null
        const count=Math.ceil((end-entry)/.041)
        for(let t=0;t<=count;t++){
          const [x,z]=at(entry+(end-entry)*(sign===1?t:count-t)/count,side)
          const [u,v]=toVilla(x,z)
          const h=app.floor(u,v,prior),walking=stoopHeight(world,m,x,z)
          if(walking!=null)assert(Math.abs(h+home.alt-walking)<.018,'Landing height '+[x,z])
          if(prior!=null){
            const jump=Math.abs(h-prior)
            assert(jump<.21,'Abrupt step '+[x,z,jump])
            assert(!app.blocked(u,v,prior),'Obstructed '+[x,z])
            stats.maxRise=Math.max(stats.maxRise,jump)
          }
          eye.x=u
          eye.z=v
          prior=h
          stats.probes++
        }
      }
    }
  }
}
assert.equal(stats.windows,40)
assert.equal(stats.doors,13)
assert.equal(stats.gables,8)
console.log('Connected homes',stats)
for(const [source,v] of Object.entries(errors))if(v.length){
  v.sort((a,b)=>a-b)
  const hits=v.filter(Number.isFinite),at=f=>hits[Math.floor(f*hits.length)]
  console.log(source,{rays:v.length,hits:hits.length,median:at(.5),mean:hits.reduce((a,b)=>a+b)/hits.length,p90:at(.9)})
  if(source!=='before'&&source!=='shared'){
    assert.equal(v.length,samples.length)
    assert(hits.length>.99*v.length&&at(.9)<.15)
  }
}
