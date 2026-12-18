// node test/kerb-channel.mjs
// Check both winding orders under actual vertical rays. The upper street
// terrain is 132 mm above the seal, and the lower skin stays continuous.
import assert from 'node:assert/strict'
import {District} from '../src/auckland/batch.js'
import {districtHeights} from './district-heights.mjs'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {grating} from '../src/auckland/streetscape-drains.js'
import {stripBase} from '../src/auckland/streetscape-kerb-section.js'

const ox=31080,oz=33720
const mock={at:()=>null,roadAt:()=>null}
const sample=(b,grade)=>{
  const heights=districtHeights([b])
  return (x,z,id)=>{
    let top=-Infinity
    heights(x,z,(material,y)=>{
      if(!id||id===material)top=Math.max(top,y-grade(x,z))
    })
    return top
  }
}
const grade=(x,z)=>23+.036*(x-ox)-.014*(z-oz)
const near=(a,b,e=.0001)=>assert(Math.abs(a-b)<e,a+' does not match '+b)
for(const sign of [-1,1]){
  const b=new District(mock,ox,oz,120,0,1)
  const ring=[[500,1000],[3000,1000],[3000,2000],[500,2000],[500,1000]]
  if(sign===1)ring.reverse()
  const street={x:ox,z:oz,rings:[ring.flat()]}
  const drive={drive:true,ax:ox+32,az:oz+15,bx:ox+32,bz:oz+23,half:1.43}
  createKerbs(b,[street],new Uint8Array(512*512*4),512,[],[drive],[],grade)
  const read=sample(b,grade),h=(v,u=24)=>read(ox+u,oz+20-v)
  near(h(-.344),.019)
  near(h(-.046),.0076+.0114*.002/.300)
  assert(h(-.26)>h(-.12)&&h(-.12)>h(-.05))
  assert(h(.039)>.137&&h(.039)<.147)
  assert(h(.137)<.132,'kerb top overruns the 150 mm section')
  near(h(-.022,32),.022)
  near(h(1.12,32),.136)
  const kerb=b.batches.get('kerb')
  assert(kerb.ramps?.length>0)
  let shoulder=0,lip=0
  for(let i=0;i<kerb.p.length/3;i++){
    const y=kerb.n[i*3+1]
    if(kerb.u[i*2+1]<stripBase)continue
    if(Math.abs(y-.226)<.001)shoulder++
    if(Math.abs(y-.974)<.001)lip++
  }
  assert(shoulder>100&&lip===shoulder,'rounded concrete face normals')

  const pit=new District(mock,ox,oz,120,0,1)
  const centre={x:ox+32,z:oz+16,tx:1,tz:0,nx:0,nz:sign}
  assert(grating(pit,centre,grade))
  const top=sample(pit,grade),cast=(u,v,id)=>top(centre.x+u,centre.z+sign*v,id)
  for(let j=-5;j<=5;j++){
    const mid=j*.052
    near(cast(mid,-.21),.026)
    near(cast(mid+.026,-.21),.0095)
    assert(cast(mid,-.21)-cast(mid+.026,-.21)>.016)
  }
  near(cast(.345,-.312),.024)
  near(cast(0,-.276),.028)
  assert(cast(.53,-.521)>cast(.53,-.618))
  assert(cast(.53,-.521)>cast(.53,-.362))
  assert(cast(.014,.081,'kerb')>.15,'broad lid needs a matte finish')
  assert(cast(.014,.081,'metal')<.15,'avoid a mirror highlight over the whole lid')
  for(const side of [-1,1]){
    const outer=side*(.652+.57735*(.632-.516))
    near(cast(outer,-.516),.030)
    assert(cast(outer+side*.024,-.516)<0,'collar should return into road')
  }
  assert.deepEqual([...pit.batches.keys()].sort(),['kerb','metal'])
  const iron=pit.batches.get('metal')
  let left=0,right=0
  for(let i=0;i<iron.n.length;i+=3){
    if(iron.n[i]<-.999)left++
    if(iron.n[i]>.999)right++
  }
  assert(left>=44&&right>=44,'cast ribs need both sides')
  const cliff=new District(mock,ox,oz,120,0,1)
  assert(!grating(cliff,centre,(x,z)=>grade(x,z)+(x<centre.x?.3:0)))
  assert(!cliff.batches.size)
}
// Install the hardware through the same slotting path as the survey
// worker. The channel should continue right up to both cheeks, but the
// lower sheet below the slots should never brighten the dark grate.
const road={k:4,flags:128,half:3.5,speed:50,tx:1,tz:0}
const world={at:()=>null,terrain:grade,roadAt:(x,z,r,accept)=>accept(road)&&{road,d:3.5}}
const row=new District(world,ox,oz,120,0,1)
const ring=[500,1000,5500,1000,5500,2000,500,2000,500,1000],inlets=[]
createKerbs(row,[{x:ox,z:oz,rings:[ring]}],new Uint8Array(512*512*4),512,[],[],[],grade,inlets)
assert(inlets.length>=3)
const fitted=sample(row,grade)
for(const {x,z,tx,tz,nx,nz} of inlets){
  const cast=(u,v)=>fitted(x+u*tx+v*nx,z+u*tz+v*nz)
  near(cast(.026,-.305),.0095)
  near(cast(-.026,-.158),.0095)
  for(const sign of [-1,1])near(cast(sign*.519,-.219),.0076+.0114*.175/.30)
}
console.log('Kerb profile, channel fall, dropped lips, cast ribs and',inlets.length,'working slots')
