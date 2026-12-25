// node test/village-drive.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'
import {islandPalms} from '../src/auckland/vegetation-island-palms.js'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {within} from '../src/auckland/world.js'
import {deck} from '../src/auckland/airport-finish.js'
import {raster} from '../src/auckland/paving.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {streetPanel} from '../src/auckland/streetscape-curbs.js'
import {groundAt,groundStep} from '../src/auckland/streetscape-height.js'
import {villageCourt,villagePaint,villageRules} from '../src/auckland/architecture-village-drive.js'

const {get,area,world}=district(),s=get('5_3')
area(6950,3855,135)
assert(villageCourt(s))
for(const mutate of [
  v=>v.b.find(q=>q[0]===-169263485759)[1][0]++,
  v=>v.b.find(q=>q[0]===3971014)[1][0]++,
  v=>v.r.find(q=>q[0]===98991079)[7][0]++,
  v=>v.r.find(q=>q[0]===134493421)[7][0]++,
  v=>v.a[19][2][0]++,
  v=>v.a.push([7,'',v.a[21][2]])
]){
  const q=structuredClone(Object.fromEntries(['b','r','i','j','d','a'].map(k=>[k,s[k]])))
  mutate(q)
  assert(!villageCourt(q))
  const b=new District({at:()=>q},6960,3840,60,0,1)
  villagePaint(null,deck,b)
  villageRules(b,assert.fail)
}

const strokes=[],patches=[],frames=[]
class Probe{
  getContext(){
    return new Proxy(this,{get:(o,k)=>o[k]??(()=>{})})
  }
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return this.createLinearGradient()}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  measureText(t){return {width:t.length*21}}
  transform(a,b,c,d,x,z){
    if(a===.075&&b===0&&c===0&&d===.075){
      frames.push([x,z])
      this.capture=true
    }
  }
  restore(){this.capture=false}
  beginPath(){this.path=[]}
  moveTo(x,z){if(this.capture===true)this.path.push([x,z])}
  lineTo(x,z){if(this.capture===true)this.path.at(-1).push(x,z)}
  fill(){if(this.capture===true)patches.push([this.fillStyle,this.path[0]])}
  stroke(){if(this.capture===true)strokes.push([this.strokeStyle,this.lineWidth,this.path])}
}
const saved=globalThis.OffscreenCanvas
const raw=gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/sheets/5_3.js',import.meta.url),'utf8').split('"')[3],'base64'))
let reference,amber
try{
  globalThis.OffscreenCanvas=Probe
  for(const [size,level] of [[60,0],[48,1],[120,1],[120,2],[0,0]]){
    frames.length=strokes.length=patches.length=0
    if(size)raster(new District(world,6956-size/2,3862-size/2,size,level,1),128)
    else roadPage(raw,256)
    assert.equal(frames.length,1)
    const [[x,z]]=frames
    assert(Math.abs(x+(size?0:s.x)-6909.975)<1e-6&&z+(size?0:s.z)===3822)
    const locations=[patches.map(q=>q[1]),strokes[0][2]]
    reference??=locations
    assert.deepEqual(locations,reference)
    const tar=patches.filter(q=>q[0]===(size?deck.tar:'#d70000')).map(q=>q[1])
    const asphalt=(x,z)=>tar.some(q=>within(q,x,z))
    for(const p of [[316,363],[495,505],[851,635],[740,697],[620,654]])assert(asphalt(...p))
    for(const p of [[660,513],[527,393],[180,327],[260,247],[914,527],[834,367]])assert(!asphalt(...p))
    const court=patches.filter(q=>q[0]===(size?'#00e9bf':'#00cf00')).map(q=>q[1])
    assert(court.some(q=>within(q,1345,420)))
    assert(!court.some(q=>within(q,1232,468)))
    assert.equal(strokes.length,size?1:2)
    const [ink,width,white]=strokes[0]
    assert.equal(ink,size?deck.roadWhite:'#ffed00')
    assert(Math.abs(width*.075-.099)<.001)
    assert.equal(white.length,25)
    if(!size){
      amber=strokes[1][2]
      assert.equal(strokes[1][0],'#ffda00')
      assert.equal(amber.length,2)
    }
    for(const [,,rules] of strokes)for(const [u,v,l,r] of rules){
      for(let j=0;j<8;j++){
        const p=u+(l-u)*(j+.5)/8,q=v+(r-v)*(j+.5)/8
        assert(asphalt(p,q),[u,v,l,r,p,q])
        assert(!world.blocked(6909.975+p*.075,3822+q*.075,.11))
      }
    }
  }
}finally{globalThis.OffscreenCanvas=saved}

for(const level of [0,1,2]){
  const b=new District(world,6960,3840,60,level,1)
  let n=0
  villageRules(b,(q,tone,h)=>{
    const [x,z,u,v]=amber[n++]
    for(const [a,d,i,j] of [[x,z,0,3],[u,v,1,2]]){
      assert(Math.abs((q[i][0]+q[j][0])*.5-6909.975-.075*a)<1e-6)
      assert(Math.abs((q[i][1]+q[j][1])*.5-3822-.075*d)<1e-6)
    }
    streetPanel(b,(u,v)=>groundAt(b,u,v),groundStep(b),q,tone,h)
  })
  assert.equal(n,2)
  const {parts}=b.finish()
  assert.equal(parts.length,1)
  const {p,i}=parts[0]
  assert(p.every(Number.isFinite))
  for(let k=0;k<p.length;k+=3){
    const u=p[k]+b.ox,v=p[k+2]+b.oz
    assert(b.covers(u,v))
    assert(Math.abs(p[k+1]-groundAt(b,u,v)-.142)<.0011)
  }
  for(let k=0;k<i.length;k+=3){
    const a=i[k]*3,c=i[k+1]*3,d=i[k+2]*3
    assert((p[c+2]-p[a+2])*(p[d]-p[a])>(p[c]-p[a])*(p[d+2]-p[a+2]))
  }
}
// The five crowns also hide the edge of the old parking court. Use
// the existing source peaks and ensure each corrected shaft remains
// off the asphalt, with no duplicate parent at the former location.
const stems=islandPalms.filter(([x,z])=>x>=6920&&x<6980&&z>=3840&&z<3865)
assert.equal(stems.length,5)
assert.equal(stems.filter(row=>row.length===10).length,4)
for(const [a,c,h,form,,,dx=0,dz=0] of stems){
  const x=a+.5,z=c+.5
  const t=[...world.trees(x,z,.2)].find(q=>q.x===x&&q.z===z)
  const block=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  const samples=[...correctedTrees(block)].filter(q=>q.key===t.key)
  assert.equal(samples.length,1)
  const [sample]=samples
  assert.equal(sample.form,form)
  assert.equal(Math.round(sample.h*5),h)
  assert(Math.hypot(sample.x-x-dx,sample.z-z-dz)<.04)
  for(const [ink,p] of patches)if(ink==='#d70000')
    assert(!within(p,(sample.x-6909.975)/.075,(sample.z-3822)/.075))
}
console.log('Village drive and 27 measured dividers agree at both distances')
