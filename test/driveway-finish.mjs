// Run with node test/driveway-finish.mjs. Probe the actual draw calls
// on paired suburban and rural ways at each supported distance.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {roadLayers,raster} from '../src/auckland/paving.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {mappedAccess,trackInfill} from '../src/auckland/access-surface.js'
import {driveFinish} from '../src/auckland/streetscape-drive-finish.js'
import data,{count} from '../src/auckland/streetscape-drive-data.js'

const tally=new Uint32Array(9)
let id=0,n=0,scale=1
for(const b of Buffer.from(data,'base64')){
  n+=(b&127)*scale
  if(b>=128){scale*=128;continue}
  id+=1+Math.floor(n/8)
  const code=(n&7)+1
  n=0;scale=1
  tally[code]++
  const group=code===7?2:code===6?1:0
  const finish=driveFinish(id,21,group<<10)
  assert(finish)
  assert.equal(!!finish.centre,code===5||code===8)
  assert.equal(!!finish.asphalt,code===4)
  assert.equal(!!finish.setts,code===6)
  assert.equal(!!finish.grass,code===7)
  for(const k of [7,9,12,14])assert.equal(driveFinish(id,k,group<<10),null)
  for(const flags of [2,4])assert.equal(driveFinish(id,21,(group<<10)|flags),null)
  for(const prior of [0,1,2,3])if(prior!==group)assert.equal(driveFinish(id,21,prior<<10),null)
  assert.equal(driveFinish(id,21,group<<10,true),null)
}
assert.equal(count,2198)
assert.deepEqual([...tally],[0,702,409,122,817,19,9,82,38])
assert.equal(driveFinish(0,21,0),null)

let target,strokes=[]
// Work in metres. Record styles on the exact source polylines rather
// than relying on pixel colour readback or browser canvas support.
class Probe{
  getContext(){return this}
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  putImageData(){}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return {addColorStop(){}}}
  quadraticCurveTo(){}
  bezierCurveTo(){}
  strokeRect(){}
  clearRect(){}
  resetTransform(){}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  beginPath(){this.first=null}
  moveTo(x,z){this.first??=[x,z]}
  lineTo(x,z){this.moveTo(x,z)}
  stroke(){
    if(this.first&&Math.hypot(this.first[0]-target[0],this.first[1]-target[1])<.0001)
      strokes.push([this.lineWidth,this.strokeStyle])
  }
  setTransform(){}
  transform(){}
  translate(){}
  scale(){}
  roundRect(){}
  rotate(){}
  save(){}
  restore(){}
  rect(){}
  arc(){}
  ellipse(){}
  closePath(){}
  setLineDash(){}
  fillRect(){}
  measureText(t){return {width:t.length*21}}
  fillText(){}
  strokeText(){}
  fill(){}
  clip(){}
  drawImage(){}
}
const {world,area}=district()
const saved=globalThis.OffscreenCanvas
let checked=0,tracks=0

const samples=[
  [290774327,1,728.523,172.595],
  [1115386247,1,-7501.062,-51290.757],
  [302373202,2,250.613,-804.826],
  [1304563017,2,-2594.711,43469.451],
  [1098188813,3,417.982,173.939],
  [1206342495,3,20741.342,36985.793],
  [290777281,4,458.827,154.807],
  [1562122501,4,-3082.249,-40999.626],
  [1328761626,5,-3183.34,4135.742],
  [1550337648,5,12272.338,5164.306],
  [971254999,6,-2792.058,-5099.691],
  [995443814,6,26669.535,-6225.17],
  [1135662300,7,2156.988,1393.619],
  [1491873241,7,-35575.53,-31630.977],
  [1375729174,8,-450.84,-5110.361],
  [1381135712,8,-19997.336,-63890.584]
]

try{
  globalThis.OffscreenCanvas=Probe
  for(const [id,code,x,z] of samples){
    area(x,z,175)
    const s=world.at(x,z)
    const b=new District(world,x-30,z-30,60,0,1)
    const item=roadLayers(b).items.find(p=>p.id===id)
    assert(item&&!item.aisle,'Missing mapped drive '+id)
    const q=driveFinish(item.id,item.k,item.flags,item.aisle)
    assert(q)
    const {p,w}=item
    const geometry=[...p]
    target=[item.x+p[0]*.05,item.z+p[1]*.05]
    for(const [size,level,detail] of [[60,0,true],[48,1,true],[120,1,false]]){
      strokes=[]
      const tile=new District(world,x-size*.5,z-size*.5,size,level,1)
      raster(tile,128)
      const tone=detail&&!q.grass?'rgb('+q.ink+',219,'+q.blue+')':q.mask
      assert(strokes.some(([width,col])=>col===tone&&
        Math.abs(width-w+(detail&&!q.grass ? .174 : 0))<.0001),'Missing surface '+id+' '+level)
      checked++
    }
    // Stone joints and concrete pours stop at asphalt and grass.
    if(!q.grass){
      const g=new Probe()
      let strokes=0
      g.stroke=()=>{strokes++}
      mappedAccess(g,item,false,q)
      assert.equal(strokes,q.asphalt?3:5)
      if(q.centre){
        const points=[]
        g.lineTo=(u,v)=>points.push([u,v])
        trackInfill(g,item,q.centre,world)
        assert(points.length>2)
        assert.equal(g.strokeStyle,code===8?'#002000':'#005600')
        assert(g.lineWidth>.7&&g.lineWidth<w*.427)
        for(const [u,v] of points)assert(sealDistance(world,u,v,1.22)>=.944)
        tracks+=points.length
      }
    }
    assert.deepEqual([...p],geometry)
    target=[p[0]*.05,p[1]*.05]
    strokes=[]
    const raw=readFileSync('Auckland-data/sheets/'+s.i+'_'+s.j+'.js','utf8')
    roadPage(gunzipSync(Buffer.from(raw.split('"')[3],'base64')),32)
    const hits=strokes.filter(([u])=>Math.abs(w-u)<.0001)
    if(q.grass)assert(!hits.some(([,col])=>col==='#005100'))
    else assert(hits.some(([,col])=>col===q.far),'Distant mismatch '+id)
    checked++
  }
}finally{
  if(saved)globalThis.OffscreenCanvas=saved
  else delete globalThis.OffscreenCanvas
}
console.log({count,checked,tracks})
