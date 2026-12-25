// node test/port-maintenance.mjs [controls.json from port-maintenance.py]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {Stream} from '../src/auckland/stream.js'
import {toVilla,unpackSheet} from '../src/auckland/archive.js'
import {homes} from '../src/auckland/homes.js'
import {outlook} from '../src/auckland/outlook-build.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {streetscape} from '../src/auckland/streetscape.js'
import {carriers,carrierAt} from '../src/auckland/freight-parking.js'
import {maintenance as m,maintenancePlan,extraMaintenance,applyMaintenance} from '../src/auckland/architecture-maintenance-plan.js'
import {shapeHash} from '../src/auckland/architecture-clearance.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {archived,distant,indices} from '../scripts/auckland/roof-halls-mesh.mjs'

const read=path=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+path+'.js','utf8').split('"')[3],'base64'))
const key='2_-1',raw=read('sheets/'+key),id=m.id
const source=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const {get,world,area}=district(),s=get(key),[X,Z]=m.axis
area(X,Z,210)
const host=[...world.houses(X,Z,23,true)].find(q=>q.id===id)
const r=host.r,stock=source.b.find(r=>r[0]===id)
assert(maintenancePlan(r)&&!maintenancePlan(stock))
assert.deepEqual(unpackSheet(raw).b.find(r=>r[0]===id),r)
assert.equal(s.b.filter(r=>r[0]===id).length,1)
assert.deepEqual(s.d,source.d)
for(const edit of [r=>r[1][2]++,r=>r[2]++,r=>r[4]++,r=>r[7]--,r=>r.push('current')]){
  const copy=structuredClone(stock),other=structuredClone(r)
  edit(copy);edit(other)
  const test=[structuredClone(copy)]
  applyMaintenance(test)
  assert.deepEqual(test,[copy])
  assert(!maintenancePlan(other))
}
const {n,p,size,raw:bytes}=archived(key)
assert.deepEqual(extraMaintenance(2,-1,p,n,size,shapeHash),r)
assert(!extraMaintenance(2,-1,p,n+1,size,shapeHash))
const bad=Buffer.from(p)
bad[n*6-1]^=2
assert(!extraMaintenance(2,-1,bad,n,size,shapeHash))
const {city}=outlook(bytes,false)
const {position,count}=distant(s,r)
let offset=-1
outer:for(let i=n*3;i<=city.position.length-position.length;i+=3){
  for(let k=0;k<position.length;k++)if(city.position[i+k]!==position[k])continue outer
  assert(offset<0)
  offset=i/3
}
assert(offset>=n)
const current=indices(city,offset,offset+count)
assert(!JSON.parse(read('skyline')).skyline.some(([i,j,rows])=>rows.some(r=>r[0]===id)))
const pts=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[
  [2411.981,-1188.081,19.27],[2429.639,-1169.752,21.485],
  [2409.924,-1188.683,19.502],[2410.96,-1183.58,22.011],[2411.774,-1178.185,22.163],
  [2412.869,-1173.232,20.016],[2418.371,-1181.533,21.918],[2419.645,-1176.51,22.335],
  [2420.654,-1171.193,20.563],[2426.298,-1179.711,21.593],[2427.127,-1174.739,22.458],
  [2428.372,-1169.227,20.968],[2433.883,-1178.056,21.142],[2435.147,-1172.586,22.382],
  [2436.085,-1167.442,21.416],[2441.857,-1176.158,20.596],
  [2433.146,-1173.196,22.396],[2411.253,-1174.171,20.366]]
// The old cover was absent from both panorama layers. Verify the
// current append is the only owner, including across the page seam.
for(const other of [key,'1_-1','1_-2','2_-2']){
  const [i,j]=other.split('_').map(Number)
  const mesh=other===key?city:outlook(archived(other).raw,false).city
  const rest=[]
  for(let k=0;k<mesh.index.length;k+=3){
    const a=mesh.index[k]
    if(other!==key||a<offset||a>=offset+count)rest.push(a,mesh.index[k+1],mesh.index[k+2])
  }
  const legacy=rays(pts,'levels')
  legacy.mesh(mesh.position,rest,1200*i+600,1200*j+600,1/32)
  assert(legacy.error().every(h=>h===-Infinity))
}
const probes=[]
for(let x=-20;x<20;x+=.062)for(const d of [-.586,0,.586])probes.push([...m.point(x,d),x])
const solids=[],tris=[]
let opening=Infinity
for(const level of [0,1,2,3]){
  const test=rays(pts,true),clear=rays(probes,'levels')
  let total=0
  function cast(pos,index,x,z,scale=1){
    assert(pos.every(Number.isFinite))
    test.mesh(pos,index,x,z,scale)
    clear.mesh(pos.map((y,k)=>k%3===1?-y:y),index,x,z,scale)
    total+=index.length/3
  }
  if(level===3)cast(city.position,current,3000,-600,1/32)
  else{
    const b=new District(world,host.x-.01,host.z-.01,.02,level,2)
    homes(b)
    const built=b.finish()
    assert.equal(built.solids.length,5)
    // Look straight at each end. The edge frame must stay behind
    // the door leaves, the gap between them and the locking rods.
    if(!level)for(const d of [-1,1]){
      const samples=[]
      for(const s of [-1,1])for(let k=0;k<5;k++){
        const v=s*(m.inside+m.post),y=m.floor+k*m.level
        for(const [z,h,t] of [[0,.31,.019],[-.6,.281,.036],[-.6,.447,.048],[-1.013,.31,.074]])
          samples.push([v-d*z,y+h,m.wall+t])
      }
      const front=rays(samples,true)
      for(const {p,i} of built.parts){
        const pos=[]
        for(let j=0;j<p.length;j+=3){
          const [x,z]=m.local(p[j]+b.ox,p[j+2]+b.oz)
          pos.push(z,x*d,p[j+1])
        }
        front.mesh(pos,i,0,0)
      }
      assert(front.error().every(v=>v<.001))
    }
    if(!level)solids.push(...built.solids)
    for(const q of built.parts){
      assert(q.n.every(Number.isFinite)&&q.u.every(Number.isFinite))
      cast(q.p,q.i,b.ox,b.oz)
    }
  }
  const d=test.error().sort((a,b)=>a-b)
  const median=d[Math.floor(d.length*.5)],p95=d[Math.floor(d.length*.95)]
  console.log('Shelter',level,total,d.length,median,p95)
  assert(d.every(Number.isFinite)&&median<.045&&p95<.136)
  for(const [k,u] of clear.error().entries()){
    const [x,z,a]=probes[k],gap=-u-world.terrain(x,z)
    if(Math.abs(a)<1.18){
      assert(Math.abs(-u-m.lintel)<.025)
      opening=Math.min(opening,gap)
    }
    if(Math.abs(a)>1.53&&Math.abs(a)<18.52)assert(gap>17.6&&gap<19.6)
    if(Math.abs(a)>18.64)assert.equal(u,-Infinity)
  }
  tris.push(total)
}
const local=new District(world,X-42,Z-42,84,0,2)
streetscape(local)
solids.push(...local.finish().solids)
const eye={},walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{cargo:carrierAt},traffic:{used:false},trains:{},obstacles:new Map(),
  groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
  view:{camera:{position:eye}},gardenSteps:{rebuild(){},at(){return -Infinity}}
})
walker.apply()
let rise=0,samples=0
for(const side of [-1,1])for(const d of [-.586,0,.586]){
  let prior=null
  for(let k=0;k<=662;k++){
    const [u,v]=m.point((k-331)*.062*side,d)
    assert(!world.blocked(u,v,.22))
    const [x,z]=toVilla(u,v),height=walker.floor(x,z,prior)
    assert(!walker.blocked(x,z,prior),'blocked at '+[u,v])
    if(prior!=null)rise=Math.max(rise,Math.abs(height-prior))
    prior=height;eye.x=x;eye.z=z;samples++
  }
}
for(const d of [-1,1])for(const [x,z] of [[0,1.34],[0,5],[2,7],[-17.58,8]])
  assert(walker.blocked(...toVilla(...m.point(x,z*d)).slice(0,2)))
let machines=0
for(const m0 of carriers){
  const [a,b]=m.local(m0.x,m0.z)
  if(Math.hypot(a,b)>34)continue
  for(const side of [-1,1])for(const end of [-1,1]){
    const [x,z]=m.local(m0.x+side*m0.c*2.45-end*m0.s*5.15,m0.z+side*m0.s*2.45+end*m0.c*5.15)
    assert(Math.abs(z)>m.span+.25||Math.abs(x)>m.half+.25)
  }
  machines++
}
assert(tris.every((n,k)=>n>0&&n<[6100,2500,1950,260][k]))
assert(samples>3900&&machines>=5&&opening>2&&rise<.02)
let columns=0,portals=0
for(const quality of [0,1]){
  const n=57,h=52,N=n*n,g=new Uint32Array(N*h)
  const options={n,h,spacing:quality?.66:.918,ratio:6,below:17,quality}
  const {x0,z0,y0,step}=lightGrid(world,g,options,false,{x:X,z:Z,y:12})
  const col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
  for(let j=0;j<N;j++){
    const [x,z]=m.local(x0+(j%n+.5)*step,z0+(Math.floor(j/n)+.5)*step)
    const a=Math.abs(x),b=Math.abs(z)
    if(a>18||b>8.46)continue
    const y=m.top(x,z)
    assert(col(j,y)&&!col(j,y+step))
    if(a<1.19&&b<m.inside){
      assert(col(j,9)&&!col(j,16))
      if(b<.86){assert(!col(j,4.36));portals++}
    }else if(a>1.4)assert.equal(col(j,8.1),b>m.inside)
    columns++
  }
}
assert(columns>1950&&portals>=6)
console.log({samples,machines,opening,rise,tris,columns,portals})
