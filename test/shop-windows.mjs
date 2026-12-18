// node test/shop-windows.mjs --districts also checks the fitted mesh
// budgets on real high streets around the city.
import assert from 'node:assert/strict'
import {display,inventory} from '../src/auckland/architecture-arcades.js'
import {displayGrid} from '../src/auckland/architecture-shop-entry.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {commercialUse} from '../src/auckland/architecture-retail-use.js'
import {publicShell} from '../src/auckland/architecture-public-data.js'
import {roofColour} from '../src/auckland/homes.js'
import {withSeed} from '../src/mesh.js'
import {hash} from '../src/auckland/world.js'
import {District} from '../src/auckland/batch.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {district} from './district.mjs'

const kinds=[0,1,2,3,4,5,7,10,11,12,13,14,15,20,21,22,23,24,25,26,27,28,29]
for(const [detail,name,expected] of [
  ['optician','Vision',5],['optometrist','Eyes',5],['dentist','Dental',5],
  ['gallery','Gifts',5],['veterinary','Pet Care',5],['pharmacy','Health Clinic Pharmacy',7],
  ['hairdresser','Hair Therapy',11],['car_repair','Auto Clinic',0],['laundry','Wash',0],
  ['butcher','Meats',0],['convenience','Superette',1],['supermarket','Grocer',1],
  ['travel_agency','Dairy',0],['alcohol','Liquor',24],['grocery','Market',1],
  ['books','Books',15],['bakery','Bakery',14],['clothes','Fashion',4]
])assert.equal(inventory({detail,name,k:2},true,0),expected,detail)
for(let seed=0;seed<7;seed++)assert(![1,7].includes(inventory(null,true,seed)))
const flats={terrain:()=>10}
let trials=0

function example(stock,entry,w,level,quality,world=flats){
  const p={seed:21894,body:0x857866,trim:0x444546,kind:4}
  const detail=!stock?w<6?'laundry':w<8?'butcher':'seafood':
    stock===5?'optician':stock===24&&w>7?'alcohol':'shop'
  const label={name:'Tenancy',detail}
  const unit={entry,t:0,w,x:118.7+w,z:13,grade:10,label,stock}
  const grid=displayGrid(unit,true,0)
  const a={retail:true,units:[unit],clear:.377}
  const b=new District(world,0,0,20,level,quality)
  b.at(0,10,0,0,()=>display(b,unit,3.581,10,p,a,0,true))
  const {parts}=b.finish()
  const face=parts.find(q=>q.id==='urbanGlass')
  const plate=parts.find(q=>q.id==='balustrade')
  const objects=parts.find(q=>q.id==='archAisle')
  const enabled=quality>0&&!level&&world===flats
  if(!enabled){
    assert(!plate&&!objects)
    return
  }
  const slots=entry===0||entry===grid.count-1?1:2
  assert.equal(plate.p.length,slots*12)
  assert(objects&&objects.i.length>84)
  assert(face)
  const check=x=>{
    if(x<grid.left-.001||x>grid.right+.001)return false
    return x<=grid.left+entry*grid.span+.001||x>=grid.left+(entry+1)*grid.span-.001
  }
  for(const q of [plate,objects]){
    assert(q.n.every(Number.isFinite)&&q.u.every(Number.isFinite))
    for(let i=0;i<q.p.length;i+=3){
      const x=q.p[i],y=q.p[i+1]-10,z=q.p[i+2]
      assert(check(x),`stock ${stock} encroaches upon the entrance at x ${x}`)
      assert(y>.311&&y<3.14&&z>=-.474&&z<.068,`stock ${stock} outside display volume ${[x,y,z]}`)
    }
  }
  let backs=0
  for(let i=0;i<face.u.length;i+=8){
    const tag=Math.floor(face.u[i]/512)
    assert.equal(tag%32,stock)
    const bay=Math.floor(face.u[i]%512/64)
    assert.equal(bay,entry+1)
    if(tag>=96)continue
    backs++
    const first=face.u[i]%64,end=face.u[i+2]%64
    assert(first>=entry+1||end<=entry)
    assert.equal(face.u[i+1]%128,108)
  }
  assert.equal(backs,slots)
  trials++
}

for(const stock of kinds)for(const w of [4.78,7.41,9.745]){
  const n=displayGrid({t:0,w},true,0).count
  for(const entry of [0,Math.floor(n*.5),n-1]){
    example(stock,entry,w,0,0)
    example(stock,entry,w,1,2)
    example(stock,entry,w,0,1)
    example(stock,entry,w,0,2)
    example(stock,entry,w,0,1,{terrain:(x,z)=>z<0?11:10})
  }
}
console.log({trials,kinds:kinds.length})

const areas=[
  [-321,3456],[-414,2756],[1290,-756],[1453,-1028],[736,-171],[513,-94],[943,-29],
  [-620,1480],[-254,-660],[-352,-108],[453,3035],[-599,-1466],[-734,605],[2335,-8016],
  [-5771,6102],[3437,7509],[-8201,-6914],[3018,7503],[1365,1824],[936,-824],[-3028,843],
  [-3912,3152],[6816,1300],[-8735,3406],[-9461,7253],[-8078,-6964],[12195,14436]
]

function measure(world,m,q){
  const bd=new District(world,m.x-59,m.z-59,118,0,q)
  const face=bd.face,rooms=new Set(),banks=[]
  const sides=corners(m.r[1],m.s)
  bd.face=function(id,col,a,c,d,e,uv){
    if(id==='urbanGlass'&&uv?.[0]>=64*512&&uv?.[0]<96*512){
      const l=uv[0]%64,r=uv[2]%64,size=(c[0]-a[0])/(r-l)
      const pos=this.worldPoint(a[0]-l*size,a[1],0)
      const stock=Math.floor(uv[0]/512)-64,entry=Math.floor(uv[0]%512/64)-1
      const count=Math.floor(uv[1]/128)%64
      assert([a,c,d,e].every(p=>Math.abs(p[2]+.473)<.0001)&&uv[1]%128===108)
      assert(l>=0&&r<=count&&entry>=0&&entry<count&&(l>=entry+1||r<=entry))
      assert(kinds.includes(stock))
      rooms.add([pos.x.toFixed(2),pos.z.toFixed(2),stock].join(','))
      banks.push(stock)
    }
    return face.apply(this,arguments)
  }
  withSeed(hash(m.x,m.z,m.id),()=>commercial(bd,m,sides,edges(sides),m.r[2]*.1,null,roofColour(m.r[5])))
  const {parts}=bd.finish()
  const tri=parts.reduce((s,p)=>s+p.i.length/3,0)
  const bytes=parts.reduce((s,p)=>s+p.p.byteLength+p.n.byteLength+p.c.byteLength+p.u.byteLength+p.i.byteLength,0)
  const plates=parts.filter(p=>p.id==='balustrade').reduce((s,p)=>s+p.u.filter(x=>x===4096).length,0)/4
  return {tri,bytes,banks,rooms:rooms.size,plates}
}

if(process.argv.includes('--districts')){
  const {area,world}=district(),visited=new Set(),stock=new Set()
  let rooms=0,plates=0,triangles=0,bytes=0
  for(const [x,z] of areas){
    area(x,z,396)
    for(const m of world.houses(x,z,188)){
      if(visited.has(m.id)||publicShell(m.r)||(![4,5].includes(m.r[6])&&!commercialUse(m.r)))continue
      visited.add(m.id)
      const compact=measure(world,m,0),high=measure(world,m,1)
      assert.equal(compact.banks.length,0)
      assert.equal(high.plates-compact.plates,high.banks.length)
      if(!high.rooms)continue
      const ultra=measure(world,m,2)
      assert.deepEqual(high.banks,ultra.banks)
      for(const item of high.banks)stock.add(item)
      plates+=high.banks.length
      rooms+=high.rooms
      triangles+=high.tri-compact.tri
      bytes+=high.bytes-compact.bytes
    }
  }
  assert(rooms>=350&&stock.size>=10)
  assert(triangles/rooms<222&&bytes/rooms<15000)
  console.log({shells:visited.size,rooms,plates,types:stock.size,triangles,bytes})
}
