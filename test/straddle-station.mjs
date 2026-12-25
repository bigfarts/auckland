// node test/straddle-station.mjs [witnesses.json from straddle-station.py]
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
import {station,straddleStation,straddlePass,stationSpans,applyStation} from '../src/auckland/architecture-straddle-plan.js'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'
import {archived,indices,distant} from '../scripts/auckland/roof-halls-mesh.mjs'

const {get,world,area}=district(),key='2_-2',s=get(key),id=3920703
const [x0,z0,t]=station.axis,c=Math.cos(t),sn=Math.sin(t)
const point=(u,v)=>[x0+c*u-sn*v,z0+sn*u+c*v]
const [X,Z]=point(185.8,-20.6)
area(X,Z,210)
const read=path=>gunzipSync(Buffer.from(readFileSync('Auckland-data/'+path+'.js','utf8').split('"')[3],'base64'))
const raw=read('sheets/'+key),source=JSON.parse(raw.subarray(-raw.readUInt32LE(16)))
const m=[...world.houses(X,Z,51,true)].find(q=>q.id===id)
const base=source.b.find(r=>r[0]===id)
assert(straddleStation(m.r)&&!straddleStation(base))
assert.deepEqual(unpackSheet(raw).b.find(r=>r[0]===id),m.r)
assert.deepEqual(s.d,source.d)
assert.equal(s.b.filter(q=>q[0]===id).length,1)
assert(!JSON.parse(read('skyline')).skyline.some(([i,j,rows])=>rows.some(r=>r[0]===id)))
for(const edit of [r=>r[1][3]++,r=>r[2]++,r=>r[3]++,r=>r[5]++,r=>r[6]++,r=>r[9]='current',
  r=>r[10].push([23,[1,2,3]]),r=>r[11].push([123,456]),r=>r.push([])]){
  const copy=structuredClone(base),other=structuredClone(m.r)
  edit(copy);edit(other)
  const rows=[structuredClone(copy)]
  applyStation(rows)
  assert.deepEqual(rows,[copy])
  assert(!straddleStation(other))
}
const {n,p,size,raw:bytes}=archived(key)
const packet=outlook(bytes,false).city
const {first,end,r}=previous(2,-2,p,n,size).find(q=>q.r?.[0]===id)
assert.deepEqual(r,m.r)
assert.deepEqual([first,end],[22,44])
assert.deepEqual([r[6],r[7],r[9]],[6,4,'Straddle Station'])
const bad=Buffer.from(p)
bad[first]^=4
assert(!previous(2,-2,bad,n,size).some(q=>q.r?.[0]===id))
assert(previous(2,-2,bad,n,size).some(q=>q.r?.[0]===3920709))
let prior
try{
  stationSpans[0]=0
  prior=outlook(archived(key).raw,false).city
}finally{stationSpans[0]=n}
const original=indices(prior,first,end)
assert(original.length>0)
assert(!indices(packet,first,end).length)
const {position,count}=distant(s,r)
let offset=-1
outer:for(let i=n*3;i<=packet.position.length-position.length;i+=3){
  for(let k=0;k<position.length;k++)if(packet.position[i+k]!==position[k])continue outer
  assert.equal(offset,-1)
  offset=i/3
}
assert(offset>=n)
const fresh=indices(packet,offset,offset+count)
const {roof,lean}=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):{
  roof:[[2497.384,-1208.17,17.465],[2496.666,-1209.347,17.542],[2494.801,-1209.079,17.462],
    [2497.483,-1211.448,17.63],[2498.828,-1212.576,17.751],[2495.563,-1211.154,17.613],
    [2492.288,-1210.221,17.51],[2495.248,-1212.027,17.635],[2496.723,-1213.166,17.721],
    [2499.858,-1215.067,17.859],[2493.166,-1212.133,17.625],[2493.218,-1212.677,17.663],
    [2499.13,-1215.766,17.885],[2491.283,-1212.326,17.576],[2495.927,-1214.855,17.798],
    [2489.374,-1211.948,17.555],[2494.005,-1214.488,17.888],[2496.96,-1216.399,17.895],
    [2490.399,-1213.512,17.627],[2491.932,-1214.765,17.71],[2495.117,-1216.707,17.857],
    [2488.484,-1213.758,17.623],[2493.144,-1216.341,17.817],[2488.512,-1214.281,17.638],
    [2492.791,-1216.718,17.822],[2494.149,-1217.894,17.911],[2492.508,-1217.799,17.872],
    [2490.638,-1217.52,17.92],[2488.656,-1217.197,17.796],[2489.734,-1219.253,17.89],
    [2494.935,-1208.845,17.49],[2497.859,-1210.519,17.604],[2494.416,-1210.203,17.548],
    [2497.491,-1210.945,17.604],[2493.783,-1210.586,17.514],[2491.794,-1210.699,17.531],
    [2491.636,-1211.804,17.574],[2496.819,-1213.079,17.753],[2491.3,-1212.26,17.575],
    [2496.182,-1213.445,17.705],[2498.351,-1213.982,17.762],[2489.145,-1212.287,17.557],
    [2494.459,-1213.57,17.719],[2499.721,-1214.874,17.857],[2487.014,-1212.804,17.566],
    [2492.389,-1214.08,17.704],[2497.664,-1215.381,17.867],[2490.247,-1214.103,17.629],
    [2495.523,-1215.394,17.799],[2488.024,-1214.186,17.621],[2490.188,-1214.681,17.63],
    [2495.438,-1215.976,17.824],[2493.054,-1216.557,17.831],[2492.652,-1216.987,17.866],
    [2494.802,-1217.491,17.865],[2492.596,-1217.457,17.831],[2490.373,-1217.89,17.813],
    [2492.06,-1218.844,17.924]],
  lean:[[2500.691,-1205.178,5.234],[2499.084,-1204.443,5.26],[2500.117,-1206.123,5.198],
    [2498.45,-1205.35,5.248],[2499.863,-1206.579,5.235],[2497.948,-1206.29,5.274],
    [2496.295,-1205.542,5.266],[2497.986,-1206.867,5.25],[2497.569,-1206.681,5.242],
    [2497.559,-1207.19,5.251],[2495.889,-1206.424,5.269],[2495.589,-1207.286,5.276],
    [2493.99,-1206.531,5.333],[2494.933,-1208.071,5.255],[2493.242,-1207.856,5.178]]
}
const report=errors=>{
  const all=errors.filter(Number.isFinite).sort((a,b)=>a-b)
  return [all.length,all[Math.floor(all.length*.5)],all[Math.floor(all.length*.95)]]
}
const before=rays(roof,true)
before.mesh(prior.position,original,3000,-1800,1/32)
const baseline=report(before.error())
console.log('Old packed count, median and P95',baseline)
const clear=[],paths=[],routes=new Set(),entry=[]
for(const q of world.segments(X,Z,54)){
  const key=q.ax+','+q.az+','+q.bx+','+q.bz
  if(![1153134859,1153134861,806396613].includes(q.id)||routes.has(key))continue
  routes.add(key)
  for(const w of [-q.half,0,q.half]){
    const path=[]
    for(let u=0;u<=q.len;u+=.14){
      const x=q.ax+q.tx*u-w*q.tz,z=q.az+q.tz*u+w*q.tx
      if(Math.hypot(x-X,z-Z)>24)continue
      clear.push([x,z]);path.push(toVilla(x,z))
    }
    if(path.length)paths.push(path)
  }
}
for(const z of [-23.842,-22.27,-20.615,-18.96,-17.394]){
  const path=[]
  for(let x=180.493;x<201.1;x+=.069){
    const p=point(x,z)
    assert(straddlePass(...p,.22))
    path.push(toVilla(...p))
    if(x<191.72)entry.push(p)
  }
  paths.push(path)
}
const solids=[],tris=[]
for(const level of [0,1,2,3]){
  const upper=rays(roof,true),lower=rays(lean,true)
  const obstruction=rays(clear,'levels'),mouth=rays(entry,'levels')
  let total=0
  function cast(p,i,x,z,scale=1){
    for(const target of [upper,lower,obstruction])target.mesh(p,i,x,z,scale)
    mouth.mesh(p.map((y,k)=>k%3===1?-y:y),i,x,z,scale)
    total+=i.length/3
  }
  if(level===3)cast(packet.position,fresh,3000,-1800,1/32)
  else{
    const b=new District(world,m.x-.02,m.z-.02,.04,level,2)
    homes(b)
    const built=b.finish()
    assert.equal(built.solids.length,11)
    if(!level)solids.push(...built.solids)
    const count=id=>(built.parts.find(q=>q.id===id)?.i.length??0)/3
    assert(count('batten')>=16&&count('plaster')>=16&&!count('housePane')&&!count('archSign'))
    if(level<2)assert.equal(built.canopyLights.length,4)
    if(!level)assert(count('archRecess')>103)
    const ledges=new Uint32Array(4)
    for(const g of built.parts){
      assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
      cast(g.p,g.i,b.ox,b.oz)
      for(let k=0;k<g.p.length;k+=3){
        const [x,z]=station.local(g.p[k]+b.ox,g.p[k+2]+b.oz)
        if(z< -25.17&&z> -27.78&&x<186&&x>180.1){
          for(let j=0;j<4;j++)if(Math.abs(g.p[k+1]-station.deck[j+1])<.005)ledges[j]++
        }
      }
    }
    assert(ledges.every(n=>n>=8))
  }
  const [hits,median,p95]=report(upper.error()),[n,middle,high]=report(lower.error())
  const room=Math.max(...mouth.error())
  console.log('New',level,total,hits,median,p95,'cover',n,middle,high,'lowest',-room)
  assert.equal(hits,roof.length)
  assert.equal(n,lean.length)
  assert(median<.044&&median<baseline[1]*.46&&p95<.085)
  assert(middle<.07&&high<.251)
  assert(obstruction.error().every(y=>y===-Infinity))
  assert(mouth.error().every(y=>y< -15.1&&y> -18.15))
  tris.push(total)
}
assert(tris.every((n,k)=>n>0&&n<[3250,2100,1800,278][k]))

const local=new District(world,X-34,Z-34,68,0,2)
streetscape(local)
solids.push(...local.finish().solids)
const eye={},walker=Object.assign(Object.create(Stream.prototype),{
  world,marina:{},traffic:{used:false},trains:{},obstacles:new Map(),
  groups:new Map([[1,{solids}]]),reindex:true,ready:[],stats:{compile:0},
  view:{camera:{position:eye}},gardenSteps:{rebuild(){},at(){return -Infinity}}
})
walker.apply()
let samples=0,rise=0,columns=0,walls=0
for(const route of paths)for(const line of [route,route.slice().reverse()]){
  let last=null
  for(const [x,z] of line){
    const h=walker.floor(x,z,last)
    assert(Number.isFinite(h)&&!walker.blocked(x,z,last),'Blocked at '+[x,z])
    if(last!=null)rise=Math.max(rise,Math.abs(h-last))
    eye.x=x;eye.z=z;last=h;samples++
  }
}
const blocked=(a,b)=>walker.blocked(...toVilla(...point(a,b)).slice(0,2))
for(const p of [[179.73,-21],[186,-24.98],[188,-16.33],[186.99,-26.34],[194.21,-16.16]])assert(blocked(...p))
for(const p of [[191.32,-22.54],[191.28,-14.3],[198.24,-16.14],[183.2,-28.91]])assert(!blocked(...p))

for(const quality of [0,1]){
  const n=55,h=51,N=n*n,g=new Uint32Array(N*h)
  for(const [u,v] of [[184.27,-19.13],[182.486,-25.65],[194.72,-14.37]]){
    const [x,z]=point(u,v)
    g.fill(0)
    const options={n,h,spacing:quality?.68:1,ratio:6,below:19,quality}
    const grid=lightGrid(world,g,options,false,{x,z,y:11})
    const {step,y0}=grid,col=(j,y)=>!!g[j+Math.floor((y-y0)/step)*N]
    for(let j=0;j<N;j++){
      const [a,b]=station.local(grid.x0+(j%n+.5)*step,grid.z0+(Math.floor(j/n)+.5)*step)
      const {left,right,top,end}=station
      if(a>left+.7&&a<right-.1&&b>top+.7&&b<end-.7){
        assert(!col(j,4)&&!col(j,12)&&col(j,station.height(a,b)))
        columns++
      }
      if(a>left+.4&&a<right-.4&&Math.min(Math.abs(b-top),Math.abs(b-end))<.27){
        assert(col(j,6.3)&&col(j,14))
        walls++
      }
      if(a>187.35&&a<196.11&&b>end+.7&&b< -13.424){
        assert(!col(j,3.7)&&col(j,station.lean(a,b))&&!col(j,7))
        columns++
      }
    }
  }
}
console.log('Walker and grid',{samples,rise,columns,walls,tris})
assert(samples>5230&&rise<.061&&columns>850&&walls>70)
