// node test/ashley-fields.mjs
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {sportPaving} from '../src/auckland/streetscape-court-paint.js'
import {ashleyFrame,ashleyTone,ashleyTurf,ashleySurface} from '../src/auckland/streetscape-ashley.js'
import {groundTexture} from '../src/wgsl/surfaces/groundtexture-functions.wgsl.js'

const [x,z,c,s]=ashleyFrame
const real=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
const [cx,cz]=real(35,-4)
class Pen{
  depth=0
  images=[]
  marks=[]
  mat=[]
  save(){this.depth++}
  restore(){this.depth--}
  transform(...t){assert.deepEqual(t,[c,s,-s,c,x,z])}
  beginPath(){this.path=[]}
  moveTo(...p){this.first=this.end=p}
  lineTo(...p){this.path.push([...this.end,...p]);this.end=p}
  rect(u,v,w,d){
    this.moveTo(u,v);this.lineTo(u+w,v);this.lineTo(u+w,v+d);this.lineTo(u,v+d)
    this.closePath()
  }
  closePath(){this.lineTo(...this.first)}
  arc(...p){this.path.push(p)}
  clip(){this.clipPath=this.path}
  fill(){this.outer=this.path}
  fillRect(...p){
    if(typeof this.fillStyle==='string')this.mat.push(p)
  }
  stroke(){this.marks.push([this.strokeStyle,this.lineWidth,this.dash,this.path])}
  setLineDash(a){this.dash=a}
  drawImage(canvas,...bounds){
    assert.deepEqual(bounds,[-40.6875,-67.6875,151.375,123.375])
    this.images.push(canvas)
  }
}

const previous=globalThis.OffscreenCanvas
globalThis.OffscreenCanvas=class Mask{
  constructor(w,h){assert.equal(w,173);assert.equal(h,141)}
  getContext(){return this}
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  putImageData(image){this.data=image.data}
}

const pen=new Pen()
try{
  ashleySurface(pen,{cx,cz,size:48},2)
}finally{
  if(previous)globalThis.OffscreenCanvas=previous
  else delete globalThis.OffscreenCanvas
}
assert.equal(pen.depth,0)
assert.equal(pen.images.length,1)
const data=pen.images[0].data
for(let k=0;k<data.length;k+=4){
  assert(data[k]>=18&&data[k]<=24)
  assert(data[k+1]>=190&&data[k+1]<=198)
  assert(data[k+2]>=242&&data[k+2]<=247)
  assert.equal(data[k+3],255)
}
for(const [i,row] of ashleyTone.entries())for(const [j,ch] of [...row].entries()){
  const sample=4*((i*4+6)*173+(j*4+6))
  assert(Math.abs(data[sample+1]-190-parseInt(ch,16)*.5)<=.5)
}
assert.deepEqual(pen.clipPath.map(q=>q.slice(0,2)),ashleyTurf)
assert.equal(pen.marks.length,3)
const [ring,white,dashed]=pen.marks
assert.deepEqual(pen.mat,[[34,-12.5,2.75,25],[34,0,2.75,12.5]])
assert.equal(ring[3].length,1)
assert.equal(white[3].length,48)
assert.equal(dashed[3].length,36)
assert.deepEqual(dashed[2],[])
if(process.argv.includes('--model')){
  writeFileSync(1,JSON.stringify({frame:ashleyFrame,turf:ashleyTurf,tone:ashleyTone,
    body:Buffer.from(data).toString('base64'),apron:pen.outer,mat:pen.mat,marks:pen.marks}))
  process.exit(0)
}

const {world,area}=district()
area(cx,cz,255)
for(const [size,level] of [[48,0],[60,1],[120,2]]){
  const q=new Pen()
  sportPaving(q,new District(world,cx-size*.5,cz-size*.5,size,level,1),2)
  assert.deepEqual(q,pen)
}
const other=new Pen()
ashleySurface(other,{cx:cx+190,cz,size:120},2)
assert.deepEqual(other,new Pen())
assert(groundTexture.includes('family > 10.58f && family < 11.32f'))

let clear=0
for(let u=-36;u<=107;u+=1)for(let v=-51;v<=51;v+=1){
  const [X,Z]=real(u,v)
  assert(!world.blocked(X,Z,.2))
  assert(!world.roadAt(X,Z,.2,r=>!(r.flags&6)&&(r.k<=14||[16,17,21].includes(r.k))))
  clear++
}
console.log({clear,whiteLines:white[3].length,technical:dashed[3].length})
