// Check the side, length and tone record on every supported tile.
// Exercise kerb, clearance, landing and material decisions on sampled
// urban streets with both parcel orientations, no imagery required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment} from '../src/auckland/world.js'
import {lotLines} from '../src/auckland/streetscape-lot-lines.js'
import {frontageFences,boundaries} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {accessPaths,frontagePlan,surveyedApron,vehicleAccess} from '../src/auckland/streetscape-access.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {finishFor} from '../src/auckland/access-surface.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {roadLayers} from '../src/auckland/paving.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {streetParking} from '../src/auckland/parking.js'
import aprons from '../src/auckland/streetscape-apron-data.js'
import pads from '../src/auckland/streetscape-pad-data.js'

assert.deepEqual(Object.keys(pads),Object.keys(aprons))
let linked=0,long=0
for(const key of Object.keys(pads)){
  const [i,j]=key.split('_').map(Number)
  const parcels=gunzipSync(Buffer.from(readFileSync('Auckland-data/parcels/'+key+'.js','utf8').split('"')[3],'base64'))
  const s={i,j,x:i*1200,z:j*1200,parcels}
  const read=source=>lotLines({near:()=>[source]},s.x+600,s.z+600,650,0)
  for(const p of read(s)){
    if(!p.apron){assert.equal(p.trace,undefined);continue}
    assert(Number.isInteger(p.trace)&&p.trace>=0&&p.trace<=65535)
    linked++
    for(const bits of [p.trace&255,p.trace>>8]){
      const n=bits&31
      assert(!bits||n>=3&&n<=28)
      if(n>=8)long++
    }
  }
  if(key==='-1_2'){
    // A regenerated packet with stale measurements must fail closed.
    const saved=pads[key]
    const broken=Buffer.from(saved,'base64')
    broken[0]^=1
    try{
      pads[key]=broken.toString('base64')
      const rows=[...read({...s})].filter(q=>q.apron)
      assert(rows.length&&rows.every(p=>p.trace===undefined))
    }finally{
      pads[key]=saved
    }
  }
}
assert.equal(linked,15327)
assert.equal(long,22670)
console.log({linked,long})

const {world,area}=district()
let count=0,probes=0,min=Infinity,max=-Infinity
function lip(b,x,z){
  const {p,i}=b.batches.get('kerb')
  let y=-Infinity
  for(let j=0;j<i.length;j+=3){
    const a=i[j]*3,l=i[j+1]*3,r=i[j+2]*3
    const ax=p[a],az=p[a+2]
    const u=x-b.ox-ax,v=z-b.oz-az
    if(Math.abs(u)>3||Math.abs(v)>3)continue
    const lx=p[l]-ax,lz=p[l+2]-az,rx=p[r]-ax,rz=p[r+2]-az
    const det=lx*rz-rx*lz
    if(Math.abs(det)<1e-10)continue
    const g=(u*rz-v*rx)/det,h=(lx*v-lz*u)/det
    if(Math.min(g,h,1-g-h)<-.000006)continue
    y=Math.max(y,g*p[l+1]+h*p[r+1]+(1-g-h)*p[a+1])
  }
  return y-groundAt(b,x,z)
}

const samples=[
  [11874.9691,11999.8927,4144558,'pad'],
  [14532.4226,9630.6483,4055307,'pad'],
  [-11739.8213,-4366.7338,3700147,'pad'],
  [-1906.2143,-269.0693,4002599,'pad'],
  [1049.768,-11910.8116,3864635,'pad'],
  [16979.3972,5498.7367,4129492,'pad'],
  [-1876.9397,-6873.9157,3845344,'pad'],
  [2343.1332,-26010.4335,3850840,'pad'],
  [15563.6286,24176.9441,4240654,'pad'],
  [-5803.6111,-29598.5748,3779715,'pad'],
  [-3289.3776,8189.0013,3655296,'pad'],
  [-2645.1186,1996.8445,3995349,'pad'],
  [-8006.897,-2909.2797,3697916,'pad'],
  [-3514.1185,6306.1928,3668539,'pad'],
  [11206.2073,21258.6885,4231295,'pad'],
  [12099.2799,40334.1659,1193659,'pad'],
  [14608.4906,5512.4474,4149186,'pad'],
  [-3831.6984,7470.2125,3771206,'pad'],
  [-3759.6661,-28011.0589,3780781,'pad'],
  [-1585.7202,3641.9251,4030858,'pad'],
  [5068.3264,-26954.9273,3807838,'pad'],
  [-11266.7103,3479.6472,3690178,'pad'],
  [-9182.9544,2456.0964,3763249,'pad'],
  [9783.3189,12190.121,4156142,'pad'],
  [7304.0209,14212.4023,4143704,'strip'],
  [11058.7389,6366.6706,4040506,'strip'],
  [-5752.9977,-30561.7081,3779044,'strip'],
  [635.2933,4588.4929,3946236,'strip'],
  [14381.3224,5080.2417,4131639,'strip'],
  [10418.3859,6217.1902,4076747,'strip'],
  [22960.5799,4578.4009,4161082,'garage'],
  [-9104.3199,1830.1117,3699610,'garage'],
  [-25815.0833,-20329.2239,2660525,'garage'],
  [18009.3625,23264.5141,4219671,'garage'],
  [-2944.1532,-5571.7049,3828777,'garage'],
  [-5259.4567,-29626.868,3780169,'garage']
]

for(const [x,z,id,code] of samples){
  area(x,z,341)
  const m=[...world.houses(x,z,42)].find(m=>m.id===id)
  assert(m,'Missing owner '+id)
  for(const level of [0,1]){
    const b=new District(world,Math.round(x/2)*2-30,Math.round(z/2)*2-30,60,level,1)
    const q=frontagePlan(b,m),p=q?.drive
    assert(q&&p&&q.paths.includes(p)&&q.foot,'Detached hardstand '+id)
    assert(!q.observed&&!q.lane&&!q.shared&&!p.joined)
    const paths=accessPaths(b,5)
    assert(paths.includes(p))
    const strip=surveyedApron(world,q,true)
    assert(strip&&Math.abs(strip.t-p.t)<=.39)
    const e=q.lot.guide,left=e.tx*q.nz-e.tz*q.nx>0
    const run=e.trace>>>(left?0:8)&255
    const measured=(run&31)*.625
    const tone=run>>5&3
    assert.equal(p.driveTone,tone)
    assert.equal(!!p.fullPaving,!!(run&128))
    const finish=finishFor(p,true)
    if(tone)assert.equal(finish.kind,[0,0,1,4][tone])
    if(p.fullPaving)assert(!finish.strips)
    if(code==='strip'){
      const prior=finishFor({...p,fullPaving:false,driveTone:0},true)
      assert(p.side&&!p.pad&&p.fullPaving&&prior.strips&&!finish.strips)
      continue
    }
    if(code==='garage'){
      assert(q.f.garage&&!p.pad&&!p.side)
      assert(Math.hypot(q.f.garage.x-p.ax,q.f.garage.z-p.az)<.002)
      continue
    }
    assert(!q.f.garage&&p.pad&&!p.side&&!q.foot.joined&&!finish.strips)
    assert(p.t-q.lot.left>p.half+.15&&q.lot.right-p.t>p.half+.15)
    const {ax,az,bx,bz,half}=p
    const end=(ax-q.x)*q.nx+(az-q.z)*q.nz
    assert(end-strip.d>=4.704&&end-strip.d<=measured-.179)
    assert(q.depth-end>=.706)
    assert(!world.roadAt(x,z,3.66,vehicleAccess,true))
    assert(!trunkInPath(ax,az,bx,bz,half+.116,world))
    const fence=frontageFences(b,6)
    for(let j=0;j<=32;j++){
      const f=j/32,u=ax+f*(bx-ax),v=az+f*(bz-az)
      assert(!fence.some(e=>nearSegment(u,v,e.ax,e.az,e.bx,e.bz)<.876**2),'Fence '+id)
      for(const w of [-.99,-.5,0,.5,.99]){
        assert(!world.blocked(u+w*half*q.tx,v+w*half*q.tz,.105),'Wall '+id)
      }
    }
    boundaries(b,survey(b,31))
    for(const [a,c,w,d,r] of b.obstacles){
      const along=(x-a)*Math.cos(r)-(z-c)*Math.sin(r)
      const across=(x-a)*Math.sin(r)+(z-c)*Math.cos(r)
      assert(Math.abs(along)>w+.618||Math.abs(across)>d+.618,'Blocked crossing '+id)
    }
    count++
    if(level)continue
    streetParking(b)
    for(const [,,u,,v] of b.cars)
      assert(nearSegment(u,v,ax,az,bx,bz)>(half+1.04)**2,'Parking '+id)
    const {items,kerbs}=roadLayers(b)
    createKerbs(b,kerbs,new Uint8Array(512*512*4),512,items,paths,[],(x,z)=>groundAt(b,x,z))
    for(let j=-6;j<=6;j++){
      const a=bx+q.tx*j*half/7,c=bz+q.tz*j*half/7
      assert(sealDistance(world,a,c)<-.062)
      let l=0,r=1.47
      for(let k=0;k<19;k++){
        const d=(l+r)*.5
        if(sealDistance(world,a+q.nx*d,c+q.nz*d)>0)r=d
        else l=d
      }
      const h=lip(b,a+q.nx*l,c+q.nz*l)
      assert(h>.008&&h<.041,'Uncut kerb '+id+' '+h)
      min=Math.min(min,h)
      max=Math.max(max,h)
      probes++
    }
  }
}
console.log({count,probes,min,max})
