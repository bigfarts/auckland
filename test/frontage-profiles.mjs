// Read and validate every profile against its published parcel segment.
// No source imagery, loader or diagnostic flight tiles are required here.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {boundaries,frontageFences} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import profiles from '../src/auckland/streetscape-profile-data.js'

const count={pages:0,screens:0,open:0,crossings:0}
function lines(s){
  const world={near:()=>[s]}
  return [...lotLines(world,s.x+600,s.z+600,601,0)]
}
for(const key in profiles){
  const [i,j]=key.split('_').map(Number)
  const parcels=gunzipSync(Buffer.from(readFileSync('Auckland-data/parcels/'+key+'.js','utf8').split('"')[3],'base64'))
  const s={i,j,x:i*1200,z:j*1200,parcels}
  const rows=lines(s)
  let observed=0
  for(const p of rows){
    if(!p.frontHint)continue
    observed++
    assert.equal(p.k,1)
    assert(!p.join&&!p.height&&!p.coping)
    assert(p.length>=6.4-1e-5&&p.length<=30+1e-5)
    if(p.frontHint===1){
      count.open++
      continue
    }
    const height=(p.frontHint&63)*.04
    assert(height>=.72&&height<=2.2)
    count.screens++
    if(p.frontHint>255){
      const lo=(p.frontHint>>8&255)/8,hi=(p.frontHint>>>16)/8
      assert(lo>=0&&hi<=p.length+.063&&hi-lo>=2.19&&hi-lo<=7.05)
      count.crossings++
    }
  }
  assert(observed>0,'No profile attached in '+key)
  // Same index but a different boundary. The modified page must fail
  // closed, and a fresh decode of the original must stay usable.
  if(count.pages%61===0){
    const p=rows.find(r=>r.frontHint)
    const changed=Buffer.from(parcels)
    let k=0
    for(;k<changed.length;k+=10)if(changed[k+8]===1&&
      changed.readInt16LE(k)===Math.round((p.ax-s.x)*20)&&
      changed.readInt16LE(k+2)===Math.round((p.az-s.z)*20)&&
      changed.readInt16LE(k+4)===Math.round((p.bx-s.x)*20)&&
      changed.readInt16LE(k+6)===Math.round((p.bz-s.z)*20))break
    assert(k<changed.length)
    changed[k]^=1
    assert(!lines({...s,parcels:changed}).some(q=>q.frontHint))
    assert.equal(lines({...s}).filter(q=>q.frontHint).length,observed)
  }
  count.pages++
}
console.log(count)
assert.deepEqual(count,{pages:788,screens:17100,open:6102,crossings:1732})

// Measured low, high, painted, open and set-back property lines. Exercise
// the actual near and medium workers and the planting clearance geometry.
const samples=[
  [22890,4770,4161068,1.48],
  [11370,38430,5359556,1.04,true],
  [10830,18330,4227594,1.04],
  [4590,11670,4108747,1.68,true],
  [-24990,-19650,5203453,0],
  [15450,15210,-1102479989,1.24],
  [11910,17250,4196117,1.12],
  [-272,2878,3967893,1.28,true],
  [7470,14070,4149324,1.08],
  [8142,12648,4085490,1.52],
  [13170,17250,4192313,1.72],
  [22890,4770,4161005,.92],
  [-6931,5488,3707420,2.2]
]
const {world,area}=district()
let paths=0,spans=0
for(const [x,z,id,height,cut] of samples){
  area(x,z,330)
  const owner=[...world.houses(x,z,92)].find(m=>m.id===id)
  assert(owner,'Missing owner '+id)
  for(const level of [0,1]){
    const b=new District(world,x-30,z-30,60,level,1)
    const front=frontagePlan(b,owner),p=front.lot.guide
    const hint=p.frontHint
    assert.equal(!!(hint>>>8),!!cut)
    assert.equal(hint===1?0:(hint&63)*.04,height)
    const on=(a,c)=>Math.abs((a-p.x)*p.tz-(c-p.z)*p.tx)<.005&&
      Math.abs((a-p.x)*p.tx+(c-p.z)*p.tz)<p.length*.5+.01
    const fitted=frontageFences(b,5).filter(span=>on(span.ax,span.az)&&on(span.bx,span.bz))
    if(height){
      assert(fitted.length&&fitted.every(s=>s.height===height),'Planning mismatch '+id)
      spans+=fitted.length
    }else assert.equal(fitted.length,0,'Invented wall on open ground')
    boundaries(b,survey(b,31))
    const clear=(u,v,margin)=>{
      for(const [a,c,w,d,r] of b.obstacles){
        const along=(u-a)*Math.cos(r)-(v-c)*Math.sin(r)
        const depth=(u-a)*Math.sin(r)+(v-c)*Math.cos(r)
        assert(Math.abs(along)>w+margin||Math.abs(depth)>d+margin,'Blocked site '+id)
      }
    }
    if(cut){
      const start=(hint>>8&255)/8,end=(hint>>>16)/8
      for(let t=start+.46;t<end-.46;t+=.13)clear(p.ax+t*p.tx,p.az+t*p.tz,.22)
    }
    for(const link of front.paths){
      const at=(a,c)=>(a-p.x)*p.tz-(c-p.z)*p.tx
      const a=at(link.ax,link.az),c=at(link.bx,link.bz)
      if(a*c>0||a===c)continue
      const t=a/(a-c)
      clear(link.ax+t*(link.bx-link.ax),link.az+t*(link.bz-link.az),.317)
      paths++
    }
    for(const mesh of b.finish().parts){
      assert(mesh.p.every(Number.isFinite)&&mesh.u.every(Number.isFinite))
      assert(mesh.i.every(v=>v<mesh.p.length/3))
    }
  }
}
assert(paths>=30&&spans>=24)
console.log({paths,spans})
