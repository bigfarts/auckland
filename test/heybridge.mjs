// node test/heybridge.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {surveyedYard} from '../src/auckland/streetscape-yard-survey.js'
import {accessPaths,frontagePlan} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {treesIn} from '../src/auckland/forest.js'
import {roadLayers} from '../src/auckland/paving.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {nearSegment} from '../src/auckland/world-math.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {area,world}=district(),walk=walking(world)
const x=11441.4,z=18911.4
area(x,z,168)
const houses=[...world.houses(x,z,25,true)]
const m=houses.find(m=>m.id===-708715254521),garage=houses.find(m=>m.id===4235585)
const f=frontage({region:world},m),g=frontage({region:world},garage).garage
assert(m&&g&&Math.hypot(g.x-x,g.z-z)<.001)
assert.equal(f.number,'65')
assert.equal(f.street,'Heybridge Street')
assert(!f.garage&&f.door)
const at=(u,t)=>[x+g.nz*u+g.nx*t,z-g.nx*u+g.nz*t]
const surveyed=(model,opening=f)=>surveyedYard(world,model,opening)
assert(!surveyed({...m,r:[m.id,[...m.r[1],6000,9000],...m.r.slice(2)]}))
assert(!surveyed(m,{...f,door:{...f.door,x:f.door.x+.26}}))
for(const id of [39128328,1573507884]){
  assert(!surveyed({...m,s:{...m.s,r:m.s.r.filter(r=>r[0]!==id)}}))
}
for(const level of [0,1]){
  const b=new District(world,x-39,z-39,78,level,1)
  const yard=frontagePlan(b,m),paths=accessPaths(b)
  assert(yard.yard&&yard.foot.maskOnly&&yard.foot.joined)
  const p=yard.drive
  assert(p.observed&&!p.joined&&!p.side&&p.kerbHalf>p.half)
  assert.equal(yard.paths.length,3)
  for(const q of yard.paths)assert(paths.includes(q)&&q.observed)
  assert.equal(yard.paths.filter(q=>!q.joined).length,1)
  assert(world.roadAt(p.bx,p.bz,.61,r=>r.id===39128328))
  assert(sealDistance(world,p.bx,p.bz)<-.17)
  const {kerbs}=roadLayers(b,3)
  const hits=kerbs.flatMap(({x,z,rings})=>rings.flatMap((ring,j)=>
    kerbOutline(b,x,z,ring,!!j,[p],[]).events))
  assert.equal(hits.length,1)
  const hard=(u,t)=>paths.some(q=>!q.maskOnly&&nearSegment(...at(u,t),
    q.ax,q.az,q.bx,q.bz)<q.half**2)
  assert(hard(2.154,24.83)&&hard(1.452,21.81))
  assert(!hard(2.91,21.48)&&!hard(2.31,10.21)&&!hard(-7.53,19.8))
  const plants=new District(world,11400,18900,60,level,1)
  treesIn(plants)
  const near=(p,u,t,r)=>{const [a,b]=at(u,t);return Math.hypot(p.x+plants.ox-a,p.z+plants.oz-b)<r}
  assert(!plants.crowns.some(p=>p.form==='hedge'&&(near(p,-.13,23.1,1.2)||near(p,4.687,23.06,1.2))))
  assert(plants.crowns.some(p=>p.h>5&&near(p,5.67,20.29,.3)))
  const walls=boundaryRuns(b)
  assert(!walls.some(e=>nearSegment(...at(2.2,23.61),e.ax,e.az,e.bx,e.bz)<1.17**2))
}

let probes=0,worst=0
function traverse(points,limit=.2){
  const l=[0]
  for(let j=1;j<points.length;j++){
    const [a,b]=points[j-1],[c,d]=points[j]
    l.push(l.at(-1)+Math.hypot(a-c,b-d))
  }
  const r=walk((_,s)=>{
    let k=points.length-2
    while(k&&s<l[k])k--
    const t=(s-l[k])/(l[k+1]-l[k])
    return at(...points[k].map((v,j)=>v+(points[k+1][j]-v)*t))
  },l.at(-1))
  assert(!r.blocked&&r.worst<limit)
  probes+=r.probes
  worst=Math.max(worst,r.worst)
}
// Public walk to the inferred threshold, short paved walk into the
// garden and unpaved pedestrian access around the tree to the garage.
traverse([[-7.694,13.907],[-7.438,25.088]],.11)
traverse([[2.26,28.5],[2.3,24.45],[1.43,23.34],[1.45,20.76]])
traverse([[0,0],[1.28,1.59],[2.98,2.38],[3.07,4.71],[2.67,8.31],[2.45,24.76]])
console.log({probes,worst})
