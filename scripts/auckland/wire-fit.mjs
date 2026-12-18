// Verify candidate spans against the actual finished worker. The first
// geographic pass cannot account for shifted footpaths, repaired bridge
// decks, terrain-retention cuts, or the side of a pole an arm faces.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {district} from '../../test/district.mjs'
import {supportData} from '../../src/auckland/streetscape-power.js'
import {survey} from '../../src/auckland/streetscape-survey.js'
import {columnSite} from '../../src/auckland/streetscape-columns.js'
import {addPoles,overhead} from '../../src/auckland/streetscape-supply.js'
import {streetSpan} from '../../src/auckland/streetscape-conductors.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {trackNear} from '../../src/auckland/streetscape-track-grade.js'

const dm=x=>Math.round(x*10)
const id=(x,z)=>dm(x)+':'+dm(z)
const order=k=>{
  const [i,j]=k.split('_').map(Number)
  return Math.floor(i/4)*1000000+128*j+i
}
const column=p=>p.k===4||p.k===15||p.k===16

export function inspect(keys,staged=null,check=null,complete=true){
  const {world,sheet}=district(),seen=new WeakSet()
  const rejected={},invalid=new Set(),proposals=[]
  const supports=new Set(),active=new Set()
  const count={sheets:0,supports:0,proposed:0,accepted:0,existing:0,metres:0}
  function fail(k,x,z){
    const v=rejected[k]??={n:0,sites:[]}
    v.n++
    if(v.sites.length<4)v.sites.push([dm(x)/10,dm(z)/10])
  }
  function reject(b,p){
    const s=supportData(b,p.x,p.z)
    if(!s?.secondary)return 'absent'
    const {x,z,h}=s
    if(!Number.isFinite(x+z+h)||Math.hypot(x-p.x,z-p.z)>3.1)return 'shift'
    if(world.blocked(x,z,.28))return 'home'
    if(sealDistance(world,x,z,.59)<.394)return 'kerb'
    if(trackNear(world,x,z,4.97))return 'track'
    const local=survey({region:world,cx:x,cz:z,size:20},0)
    for(const q of local.points){
      if(q===p||!column(q))continue
      const t=columnSite(b,q)
      if(t&&Math.hypot(x-t.x,z-t.z)<2.042)return 'other'
    }
  }
  const orderKeys=keys.slice().sort((a,c)=>order(a)-order(c))
  for(const key of orderKeys){
    const b=sheet(key)
    if(staged)for(const [k,s] of world.tiles)if(!seen.has(s)){
      // Support rebuilding with a prior version installed.
      s.p=s.p.filter(p=>p[4]!==overhead)
      s.l=s.l.filter(e=>e[2]!==overhead)
      addPoles(s,staged[k])
      seen.add(s)
    }
    const all=survey(b,35)
    count.sheets++
    for(const p of all.points)if(p.note===overhead&&b.covers(p.x,p.z)){
      const site=id(p.x,p.z)
      const reason=reject(b,p)
      supports.add(site)
      if(reason){invalid.add(site);fail(reason,p.x,p.z)}
    }
    for(const e of all.lines){
      if(e.spec!==overhead||!b.covers((dm(e.ax)+dm(e.bx))*.05,(dm(e.az)+dm(e.bz))*.05))continue
      count.proposed++
      const a=supportData(b,e.ax,e.az),c=supportData(b,e.bx,e.bz)
      if(!a||!c){fail('end',e.ax,e.az);continue}
      const profile=streetSpan(b,a,c)
      if(!profile){fail('span',e.ax,e.az);continue}
      if(check)check(b,e,a,c,profile)
      proposals.push({points:[dm(e.ax),dm(e.az),dm(e.bx),dm(e.bz)],len:profile.span,
        a:id(e.ax,e.az),c:id(e.bx,e.bz)})
    }
    if(staged&&count.sheets%100===0)console.log('Fitting',count.sheets,'/',keys.length)
  }
  const approved=[]
  for(const {a,c,points,len} of proposals){
    if(invalid.has(a)||invalid.has(c))continue
    active.add(a);active.add(c)
    count.metres+=len
    approved.push(points)
  }
  count.metres=Math.round(count.metres)
  count.supports=supports.size
  count.accepted=approved.length
  for(const p of active)if(!supports.has(p))count.existing++
  // A local sample need not own spans terminating across a sheet boundary.
  for(const p of supports)if(complete&&!active.has(p)){
    const [x,z]=p.split(':').map(Number)
    fail('isolated',x/10,z/10)
  }
  return {approved,count,rejected}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const staged=JSON.parse(readFileSync(process.argv[2],'utf8'))
  const {approved,count,rejected}=inspect(Object.keys(staged),staged)
  console.log(JSON.stringify({count,rejected}))
  writeFileSync(process.argv[3],JSON.stringify(approved))
}
