// node test/architecture-basins.mjs [--all]
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Region,within} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {basinPages} from '../src/auckland/architecture-basin-data.js'
import {basinPlans,basin} from '../src/auckland/architecture-basins.js'
import {District} from '../src/auckland/batch.js'

const read=name=>{
  const f='Auckland-data/'+name+'.js'
  if(existsSync(f))return gunzipSync(Buffer.from(readFileSync(f,'utf8').split('"')[3],'base64'))
}
// Verify the accompanying classified-cloud edit in both directions.
const gym=unpackSheet(read('sheets/0_0'),false,read('roofs/0_0'))
const west=new Region(new Map([['0_0',gym]]))
assert.equal(gym.b.find(r=>r[0]===3922432)[1].length,24)
assert(!west.blocked(309,104)&&west.blocked(284,104))

const all=process.argv.includes('--all')
const pages=Object.keys(basinPages)
const selected=all?pages:new Set(['4_10','-1_4','-3_6',...pages.filter((_,k)=>k%37===0)])
let count=0,area=0,collision=0,lowest=Infinity
const tris=[0,0,0]
const problems=[]
for(const key of selected){
  const s=unpackSheet(read('sheets/'+key),false,read('roofs/'+key),read('earth/'+key)||read('grades/'+key))
  const region=new Region(new Map([[key,s]]))
  const plans=basinPlans(s)
  assert.equal(plans.length,basinPages[key].length)
  const updated=structuredClone(s.a)
  updated[plans[0].index][2][0]++
  assert.equal(basinPlans({...s,a:updated}).length,plans.length-1)
  for(const plan of plans){
    const {ring,water,index}=plan
    const path=s.a[index][2]
    const support=(x,z)=>water-region.terrain(x,z)
    let surface=0
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length]
      surface+=(x-plan.x)*(Z-plan.z)-(X-plan.x)*(z-plan.z)
    }
    area+=surface*.5
    let clearance=Infinity
    const x0=Math.min(...ring.map(p=>p[0])),z0=Math.min(...ring.map(p=>p[1]))
    const x1=Math.max(...ring.map(p=>p[0])),z1=Math.max(...ring.map(p=>p[1]))
    for(let x=x0;x<x1;x+=.333)for(let z=z0;z<z1;z+=.333){
      if(!within(path,x-s.x,z-s.z,.1))continue
      clearance=Math.min(clearance,support(x,z))
    }
    lowest=Math.min(lowest,clearance)
    if(clearance<.095)problems.push([key,index,'grade',clearance])
    for(let level=0;level<3;level++){
      const b=new District(region,Math.floor(plan.x/60)*60,Math.floor(plan.z/60)*60,60,level,1)
      basin(b,plan)
      const {parts,solids}=b.finish()
      assert.equal(solids.length,ring.length)
      assert(solids.flat().every(Number.isFinite))
      if(!level)collision+=solids.length
      for(const q of parts){
        assert(q.p.every(Number.isFinite)&&q.u.every(Number.isFinite))
        tris[level]+=q.i.length/3
      }
      const q=parts.find(part=>part.id==='cityPool')
      let total=0
      for(let k=0;k<q.i.length;k+=3){
        const a=q.i[k]*3,c=q.i[k+1]*3,d=q.i[k+2]*3
        const n=(q.p[c+2]-q.p[a+2])*(q.p[d]-q.p[a])-(q.p[c]-q.p[a])*(q.p[d+2]-q.p[a+2])
        assert(n>0,'Water surface winding '+key+' '+index)
        assert(Math.abs(q.p[a+1]-water)<.0001)
        total+=n
      }
      assert(Math.abs(total-surface)<.003,'Water area mismatch '+key+' '+index)
    }
    count++
  }
  if(key==='4_10')for(const id of [4069641,4069643])assert(!s.b.some(r=>r[0]===id))
}
if(problems.length)console.log(problems)
console.log({count,area,collision,tris,lowest})
assert(!problems.length,'Terrain protrudes through a basin')
