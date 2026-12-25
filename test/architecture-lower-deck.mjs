// Optional argument is the return set from scripts/auckland/lower-decks.py.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {readFootways} from './district-footways.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {within} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {lowerDeck,deckApron,deckPaving,deckWalk} from '../src/auckland/architecture-lower-deck-plan.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {elevations,onSlope} from '../src/auckland/contours.js'
import {parkingGrades} from '../src/auckland/terrain-parking.js'
import {gradeFootways} from '../src/auckland/terrain-footways.js'
import {schoolGrade} from '../src/auckland/school-levels.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

const read=path=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+path+'.js',import.meta.url),'ascii').split('"')[3],'base64'))
const {area,get,world}=district()
area(1680,-1100,280)
const key='1_-1',sheet=get(key)
const host=[...world.houses(1660,-1100,60,true)].find(m=>m.id===3973360)
const plan=lowerDeck(host.r)
assert(plan&&sheet.b.filter(lowerDeck).length===1)
const skyline=JSON.parse(read('skyline')).skyline
const upper=skyline.find(([i,j])=>i===1&&j===-1)[2].find(q=>q[0]===host.id)
assert.equal(lowerDeck(upper),plan)
for(const k of [0,1,2,3,4,10,11]){
  const copy=structuredClone(host.r)
  if(k===1)copy[1][0]++
  else if(k===10)copy[10][0][0]++
  else if(k===11)copy[11][0][0]++
  else copy[k]++
  assert(!lowerDeck(copy))
}


// Both walking and outlook masks use the exact signed kerb and deck.
// The dark area under the awning and beside the path is also paved.
function pavement(tile,far=false){
  const points=[]
  const trace=(x,z)=>points.push(x+(far?tile.x:0),z+(far?tile.z:0))
  const g={beginPath(){},moveTo:trace,lineTo:trace,closePath(){},fill(){}}
  if(far)deckWalk(g,tile,true)
  else deckPaving(g,{cx:1660,cz:-1115,size:60,region:{tiles:new Map([[key,tile]])}},2)
  if(points.length)assert.equal(g.fillStyle,far?'#00ba00':'#00c400')
  return points
}
const paving=pavement(sheet)
assert.equal(paving.length,40)
assert.deepEqual(pavement(unpackSheet(read('sheets/'+key)),true),paving)
assert(!pavement({...sheet,c:[]}).length)
assert(!pavement({...sheet,b:[]}).length)
assert(!pavement({...sheet,r:sheet.r.filter(q=>q[0]!==1191569429)}).length)
for(const e of plan.sides.slice(0,2))for(let u=1;u<e.w-1;u+=.2){
  const covered=d=>within(paving,e.x+u*e.c+d*e.s,e.z+u*e.s-d*e.c)
  for(const v of [.12,2.51,4,5.3])assert(covered(v))
  assert(!covered(-.2)&&!covered(8.7))
}

// Replay the former terrain with identical motorway, street and walk grades.
const old=elevations(sheet.heights,read('earth/'+key))
parkingGrades(1,old)
gradeFootways(old,1,-1,readFootways(key))
schoolGrade(1,-1,old)
const stale=old.slice()
deckApron({b:sheet.b,r:sheet.r.filter(r=>r[0]!==1208961442)},stale,1,-1)
assert.deepEqual(stale,old)
let delta=0
for(let i=0;i<old.length;i++)if(old[i]!==sheet.mesh[i]){
  const x=i%1201+1200,z=Math.floor(i/1201)-1200
  assert(x>=1657&&x<=1694&&z>=-1116&&z<=-1105&&sheet.mesh[i]<old[i])
  delta++
}
assert(delta>100&&delta<240)

const samples=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):null
const mae=v=>v.reduce((a,b)=>a+Math.abs(b),0)/v.length
if(samples){
  const grade=mesh=>mae(samples.pavement.map(([x,z,y])=>onSlope(mesh,x-1200,z+1200)-y))
  for(const [x,z]of samples.pavement)assert(within(paving,x,z))
  assert(grade(sheet.mesh)<grade(old)*.83)
  console.log('pavement',samples.pavement.length,'mean absolute error',grade(old),grade(sheet.mesh))
}

function blocked(solids,x,z){
  return solids.some(([X,Z,w,d,yaw])=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),u=x-X,v=z-Z
    return Math.hypot(Math.max(0,Math.abs(u*c-v*s)-w),Math.max(0,Math.abs(u*s+v*c)-d))<.201
  })
}
function walk(solids){
  for(const [id]of plan.checks){
    const path=sheet.r.find(q=>q[0]===id)[7]
    for(let j=2;j<path.length;j+=2)for(let i=0;i<=40;i++){
      const t=i/40,x=1200+.05*(path[j-2]*(1-t)+path[j]*t),z=-1200+.05*(path[j-1]*(1-t)+path[j+1]*t)
      if(x<1627)continue
      assert(!blocked(solids,x,z),'blocked approach '+id)
      assert(!world.blocked(x,z,.22),'blocked public walk '+id)
    }
  }
  for(const e of plan.sides.filter(s=>s.bays)){
    const {x,z,c,s,w}=e
    for(let u=.25;u<w-.2;u+=.25){
      const point=v=>[x+u*c-v*s,z+u*s+v*c]
      assert(!blocked(solids,...point(-.63)))
      assert(world.terrain(...point(-.6))<3.68)
      const depth=e.doors.find(([l,r])=>u>=l&&u<=r)?.[2]??0
      assert(blocked(solids,...point(depth+.1)))
    }
  }
}

// Seven front-facing first hits in the eastward Fort Street view, at
// pixels where exposed bare earth previously hid the end of the street.
const camera=new T.Vector3(1594.9,5.45,-1143),pitch=.098
const cells=[[1158,509,1691.69],[1152,519,1690.8],[1150,543,1686.66],[1110,563,1689.36],
  [1170,565,1677.85],[1200,596,1666.81],[1120,600,1680.42]]
const view=cells.map(([px,py])=>{
  const u=(px-742.5)/932,v=(496-py)/932,c=Math.cos(pitch),s=Math.sin(pitch)
  return new T.Ray(camera,new T.Vector3(c-v*s,s+v*c,u).normalize())
})
const probes=[[1627,-1109,18.65],[1635,-1112,18.65],[1656,-1109,18.65],[1667,-1108,18.65],
  [1681,-1108,18.65],[1690,-1106,18.65],[1681,-1112,7.56],[1668,-1111,7.56],[1668,-1109,22.1]]
for(let level=0;level<=3;level++){
  const cast=rays(probes,true)
  const laser=samples&&[rays(samples.awning,true),rays(samples.slab,true)]
  const hits=cells.map(()=>Infinity)
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),pt=new T.Vector3()
  function mesh(p,index,x=0,z=0){
    assert(p.every(Number.isFinite))
    cast.mesh(p,index,x,z)
    for(const q of laser||[])q.mesh(p,index,x,z)
    const at=(q,i)=>q.set(x+p[3*i],p[3*i+1],z+p[3*i+2])
    for(let j=0;j<index.length;j+=3){
      at(a,index[j])
      at(b,index[j+1])
      at(c,index[j+2])
      if(Math.min(a.y,b.y,c.y)>18)continue
      for(let k=0;k<view.length;k++)if(view[k].intersectTriangle(a,b,c,true,pt))hits[k]=Math.min(hits[k],pt.x)
    }
  }
  if(level===3){
    const city=blocks([[1,-1,[upper]]])
    mesh(city.position,city.index)
  }else{
    const d=new District(world,host.x-.01,host.z-.01,.02,level,1)
    homes(d)
    const batch=d.finish()
    walk(batch.solids)
    for(const part of batch.parts)mesh(part.p,part.i,batch.x,batch.z)
  }
  assert(cast.error().every(v=>v<.01))
  for(const [i,x]of hits.entries())assert(x>1661&&x<cells[i][2]-1)
  if(laser){
    const errors=laser.map(q=>mae(q.error()))
    console.log('level',level,'mean absolute error, canopy and slab',...errors)
    assert(errors.every(v=>v<.14))
  }
}
console.log('Lower parking decks, two streetside drives, entrance, pavement and skyline verified.')
