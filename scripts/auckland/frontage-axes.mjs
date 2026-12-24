// Emit the walking solver's own fallback alignments at straight residential
// frontages without matching parcel records. Pass a baseline checkout when
// replaying a recorded survey against later architecture or road changes.
import {readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const source=resolve(process.argv[2]||'.')
const load=name=>import(pathToFileURL(resolve(source,name)))
const {district}=await load('test/district.mjs')
const {District}=await load('src/auckland/batch.js')
const {frontagePlan}=await load('src/auckland/streetscape-access.js')
const {world,area}=district()
const rows=readdirSync(resolve(source,'Auckland-data/detail')).filter(name=>name.endsWith('.js'))
  .map(name=>name.slice(0,-3).split('_').map(Number)).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
const quant=x=>+x.toFixed(4)
let count=0
for(const [i,j] of rows){
  const x=i*1200,z=j*1200
  area(x+600,z+600,756)
  const b=new District(world,x,z,1200,0,1)
  for(const m of world.houses(b.cx,b.cz,600)){
    if(m.r[6]!==1&&m.r[6]!==2||!b.covers(m.x,m.z))continue
    const q=frontagePlan(b,m)
    if(!q||!(q.foot||q.drive)||!(q.road.flags&128)||q.depth<q.rim+.5||q.observed||q.unit||q.lot)continue
    const {nx,nz,rim}=q
    const X=q.x+nx*rim,Z=q.z+nz*rim
    // Same unclipped range as extent(). Neighbours, garage aprons and
    // public footways will still shorten the final plan in the viewer.
    const r=m.r[1]
    let lo=-3.22,hi=3.22
    for(let k=0;k<r.length;k+=2){
      const t=(X-m.s.x-r[k]*.1)*nz+(m.s.z+r[k+1]*.1-Z)*nx
      lo=Math.min(lo,t-1.096)
      hi=Math.max(hi,t+1.096)
    }
    lo=Math.max(lo,-11.64)
    hi=Math.min(hi,11.64)
    const row=[m.id,x,z,q.road.id,quant(X),quant(Z),quant(-nz),quant(nx),quant(lo),quant(hi)]
    process.stdout.write(JSON.stringify(row)+'\n')
    count++
  }
}
console.error(count,'unmatched house axes')
