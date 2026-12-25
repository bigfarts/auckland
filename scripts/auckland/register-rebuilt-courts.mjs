// Run from rebuilt_courts.py after checking the individual survey cells.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {nearCut} from '../../src/auckland/streetscape-retaining.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {rebuiltCourtStamp} from '../../src/auckland/streetscape-rebuilt-courts.js'
import shoulders from '../../src/auckland/streetscape-drive-court-data.js'
import terraces from '../../src/auckland/streetscape-rebuilt-court-data.js'
import {pathBounds} from '../../src/auckland/world-math.js'
import {walking} from './inner-step-walk.mjs'

const [input,output,mode]=process.argv.slice(2)
const drives=mode==='drives',registered=drives?shoulders:terraces
const {area,get,world}=district(),walk=walking(world)
const pages={},stats={probes:0,rise:0,sides:0,cells:0,slope:0,clearance:5}
const errors=[]
const sites=JSON.parse(readFileSync(input))
for(const {street,sheet,owners,paving,way} of sites){
  if(drives!==!!way)throw Error('Invalid court type')
  const stamp=rebuiltCourtStamp(get(sheet),owners,paving,way)
  if(!Number.isInteger(stamp))throw Error('Missing owners at '+street)
  pages[sheet]??=[]
  pages[sheet].push(way?[owners,stamp,paving,way]:[owners,stamp,paving])
}
// Stage every candidate together for this process. An inferred pot or
// border may already have been suppressed by a previous edition of the
// table. Exercise the same exclusions for a new survey and for replay.
for(const key of Object.keys(registered))delete registered[key]
Object.assign(registered,pages)
for(const {street,sheet,owners,paving} of sites){
  const s=get(sheet)
  const box=pathBounds(paving.flat(),.1,s.x,s.z)
  area(box.x,box.z,198)
  for(const [j,row] of paving.entries()){
    const p=row.map((v,i)=>v*.1+(i%2?s.z:s.x))
    const point=(u,v)=>[0,1].map(k=>(1-v)*((1-u)*p[k]+u*p[k+2])+v*((1-u)*p[k+6]+u*p[k+4]))
    const problems=new Set()
    const width=(a,b)=>Math.hypot(p[a]-p[b],p[a+1]-p[b+1])
    const m=Math.ceil(Math.max(width(0,2),width(4,6))*4)
    const n=Math.ceil(Math.max(width(2,4),width(6,0))*4)
    let prior=[],maxSlope=0
    for(let a=0;a<=m;a++){
      const strip=[]
      for(let b=0;b<=n;b++){
        const [x,z]=point(a/m,b/n)
        const h=world.terrain(x,z),gap=sealDistance(world,x,z,5)
        if(world.zone(x,z)!==16)problems.add('land')
        if(world.blocked(x,z,.10))problems.add('wall')
        if(nearCut(world,x,z,.45)||world.bridges.at(x,z,h))problems.add('grade')
        if(gap<.28)problems.add('kerb')
        stats.clearance=Math.min(stats.clearance,gap)
        for(const q of [prior[b],strip[b-1]])if(q)
          maxSlope=Math.max(maxSlope,Math.abs(h-q.h)/Math.hypot(x-q.x,z-q.z))
        stats.cells++
        strip.push({x,z,h})
      }
      prior=strip
    }
    if(!(maxSlope<=(drives ? .20 : .35)))problems.add('slope '+maxSlope)
    stats.slope=Math.max(stats.slope,maxSlope)
    // Check both directions inside the longest axis. The court is a
    // change in ground finish only, never a new navigable route.
    // Steps and their rails can occupy the inner edge of a narrow
    // walk. In this case test an unbroken line on either shoulder.
    const side=.22/(m>=n?Math.min(width(2,4),width(6,0)):Math.min(width(0,2),width(4,6)))
    let clear=false
    for(const t of drives?[.5]:[.5,1-side,side]){
      const [x,z]=point(m>=n?0:t,m>=n?t:0)
      const [a,b]=point(m>=n?1:t,m>=n?t:1)
      const length=Math.hypot(a-x,b-z)
      const path=walk((_,d)=>[x+(a-x)*d/length,z+(b-z)*d/length],length-.39)
      if(path.blocked||!(path.worst<(drives ? .065 : .21)))continue
      if(t!==.5)stats.sides++
      stats.probes+=path.probes
      stats.rise=Math.max(stats.rise,path.worst)
      clear=true
      break
    }
    if(!clear)problems.add('walk')
    if(problems.size)errors.push([street,owners[0],j,...problems])
  }
}
console.log(stats)
if(errors.length)throw Error(JSON.stringify(errors))
const file=drives?'drive':'rebuilt'
const f=new URL('../../src/auckland/streetscape-'+file+'-court-data.js',import.meta.url)
const rows=Object.entries(pages).map(([key,value])=>'  '+JSON.stringify(key)+':'+JSON.stringify(value))
const source=drives?`// Measured paved shoulders on shared drives. See scripts/auckland/drive-courts.md.
// [Adjacent plans, context signature, decimetre quads, mapped way].`:
`// Measured shared pavement at replacement houses. See scripts/auckland/rebuilt-courts.md.
// Each site records all owners, a context signature and quadrilaterals in decimetres.`
const result=`${source}
export default {
${rows.join(',\n')}
}
`
if(output==='--check'){
  if(result!==readFileSync(f,'utf8'))throw Error('Rebuilt court data differs')
}else writeFileSync(f,result)
