// Validate the colour mask on both worker paths before material shading.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {raster,roadLayers} from '../src/auckland/paving.js'
import {deck} from '../src/auckland/airport-finish.js'
import {sealedCircuit,cementCircuit} from '../src/auckland/quay-terminal-paint.js'
import {loaderSite,loadingFence} from '../src/auckland/architecture-loader-plan.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {fenceKind} from '../src/auckland/streetscape-fence-record.js'

const {area,world,get}=district(),calls=[]
class Canvas{
  getContext(){return this}
  getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}}
  createImageData(w,h){return this.getImageData(0,0,w,h)}
  createLinearGradient(){return {addColorStop(){}}}
  createRadialGradient(){return {addColorStop(){}}}
  getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}}
  measureText(text){return {width:text.length*21}}
  beginPath(){this.path=[]}
  moveTo(x,z){this.path.push(x,z)}
  lineTo(x,z){this.path.push(x,z)}
  stroke(){calls.push([this.strokeStyle,this.path])}
  fill(){calls.push([this.fillStyle,this.path])}
  fillRect(...p){calls.push([this.fillStyle,p])}
}
for(const op of ['putImageData','quadraticCurveTo','bezierCurveTo','strokeRect','clearRect',
  'resetTransform','setTransform','transform','translate','scale','roundRect','rotate',
  'save','restore','rect','arc','ellipse','closePath','setLineDash',
  'fillText','strokeText','clip','drawImage'])Canvas.prototype[op]=()=>{}

const original=globalThis.OffscreenCanvas
try{
  globalThis.OffscreenCanvas=Canvas
  for(const [key,ids,x,z] of [['1_-2',[809867663,884266729],2311,-1272],['11_16',[975107557],14300,19930]]){
    area(x,z,280)
    const s=get(key),sheet=gunzipSync(Buffer.from(readFileSync('Auckland-data/sheets/'+key+'.js','utf8').split('"')[3],'base64'))
    const signed=s.r.filter(r=>sealedCircuit(s,r))
    assert.deepEqual(signed.map(r=>r[0]).sort(),ids)
    for(const r of signed){
      const changed=structuredClone(r)
      changed[7][0]++
      assert.equal(sealedCircuit(s,changed),false)
      assert.equal(sealedCircuit({...s,b:[]},r),false)
    }
    function painted(far,level){
      for(const row of signed){
        const path=row[7].map((v,j)=>v*.05+(far?0:j%2?s.z:s.x))
        const match=calls.find(([colour,p])=>p?.length===path.length&&p.every((t,j)=>Math.abs(t-path[j])<1e-6))
        assert.equal(match?.[0],far?'#d70000':'#00edff','Unsealed lane '+row[0])
      }
      if(key==='1_-2'){
        assert(calls.some(([col,p])=>col===(far?'#d70000':deck.tar)&&p?.[0]===-39.37))
        const bars=calls.filter(([col,p])=>col===deck.roadWhite&&p?.[2]===.39)
        assert.equal(bars.length,!far&&level<2?20:0)
      }
      calls.length=0
    }
    for(const level of [0,1,2]){
      const b=new District(world,x-60,z-60,120,level,1)
      const items=roadLayers(b).items.filter(q=>q.serviceTar).map(q=>q.id).sort()
      assert.deepEqual(items,ids)
      raster(b,128)
      painted(false,level)
    }
    for(const integrated of [false,true]){
      roadPage(sheet,302,integrated)
      painted(true)
    }
  }
}finally{globalThis.OffscreenCanvas=original}

const [x,z]=loaderSite.point(-9,-29)
area(x,z,290)
const s=get('1_-2'),changed={...s,b:s.b.filter(r=>r[0]!==3920717)}
const b=new District(world,x-82,z-82,164,0,2)
const lines=survey(b,19).lines.filter(q=>q.k===4&&fenceKind(q.k,q.spec,q.record)==='net')
const profiles=lines.map(q=>q.record&31).sort()
assert.deepEqual(profiles,[16,16,16,18,18,21,22,22,23])
for(const [k,h,spec,p] of s.l){
  if(k!==4||h||spec||!loadingFence(s,p))continue
  const other=p.slice()
  other[0]++
  assert.equal(loadingFence(s,other),0)
  assert.equal(loadingFence(changed,p),0)
}
cementCircuit(new Canvas(),null,changed)
assert.equal(calls.length,0)
console.log('Three sealed service paths in five raster modes, 20 bars, fence profiles (dm)',profiles)
