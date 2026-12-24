// Recheck the cadastral crossing and the detail and moving masks over
// the measured hardstand. The existing canopy test also walks this site.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {boundaries,boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {paintPublic} from '../src/auckland/architecture-public-paving.js'
import {marketPaving} from '../src/auckland/market-paving.js'

const {world,area,get}=district()
const x=1128.3,z=-1480.8,s=get('0_-2')
area(x,z,250)
const near=(a,b)=>Math.abs(a-b)<.01
const crossing=q=>near(q.ax,1112.7)&&near(q.az,-1472.1)&&near(q.bx,1127.2)&&near(q.bz,-1467.05)
const runs=sheet=>[...lotLines({near:()=>[sheet]},x,z,25,1)]
assert(!runs(s).some(crossing))
const stale=[{...s,a:[]},...[4034183,4034185].map(id=>({...s,b:s.b.filter(r=>r[0]!==id)}))]
for(const sheet of stale){
  assert(runs(sheet).some(crossing))
  marketPaving({},{cx:x,cz:z,size:60,region:{at:()=>sheet}})
}
const bytes=Uint8Array.from(s.parcels),view=new DataView(bytes.buffer,bytes.byteOffset)
let k=0
while(k<bytes.length&&!(view.getInt16(k,true)===22254&&view.getInt16(k+2,true)===18558))k+=10
assert(k<bytes.length)
assert.deepEqual([...bytes.slice(k+8,k+10)],[2,0])
bytes[k+9]=156
assert(near(runs({...s,parcels:bytes}).find(crossing)?.height,1.95))
bytes[k+9]=0
bytes[k+4]++
assert(runs({...s,parcels:bytes}).some(q=>near(q.ax,1112.7)&&near(q.bx,1127.25)))

// A material-only change. No new boundary can divide the canopy from
// the rear glazing. Other furniture and the canopy supports are separate.
for(const level of [0,1,2]){
  const b=new District(world,1080,-1500,60,level,1)
  assert(!boundaryRuns(b).some(crossing))
  boundaries(b,survey(b,31))
  for(let j=0;j<7;j++){
    const t=(j+.5)/7,u=1112.7+14.5*t,v=-1472.1+5.05*t
    assert(!world.blocked(u,v,.19))
    assert(!b.obstacles.some(q=>Math.hypot(q[0]-u,q[1]-v)<.19))
  }
}

function probe(size,level){
  const b=new District(world,x-size*.5,z-size*.5,size,level,1)
  const fields=[]
  let active=false,lines=0
  const g={
    save(){},restore(){active=false},
    transform(c,s,a,d,u,v){
      active=u===x&&v===z
      if(!active)return
      assert(Math.abs(Math.atan2(s,c)*180/Math.PI-19.15)<.001)
      assert(c===d&&s===-a)
    },
    fillRect(...r){if(active)fields.push([...r,this.fillStyle])},
    beginPath(){},moveTo(){},lineTo(){if(active)lines++},stroke(){}
  }
  paintPublic(g,b)
  assert.equal(lines,!level||size<120?150:0)
  assert.equal(fields.filter(a=>a[2]===4&&a[3]===4).length,25)
  function paint(u,v){
    const match=fields.findLast(([a,d,w,h])=>a<=u&&d<=v&&a+w>u&&d+h>v)
    assert(match,'Missing hard surface '+[u,v])
    return match[4]
  }
  for(const u of [-6.9,8.1]){
    assert.match(paint(u,-15),/^#1ae1/)
    for(const offset of [-.6,.6])assert.equal(paint(u+offset,-15),'#00e81c')
  }
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const u=-9+5*i,v=-9.5+5*j
    assert.match(paint(u,v),/^#0.c400$/)
    assert.match(paint(u-2.5,v),/^#1adc/)
    assert.match(paint(u,v+2.5),/^#1adc/)
  }
  for(let v=14.5;v<22.38;v+=.1){
    assert.match(paint(11.81,v),/^#1adc/)
    if(v<18.22)assert.match(paint(7.52,v),/^#1adc/)
  }
  for(let v=5.4;v<14.4;v+=.1)for(let u=-13.5;u<12;u+=.1){
    const tag=paint(u,v)
    assert(parseInt(tag.slice(1,3),16)<46&&parseInt(tag.slice(3,5),16)>=196)
  }
}
for(const [size,level] of [[60,0],[48,1],[120,1],[120,2]])probe(size,level)
console.log('Market Square parcel, seven former blockers and four paving scales checked')
