// node test/vegetation-slabs.mjs
// Reuse the real worker batches and lawn instances. Soil stays unpainted
// here so the moving grass must rely on the arriving slabs themselves.
import assert from 'node:assert/strict'
import * as T from '../vendor/three/three.module.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {home,toVilla} from '../src/auckland/archive.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {groundSlabs} from '../src/auckland/vegetation-slabs.js'
import {mulchCover,bedsAt,bedRim,bindSteps} from '../src/auckland/vegetation-mulch.js'
import {lawnMesh} from '../src/auckland/vegetation-lawn.js'

const owner=()=>({geometry:new T.BufferGeometry()})
function rim(mat,x,z,y){
  const cell=bedsAt(mulchCover(mat),Math.floor(x),Math.floor(z))
  return cell?bedRim(cell,x,z,y):1
}
function attach(b,mat){
  const holder=owner(),slabs=groundSlabs(b)
  assert(slabs instanceof Float32Array&&slabs.every(Number.isFinite))
  bindSteps(holder,{x:b.ox,z:b.oz,level:b.level,slabs},mat)
  return holder.geometry
}

// Tilted and triangular surfaces clear at the mesh height only. Never
// cut out all the lawn under a balcony, shadow, railing or planter.
const page={x:1200,z:3600,heights:new Int16Array(301*301).fill(45*32)}
const region={at:()=>page}
const block=()=>new District(region,1380,4260,60,0,1)
const mat={plantQuality:2},y=45+.132
const b=block()
b.at(1410,y+.036,4290,0,()=>{
  for(const id of ['plantBed','archRecess'])b.box(0,-.04,0,2,.08,3,0,id)
  b.box(0,-.04,0,2,.08,.061,0,'metal')
  for(const h of [1.78,-.85])b.box(0,h,0,2,.08,3,0,'plaster')
  b.face('paint',0,[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1])
})
assert.equal(groundSlabs(b),undefined)
b.face('archAisle',0,[1409,y,4291],[1411,y+.32,4291],[1411,y+.32,4289])
// Fourth corner is 32 cm above the first triangle's plane.
b.face('plaster',0,[1413,y,4291],[1415,y,4291],[1415,y,4289],[1413,y+.32,4289])
const top=attach(b,mat)
assert.equal(rim(mat,1414.9,4290.9,45),0)
assert.equal(rim(mat,1413.1,4289.1,45),1)
assert.equal(rim(mat,1413.1,4289.1,45.25),0)
assert.equal(rim(mat,1409.3,4290.9,45),0)
assert.equal(rim(mat,1409.3,4289.1,45),1)
assert.equal(rim(mat,1410.9,4290.9,45),1)
assert.equal(rim(mat,1410.9,4290.9,45.16),0)
top.dispose()
assert.equal(mulchCover(mat).cells.size,0)
b.level=1
assert.equal(groundSlabs(b),undefined)
b.level=0
b.quality=0
assert.equal(groundSlabs(b),undefined)

// A tread extending across a worker boundary. Bind two overlapping
// owners, then stream them out in the opposite order to the ground.
const size=60,pad=3,width=(size+pad*2)*8,n=size+1
const heights=new Float32Array(n*n).fill(45)
const chunk={x:1440,z:4260,size}
const centre=1440.851,mid=4290,yaw=.376,c=Math.cos(yaw),s=Math.sin(yaw)
const [u,v]=toVilla(centre,mid)
const distance=(x,z)=>Math.max(Math.abs((x-centre)*c-(z-mid)*s)-1.75,
  Math.abs((x-centre)*s+(z-mid)*c)-2.224)
const tiled=block()
tiled.at(centre,y+.017,mid,yaw,()=>tiled.box(0,-.061,0,3.5,.122,4.448,0,'paint'))
let checks=0,suppressed=0
for(const plantQuality of [1,2])for(const pasture of [false,true]){
  const basic=new T.MeshBasicMaterial(),plantEye=new T.Vector3(u,46.82-home.alt,v)
  const mat={plantQuality,plantEye,plantGrass:basic,plantDuff:basic,plantChip:basic}
  const mask=new Uint8Array(width*width*4)
  for(let j=0;j<mask.length;j+=4){
    mask[j+1]=pasture?47:32
    mask[j+2]=pasture?11:0
    mask[j+3]=255
  }
  const group=new T.Group()
  lawnMesh(group,{mask,heights,n,step:1,width,pad},chunk,mat)
  const cover=group.children[0]
  const inside=()=>{
    cover.update(null)
    let hits=0
    for(const layer of cover.children){
      if(!layer.visible)continue
      const m=layer.instanceMatrix.array
      for(let i=0;i<16*layer.count;i+=16)
        if(distance(chunk.x+m[i+12],chunk.z+m[i+14])<0)hits++
    }
    return hits
  }
  const original=inside()
  assert(original>100)
  if(pasture)assert(cover.heads?.visible)
  const a=attach(tiled,mat),d=attach(tiled,mat)
  assert.equal(inside(),0)
  a.dispose()
  assert.equal(inside(),0)
  assert.equal(rim(mat,1439.7,4290,45),0)
  let near=0
  for(const layer of cover.children){
    if(!layer.visible)continue
    const m=layer.instanceMatrix.array,p=layer.geometry.attributes.position.array
    const gust=layer===cover.grass||layer===cover.thatch||layer===cover.heads
    for(let i=0;i<16*layer.count;i+=16){
      const x=chunk.x+m[i+12],z=chunk.z+m[i+14],gap=distance(x,z)
      if(gap>.48)continue
      if(layer===cover.grass&&gap<.13)near++
      for(let j=0;j<p.length;j+=3){
        const X=x+p[j]*m[i]+p[j+1]*m[i+4]+p[j+2]*m[i+8]
        const Z=z+p[j]*m[i+2]+p[j+1]*m[i+6]+p[j+2]*m[i+10]
        const bend=gust?Math.max(.0073,.741*p[j+1]*m[i+5]):0
        assert(distance(X,Z)>bend-.0001,layer.name+' crossed a step')
        checks++
      }
    }
  }
  assert(near>3,'bare edge')
  d.dispose()
  assert.equal(inside(),original)
  assert.equal(mulchCover(mat).cells.size,0)
  suppressed+=original
}

// Recessed shop entry and residential steps across Auckland.
const {area,world}=district()
const samples=[
  [1260,-300,1278.11,-264.264],[4320,1440,4350.095,1456.631],
  [4680,-55920,4721.685,-55890.184],[120,3900,130.455,3944.503],
  [-8760,-6720,-8758.938,-6692.144],[-300,-60,-252.859,-31.914],
  [-11520,540,-11506.062,542.45],[-4680,-11520,-4653.589,-11474.5],
  [-10620,-4860,-10573.43,-4853.933]
]
for(const [ox,oz,x,z] of samples){
  area(x,z,260)
  const b=new District(world,ox,oz,60,0,2)
  homes(b)
  streetscape(b)
  const h=groundAt(b,x,z)
  assert.equal(rim(mat,x,z,h),1)
  const geo=attach(b,mat)
  assert.equal(rim(mat,x,z,h),0,'exposed root at '+x+','+z)
  assert.equal(rim(mat,x,z,h-2),1)
  assert.equal(rim(mat,x,z,h+2),1)
  geo.dispose()
  assert.equal(mulchCover(mat).cells.size,0)
}
console.log({checks,suppressed,controls:samples.length})
