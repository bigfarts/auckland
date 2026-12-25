// node test/public-roofs.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Stream} from '../src/auckland/stream.js'
import {toVilla} from '../src/auckland/archive.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {treesIn} from '../src/auckland/forest.js'
import {paintPublic} from '../src/auckland/architecture-public-paving.js'
import {hubFloor,hub} from '../src/auckland/architecture-public-hub-plan.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {homes} from '../src/auckland/homes.js'
import {blocks,outlook} from '../src/auckland/outlook-build.js'
import {publicRoofSpans,applyPublicRoofs} from '../src/auckland/architecture-public-roofs.js'
import {publicBuilding} from '../src/auckland/architecture-public.js'
import {publicPlan} from '../src/auckland/architecture-public-plan.js'
import {publicApproach} from '../src/auckland/architecture-public-approaches.js'
import {surveyBuildings,registeredBuildings} from '../src/auckland/architecture-registration.js'
import {measuredHeight} from '../src/auckland/architecture-ridges.js'

const read=(key,folder)=>gunzipSync(Buffer.from(readFileSync(
  new URL('../Auckland-data/'+folder+'/'+key+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {get,world,area}=district()
for(const [key,[n,len,[first,count,,shape]]] of Object.entries(publicRoofSpans)){
  const id=shape[0],fire=id===3675177
  const sheet=get(key),{i,j}=sheet,r=sheet.b.find(q=>q[0]===id)
  assert.deepEqual(r,shape)
  const src=read(key,'sheets')
  const original=JSON.parse(src.subarray(-src.readUInt32LE(16))).b.find(q=>q[0]===id)
  for(const edit of [q=>q[1][0]++,q=>q[4]++,q=>q[12]=[17,1],q=>q[10]=[[99,[]]]]){
    const changed=structuredClone(original)
    edit(changed)
    const previous=structuredClone(changed)
    applyPublicRoofs(i,j,[changed])
    assert.deepEqual(changed,previous)
  }
  assert.deepEqual(surveyBuildings(i,j,[original]),[shape])
  applyPublicRoofs(i,j,[r])
  assert.deepEqual(r,shape)
  const x=fire?-22388.125:-1146.565,z=fire?14265.725:2700.24
  area(x,z,165)
  const m=[...world.houses(x,z,17)].find(q=>q.id===id)
  const ring=corners(r[1],sheet),walls=edges(ring),low=r[2]*.1
  const a=fire?.078384:.022,c=Math.cos(a),s=Math.sin(a)
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const roof=measuredHeight(r[12],ring,low+r[3]*.1)
  const target=fire?294.218:39.54
  if(fire){
    for(const u of [-2,-1,0,1.475,3,4.89])for(const v of [-4,0,3])
      assert(Math.abs(roof(...at(u,v))-(target-Math.abs(u-1.475)))<.011)
    assert.equal(r[7],1)
    assert(world.blocked(...at(4.9,0),.1))
    assert(!world.blocked(...at(-3.04,0),.2))
  }else{
    for(const u of [-5.9,-2,0,3.4])for(const v of [-9,0,9])
      assert(Math.abs(roof(...at(u,v))-(39.3895-.02487*u+.00098*v))<.012)
    assert(Math.abs(roof(...at(-1,11.5))-38.8)<.01)
    assert.equal(r[7],2)
    assert(!world.blocked(...at(-2,-11.14),.2))
    assert(!world.blocked(-1145.2,2710.3,.22),'Mapped public path end')
    assert.equal(r[13].length,16)
  }
  const totals=[]
  let barriers
  const turn=(X,Z)=>[c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x)]
  for(const level of [0,1,2,0]){
    const b=new District(world,Math.floor(m.x)-1,Math.floor(m.z)-1,3,level,1)
    const {door}=publicPlan(b,m,walls)
    assert(door&&!world.blocked(door.x,door.z,.22))
    if(fire)assert.equal(publicApproach(b,m).kind,'street')
    if(totals.length===3)homes(b)
    else assert(publicBuilding(b,m,ring,walls,low))
    let peak=0,triangles=0
    const {parts,solids}=b.finish()
    for(const {p,i,u} of parts){
      assert(p.every(Number.isFinite)&&i.every(k=>k<p.length/3)&&u.every(Number.isFinite))
      triangles+=i.length/3
      for(let k=1;k<p.length;k+=3)peak=Math.max(peak,p[k])
    }
    barriers??=solids
    assert.deepEqual(solids,barriers)
    if(!fire){
      assert(door.i===6)
      const west=new Set(),noses=new Set()
      for(const {p,id} of parts)for(let k=0;k<p.length;k+=3){
        const [u,v]=turn(p[k]+b.ox,p[k+2]+b.oz)
        const y=p[k+1]
        if(id==='balustrade'&&u< -6&&y>36.65&&y<38.7&&v> -9.95&&v<9.67)
          west.add(Math.floor((v+10.01)/2.82))
        if(v<hub.inner&&v>hub.outer-.1&&u>hub.toe-.07&&u<2.67){
          const lift=(y-hub.y-hub.first)/hub.rise
          if(lift>-.01&&Math.abs(lift-Math.round(lift))<.001)noses.add(Math.round(lift))
        }
      }
      if(level<2){
        assert.equal(west.size,7,'Upper meeting room bays')
        assert.equal(noses.size,hub.count+1,'Visible stair tops')
      }
    }
    if(fire)assert.equal(solids.filter(([u,v])=>Math.hypot(u+22378.696,v-14262.388)<.04).length,4)
    assert(Math.abs(peak-target)<.42,key+' roof peak '+peak)
    totals.push(triangles)
  }
  assert.equal(totals[3],totals[0])
  assert(totals[0]>totals[1]&&totals[1]>totals[2])
  assert(totals.every((q,k)=>q<[3700,1650,300,3700][k]))
  const local=new District(world,x-27,z-27,54,0,1)
  streetscape(local)
  treesIn(local)
  const position={},solids=barriers.concat(local.obstacles)
  const walker=Object.assign(Object.create(Stream.prototype),{
    world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
    groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
    view:{camera:{position}},gardenSteps:{rebuild(){},at(){return -Infinity}}
  })
  walker.apply()
  let samples=0,rise=0
  function walk(line){
    for(const lane of [line,line.slice().reverse()]){
      let prior=null
      for(let k=1;k<lane.length;k++){
        const [a,b]=lane[k-1],[d,e]=lane[k]
        const length=Math.ceil(Math.hypot(d-a,e-b)*28)
        for(let j=0;j<=length;j++){
          const u=a+(d-a)*j/length,v=b+(e-b)*j/length
          const [X,Z]=toVilla(...at(u,v))
          const y=walker.floor(X,Z,prior)
          if(prior!==null){
            rise=Math.max(rise,Math.abs(y-prior))
            assert(!walker.blocked(X,Z,prior),'Blocked '+[id,u,v])
          }
          position.x=X
          position.z=Z
          prior=y
          samples++
        }
      }
    }
  }
  if(fire){
    for(const side of [-1,-.55,0,.55,1])walk([[2.36+side,-17.6],[1.48+side,-5.67]])
    // Solid obstacles compare destination clearance with the previous
    // eye position. Start the probe on the actual apron walk.
    assert(walker.blocked(...toVilla(-22378.696,14262.388).slice(0,2)))
  }else{
    const masks=[]
    const g={save(){},restore(){},transform(){},fillRect(...rect){masks.push(rect)}}
    const far=new District(world,x-22,z-22,44,2,0)
    paintPublic(g,far)
    const paving=masks.find(([left])=>left===-8.382)
    assert(paving&&paving[0]+paving[2]>-6.11&&paving[1]+paving[3]>9.54)
    const moved=structuredClone(r)
    moved[1][0]++
    const invalid={at:()=>({b:[moved]})}
    assert.equal(hubFloor(...at(1,-11),invalid),undefined)
    assert.equal(hubFloor(...at(1,-11),{}),undefined)
    for(const v of [-11.143,-10.856,-10.558]){
      walk([[-5.41,v],[1.736,v],[1.736,-10.358]])
      assert(Math.abs(hubFloor(...at(1.719,v),world)-36.002)<.00001)
    }
    for(const u of [-1.9,-.12,1.42])assert(walker.blocked(...toVilla(...at(u,hub.outer)).slice(0,2)))
    walk([[-8.352,-9.84],[-8.352,8.93]])
  }
  assert(rise<.188,'Step '+rise)
  console.log(samples,'walk samples, largest rise',rise.toFixed(3))
  const raw=read(key,'outlook'),base=16+raw.readUInt32LE(8)*14,p=raw.subarray(base+8)
  assert.equal(raw.readUInt32LE(base),n)
  assert.equal(raw.readUInt32LE(base+4),len)
  const selected=(v=n,w=len,prior)=>registeredBuildings(i,j,p,v,w,prior)?.find(q=>q.first===first)
  assert.deepEqual(selected(),{first,end:first+count,r:shape})
  assert(!selected(n+1)&&!selected(n,len+1))
  assert(!selected(n,len,[{first:first+1,end:first+2,r:null}]))
  const city=outlook(raw,false).city
  const xyz=new Set()
  for(const k of city.index){
    assert(k<first||k>=first+count,'Old civic roof still present')
    if(k>=n)xyz.add([...city.position.subarray(3*k,3*k+3)].join(','))
  }
  const far=blocks([[i,j,[r]]])
  let peak=0
  for(let k=0;k<far.position.length;k+=3){
    const q=far.position,pos=[q[k]-sheet.x-600,q[k+1],q[k+2]-sheet.z-600]
    peak=Math.max(peak,q[k+1])
    assert(xyz.has(pos.map(s=>Math.round(s*32)).join(',')))
  }
  assert(Math.abs(peak-target)<.09,'Direct civic peak '+peak)
  p[first]^=1
  assert.equal(selected(),undefined)
  console.log(id,totals.slice(0,3),'peak',peak.toFixed(3),'skyline',far.index.length/3)
}
