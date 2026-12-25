// node test/field-lines.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {raster} from '../src/auckland/paving.js'
import {fieldFrames,fieldSoccer} from '../src/auckland/streetscape-field-kit.js'
import {pitchLines,pitchPaint} from '../src/auckland/streetscape-pitch-lines.js'
import {groundTexture} from '../src/wgsl/surfaces/groundtexture-functions.wgsl.js'

if(process.argv.includes('--model')){
  console.log(JSON.stringify({pitchLines,frames:[...fieldFrames,...fieldSoccer]}))
  process.exit(0)
}

const {world,area}=district()
const count=new Map([[56060377,63],[53544116,64],[714628367,17]])
const marks=[],ink='rgb(4,32,10)'
class Pen{
  stack=[]
  getContext(){return this}
  getImageData(x,z,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return this.createLinearGradient()}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  save(){this.stack.push([this.strokeStyle,this.pose])}
  restore(){[this.strokeStyle,this.pose]=this.stack.pop()}
  transform(...pose){this.pose=pose}
  beginPath(){this.segments=[]}
  point(u,v){
    const [a,b,c,d,e,f]=this.pose
    return [u*a+v*c+e,u*b+v*d+f]
  }
  moveTo(u,v){if(this.strokeStyle===ink)this.end=this.point(u,v)}
  lineTo(u,v){if(this.strokeStyle===ink)this.segments.push([...this.end,...this.point(u,v)])}
  stroke(){
    if(this.strokeStyle===ink)marks.push({lines:this.segments,width:this.lineWidth,pose:this.pose})
  }
  measureText(t){return {width:t.length*72}}
  fill(){} setTransform(){} resetTransform(){} translate(){} rotate(){} scale(){}
  setLineDash(){} closePath(){} fillRect(){} clearRect(){} strokeRect(){}
  rect(){} arc(){} ellipse(){} clip(){} roundRect(){} drawImage(){}
  fillText(){} strokeText(){} putImageData(){} quadraticCurveTo(){} bezierCurveTo(){}
}

const prior=globalThis.OffscreenCanvas
let samples=0,length=0,clips=0
try{
  globalThis.OffscreenCanvas=Pen
  for(const [id,[x,z],[X,Z]] of [...fieldFrames,...fieldSoccer]){
    const cx=(x+X)/2,cz=(z+Z)/2,d=Math.hypot(X-x,Z-z)
    area(cx,cz,220)
    const district=(size,level)=>new District(world,cx-size/2,cz-size/2,size,level,1)
    pitchPaint(new Pen(),district(14,0),2)
    if(!count.has(id)){
      assert.equal(marks.length,0,'Unconfirmed lines '+id)
      continue
    }
    assert.equal(marks.length,1)
    const reference=marks.pop()
    const [,width,along,across]=pitchLines.find(r=>r[0]===id)
    assert.equal(reference.width,width*.001)
    assert.equal(reference.lines.length,count.get(id))
    assert.deepEqual(reference.pose,[(Z-z)/d,(x-X)/d,(X-x)/d,(Z-z)/d,x,z])
    for(const [axis,rows] of [[0,along],[1,across]])for(const [b,k,...spans] of rows){
      assert.equal(spans.length%2,0)
      for(let i=1;i<spans.length;i++)assert(spans[i]>spans[i-1])
      assert(Math.abs(k)<220&&Math.abs(b)<(axis?11100:3600))
    }
    for(const [a,b,c,e] of reference.lines){
      const span=Math.hypot(a-c,b-e)
      assert(span>=1&&span<116)
      length+=span
      const n=Math.ceil(span/.22)
      for(let i=0;i<=n;i++){
        const u=a+(c-a)*i/n,v=b+(e-b)*i/n
        const side=((u-x)*(Z-z)-(v-z)*(X-x))/d
        const line=((u-x)*(X-x)+(v-z)*(Z-z))/d
        assert(Math.abs(side)<35&&line>=-7.5&&line<=d+7.5)
        assert(!world.blocked(u,v,.05))
        const hit=world.roadAt(u,v,.1,r=>!(r.flags&6)&&(r.k<=14||r.k===16||r.k===17||r.k===21))
        // One mapped footpath clips a corner by less than 0.4 m. It
        // is painted later and always keeps its walking surface.
        if(hit){
          assert.equal(hit.road.id,784129611)
          assert.equal(hit.road.k,12)
          assert(side< -21.6&&line<.4&&hit.road.half-hit.d<.4)
          clips++
        }
        samples++
      }
    }
    for(const [size,level] of [[60,0],[48,1],[120,1],[120,2]]){
      raster(district(size,level),128)
      assert.deepEqual(marks.splice(0).filter(q=>q.pose[4]===x),[reference])
    }
    const moved=district(48,0)
    moved.region=Object.assign(Object.create(world),{blocked:(u,v)=>u===x&&v===z})
    pitchPaint(new Pen(),moved,2)
    assert.equal(marks.length,0)
    count.delete(id)
  }
}finally{
  if(prior)globalThis.OffscreenCanvas=prior
  else delete globalThis.OffscreenCanvas
}
assert(clips<=6)
assert.equal(count.size,0)
assert.equal(pitchLines.length,3)
const marker=groundTexture.slice(groundTexture.indexOf('// Coverage of chalk'),
  groundTexture.indexOf('return grass * surfaceImprint'))
assert(marker.includes('mownCover = turf')&&marker.includes('2.5f * ids.x'))
assert(!/textureSample|xz\.|landRoughness/.test(marker))
console.log({samples,metres:Math.round(length)})
