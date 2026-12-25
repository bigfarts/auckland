// node test/cement-dome.mjs [reserved-return-controls.json]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {lightGrid} from '../src/auckland/light-grid.js'
import {blocks} from '../src/auckland/outlook-build.js'
import {closedHeight,siloSites,siloSurvey} from '../src/auckland/architecture-silo-plan.js'
import {rays} from '../scripts/auckland/roof-compound-surface.mjs'

function page(){
  const {area,world}=district()
  area(2311,-1255,328)
  const m=[...world.houses(2311,-1255,40,true)].find(q=>q.id===3920713)
  return {world,m}
}
const entry=siloSites['1_-2']
let before
try{
  delete siloSites['1_-2']
  before=page()
}finally{siloSites['1_-2']=entry}
const active=page()
const p=siloSurvey(active.m.r)
assert(!siloSurvey(before.m.r)&&p?.dome)
assert(Math.abs(p.r-20.86)<1e-5&&Math.abs(p.peak-30.27)<1e-5)
const c=Math.cos(p.angle),s=Math.sin(p.angle)
function point(u,v,h){
  return [p.x+u*c-v*s,p.z+u*s+v*c,h]
}
const controls=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):[]
if(!controls.length){
  for(let j=0;j<48;j++)for(let k=8;k<=19;k++){
    const u=k*Math.cos(j*Math.PI/24),v=k*Math.sin(j*Math.PI/24)
    if(v<=-7&&Math.abs(u)<2.5)continue
    const [x,z]=point(u,v)
    controls.push([x,z,closedHeight(p,x,z)])
  }
}
const test=[point(3.5,1.58,32.17),point(-.39,-15,31.075),point(-3,-26,30.58)]
function measure({world,m},level){
  const q=rays(controls.concat(test),'levels')
  let count=0
  if(level<3){
    const b=new District(world,m.x-.022,m.z-.022,.044,level,2)
    homes(b)
    const {parts,solids}=b.finish()
    if(m===active.m){
      assert.equal(solids.length,1)
      const [x,z]=point(-1.95,-25.96)
      assert(Math.hypot(x-solids[0][0],z-solids[0][1])<.1)
      assert(parts.every(q=>q.id!=='urbanGlass'))
    }
    for(const g of parts){
      assert(g.p.every(Number.isFinite)&&g.n.every(Number.isFinite)&&g.u.every(Number.isFinite))
      q.mesh(g.p,g.i,b.ox,b.oz)
      count+=g.i.length/3
    }
  }else{
    const g=blocks([[1,-2,[m.r]]])
    q.mesh(g.position,g.index,0,0)
    count=g.index.length/3
  }
  const hits=q.error()
  if(m===active.m){
    for(const [k,[,,h]] of test.entries())assert(Math.abs(h-hits[controls.length+k])<.24,JSON.stringify([level,k,h,hits[controls.length+k]]))
  }
  const errs=controls.map(([,,h],k)=>Math.abs(h-hits[k])).sort((a,b)=>a-b)
  assert(errs.every(Number.isFinite))
  return [count,errs[Math.floor(errs.length/2)],errs[Math.floor(errs.length*.95)]]
}
for(let l=0;l<=3;l++){
  const old=measure(before,l),now=measure(active,l)
  console.log('Mesh',l,'samples',controls.length,'triangles, median and P95',old.map(x=>+x.toFixed(3)),now.map(x=>+x.toFixed(3)))
  assert(now[0]<[13600,6500,4300,2500][l])
  assert(now[1]<.11&&now[2]<.29&&now[2]<.2*old[2])
}

function daylight(active,id){
  const m=[...active.world.houses(active.m.x,active.m.z,150,true)].find(q=>q.id===id)
  const p=siloSurvey(m.r)
  let cells=0
  for(const quality of [0,1]){
    const n=62,h=46,N=n*n,g=new Uint32Array(N*h)
    const options={n,h,spacing:quality?.68:1,ratio:6,below:25,quality}
    const {x0,z0,y0,step}=lightGrid(active.world,g,options,false,{x:p.x,z:p.z,y:p.peak-3})
    for(let k=0;k<N;k++){
      const x=x0+(k%n+.5)*step,z=z0+(Math.floor(k/n)+.5)*step
      if(Math.hypot(x-p.x,z-p.z)>p.r-.41)continue
      const j=Math.floor((closedHeight(p,x,z)-y0)/step)
      assert(j>0&&j<h-1&&g[k+(j-1)*N]&&g[k+j*N]&&!g[k+(j+1)*N])
      cells++
    }
  }
  return cells
}
const port=daylight(active,3920713)
const city=district()
city.area(9730,17792,330)
const main=daylight({...city,m:{x:9730,z:17792}},4079978)
assert(port>3800&&main>420)
console.log('Closed daylight columns',port,main)
