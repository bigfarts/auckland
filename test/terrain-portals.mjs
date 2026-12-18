// Physical clearance through two rail mouths and the Tāmaki Drive
// junction. Test both triangulated terrain resolutions and the ramp,
// since the imported road and track elevations have independent datums.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt,groundStep,meshVertex} from '../src/auckland/streetscape-height.js'
import {trackIndex,trackPoint} from '../src/auckland/streetscape-track-grade.js'
import {freightTunnel,freightHalf,freightSoffit,freightCorner,freightPaving} from '../src/auckland/terrain-tamaki.js'
import {junctionPaving,junctionPortal} from '../src/auckland/terrain-trench.js'
import {motorwayMeshes} from '../src/auckland/viaduct.js'
import {roadLayers,excavate,gridSampler} from '../src/auckland/paving.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {gauge,projected} from '../scripts/auckland/terrain-clearance.mjs'

const {world,area}=district(),fw=world.motorways
const block=(x,z,level)=>new District(world,120*Math.floor(x/120),120*Math.floor(z/120),120,level,1)
const apertures=[]
const mask={
  save(){},restore(){},closePath(){},beginPath(){this.path=[]},
  lineTo(x,z){this.path.push([x,z])},
  fill(){
    assert.equal(this.globalCompositeOperation,'destination-out')
    apertures.push(this.path)
  }
}
const open=(x,z)=>apertures.some(vertices=>{
  let [a,c]=vertices.at(-1),inside=false
  for(const [u,v] of vertices){
    if((c>z)!==(v>z)&&x<a+(u-a)*(z-c)/(v-c))inside=!inside
    a=u;c=v
  }
  return inside
})

area(980,1290,140)
const upper=trackIndex(world.at(978,1286))
junctionPaving(mask,upper)
const face=upper.sections.find(junctionPortal).a
assert(open(face.x,face.z)&&!open(966.45,1281.95))
area(3090,-940,169)
const tracks=trackIndex(world.at(3090,-940)).sections.filter(e=>e.id===freightTunnel)
assert.equal(tracks.length,10)
freightPaving(mask)
for(const p of [face,tracks[0].a,tracks.at(-1).b]){
  for(const d of [-2.72,-1.43,0,1.43,2.72]){
    for(const u of [-2,-.5,0,.5,2]){
      assert(open(p.x+d*p.nx-u*p.nz,p.z+d*p.nz+u*p.nx),'Blocked portal '+[p.x,p.z,d,u])
    }
  }
}
let cover=Infinity,sections=0
for(const level of [0,1])for(const e of tracks){
  for(let j=0;j<=Math.ceil(e.len*4);j++){
    const p=trackPoint(e,j/Math.ceil(e.len*4))
    const cap=freightHalf-freightCorner
    for(const d of [-freightHalf,-cap,-1.2,0,1.2,cap,freightHalf]){
      const x=p.x+d*p.nx,z=p.z+d*p.nz
      if(open(x,z))continue
      const roof=p.y+freightSoffit-Math.max(0,Math.abs(d)-cap)
      const h=groundAt(block(x,z,level),x,z)
      cover=Math.min(cover,h-roof)
      sections++
    }
  }
}
const exit=fw.routes.get(119880453)
assert(exit.entry,'Unconnected westbound street exit')
let grade=0,lowest=Infinity
for(let i=0;i<20;i++){
  const p=fw.station(exit.first+i)
  lowest=Math.min(lowest,p.y+.052,groundAt(block(p.x,p.z,0),p.x,p.z))
  if(!i)continue
  const a=fw.station(exit.first+i-1)
  grade=Math.max(grade,Math.abs((p.y-a.y)/(p.len-a.len)))
}
console.log({sections,cover:+cover.toFixed(3),lowest:+lowest.toFixed(3),grade:+grade.toFixed(4)})
assert(sections>5300&&cover>.36&&lowest>8&&grade<.032)

// The upper SH1 ramp crosses the SH18 bore at an acute angle. A mapped
// kerb following the bare-earth surface once traversed a running lane.
// Clip the actual portal, road furniture and kerb faces to both lanes.
area(-2053,-11939,165)
const lanes=[]
for(const id of [966648933,966648934]){
  const r=fw.routes.get(id)
  for(let i=0;i<r.count-1;i++){
    const a=fw.station(r.first+i),b=fw.station(r.first+i+1)
    if(Math.abs(a.z+11939)>20)continue
    const dx=b.x-a.x,dz=b.z-a.z
    lanes.push({a,b,dx,dz,len:Math.hypot(dx,dz)})
  }
}
let clearance=Infinity,count=0
function sweep(b){
  for(const [id,{p,i}] of b.batches){
    if(id==='motorway'||id==='tunnelRoad')continue
    const pos=k=>[p[k*3]+b.ox,p[k*3+2]+b.oz,p[k*3+1]]
    for(let j=0;j<i.length;j+=3){
      const tri=[pos(i[j]),pos(i[j+1]),pos(i[j+2])]
      for(const e of lanes){
        const poly=gauge(projected(e,tri),3.63)
        const y=poly.map(([t,d,h])=>h-.052-(e.a.bank+(e.b.bank-e.a.bank)*t)*d)
        if(Math.max(...y)<.135)continue
        clearance=Math.min(clearance,...y)
        count++
      }
    }
  }
}
for(const z of [-12000,-11940]){
  const b=new District(world,-2100,z,60,0,1)
  motorwayMeshes(b)
  sweep(b)
}
const b=block(-2057,-11943,0),step=groundStep(b),n=120/step+1,res=768
const heights=Float32Array.from({length:n*n},(_,k)=>meshVertex(b,b.ox+k%n*step,b.oz+Math.floor(k/n)*step,step))
const {kerbs,items}=roadLayers(b)
const pixels=new Uint8Array(res*res*4).fill(255)
createKerbs(b,kerbs,pixels,res,items,accessPaths(b,2),markings(b).cuts,gridSampler(b,heights,n,step,null))
sweep(b)
excavate(b,fw,pixels,res,heights,n,step)
const alpha=(x,z)=>pixels[(Math.floor((x-b.ox+2)*res/124)+res*Math.floor((z-b.oz+2)*res/124))*4+3]
assert.equal(alpha(-2051.848,-11929.608),0,'Ground through SH18 retaining wall')
assert.equal(alpha(-2055.36,-11933.1),0,'Ground through SH18 lane')
assert.equal(alpha(-2051.115,-11960.905),255,'Breach in SH1 above SH18')
console.log({triangles:count,clearance:+clearance.toFixed(3)})
assert(count>400&&clearance>4.97)
