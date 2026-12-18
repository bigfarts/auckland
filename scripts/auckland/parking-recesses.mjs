// Verify the inferred portions of each OSM bay against the actual street
// assembly. Reject a site if the opening would affect pedestrian access,
// utilities, mature trees, or a reserved bay. See parking-recesses.py.
import {readFileSync,writeFileSync} from 'node:fs'
import {district} from '../../test/district.mjs'
import {District} from '../../src/auckland/batch.js'
import {accessPaths} from '../../src/auckland/streetscape-access.js'
import {survey,junctions} from '../../src/auckland/streetscape-survey.js'
import {streetBays} from '../../src/auckland/streetscape-bays.js'
import {signposts} from '../../src/auckland/streetscape-signs.js'
import {utilities} from '../../src/auckland/streetscape-power.js'
import {furniture} from '../../src/auckland/streetscape-furniture.js'
import {markings} from '../../src/auckland/streetscape-markings.js'
import {correctedTrees} from '../../src/auckland/vegetation-sites.js'
import {sealDistance} from '../../src/auckland/road-footprint.js'
import {fitRecesses,recessSpace} from '../../src/auckland/parking-recesses.js'
import installed from '../../src/auckland/parking-recess-data.js'
import {bayPose} from '../../src/auckland/parking-bay.js'
import {hash} from '../../src/auckland/world.js'
import {common,conflict,fits,support,overlaps,inSpace} from './parking_rules.mjs'

const [input,file]=process.argv.slice(2)
if(!file)throw Error('Expected OPEN-BAYS.json src/auckland/parking-recess-data.js')
const entries=JSON.parse(readFileSync(input,'utf8'))
// Do not pre-apply the previous iteration when opening baseline sheets.
for(const key of Object.keys(installed))delete installed[key]
const {world,area,get}=district()
const stats={}
const count=(k,n=1)=>stats[k]=(stats[k]||0)+n

class Probe extends District{
  label(){} face(){} box(){} pipe(){} beam(){} line(){}
}

function clearance(b,proposed,p){
  const affected=({x,z},r)=>{
    const u=(x-p.x)*p.tx+(z-p.z)*p.tz,v=(x-p.x)*p.nx+(z-p.z)*p.nz
    if(u< -5-r||u>p.length+5+r||v< -5-r||v>7+r)return false
    const d=sealDistance(proposed,x,z,6)
    return d<r&&d<sealDistance(world,x,z,6)-.032
  }
  for(const s of streetBays(b.cx,b.cz,45)){
    const u=(s.x-p.x)*p.tx+(s.z-p.z)*p.tz,v=(s.x-p.x)*p.nx+(s.z-p.z)*p.nz
    if(u>=-s.length*.5-2&&u<=p.length+s.length*.5+2&&v>=-4&&v<=7)return 'reserved'
  }
  for(const a of accessPaths(b,4)){
    const n=Math.max(1,Math.ceil(Math.hypot(a.ax-a.bx,a.az-a.bz)*4))
    for(let i=0;i<=n;i++){
      const t=i/n
      if(affected({x:a.ax+(a.bx-a.ax)*t,z:a.az+(a.bz-a.az)*t},a.half+.18))return 'access'
    }
  }
  const all=survey(b,31)
  all.nodes=junctions(b)
  signposts(b,all)
  utilities(b,all)
  furniture(b,all)
  if(all.columns.some(q=>affected(q,.97)))return 'lamp'
  if(all.stops?.some(q=>affected(q,2.4)))return 'transit'
  if(all.fittings?.some(q=>affected(q,.55)))return 'furniture'
  for(const q of all.signs||[])if(affected(q,1.93)&&
    (q.blades.length||!q.items.length||q.items.some(a=>a.face.type!=='park')))return 'control'
  for(const q of markings(b).cuts)for(const side of [-.5,0,.5]){
    if(affected({x:q.x+q.tx*q.width*side,z:q.z+q.tz*q.width*side},.36))return 'crossing'
  }
  for(const t of correctedTrees(b))if(affected(t,.93))return 'tree'
}

// Use the seeded fleet mix, including drivers who back into the bay.
// Height, paint and the aisle are evidence; make and facing are estimates.
// Prefer a different body, plate and exact swatch from nearby cars. Check
// the resulting orientation against all four lines before fitting tyres.
function choices(b,s,ring,colour,height,cars){
  const last=cars.at(-1),prior=cars.at(-2),group=cars.slice(-3)
  const uniform=group.length===3&&group.every(c=>c.facing===last.facing)
  const options=[]
  const white=i=>i<8||i===25
  const neutral=i=>i<18||i>22
  const dull=group.length>=2&&group.every(q=>neutral(q.swatch))
  const accent=hash(ring[0],ring[1])%5<3?4:5
  const palettes=colour?[colour]:[0,accent,3,2]
  for(const tone of palettes)for(const [order,fit] of [...fits(s,ring,b,tone,height)].entries()){
    const reverse=uniform?last.facing^8:fit.code&8
    for(const facing of [reverse,reverse^8]){
      const code=(fit.code&~8)|facing
      const pose=code===fit.code?fit.pose:bayPose(s,ring,code)
      if(code!==fit.code&&!inSpace(s,ring,pose))continue
      const {kind,id}=pose,swatch=hash(id,kind,64985)%27
      let cost=order*2
      if(tone!==colour)cost+=12
      if(code>>8)cost+=64
      if(facing!==reverse)cost+=40
      if(last?.kind===kind)cost+=160
      if(prior?.kind===kind)cost+=6
      if(last?.swatch===swatch)cost+=18
      if(!colour&&white(swatch)&&white(last?.swatch))cost+=16
      if(dull&&neutral(swatch))cost+=13
      if(group.some(c=>(c.id&63)===(id&63)))cost+=25
      options.push({code,pose,swatch,facing,cost})
    }
  }
  return options.sort((a,b)=>a.cost-b.cost)
}

function occupants(b,s,proposed,p){
  const ctx=common(b),out=[],models=[]
  const far=new District(b.region,b.ox,b.oz,b.size,1,1)
  for(const [index,colour,height] of p.occupied){
    const ring=recessSpace(s,p,index)
    for(const {code,pose,facing,swatch} of choices(b,s,ring,colour,height,models)){
      const v=support(b,pose),q=support(far,pose)
      if(!v||!q||Math.abs(v.y-q.y)>.087||models.some(a=>overlaps(a,v,.156)))continue
      if(conflict(ctx,v))continue
      const hit=(t,u)=>sealDistance(proposed,v.x+v.tx*t+v.tz*u,v.z+v.tz*t-v.tx*u,1)>-.135
      if(hit(-v.d,-v.w)||hit(v.d,-v.w)||hit(-v.d,v.w)||hit(v.d,v.w))continue
      out.push([index,code])
      models.push({...v,facing,swatch})
      break
    }
  }
  count('paint',p.slots)
  count('parked',out.length)
  return out
}

const approvedSites={}
for(const [key,rings] of Object.entries(entries)){
  const s=get(key),result=[]
  for(const [a,c,n,digest,patches] of rings){
    const approved=[]
    for(const [offset,omit,points,frame,row,id] of patches){
      const edit=[offset,omit,points,frame,row]
      const tile={...s,c:s.c.slice()}
      tile.c[a]=s.c[a].slice()
      tile.c[a][c]=s.c[a][c].slice()
      fitRecesses(tile,s.i,s.j,[[a,c,n,digest,[edit]]])
      const p=tile.recesses?.[0]
      if(!p){count('updated');continue}
      const cx=p.x+p.tx*p.length*.5,cz=p.z+p.tz*p.length*.5
      area(cx,cz,260)
      const b=new Probe(world,cx-60,cz-60,120,0,1),candidate={at:()=>tile}
      const reason=clearance(b,candidate,p)
      if(reason){
        if(process.argv.includes('--diag'))console.log(key,id,reason)
        count(reason)
        continue
      }
      count('retained')
      approved.push(edit)
    }
    if(approved.length)result.push([a,c,n,digest,approved])
  }
  if(result.length)approvedSites[key]=result
}

// Fit the vehicles on the updated contour. An arcade inferred from the
// new kerb and mapped through footway has a different underside envelope.
Object.assign(installed,approvedSites)
const rebuilt=district(),output=[]
for(const [key,rings] of Object.entries(approvedSites)){
  if(rings.some(q=>q[4].some(e=>e[4]))){
    const s=rebuilt.get(key)
    let index=0
    for(const r of rings)for(const edit of r[4]){
      const p=s.recesses[index++]
      if(!p.slots)continue
      const cx=p.x+p.tx*p.length*.5,cz=p.z+p.tz*p.length*.5
      rebuilt.area(cx,cz,260)
      const b=new Probe(rebuilt.world,cx-60,cz-60,120,0,1)
      edit[4][3]=occupants(b,s,rebuilt.world,p)
    }
  }
  output.push(JSON.stringify(key)+':'+JSON.stringify(rings))
}
console.log(stats)
const heading='// Generated by scripts/auckland/parking-recesses.{py,mjs} from OSM and LINZ.\n'
writeFileSync(file,heading+'export default {\n'+output.join(',\n')+'\n}\n')
