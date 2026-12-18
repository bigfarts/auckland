// node test/architecture-folds.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {retailWalk} from '../src/auckland/architecture-walk.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {hallRoof} from '../src/auckland/architecture-podium.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {foldPages} from '../src/auckland/architecture-fold-pages.js'
import {oldFolds,ridgeProfiles,ridgePlan} from '../src/auckland/architecture-fold-plan.js'

const atlas=district()
const {world}=atlas
const types=[0,0,0,0]
let vertices=0,checks=0,profiles=0,triangles=0,area=0,hydrated=0,highest=0
const cross=(a,b,c)=>(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])

function profile(m,r,params){
  const {x,z,s,id}=m,ring=corners(r[1],s),lines=edges(ring)
  const wall=(r[2]+r[3])*.1,summit=(r[2]+r[4])*.1
  const roof=ridgePlan(m,wall,summit)
  assert(roof,'Near profile unavailable '+id)
  assert.equal(roof.folded,true)
  const shifted=m.r.slice()
  shifted[1]=m.r[1].slice()
  shifted[1][0]++
  assert(!ridgePlan({...m,r:shifted},wall,summit),'Changed source should win')
  const size=Math.abs(lines.reduce((v,e)=>v+(e.x-x)*(e.v-z)-(e.z-z)*(e.u-x),0))*.5
  let cover=0
  // Each strip covers exactly its part of the clipped polygon and its
  // interpolated vertices lie on the same physical roof as its fascia.
  const capture={level:3,mode:19,line(){},face(key,colour,a,b,c,d,uv){
    assert(Number.isInteger(colour)&&colour>0&&colour<=0xffffff,'Unpacked colour '+id)
    if(key!=='growPane'&&key!=='archIron')return
    assert(uv.every(Number.isFinite))
    const w=cross(a,b,c)+(d?cross(a,c,d):0)
    assert(w>=-.000001,'Inverted cap '+id)
    cover+=.5*w
    vertices+=d?4:3
    for(const [x,y,z] of d?[a,b,c,d]:[a,b,c]){
      assert(Math.abs(y-roof(x,z))<.00001)
      assert(y>=wall-.0001&&y<=summit+.0001)
    }
  }}
  const h=hallRoof(capture,m,ring,[],lines,wall,summit,r[8],r[5])
  assert(h.folded)
  assert(Math.abs(cover-size)<.005,'Incorrect roof coverage '+[id,cover,size])
  area+=cover
  for(const e of lines){
    const cuts=h.bends(e)
    const get=t=>h(e.x+(e.u-e.x)*t,e.z+(e.v-e.z)*t)
    assert(cuts[0]===0&&cuts.at(-1)===1)
    for(let k=1;k<cuts.length;k++){
      const a=cuts[k-1],b=cuts[k]
      assert(a<b)
      assert(Math.abs(get((a+b)*.5)-(get(a)+get(b))*.5)<.001,'Missed valley '+id)
      checks++
    }
  }

  // The walking renderer can use a separately surveyed line of shopfronts.
  const walk=retailWalk(m,world)
  const indoor=walk.fronts?walk.lines:lines
  const footprint=Math.abs(indoor.reduce((v,e)=>v+(e.x-x)*(e.v-z)-(e.z-z)*(e.u-x),0))*.5
  for(const level of [0,1,2]){
    const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,level,1)
    withSeed(hash(x,z,id),()=>commercial(b,m,ring,edges(ring),r[2]*.1,null,r[5]))
    const parts=b.finish().parts
    const roofs=parts.filter(p=>p.id==='archIron'||p.id==='growPane')
    assert(roofs.length,'No roof '+[id,level])
    // The glasshouse builder works in a rotated frame. Verify its real
    // streamed coordinates, including triangle tips at clipped corners.
    let near=0
    for(const {p,i} of roofs){
      const point=k=>[p[k*3]+b.ox,p[k*3+1],p[k*3+2]+b.oz]
      const matches=([x,y,z])=>Math.abs(y-roof(x,z))<.002
      for(let k=0;k<i.length;k+=3){
        const a=point(i[k]),d=point(i[k+1]),c=point(i[k+2])
        if(matches(a)&&matches(d)&&matches(c))near+=cross(a,d,c)*.5
      }
    }
    assert(Math.abs(near-footprint)<.04,'Street coverage '+[id,level,near,footprint])
    if(roof.nursery)assert(!parts.some(q=>q.id==='housePane'||q.id==='storeGlass'))
    if(roof.clerestory||roof.nursery)assert(parts.some(q=>q.id==='growPane'))
    let count=0
    for(const q of parts){
      assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite),'Non-finite packet '+[id,level,q.id])
      assert(q.i.length%3===0&&q.i.every(k=>k<q.p.length/3))
      count+=q.i.length/3
    }
    highest=Math.max(highest,count)
    triangles+=count
  }
  types[params[4]]++
  profiles++
}

for(const [key,page] of Object.entries(foldPages)){
  const [i,j]=key.split('_').map(Number)
  const s=atlas.get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const rows=page.slice(2)
  const packing=blocks([[i,j,rows.map(r=>r[4])]])
  assert(packing.position.every(Number.isFinite),'Far position '+key)
  assert(packing.index.every(k=>k<packing.position.length/3))
  const far=gunzipSync(Buffer.from(readFileSync('Auckland-data/outlook/'+key+'.js','utf8').split('"')[3],'base64'))
  const o=16+14*far.readUInt32LE(8),n=far.readUInt32LE(o),size=far.readUInt32LE(o+4)
  const p=far.subarray(o+8)
  const found=oldFolds(i,j,p,n,size,null)
  const roof=outlook(far).city
  const used=new Uint8Array(roof.position.length/3)
  for(const k of roof.index){
    assert(k<used.length)
    used[k]=1
  }
  if(n===page[0]&&size===page[1]){
    const expected=rows.filter(r=>r[1]).length
    assert.equal(found?.length||0,expected)
    for(const {first,end} of found||[]){
      assert(!used.subarray(first,end).includes(1),'Historical roof retained '+key)
      hydrated++
    }
    assert.equal(oldFolds(i,j,p,n+1,size,null),null)
  }
  for(const [,,,params,r] of rows){
    const id=r[0],live=s.b.find(q=>q[0]===id)
    assert.deepEqual(live[1],r[1])
    assert.deepEqual(live[13]||[],r[13]||[])
    profile({...pathBounds(r[1],.1,s.x,s.z),r:live,id,s},r,params)
  }
}
assert(profiles===ridgeProfiles.size)
console.log({profiles,types,hydrated,checks,area:Math.round(area),vertices,triangles,highest})
