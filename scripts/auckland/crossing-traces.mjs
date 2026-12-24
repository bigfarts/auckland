// Export local kerb coordinates of residential approaches for the offline
// colour/height test. Always start from the uncorrected geometry.
import {readdirSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {frontagePlan} from '../../src/auckland/streetscape-access.js'
import records from '../../src/auckland/streetscape-vehicle-data.js'
import paving from '../../src/auckland/streetscape-side-paving.js'
import gardens from '../../src/auckland/streetscape-side-gardens.js'

gardens.clear()
paving.clear()
for(const key of Object.keys(records))delete records[key]
const keys=readdirSync('Auckland-data/detail').filter(k=>k.endsWith('.js')).map(k=>k.slice(0,-3)).sort((a,b)=>{
  const [i,j]=a.split('_').map(Number),[x,z]=b.split('_').map(Number)
  return j-z||i-x
})
const {world,sheet,get}=district()
const round=n=>Math.round(n*10000)/10000

function row(m,q){
  if(!q||q.m!==m||q.unit||q.terraces||q.shared||q.observed||q.lane)return
  const {road,lot,x,z,nx,nz,tx,tz,depth,rim,drive:p,f,foot}=q
  if(road.k<5||road.speed>60||!(road.flags&128)||p?.joined||p?.observed||p?.pad||
      f.court||f.shutters||f.units||foot?.joined||lot?.guide?.apron||lot?.guide?.trace||
      p?.fullPaving||depth<rim+1.5)return
  if(!p&&(!lot||!foot||f.garage||f.wing?.garage||depth<rim+5.45))return
  const uv=(a,c)=>[round((a-x)*tx+(c-z)*tz),round((a-x)*nx+(c-z)*nz)]
  return {id:m.id,type:!p?'none':p.side?'side':'bay',linked:!!lot?.guide?.join,
    frame:[x-m.s.x,z-m.s.z,tx,tz,nx,nz].map(round),
    bounds:[lot?.left,lot?.right,rim,depth].map(round),
    drive:p?[...uv(p.ax,p.az),...uv(p.bx,p.bz)]:null}
}

const only=new Set(process.argv.slice(2))
let total=0
for(const key of keys){
  if(only.size&&!only.has(key))continue
  const s=get(key)
  if(!s?.b.some(r=>r[6]===1))continue
  const b=sheet(key),rows=[]
  for(const m of world.houses(b.cx,b.cz,640)){
    if(m.s.i!==s.i||m.s.j!==s.j||m.r[6]!==1)continue
    const out=row(m,frontagePlan(b,m))
    if(out)rows.push(out)
  }
  if(rows.length)console.log(JSON.stringify([key,rows]))
  total+=rows.length
}
console.error(total,'eligible frontages')
