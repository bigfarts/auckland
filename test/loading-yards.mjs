// The viewer only paints the fitted ground below existing layers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {raster} from '../src/auckland/paving.js'
import {nearSegment,within} from '../src/auckland/world-math.js'
import {parkingSurface} from '../src/auckland/parking-surface.js'
import {loadingStrips} from '../src/auckland/streetscape-loading.js'
import data from '../src/auckland/streetscape-loading-data.js'
import pages from '../scripts/auckland/loading-pages.json' with {type:'json'}

const raw=key=>{
  const url=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
const {area,get,world}=district()
const walls=new Set()
let strips=0,light=0
for(const [key,payload] of Object.entries(data)){
  const s=get(key),list=loadingStrips(s)
  assert.equal(list,loadingStrips(s))
  assert.equal(list.length*25,atob(payload).length,key)
  assert.deepEqual(loadingStrips(unpackSheet(raw(key))),list,key)
  // Ancillary parking and public access remain in the earlier survey.
  const existing=parkingSurface(s).sites.map(site=>site[2])
  for(const [k,,p] of s.a)if([3,7,8,13,17].includes(k))existing.push(p)
  for(const {id,p,a,b,c,d,finish} of list){
    assert(id>0&&p.length===8&&Math.abs(finish)===1)
    assert(a>=3&&b>=3&&c<=1197&&d<=1197)
    assert(Math.abs(p[0]+p[4]-p[2]-p[6])<.21)
    assert(Math.abs(p[1]+p[5]-p[3]-p[7])<.21)
    const x=(a+c)*.5,z=(b+d)*.5
    assert(within(p,x,z))
    assert.equal(s.zone[(x>>2)+(z>>2)*300],2,id)
    assert(!existing.some(path=>within(path,x,z,.1)),id)
    for(const [u,v,r] of pages[key]){
      assert(!within(p,u,v))
      for(let i=0,j=6;i<8;j=i,i+=2)
        assert(nearSegment(u,v,p[j],p[j+1],p[i],p[i+1])>(r-1)**2)
    }
    walls.add(id)
    strips++
    if(finish<0)light++
  }
}
for(const key of ['2_7','0_12','-4_-10','0_-1','1_-1'])assert.equal(data[key],undefined)
assert.deepEqual([strips,walls.size,light],[2024,1404,614])

// Reject a missing wall, duplicates, changed use or displaced plan.
const sample=get('10_8'),id=4113964,row=sample.b.find(r=>r[0]===id)
const rest=sample.b.filter(r=>r[0]!==id)
function count(...records){
  return loadingStrips({...sample,b:[...rest,...records]}).filter(q=>q.id===id).length
}
assert(count(row)>=2)
assert.equal(count(),0)
assert.equal(count(row,row),0)
for(const index of [1,2,6]){
  const moved=structuredClone(row)
  if(index===1)moved[1][0]++
  else moved[index]++
  assert.equal(count(moved),0)
}

// Intercept worker draw paths before the canvas transform. Verify the
// same corners and material, and that road strokes come afterwards.
const calls=[]
class Probe{
  getContext(){return this}
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return {addColorStop(){}}}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  measureText(text){return {width:text.length*21}}
  beginPath(){this.p=[]}
  moveTo(x,z){this.p.push(x,z)}
  lineTo(x,z){this.p.push(x,z)}
  fill(){calls.push([this.fillStyle,this.p])}
  stroke(){calls.push([this.strokeStyle,null])}
}
for(const op of ['putImageData','quadraticCurveTo','bezierCurveTo','strokeRect','clearRect',
  'resetTransform','setTransform','transform','translate','scale','roundRect','rotate',
  'save','restore','rect','arc','ellipse','closePath','setLineDash','fillRect',
  'fillText','strokeText','clip','drawImage'])Probe.prototype[op]=()=>{}
// The three smaller service surfaces have several adjoining anchors.
// They share the paint pass but are not industrial-strip survey records.
const checks=[
  ['-1_-16',-775440808,-480,-19059,-1],
  ['0_0',3922254,741,164,-1],
  ['0_0',3922250,760.9,172,1]
]
for(const [key,id,x,z,finish] of checks){
  const tile=get(key)
  const at=t=>loadingStrips(t).find(q=>within(q.p,x-t.x,z-t.z))
  assert.equal(at(tile)?.finish,finish)
  assert.deepEqual(at(unpackSheet(raw(key))),at(tile))
  const changed=tile.b.map(r=>{
    if(r[0]!==id)return r
    const q=structuredClone(r)
    q[1][0]++
    return q
  })
  assert.equal(at({...tile,b:changed}),undefined)
}
const saved=globalThis.OffscreenCanvas
try{
  globalThis.OffscreenCanvas=Probe
  for(const [key,id,u,v] of [['10_8',4113964],['2_6',3932466],['-6_2',3743111],...checks]){
    const s=get(key),q=loadingStrips(s).find(t=>u===undefined?t.id===id:within(t.p,u-s.x,v-s.z))
    const x=s.x+(q.a+q.c)/2,z=s.z+(q.b+q.d)/2
    area(x,z,224)
    const dx=q.finish<0
    function verify(colour,u,v){
      const i=calls.findIndex(([style,p])=>style===colour&&p?.length===q.p.length&&
        p.every((value,j)=>Math.abs(value-q.p[j]-(j%2?v:u))<1e-6))
      assert(i>=0,'missing yard '+id)
      assert(calls.slice(i+1).some(([,p])=>!p),'wrong paint order '+id)
      calls.length=0
    }
    for(const [size,level] of [[60,0],[48,1],[120,1],[120,2]]){
      raster(new District(world,x-size*.5,z-size*.5,size,level,1),128)
      verify(dx?'#00c400':'#00edff',s.x,s.z)
    }
    for(const integrated of [false,true]){
      roadPage(raw(key),302,integrated)
      verify(dx?'#00ba00':'#d70000',0,0)
    }
  }
}finally{globalThis.OffscreenCanvas=saved}
console.log({strips,light,buildings:walls.size,sheets:Object.keys(data).length})
