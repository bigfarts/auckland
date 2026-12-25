// Exercise actual building shells and collision under the reported roof steps.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,hash,within} from '../src/auckland/world.js'
import {registeredFront} from '../src/auckland/architecture-survey-plan.js'
import {publicShell} from '../src/auckland/architecture-public-data.js'
import {retailWalk,insideArcade} from '../src/auckland/architecture-walk.js'
import {corners,edges} from '../src/auckland/roofs.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {civic} from '../src/auckland/architecture-civic.js'
import {customers,arcades} from '../src/auckland/architecture-arcades.js'
import {surveyRoof} from '../src/auckland/architecture-roof-survey.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {apartmentProfile} from '../src/auckland/architecture-apartment-plan.js'
import {roofColour} from '../src/auckland/homes.js'
import {withSeed} from '../src/mesh.js'
const {world,area,get}=district()
const survey=JSON.parse(readFileSync(new URL('../scripts/auckland/gallery/apertures/apertures.json',import.meta.url)))
const registered=[]
const sections=[]
let probes=0,visible=0,oblique=0,portals=0,regressions=0,commercialSigns=0

// Intersect the same assembled triangles both from the pavement normal
// and from the recovered source camera. A narrow, splayed reveal may
// expose glass in the first case and occlude it completely in the second.
function localRay(parts,e,ox,oz,camera=null,plane=0){
  const triangles=[]
  const [px,pz,,,eye]=camera??[]
  const U=(px-e.x)*e.nz-(pz-e.z)*e.nx
  const D=(e.x-px)*e.nx+(e.z-pz)*e.nz
  for(const {id,p,n,c,u,i} of parts){
    assert(p.every(Number.isFinite)&&u.every(Number.isFinite)&&n.every(Number.isFinite)&&c.every(x=>(x&0x7c00)!==0x7c00))
    const pt=k=>{
      const j=3*k,x=ox+p[j]-e.x,z=oz+p[j+2]-e.z
      const a=x*e.nz-z*e.nx,d=-x*e.nx-z*e.nz
      if(!camera)return [a,p[j+1],d]
      const s=(plane-D)/(d-D)
      return [U+s*(a-U),eye+s*(p[j+1]-eye),d]
    }
    for(let k=0;k<i.length;k+=3){
      const a=pt(i[k]),b=pt(i[k+1]),c=pt(i[k+2])
      const u=b[0]-a[0],v=b[1]-a[1],w=c[0]-a[0],t=c[1]-a[1]
      const det=u*t-w*v
      if(det<1e-8)continue
      const d=Math.min(a[2],b[2],c[2])
      if(d>6||d< -4)continue
      triangles.push({id,a,b,c,u,v,w,t,det})
    }
  }
  return (x,y)=>{
    const hits=[]
    for(const {id,a,b,c,u,v,w,t,det} of triangles){
      const h=x-a[0],j=y-a[1]
      const l=(h*t-j*w)/det,r=(j*u-h*v)/det
      if(l< -1e-5||r< -1e-5||l+r>1.00001)continue
      const d=camera?D+1/((1-l-r)/(a[2]-D)+l/(b[2]-D)+r/(c[2]-D)):
        (1-l-r)*a[2]+l*b[2]+r*c[2]
      hits.push({id,d})
    }
    return hits.sort((a,b)=>a.d-b.d)
  }
}

function inspect(m,q,ref,level){
  const {id,x,z,s,r}=m,b=new District(world,x-72,z-72,144,level,1)
  const outline=corners(r[1],s),lines=edges(outline),e=lines[q.edge]
  const low=r[2]*.1
  assert(!civic(b,m,outline,lines,low),'Replaced an existing civic site '+id)
  const tenants=customers(b,m)
  withSeed(hash(x,z,id),()=>commercial(b,m,outline,lines,low,null,appearanceFor(id)?.roof??roofColour(r[5])))
  const result=b.finish()
  const ray=localRay(result.parts,e,b.ox,b.oz)
  const sight=localRay(result.parts,e,b.ox,b.oz,ref.camera.pose,q.inset??0)
  const labels=new Set(result.labels.map(q=>q[0].toLowerCase()))
  if(level===0)for(const tenant of tenants){
    assert(labels.has(tenant.name.toLowerCase()),'Missing tenant '+tenant.name)
    commercialSigns++
  }
  let glass=0
  const openings=[...ref.rows.flatMap(r=>r.visible),...ref.arches]
  for(const f of openings){
    const opaque=f.infill&&f.infill!=='glazing'
    const point=f.sill+(f.head-f.sill)*.424
    let ok=false
    for(const share of [.117,.228,-.142]){
      const hits=ray(f.u+share*f.width,point)
      if(!hits.length)continue
      const hit=hits.find(a=>a.id===(opaque?'paint':'urbanGlass'))
      if(hit&&Math.abs(hit.d-(q.inset??0))<1.32&&Math.abs(hits[0].d-hit.d)<.076){
        ok=true;break
      }
    }
    if(ok)glass++
    else console.log('Blocked opening',id,level,f.u,point,ray(f.u+f.width*.117,point).slice(0,5))
    const first=opaque?'paint':'urbanGlass'
    const observed=Array.from({length:25},(_,i)=>sight(f.u+(i-12)*f.width/25,point)[0])
    const count=observed.filter(hit=>hit?.id===first&&Math.abs(hit.d-(q.inset??0))<1.32).length
    if(count>0)oblique++
    else{
      regressions++
      console.log('Source ray miss',id,level,f.u,point,observed[12])
    }
  }
  regressions+=openings.length-glass
  visible+=glass
  for(const [role,u,width,y,h] of q.portals??[]){
    if(role==='doubleDoor')continue
    const expected=role==='shutter'?'paint':'urbanGlass'
    const interval=y+.473*(h-y)
    const rays=[-.341,.231,-.182,.361].map(share=>ray(u+share*width,interval))
    const seen=rays.some(list=>list.some(hit=>hit.id===expected&&
      Math.abs(hit.d-(q.inset??0))<.732&&Math.abs(hit.d-list[0].d)<.093))
    assert(seen,`Blocked street-level ${role} at ${[id,u,level]}`)
    portals++
  }
  for(const [l,r,lo,hi] of q.clerestories??[]){
    const hits=ray(l+.432*(r-l),lo+.43*(hi-lo))
    assert(hits.some(hit=>hit.id==='urbanGlass'&&Math.abs(hit.d)<.007),'Missing canopy glazing')
  }
  if(level===0&&q.inset){
    const walk=retailWalk(m,world)
    assert(walk.lines&&walk.path)
    const street=walk.lines[q.edge]
    const setback=(e.x-street.x)*e.nx+(e.z-street.z)*e.nz
    assert(Math.abs(setback-q.inset)<.01,'Incorrect setback')
    for(let j=.83;j<street.w-.83;j+=.219){
      const xx=street.x+street.nz*j,zz=street.z-street.nx*j
      const a=xx+street.nx*.53,c=zz+street.nz*.53
      if(!within(r[1],a-s.x,c-s.z,.1))continue
      assert(insideArcade(m,a,c,.22,world),'Corner obstruction '+[id,a,c])
      assert(!insideArcade(m,xx-street.nx*.05,zz-street.nz*.05,.22,world),'Missing wall '+[id,a,c])
      const along=(a-e.x)*e.nz-(c-e.z)*e.nx,h=b.ground(a,c)
      for(const dz of [.37,1.18,1.78]){
        const hits=ray(along,h+dz).filter(o=>o.d<setback-.48&&o.d>-.001)
        if(hits.length)console.log('Passage',id,j,dz,hits[0])
        regressions+=hits.length?1:0
        probes++
      }
    }
  }
  const triangles=result.parts.reduce((n,p)=>n+p.i.length/3,0)
  assert(triangles<32000,'Triangle budget '+id)
  sections.push([id,level,glass,triangles])
}

for(const ref of survey){
  const id=ref.fid,s=get(ref.sheet),r=s.b.find(row=>row[0]===id)
  assert(r)
  const q=registeredFront(r)
  if(!q)continue
  assert.equal(q.stamp,ref.stamp)
  assert.equal(q.photo,ref.photo)
  assert(!publicShell(r))
  const stale=structuredClone(r)
  stale[1][0]++
  assert(!registeredFront(stale))
  const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
  area(m.x,m.z,207)
  for(const level of [0,1,2])inspect(m,q,ref,level)
  registered.push(id)
}
console.log({sections,visible,oblique,portals,probes,commercialSigns,regressions})
assert.equal(registered.length,4)
assert.equal(regressions,0)

// The laser roof shell must preserve the same commercial tenancies the
// street planner places, including those on other faces. These four
// sector sheets contain every ordinary surveyed retail shell in v105.
// Check the actual tenant names, including the occupied bays in named
// blocks. The old aggregate also counted three whole-block titles as
// arbitrary shop signs. They still belong to the building profiles.
const expected=new Map([
  [3977227,['Objectspace']],
  [3922228,['YMCA Hostel','YMCA']],
  [3972620,['Yoga Academy']],
  [3972624,['Auckland Central Police Base']],
  [3972698,['Belgar','Kiwi Gift','Chemist Warehouse']],
  [3972714,['Hype',"Zhou's Alley Restaurant",'Tattoo & piercing','The Barberhood',
    'Go Ramen','My Bar','Aroma Massage','Lovisa','Merchant']],
  [3972866,['Princes Chambers']],
  [3973298,['City Best 3','Unity Books','Little Unity']],
  [3973416,['Cathedral House','Cafe Greco']],
  [3973418,['Auckland District Court']]
])
const blockTitles=new Map([
  [3972698,'Sargood, Son and Ewen Building'],
  [3973132,"Scarrott's Building"],
  [3973298,"Gifford's Building"]
])
let merchants=0,protectedSites=0,assignments=0
for(const key of ['-1_0','0_-1','0_0','1_-1']){
  const s=get(key)
  for(const r of s.b){
    if(![4,5,6].includes(r[6]))continue
    const id=r[0],m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
    if(!surveyRoof(m))continue
    const p=apartmentProfile(m,profile(m))
    if(p.suite||p.special||p.hall)continue
    area(m.x,m.z,235)
    const b=new District(world,m.x-60,m.z-60,120,0,1)
    const outline=corners(r[1],s),lines=edges(outline),low=r[2]*.1
    if(publicShell(r)||civic(b,m,outline,lines,low)){
      assert(!registeredFront(r),'Dedicated civic model was replaced')
      protectedSites++
      continue
    }
    const walk=retailWalk(m,world)
    if(walk.cover)continue
    const planned=arcades(b,m,walk.lines||lines,p)
    withSeed(hash(m.x,m.z,id),()=>commercial(b,m,outline,lines,low,null,roofColour(r[5])))
    const drawn=new Set(b.finish().labels.map(l=>l[0].toLowerCase()))
    const names=new Set()
    for(const f of planned.values())for(const {label} of f.units){
      if(!label?.name)continue
      assert(drawn.has(label.name.toLowerCase()),'Missing street sign '+[id,label.name])
      names.add(label.name)
      assignments++
    }
    for(const name of expected.get(id)||[])assert(names.has(name),'Lost tenancy '+[id,name])
    expected.delete(id)
    if(blockTitles.has(id)){
      const title=blockTitles.get(id)
      assert.equal(p.title,title)
      assert(!names.has(title),'Whole-block title assigned to shop '+id)
      blockTitles.delete(id)
    }
    merchants++
  }
}
console.log({merchants,assignments,protectedSites})
assert.equal(expected.size,0)
assert.equal(blockTitles.size,0)
assert(merchants>=12&&assignments>=24&&protectedSites>=1)
