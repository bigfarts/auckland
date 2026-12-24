// Recreate only the stochastic, clipped house rows. Measured hedges,
// other kinds of planting and already surveyed yards are out of scope.
import {readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gardenAxis} from '../../src/auckland/vegetation-garden-axis.js'
const source=resolve(process.argv[2]||'.')
const load=name=>import(pathToFileURL(resolve(source,name)))
const {district}=await load('test/district.mjs')
const {District}=await load('src/auckland/batch.js')
const {frontagePlan}=await load('src/auckland/streetscape-access.js')
const {schoolBuilding}=await load('src/auckland/architecture-schools.js')
const {isAttached}=await load('src/auckland/architecture-attached.js')
const {hash,jitterSeed}=await load('src/auckland/world.js')
let world,area
const rows=readdirSync(resolve(source,'Auckland-data/detail')).filter(name=>name.endsWith('.js'))
  .map(name=>name.slice(0,-3).split('_').map(Number)).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
let count=0,page=0
for(const [i,j] of rows){
  // Release references held by neighbouring blocks of the last scan.
  if(page++%12===0)({world,area}=district())
  const x=i*1200,z=j*1200
  area(x+600,z+600,756)
  const b=new District(world,x,z,1200,0,1)
  const keys=new Set()
  for(const m of world.houses(b.cx,b.cz,600)){
    if(m.r[6]!==1&&m.r[6]!==2||!b.covers(m.x,m.z))continue
    const random=jitterSeed(hash(m.x,m.z,m.id))
    if(random()>.912)continue
    const mode=random()
    if(mode>=.353||schoolBuilding(m,world)||isAttached(world,m))continue
    const q=frontagePlan(b,m)
    if(!q||q.depth<q.rim+2.71||q.yard||q.observed||q.unit)continue
    const old=q.f.period==='villa'||q.f.period==='bungalow'
    if(mode>=(old?.353:.228))continue
    // Match housing()'s height and form draws before choosing the offset.
    random()
    random()
    const wide=Math.min(7.74,q.f.front.w*.546+.517)
    const offset=q.rim+random(.53,1.038)
    const {key,ax,az,bx,bz,n}=gardenAxis(q,offset,wide,Math.ceil(wide*2/.821))
    if(m.s.i!==i||m.s.j!==j)continue
    if(keys.has(key))throw new Error('Ambiguous garden at '+m.id)
    keys.add(key)
    process.stdout.write(JSON.stringify([i,j,key,m.id,n,...[ax,az,bx,bz].map(x=>+x.toFixed(4))])+'\n')
    count++
  }
}
console.error(count,'inferred garden rows')
