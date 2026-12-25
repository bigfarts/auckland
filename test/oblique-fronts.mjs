// Check the street elevation on the actual walking meshes. Positions are in
// the local roof coordinates of scripts/auckland/oblique-fronts.json.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {sectionData} from '../src/auckland/architecture-section-data.js'
import {structureStamp} from '../src/auckland/architecture-plan-stamp.js'
import {registeredElevation} from '../src/auckland/architecture-band-plan.js'
import {alignmentPage} from '../src/auckland/architecture-infill.js'
import {surveyBuildings} from '../src/auckland/architecture-registration.js'

const {area,world}=district()
const id=-886342452
const raw=JSON.parse(readFileSync(new URL('../scripts/auckland/oblique-fronts.json',import.meta.url))).find(v=>v.id===id)
const {sections,stamp,contour}=sectionData.find(q=>q.id===id)
const {base:[x,z,c,s],elevation}=sections
area(x,z,180)
const m=world.houses(x,z,65).find(q=>q.id===id)
const project=(X,Z,Y=0)=>[(X-x)*c+(Z-z)*s,(X-x)*s-(Z-z)*c,Y-m.r[2]*.1]
const i=Math.floor(x/1200),j=Math.floor(z/1200)
const source=alignmentPage(i,j).byId.get(id)[3]
const align=r=>surveyBuildings(i,j,[r])[0]
assert.equal(contour.prior,raw.stamp)
assert.equal(stamp,structureStamp(m.r))
assert.notEqual(contour.prior,stamp)
assert.deepEqual(m.r[1],contour.path)
assert.equal(registeredElevation(align(structuredClone(source))),elevation)
for(const t of [1,2,4,6,12]){
  const r=structuredClone(source)
  if(Array.isArray(r[t]))r[t][0]++
  else r[t]++
  assert.equal(registeredElevation(align(r)),undefined,'Stale source '+t)
  const row=structuredClone(m.r)
  if(Array.isArray(row[t]))row[t][0]++
  else row[t]++
  assert.equal(registeredElevation(row),undefined,'Stale elevation '+t)
}
const near=(v,t,d=.045)=>assert(Math.abs(v-t)<d,v+' != '+t)
for(const [k,[u,w]] of raw.walls.entries()){
  const [U,W]=project(i*1200+m.r[1][2*k]*.1,j*1200+m.r[1][2*k+1]*.1,0)
  near(U,u,.075)
  near(W,w,.075)
}
for(const level of [0,1,2]){
  const b=new District(world,m.x-.05,m.z-.05,.1,level,1)
  const front=frontage(b,m),door=front.door,g=front.garage||front.wing.garage
  assert.equal(front.period,'modern')
  near(project(door.x,door.z)[0],8.13)
  near(project(door.x,door.z)[1],.09)
  near(project(g.x,g.z)[0],17.39)
  near(project(g.x,g.z)[1],.47)
  near(g.w,4.92)
  homes(b)
  const {parts,solids}=b.finish()
  function vertices(material){
    const out=[]
    for(const {id,p} of parts)if(!material||id===material)
      for(let v=0;v<p.length;v+=3)out.push(project(b.ox+p[v],b.oz+p[v+2],p[v+1]))
    return out
  }
  const panes=vertices('housePane')
  const posts=solids.filter(([X,Z,w,d])=>w===.067&&d===.067).map(([X,Z])=>project(X,Z))
  assert.equal(posts.length,2)
  for(const [k,u] of [7.05,9.27].entries()){
    near(posts[k][0],u)
    near(posts[k][1],-1.04)
  }
  // Each aperture is a single pane of glass. Its mullions are separate
  // solids. The far representation omits the recess and rubber seals.
  const targets=[
    [.93,.45,.79,2.16,.77],[5.60,.45,.87,2.24,.71],[5.62,.45,3.99,5,.68],
    [8.18,.09,3.97,4.99,1.32],[11.91,.10,3.79,4.99,1.9],[11.91,.10,1.02,2.33,1.84],
    [7.49,.09,.38,2.33,.37],[8.78,.09,.38,2.33,.37]
  ]
  const glass=panes.filter(([u,w])=>u>0&&u<21&&w>-.1&&w<.85)
  assert.equal(glass.length,4*targets.length)
  for(const [u,w,y,h,width] of targets){
    for(const edge of [u-width*.5,u+width*.5])for(const top of [y,h])
      assert(glass.some(([X,Z,Y])=>Math.abs(X-edge)<.063&&Math.abs(Z-w)<.187&&Math.abs(Y-top)<.05),
        'Missing glass corner '+[level,edge,top])
  }
  const roof=vertices(sections.material)
  assert(roof.some(([u,w,h])=>Math.abs(u-8.21)<.05&&Math.abs(w+1.23)<.05&&Math.abs(h-3.61)<.025))
  const body=vertices()
  for(const edge of [14.85,19.94])for(const y of [.098,2.18])
    assert(body.some(([u,w,h])=>Math.abs(edge-u)<.029&&Math.abs(w-.71)<.035&&Math.abs(y-h)<.025),
      'Missing sectional garage backing '+[edge,y])
}
console.log('Oblique registration, six windows, two sidelights, porch and garage at three distances')
