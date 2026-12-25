// Check source registration, the emitted roofs and the public circulation
// strips. Run without a graphics device or survey downloads.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {footprint} from '../src/survey/geometry.js'
import {standPlans,standPlan,standPeak} from '../src/auckland/architecture-grandstand-plan.js'
import {grandstand,missingStand} from '../src/auckland/architecture-grandstand.js'
import {measureSheet} from '../scripts/auckland/mesh-heights.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

// Fifteen uniformly spaced indices in each scanline-ordered interior
// grid, 5th–95th percentiles. Heights are the 2024 DSM in mm.
const cases=[
  [3757167,[[718,613,30893],[711,618,32354],[680,622,36753],[654,626,30700],[650,630,30596],[662,634,33909],[629,639,30696],[646,644,32861],[652,649,30435],[611,655,30172],[624,660,30282],[598,665,30021],[630,669,31805],[573,675,30602],[607,681,31920]]],
  [3997405,[[1017,151,46941],[1004,156,65712],[1018,160,64759],[988,165,63990],[1024,169,65597],[985,174,59125],[1024,177,66568],[1007,181,67598],[1049,184,65732],[1028,188,67304],[1061,191,64422],[1032,195,68510],[1071,198,64333],[1039,203,65800],[1062,208,65312]]],
  [3997407,[[1104,210,45602],[1072,216,65470],[1085,220,65535],[1085,224,65478],[1116,227,65711],[1129,230,65768],[1123,233,65905],[1108,236,65480],[1106,239,65446],[1125,242,65573],[1109,246,65478],[1114,250,68170],[1120,254,67666],[1098,259,65728],[1074,264,71342]]],
  [3994873,[[633,1028,27560],[659,1030,27859],[626,1032,29091],[674,1033,28372],[621,1035,30371],[669,1036,29512],[616,1038,31265],[664,1039,30614],[612,1041,32636],[659,1042,31088],[607,1044,33682],[654,1045,32842],[609,1047,34640],[679,1048,33192],[635,1051,35341]]],
  [3994889,[[562,875,46761],[562,884,46869],[569,891,47242],[579,898,26725],[576,908,48239],[580,918,23451],[577,925,26329],[579,932,23459],[576,942,25385],[572,952,48089],[566,962,47279],[564,972,47238],[556,980,46964],[556,988,46951],[530,996,34107]]],
  [3994890,[[726,896,43872],[706,904,45895],[724,910,44466],[706,917,45819],[723,923,44437],[732,929,37241],[708,936,45578],[714,942,50300],[721,948,51848],[730,954,37070],[704,961,45710],[715,967,51531],[710,974,45169],[705,981,45529],[703,988,45597]]]
]
const atlas=district()
let routes=0,covered=0,triangles=0,lowest=Infinity
const seen=new Set()

function registration(m,site){
  const {s,r}=m
  assert.equal(standPlan(r,s),site)
  const f=footprint(r,s)
  assert.equal(f.height,standPeak(site))
  assert.equal(f.stamp,site.stamp)
  assert.equal(f.name,r[9]||undefined)
  assert(!standPlan(r,{...s,z:s.z+1200}))
  for(const k of [0,1,2,3,4,6,7,8,10,11,12]){
    const copy=structuredClone(r)
    if(k===1)copy[k][1]++
    else if(k>=10)copy[k]=[[3,6,100,4,90,110]]
    else copy[k]++
    assert(!standPlan(copy,s))
    assert.equal(grandstand(null,{r:copy,s}),false)
  }
}

function packet(i,j,id){
  const file=new URL('../Auckland-data/outlook/'+i+'_'+j+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(file,'utf8').split('"')[3],'base64'))
  const bytes=raw.subarray(16+14*raw.readUInt32LE(8))
  const n=bytes.readUInt32LE(0),len=bytes.readUInt32LE(4),p=bytes.subarray(8)
  assert.equal(missingStand(i,j,p,n,len),id)
  assert(!missingStand(i,j+1,p,n,len))
  assert(!missingStand(i,j,p,n,len+1))
  p[6*n-1]^=1
  assert(!missingStand(i,j,p,n,len))
}

function circulation(m,b,mesh){
  const {world}=atlas,solids=mesh.solids
  assert(solids.length)
  const range=Math.max(m.c-m.a,m.d-m.b)*.5+25
  const probes=[]
  for(const road of world.segments(m.x,m.z,range+45)){
    const steps=Math.ceil(road.len/.32)
    for(let i=0;i<=steps;i++){
      const v=road.len*i/steps,x=road.ax+road.tx*v,z=road.az+road.tz*v
      if(Math.abs(x-m.x)>range||Math.abs(z-m.z)>range)continue
      routes++
      for(const [u,v,w,d,t] of solids){
        const a=Math.abs((x-u)*Math.cos(t)-(z-v)*Math.sin(t))-w
        const c=Math.abs((x-u)*Math.sin(t)+(z-v)*Math.cos(t))-d
        assert(Math.hypot(Math.max(0,a),Math.max(0,c))>road.half+.30,m.id+' mapped route')
      }
      for(const edge of [-road.half,0,road.half])probes.push([x+edge*road.tz,z-edge*road.tx])
    }
  }
  if(!probes.length)return
  // Invert Y, so the highest ray hit supplies the lowest underside.
  const beam=rays(probes,'levels')
  for(const part of mesh.parts)
    beam.mesh(part.p.map((v,k)=>k%3===1?-v:v),part.i,b.ox,b.oz)
  for(const [i,y] of beam.error().entries()){
    if(!Number.isFinite(y))continue
    const [x,z]=probes[i],gap=-y-b.ground(x,z)
    covered++
    seen.add(m.id)
    lowest=Math.min(lowest,gap)
    assert(gap>4,m.id+' clearance '+gap+' at '+x+','+z)
  }
}

function geometry(m,site){
  const {x,z}=m
  const b=new District(atlas.world,x-.01,z-.01,.02,0,2)
  homes(b)
  const mesh=b.finish()
  assert(mesh.parts.some(q=>q.id==='edenSeats'))
  assert.equal(mesh.parts.some(q=>q.id==='archIron'),!!site.cover)
  let faces=0
  for(const {i,p} of mesh.parts){
    assert(p.every(Number.isFinite))
    faces+=i.length/3
    for(let k=0;k<i.length;k+=3){
      const a=i[k]*3,d=i[k+1]*3,e=i[k+2]*3
      const x=p[d]-p[a],y=p[d+1]-p[a+1],z=p[d+2]-p[a+2]
      const u=p[e]-p[a],v=p[e+1]-p[a+1],w=p[e+2]-p[a+2]
      assert(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>.00001)
    }
  }
  assert(faces<12000)
  triangles+=faces
  circulation(m,b,mesh)
}

assert.equal(cases.length,standPlans.size)
for(const [id,probes] of cases){
  const site=standPlans.get(id),key=site.sheet.join('_'),s=atlas.get(key)
  const [q]=measureSheet(atlas,[{id,key,probes,stamp:site.stamp,interior:probes.length}])
  assert(!q.crowd&&!q.excluded.length)
  const m=[...atlas.world.houses(q.x,q.z,.1)].find(m=>m.id===id)
  registration(m,site)
  geometry(m,site)
  for(const k of [0,1,2]){
    let delta=0,error=0
    for(const [i,levels] of q.levels.entries()){
      assert(Number.isFinite(levels[k]),id+' no ray hit')
      error+=Math.abs(probes[i][2]-levels[k])
      delta+=Math.abs(levels[k]-levels[0])
    }
    assert(error<1800*probes.length,id+' DSM at '+k)
    assert(delta<230*probes.length,id+' transition at '+k)
  }
  if(id===3994873||id===3757167){
    packet(...site.sheet,id)
    assert.equal(q.wide,0)
  }else assert.equal(q.wide,probes.length)
}
assert(seen.has(3997405)&&seen.has(3757167))
console.log({plans:cases.length,triangles,routes,covered,minimumClearance:lowest.toFixed(2)})
