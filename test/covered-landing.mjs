// Walk across the measured rise at a covered side deck. Keep the
// stair in the gap between its two stringers and keep the posts clear.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {storeySurvey} from '../src/auckland/architecture-stepped-plan.js'
import {GardenSteps} from '../src/auckland/streetscape-stair-index.js'
import {walking} from '../scripts/auckland/inner-step-walk.mjs'

const {world,area}=district()
area(-13938,-272,142)
const m=[...world.houses(-13938,-272,34)].find(q=>q.id===-698191055328)
const {base:[ox,oz,c,s],lightRoof:q}=storeySurvey(m.r).sections
const {bounds:[l,r,wall,side,edge],flight:[toe,crown,low,count],top}=q.deck
const point=(u,v)=>[ox+c*u-s*v,oz+s*u+c*v]
const step=(crown-toe)/(count-1)
let rays=0,walks=0,worst=0
for(const level of [0,1]){
  const b=new District(world,m.x-.01,m.z-.01,.02,level,1)
  homes(b)
  const path=new GardenSteps()
  path.rebuild([b])
  const probe=districtHeights([b])
  const at=(u,v,h)=>{
    const [x,z]=point(u,v)
    const expected=m.r[2]*.1+h
    assert(Math.abs(path.elevatedAt(x,z)-expected)<.004)
    let nearest=Infinity
    probe(x,z,(_,y)=>nearest=Math.min(nearest,Math.abs(y-expected)))
    assert(nearest<.009,'Missing tread '+[level,u,v,nearest])
    rays++
  }
  for(const u of [side+.23,(side+edge)/2,edge-.23]){
    for(let k=1;k<=count;k++)at(u,toe+(k-.5)*step,low+(top-low)*k/count)
    for(let i=1;i<13;i++)at(u,crown+i/13*(r-crown),top)
  }
  for(const u of [wall+.32,(wall+side)/2,side-.32]){
    for(let i=1;i<23;i++)at(u,l+(r-l)*i/23,top)
  }
  assert.equal(path.elevatedAt(...point(edge+.32,crown+.47)),-Infinity)
  assert.equal(path.elevatedAt(...point(edge-.31,toe-.15)),-Infinity)
}
const walk=walking(world)
function route(p){
  const lengths=[0]
  for(let i=1;i<p.length;i++)lengths.push(lengths.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
  const result=walk((_,d)=>{
    const i=lengths.findIndex(n=>n>=d-.00001)
    const t=(d-lengths[i-1])/(lengths[i]-lengths[i-1])
    return point(...p[i-1].map((a,k)=>a+(p[i][k]-a)*t))
  },lengths.at(-1))
  assert(!result.blocked&&result.worst<.215,'Stair obstruction '+JSON.stringify({p,result}))
  walks+=result.probes
  worst=Math.max(worst,result.worst)
}
for(const shift of [-.14,0,.14]){
  const u=(side+edge)/2+shift
  route([[5.94,-16.1],[5.94,.9],[u,2.19],[u,4.59],[2,4.59],[2,6.78]])
}
console.log({rays,walks,worst})
