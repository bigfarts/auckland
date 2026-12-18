// Regression checks for public walks, entrance masks and curved verges.
// node test/footways.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {returnPaths} from '../src/auckland/streetscape-turns.js'
import {concreteRun} from '../src/auckland/streetscape-concrete.js'
import {measuredWalks} from '../src/auckland/streetscape-measured-walks.js'
import {streetFootway} from '../src/auckland/streetscape-walkway.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {hardstandTypes} from '../src/auckland/streetscape-hardstand.js'
import hardstands from '../src/auckland/streetscape-hardstand-data.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {roadLayers} from '../src/auckland/paving.js'
import {nearSegment} from '../src/auckland/world.js'

const {world,area,get}=district()
function site(x,z){
  area(x,z,365)
  return new District(world,x-60,z-60,120,0,1)
}

// The two mapped sides run in opposite directions. Extra flags must
// survive repeated decoding by the streaming worker and the main thread.
for(const [id,bit,x,z,street,way] of [
  [7634112,512,5048,4240,'Somerfield Street',1528962331],
  [27009449,256,3412,6198,'Taiere Terrace',1563812862]
]){
  const test=[id,7,854,2,128|768|1024|4096]
  const before=test[4]
  measuredWalks([test])
  measuredWalks([test])
  assert.equal(test[4],before-bit)
  const b=site(x,z)
  const road=roadLayers(b).items.find(t=>t.id===id)
  assert.equal(road.flags&bit,0)
  const [u,v]=world.spawn(x,z,false,street)
  const walk=world.roadAt(u,v,.33,streetFootway,true)
  assert.equal(walk?.road.id,way)
  assert(sealDistance(world,u,v,2)>.78)
  assert(!world.blocked(u,v,.66))
}

// Same first node in four neighbouring sheets, but only one has the
// complete line. This section used to end halfway around the curve.
const shared=roadLayers(site(10821.457,15599.275)).items.filter(r=>r.id===1223341130)
assert.equal(shared.length,1)
assert.equal(shared[0].p.length,20)

// Indexed by area position on the original sheet, never by the
// smaller list that happens to intersect a rolling camera tile.
for(const key of process.argv.includes('--all')?Object.keys(hardstands):['0_-1','-10_-3']){
  const tile=get(key)
  const types=hardstandTypes(tile)
  assert.equal(types,hardstandTypes(tile))
  for(const n of hardstands[key]){
    assert.equal(tile.a[Math.abs(n)-1][0],7)
    assert.equal(types[Math.abs(n)-1],Math.sign(n))
  }
}
const cbd=roadLayers(site(865.8749,-1059.2971))
const harbour=get('0_-1')
assert.equal(cbd.areas.find(a=>a.p===harbour.a[990][2]).finish,1)
assert.equal(hardstandTypes(harbour)[983],-1)
assert.equal(hardstandTypes(harbour)[984],0)

const bulb=site(-5249.601,31129.806)
const loop=roadLayers(bulb).items.find(q=>q.id===145516711)
assert(returnPaths(loop.k,loop.flags,loop.w*.5,loop.p))
const vela=[...world.houses(bulb.cx,bulb.cz,30)].find(m=>m.id===4262465)
const q=frontagePlan(bulb,vela)
assert(q.foot&&q.drive&&q.drive.landing)
assert(sealDistance(world,q.drive.bx,q.drive.bz,2)<0)
assert(Math.abs(sealDistance(world,q.foot.bx,q.foot.bz,3)-q.path)<.13)

let connections=0
for(const [id,x,z,n] of [[3720614,-8716.3,-6965.05,6],[-827802917,-8703.95,-6894.55,5],
  [-827802920,-8653,-6910,3],[-155259272098,-9971.4,2018.75,4]]){
  const b=site(x,z)
  const m=[...world.houses(x,z,42)].find(m=>m.id===id)
  const f=frontage(b,m),main=frontagePlan(b,m)
  assert.equal(f.units.length,n)
  const entries=[main,...main.terraces]
  assert.equal(entries.length,n)
  if(id===3720614)boundaries(b,survey(b,42))
  for(const row of entries){
    assert(row.foot&&row.entry&&main.allPaths.includes(row.foot))
    assert.equal(row.allPaths,main.allPaths)
    for(const path of row.paths)if(path.porch)assert.equal(path.entryPath,row.foot)
    assert.equal(row.f.door,row.unit.door)
    assert.equal(row.f.number,row.unit.number)
    if(id===-155259272098)assert(row.shared&&row.road.id===1339803984)
    const {ax,az,bx,bz}=row.foot
    assert(nearSegment(row.entry.x,row.entry.z,ax,az,bx,bz)<.125**2)
    for(let j=1;j<=12;j++){
      const t=j/12
      assert(!world.blocked(ax+(bx-ax)*t,az+(bz-az)*t,.21,h=>h.id!==m.id))
    }
    // At this Hobsonville terrace the boxes and screens can appear
    // directly in front of a stair when viewed from across the road.
    // Test all actual panels against the centre of each walking line.
    if(id===3720614){
      const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
      for(const {p,i} of b.batches.values())for(let j=0;j<i.length;j+=3){
        let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity,top=-Infinity
        let x,z
        for(let h=0;h<3;h++){
          const k=i[j+h]*3
          x=p[k]+b.ox;z=p[k+2]+b.oz
          const u=((x-ax)*dx+(z-az)*dz)/len
          const v=((x-ax)*dz-(z-az)*dx)/len
          left=Math.min(left,v);right=Math.max(right,v)
          near=Math.min(near,u);far=Math.max(far,u)
          top=Math.max(top,p[k+1])
        }
        if(near>len-.14||far<.07||left>.54||right<-.54)continue
        assert(top<groundAt(b,x,z)+.36,'screen obstructs '+row.f.number)
      }
    }
    connections++
  }
}

// Joint coverage is encoded in red values below the road threshold. A
// material boundary in the middle must remain intact, even at a bend.
let texels=0
for(const angle of [0,Math.PI/2,-.773]){
  const b={ox:-4,oz:-4,size:8},res=576
  const canvas=new Uint8Array(res*res*4)
  const at=(x,z)=>4*(Math.floor((x+6)*48)+res*Math.floor((z+6)*48))
  const tx=Math.cos(angle),tz=Math.sin(angle)
  const sample=(u,v)=>at(u*tx+v*tz,u*tz-v*tx)
  for(let y=0;y<res;y++)for(let x=0;x<res;x++){
    const k=4*(x+res*y)
    const across=((x+.5)-res/2)*tz-((y+.5)-res/2)*tx
    canvas[k+1]=Math.abs(across)<56?255:32
    canvas[k+3]=255
  }
  const privatePath=sample(0,.42),road=sample(0,-.56)
  canvas[privatePath+2]=8
  canvas[road]=255
  concreteRun(b,canvas,res)(-5*tx,-5*tz,5*tx,5*tz,0,2,1.56,101)
  for(let i=0;i<canvas.length;i+=4){
    if(i===privatePath||canvas[i+1]===32)assert.equal(canvas[i],0)
    else if(i===road)assert.equal(canvas[i],255)
    else if(canvas[i]){texels++;assert(canvas[i]<=44)}
    assert.equal(canvas[i+3],255)
  }
  for(const side of [-1.047,.09,1.027])for(const u of [-3,-1,1,3]){
    const joint=Math.max(...[-.013,0,.013].map(d=>canvas[sample(u+d,side)]))
    assert(joint>canvas[sample(u+.3,side)]+3)
  }
}
assert(texels>125000)
console.log({sharedPath:shared[0].id,garage:vela.id,connections,texels})
