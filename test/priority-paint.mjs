// Read the worker drawing commands in metre coordinates at all mask levels.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {raster,roadLayers} from '../src/auckland/paving.js'
import {markings,roadLetters} from '../src/auckland/streetscape-markings.js'
import {priorityLanes,priorityStop,prioritySurvey} from '../src/auckland/priority.js'
import {sealDistance} from '../src/auckland/road-footprint.js'

const {world,area,get}=district()
const sheet=get('6_8'),id=617285217
const file=new URL('../Auckland-data/sheets/6_8.js',import.meta.url)
const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
const source=JSON.parse(raw.subarray(raw.length-raw.readUInt32LE(16)))
area(7488,10483,316)
const block=(size,level)=>new District(world,7487-size/2,10482-size/2,size,level,1)
const b=block(270,0),item=roadLayers(b).items.find(q=>q.id===id)
const active=sheet.r.find(r=>r[0]===id)
const plan=prioritySurvey(active)
assert(plan&&!prioritySurvey(source.r.find(r=>r[0]===id)))
for(const stale of [{w:16.18},{lanes:2},{flags:128},{id:id+1},{speed:60},{p:item.p.slice(2)}]){
  assert(!priorityLanes(null,{...item,...stale},roadLetters))
}
const stops=markings(b).stops.filter(q=>q.road.id===id)
assert.equal(stops.length,2)
for(const stop of stops){
  assert(priorityStop(stop))
  assert(!priorityStop({...stop,sign:-stop.sign}))
  assert(!priorityStop({...stop,ref:'different'}))
}

const calls=[]
class Probe{
  pose=[1,0,0,1,0,0]
  stack=[]
  path=[]
  getContext(){return this}
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return this.createLinearGradient()}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  setTransform(){this.pose=[1,0,0,1,0,0]}
  resetTransform(){this.setTransform()}
  save(){this.stack.push([this.pose,this.fillStyle,this.strokeStyle,this.lineWidth])}
  restore(){[this.pose,this.fillStyle,this.strokeStyle,this.lineWidth]=this.stack.pop()}
  transform(a,b,c,d,e,f){
    const [u,v,w,z,x,y]=this.pose
    this.pose=[u*a+w*b,v*a+z*b,u*c+w*d,v*c+z*d,u*e+w*f+x,v*e+z*f+y]
  }
  translate(x,z){this.transform(1,0,0,1,x,z)}
  scale(u,v){this.transform(u,0,0,v,0,0)}
  rotate(angle){
    const x=Math.cos(angle),z=Math.sin(angle)
    this.transform(x,z,-z,x,0,0)
  }
  point(x,z){
    const [a,b,c,d,e,f]=this.pose
    return [a*x+c*z+e,b*x+d*z+f]
  }
  beginPath(){this.path=[]}
  moveTo(x,z){this.path.push([this.point(x,z)])}
  lineTo(x,z){
    if(!this.path.length)this.moveTo(x,z)
    else this.path.at(-1).push(this.point(x,z))
  }
  stroke(){calls.push({stroke:this.strokeStyle,path:this.path,width:this.lineWidth})}
  fill(){calls.push({fill:this.fillStyle,path:this.path})}
  measureText(t){return {width:t.length*72}}
  fillText(text){calls.push({text,centre:this.point(0,0),ahead:this.point(0,-1)})}
  setLineDash(){} closePath(){} fillRect(){} clearRect(){} strokeRect(){}
  rect(){} arc(){} ellipse(){} clip(){} roundRect(){} drawImage(){}
  strokeText(){} putImageData(){} quadraticCurveTo(){} bezierCurveTo(){}
}

const probe=new Probe()
assert(priorityLanes(probe,item,roadLetters))
assert.equal(probe.stack.length,0)
const near=calls.splice(0)
const labels=near.filter(q=>q.text)
assert.equal(labels.length,18)
assert.equal(near.filter(q=>q.fill==='#ffff00').length,5)
const stripes=near.filter(q=>q.stroke)
assert.equal(stripes.length,13)
let closest=-Infinity,samples=0
for(const q of near)for(const path of q.path||[]){
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i]
    const n=Math.ceil(Math.hypot(u-x,v-z)/.12)
    for(let j=0;j<=n;j++){
      const distance=sealDistance(world,x+(u-x)*j/n,z+(v-z)*j/n)
      if(q.stroke==='#ffffff'&&q.width===.11)assert(distance<-.417,'Paint under gutter')
      closest=Math.max(closest,distance)
      samples++
    }
  }
}
assert(closest<0&&samples>4000)
for(const {text,centre:[x,z],ahead:[u,v]} of labels){
  const hit=world.roadAt(x,z,9,r=>r.id===id,true)
  const {tx,tz}=hit.road
  assert(hit.side*((u-x)*tx+(v-z)*tz)>0,'Reversed '+text)
  assert(sealDistance(world,x,z)<-.85)
}
const saved=globalThis.OffscreenCanvas
try{
  globalThis.OffscreenCanvas=Probe
  for(const [size,level] of [[60,0],[48,1],[120,1],[120,2]]){
    raster(block(size,level),128)
    for(const s of stripes)assert(calls.some(q=>q.stroke===s.stroke&&q.width===s.width&&
      JSON.stringify(q.path)===JSON.stringify(s.path)))
    for(const {text,centre:[x,z]} of labels){
      assert.equal(calls.filter(q=>q.text===text&&
        Math.hypot(q.centre[0]-x,q.centre[1]-z)<.02).length,1)
    }
    assert.equal(calls.filter(q=>q.text==='BUS').length,2)
    calls.length=0
  }
  roadPage(raw,128)
  for(const s of stripes){
    const colour=s.stroke==='#ffffff'?'#ffbb00':'#ffdf00'
    const [a,b]=s.path[0][0]
    const q=calls.find(q=>q.stroke===colour&&q.path.length&&
      Math.hypot(q.path[0][0][0]+sheet.x-a,q.path[0][0][1]+sheet.z-b)<.002)
    assert(q)
    assert.equal(q.path.length,s.path.length)
    for(const [i,path] of q.path.entries())for(const [j,[x,z]] of path.entries()){
      const [u,v]=s.path[i][j]
      assert(Math.hypot(x+sheet.x-u,z+sheet.z-v)<.002)
    }
  }
}finally{
  if(saved)globalThis.OffscreenCanvas=saved
  else delete globalThis.OffscreenCanvas
}
console.log({samples,closest,labels:labels.length,stripes:stripes.length})
