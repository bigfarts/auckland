// The viewer only paints the fitted ground below existing layers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'
import {serviceEntrance,shopReturns} from '../src/auckland/streetscape-shop-returns.js'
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
  const s=get(key),all=loadingStrips(s)
  assert.equal(all,loadingStrips(s))
  assert.deepEqual(loadingStrips(unpackSheet(raw(key))),all,key)
  // A sheet may hold both industrial strips and retail court polygons.
  const list=all.filter(q=>q.id!=null)
  assert.deepEqual(all.filter(q=>q.id==null),shopReturns(s,key)||[],key)
  assert.equal(list.length*25,atob(payload).length,key)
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
// The retail service surfaces have several adjoining anchors.
// They share the paint pass but are not industrial-strip survey records.
const checks=[
  ['-1_-16',-775440808,-480,-19059,-1],
  ['0_0',3922254,741,164,-1],
  ['0_0',3922250,760.9,172,1],
  ['3_8',4161770,4202.95,10723.51,-1],
  ['3_8',4161766,4224.29,10726.42,1],
  ['3_8',4161768,4220.41,10715.02,-1],
  ['3_8',4161770,4182.58,10699.74,1],
  ['3_8',4161768,4218.72,10699.98,1]
]
for(const [key,id,x,z,finish] of checks){
  const tile=get(key)
  const at=t=>loadingStrips(t).findLast(q=>within(q.p,x-t.x,z-t.z))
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
// The narrow divider widens into a lawn in front of the shops. Check
// both ends and the planting behind the small freestanding building.
const tile=get('3_8'),yards=shopReturns(tile,'3_8')
assert.deepEqual(yards.map(row=>row.finish),[-1,1,-1,1,1])
const pos=(u,v)=>[4198.1+(4*u+v)/Math.sqrt(17),10712.35+(4*v-u)/Math.sqrt(17)]
const cover=([x,z])=>yards.findLast(q=>within(q.p,x-tile.x,z-tile.z))?.finish
for(const [u,v] of [[-2,-5],[0,-6],[4,-16],[13,-23],[50,-15],[55,0],[-37,-14],[8,22],[10,25],[16,24],[18,25]]){
  assert.equal(cover(pos(u,v)),undefined)
}
for(let i=0;i<=36;i++){
  const v=1+i*.5
  assert.equal(cover(pos(11.5,v)),-1)
  assert.equal(cover(pos(15.6,v)),v>=2.5&&v<12.5?-1:1)
  for(const u of [12.35,13.5,14.4])assert.equal(cover(pos(u,v)),undefined)
}
// Checked open rather than inferred from spacing. Neither changing the
// road stamp nor dropping a surveyed wall should retain this exclusion.
const road=616747871,post=[4224.0213,10731.7911]
const excluded=changes=>serviceEntrance({at:()=>({...tile,...changes})},road,...post)
assert(excluded({}))
assert(!serviceEntrance({at:()=>tile},road,...pos(13,20)))
assert(!serviceEntrance({at:()=>tile},road,...pos(23,-7)))
assert(!serviceEntrance({at:()=>tile},road+1,...post))
const altered=tile.r.map(r=>r[0]!==road?r:structuredClone(r))
altered.find(r=>r[0]===road)[2]++
assert(!excluded({r:altered}))
const shed=tile.b.find(r=>r[0]===4161614)
for(const b of [tile.b.filter(r=>r!==shed),[...tile.b,structuredClone(shed)]]){
  assert.deepEqual(shopReturns({...tile,b},'3_8'),[])
  assert(!excluded({b}))
}
area(4198.1,10712.35,200)
for(const [u,v] of [[-4.82,27.8],[22.2,27.3]]){
  const path=world.roadAt(...pos(u,v),1,a=>a.k===12)
  assert(path&&path.d<path.road.half)
}
const walk=walking(world)
let walked=0
for(const [a,b,c,d] of [[-.5,26.8,0,3.98],[-4.82,27.8,-4.82,-6],[5.8,19.8,5.8,-4],
  [2.7,27.4,2.81,-3.5],[7,8,-6.72,8],[22.2,27.3,22.2,0],
  // Cross the old mast site and follow both rear aisles around the shops.
  [20.427,27.1,20.427,20],[-6.5,23,-6.5,-18],[-6.5,-14,-26,-14],[-25,-14,-25,1],
  [-40.1,22,-40.1,-1],[-40,-1,-26,-1],[22,24,22,-8],[22,-8,33,-8],[33,-8,33,-12.8],
  [33,-12.8,47,-12.8],[47,-12.8,47,24]]){
  const len=Math.hypot(c-a,d-b)
  const point=(_,x)=>{
    const t=(x-.39)/len
    const p=pos(a+(c-a)*t,b+(d-b)*t)
    assert(cover(p),'gap along approach '+p)
    return p
  }
  const result=walk(point,len+.39)
  assert(!result.blocked&&result.worst<.15)
  walked+=result.probes
}
assert(walked>7600)
const saved=globalThis.OffscreenCanvas
try{
  globalThis.OffscreenCanvas=Probe
  for(const [key,id,u,v] of [['10_8',4113964],['2_6',3932466],['-6_2',3743111],...checks]){
    const s=get(key),q=loadingStrips(s).findLast(t=>u===undefined?t.id===id:within(t.p,u-s.x,v-s.z))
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
console.log({strips,light,walked,buildings:walls.size,sheets:Object.keys(data).length})
