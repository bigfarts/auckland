// The viewer only paints the fitted ground below existing layers.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {roadPage} from '../src/auckland/outlook-routes.js'
import {raster} from '../src/auckland/paving.js'
import {within} from '../src/auckland/world-math.js'
import {houseCourts,courtMargins,innerCourts,stepLinks,sharedAprons,rebuiltCourts,driveCourts} from '../src/auckland/streetscape-house-courts.js'
import data from '../src/auckland/streetscape-house-court-data.js'
import walks from '../src/auckland/streetscape-entrance-data.js'
import lawns from '../src/auckland/streetscape-entrance-lawns.js'
import {frontagePlan,accessPaths} from '../src/auckland/streetscape-access.js'
import {correctedTrees} from '../src/auckland/vegetation-sites.js'

const raw=key=>{
  const url=new URL('../Auckland-data/sheets/'+key+'.js',import.meta.url)
  return gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
}
const {area,get,world}=district()
const ids=new Set()
let garages=0,chip=0
for(const [key,payload] of Object.entries(data)){
  const s=get(key),list=houseCourts(s)
  assert.equal(list,houseCourts(s))
  assert.equal(list.length*28,atob(payload).length,key)
  assert.deepEqual(houseCourts(unpackSheet(raw(key))),list,key)
  assert.deepEqual(houseCourts({...s,b:s.b.slice().reverse(),r:s.r.slice().reverse()}),list,key)
  for(const [records,stride] of [[walks,12],[lawns,10]]){
    const page=Buffer.from(records[key]||'','base64')
    for(let i=0;i<page.length;i+=stride){
      const id=page.readIntLE(i,6)
      assert(!list.some(q=>q.id===id),id)
    }
  }
  for(const q of list){
    const {id,p,a,b,c,d,way}=q
    assert(!ids.has(id)&&id>0&&way>0&&p.length===8,id)
    assert(a>=2&&b>=2&&c<=1198&&d<=1198)
    assert(Math.abs(p[0]+p[4]-p[2]-p[6])<.21)
    assert(Math.abs(p[1]+p[5]-p[3]-p[7])<.21)
    ids.add(id)
    if(q.chip)chip++
    const x=(a+c)*.5+s.x,z=(b+d)*.5+s.z
    area(x,z,78)
    const block=new District(world,x-15,z-15,30,0,1)
    const m=[...world.houses(x,z,42)].find(m=>m.id===id)
    const plan=frontagePlan(block,m)
    assert(plan?.foot&&plan.f.door&&!plan.yard&&!plan.observed,id)
    assert.equal(plan.road.id,way,id)
    assert.equal(plan.paths.length,plan.drive?2:1,id)
    assert(plan.foot.lawnStart==null&&plan.foot.entranceWalk==null)
    const paths=accessPaths(block,1)
    assert(paths.includes(plan.foot),id)
    if(plan.drive){
      garages++
      assert(plan.f.garage&&paths.includes(plan.drive),id)
    }
    // The selected bed exclusion is world-space, unlike atlas vertices.
    const margins=courtMargins(block,2)
    assert(margins.some(poly=>within(poly,x,z)),id)
    for(const tree of correctedTrees(block))assert(!within(p,tree.x-s.x,tree.z-s.z),id)
    const other=o=>o.id!==id
    for(let i=1;i<=8;i++)for(let j=1;j<=8;j++){
      const u=i/9,v=j/9
      const axis=k=>(1-v)*((1-u)*p[k]+u*p[k+2])+v*((1-u)*p[k+6]+u*p[k+4])
      const a=axis(0)+s.x,b=axis(1)+s.z
      assert.equal(world.zone(a,b),16,id)
      assert(!world.blocked(a,b,.1,other),id)
      assert(!world.roadAt(a,b,.2,r=>!(r.flags&6)),id)
    }
  }
}
for(const id of [3669306,4191410,1196527,1176502,3801442,3803702,3761359,3704754,4075791,4061381])assert(!ids.has(id),id)
assert.deepEqual([ids.size,garages,chip],[535,55,239])

// A missing, moved, duplicated or reclassified anchor invalidates the
// applied fit. This includes an edited way with the original road ID.
const sample=get('16_20'),id=4184498
const match=s=>houseCourts(s).find(q=>q.id===id)
const fit=match(sample)
assert(fit)
for(const [field,anchor,indices] of [['b',id,[1,2,6]],['r',fit.way,[2,4,7]]]){
  const list=sample[field],rest=list.filter(r=>r[0]!==anchor)
  const row=list.find(r=>r[0]===anchor&&match({...sample,[field]:[...rest,r]}))
  assert(row)
  const keep=(...rows)=>match({...sample,[field]:[...rest,...rows]})
  assert(!keep()&&!keep(row,row))
  for(const index of indices){
    const changed=structuredClone(row)
    if(index===1||index===7)changed[index][0]++
    else changed[index]++
    assert(!keep(changed))
  }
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
const saved=globalThis.OffscreenCanvas
try{
  globalThis.OffscreenCanvas=Probe
  for(const [key,id,read=houseCourts] of [
    ['16_20',4184498],['17_2',4102753],['8_5',4150066],
    ['12_2',4126306,innerCourts],['6_1',4008715,innerCourts],['13_9',4057100,innerCourts],
    ['-10_-3',3684329,stepLinks],['-5_-26',3778640,stepLinks],['11_20',4169357,stepLinks],
    ['-3_-12',3802166,sharedAprons],['11_8',4053445,sharedAprons],['-8_2',3746139,sharedAprons],
    ['8_11',-1363962886,rebuiltCourts],['-9_5',-1335865399,rebuiltCourts],
    ['-5_2',-1431471039,rebuiltCourts],['11_7',-1526885522,rebuiltCourts],
    ['-10_1',3673073,driveCourts],['-2_-47',3903321,driveCourts],['-6_2',3704748,driveCourts]
  ]){
    const s=get(key),q=read(s).find(t=>t.id===id)
    const x=s.x+(q.a+q.c)/2,z=s.z+(q.b+q.d)/2
    area(x,z,224)
    function verify(colour,u,v,joints=false){
      const i=calls.findIndex(([style,p])=>style===colour&&p?.length===q.p.length&&
        p.every((value,j)=>Math.abs(value-q.p[j]-(j%2?v:u))<1e-6))
      assert(i>=0,'missing court '+id)
      if(joints)assert.equal(calls[i+2][0],q.chip?'#29db12':'#29db08')
      assert(calls.slice(i+(joints?3:1)).some(([,p])=>!p),'wrong paint order '+id)
      calls.length=0
    }
    for(const [size,level] of [[60,0],[48,1],[120,1],[120,2]]){
      raster(new District(world,x-size*.5,z-size*.5,size,level,1),128)
      if(q.joints&&size>=120)verify(q.joints.mask,s.x,s.z)
      else verify(q.chip?'#00db12':'#00db08',s.x,s.z,level<2)
    }
    for(const integrated of [false,true]){
      roadPage(raw(key),302,integrated)
      verify(q.joints?.far??'#00ba00',0,0)
    }
  }
}finally{globalThis.OffscreenCanvas=saved}
console.log({homes:ids.size,garages,chip,sheets:Object.keys(data).length})
