// node test/small-homes.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {height,raw,skyline} from './terrace-rays.mjs'
import {District} from '../src/auckland/batch.js'
import {nearSegment,pathBounds,within} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {compactTerraces,previousTerrace} from '../src/auckland/architecture-compact-terraces.js'
import {countedHome,countedPlan} from '../src/auckland/architecture-counted-floors.js'
import {smallHomePages} from '../src/auckland/architecture-small-homes.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {homes} from '../src/auckland/homes.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {hasEntry} from '../src/auckland/architecture-entrances.js'
import {serviceRole} from '../src/auckland/architecture-service-plan.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {boundaryRuns} from '../src/auckland/streetscape-fronts.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'

// terrace-rays casts from 80 m. Use the local building datum.
function relative(parts,y){
  return parts.map(({p,i})=>({i,p:Float64Array.from(p,(v,k)=>k%3===1?v-y:v)}))
}
const {area,get,world}=district()
const totals={homes:0,upper:0,shutters:0,drives:0,sides:0,walks:0,rays:0}
const checked=new Set()
for(const [key,page] of Object.entries(smallHomePages)){
  const s=get(key),coarse=unpackSheet(raw('sheets',key))
  const buf=raw('outlook',key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),p=buf.subarray(k+8)
  const registers=()=>registeredBuildings(s.i,s.j,p,n,size)
  const rows=registers(),city=outlook(buf).city,used=new Set(city.index)
  assert.deepEqual([n,size],page.size)
  for(const site of page.sites){
    const {source,span:[first,count,,tint]}=site
    const id=source[0],r=s.b.find(q=>q[0]===id)
    assert(!checked.has(id))
    checked.add(id)
    assert.equal(source[6],9)
    assert.equal(source[7],1)
    assert(!serviceRole(id))
    assert.deepEqual(r,countedPlan(site))
    assert.deepEqual(coarse.b.find(q=>q[0]===id),r)
    assert.deepEqual(r.slice(0,3),source.slice(0,3))
    assert.deepEqual(previousTerrace(key,r),source)
    assert.equal(countedHome(structuredClone(r)),site)
    assert(!countedHome(source))
    assert(!countedHome([...r,1]))
    for(const edit of [a=>a[1][0]++,a=>a[3]++,a=>a[6]++,a=>a[7]++,a=>a[9]='other',a=>a[12]=[1]]){
      const prior=structuredClone(source)
      edit(prior)
      const list=[prior]
      compactTerraces(s.i,s.j,list)
      assert.equal(list[0],prior)
    }
    const span=rows.filter(q=>first<q.end&&first+count>q.first)
    assert.equal(span.length,1)
    assert.equal(span[0].first,first)
    assert.equal(span[0].end,first+count)
    assert.deepEqual(span[0].r,countedPlan(site,tint))
    for(let j=first;j<first+count;j++)assert(!used.has(j))
    p[first]^=1
    try{assert(!registers()?.some(q=>q.r?.[0]===id))}
    finally{p[first]^=1}

    const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}
    const {x,z}=m
    area(x,z,206)
    const trial=()=>new District(world,x-18,z-18,36,0,1)
    const past=trial(),old={...m,r:source}
    const previous=frontage(past,old),access=frontagePlan(past,old)
    assert(!hasEntry(old)&&!previous.door&&!previous.approach&&!access?.observed)
    if(previous.garage)totals.shutters++
    if(access?.drive)totals.drives++
    const b=trial(),f=frontage(b,m),d=f.door
    const plan=frontagePlan(b,m),foot=plan?.foot
    const address=s.d.filter(([u,v])=>within(r[1],u,v,.1))
    assert.equal(address.length,1)
    assert(d&&!f.garage,id)
    if(plan?.drive){
      assert(plan.drive.side)
      totals.sides++
    }
    assert.equal(f.number,address[0][2])
    assert.equal(f.street,address[0][3])
    if(access?.drive)assert(foot)
    const fence=boundaryRuns(b,4)
    function clear(ax,az,bx,bz){
      assert(!trunkInPath(ax,az,bx,bz,.36,world),'stem '+id)
      const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.075))
      for(let j=0;j<=n;j++){
        const u=ax+(bx-ax)*j/n,v=az+(bz-az)*j/n
        assert(!world.blocked(u,v,.37,q=>q.id!==id),'neighbour '+id)
        assert(fence.every(q=>nearSegment(u,v,q.ax,q.az,q.bx,q.bz)>.36**2),'wall '+id)
      }
    }
    clear(d.x,d.z,d.x+1.46*d.nx,d.z+1.46*d.nz)
    if(foot){
      clear(foot.ax,foot.az,foot.bx,foot.bz)
      totals.walks++
    }
    const datum=r[2]*.1
    const owner=[Math.floor(x/60),Math.floor(z/60)]
    const direct=blocks([[s.i,s.j,[countedPlan(site,tint)]]])
    const far=[city,direct].map(q=>relative(skyline(q,s,owner),datum))
    const walk=[0,1,2].map(level=>{
      const b=new District(world,x-.01,z-.01,.02,level,1)
      homes(b)
      const {parts}=b.finish()
      assert(parts.length&&parts.every(m=>m.p.every(Number.isFinite)))
      if(!level){
        const y=parts.find(m=>m.id==='housePane').p.filter((_,j)=>j%3===1)
        assert(Math.min(...y)<datum+2.3&&Math.max(...y)>datum+(r[7]-1)*2.5+1.35)
      }
      const roof=parts.filter(q=>['archIron','panTiles','roof'].includes(q.id))
      return {b,mesh:relative(roof,datum)}
    })
    const lines=edges(corners(r[1],s)),sample=openingHeight(m,lines)
    // Sample each occupied grid cell away from eaves and downpipes.
    const begin=(v)=>Math.floor(v)+.5
    let countRays=0
    for(let a=begin(m.a);a<m.c;a++)for(let c=begin(m.b);c<m.d;c++){
      if(!within(r[1],a-s.x,c-s.z,.1))continue
      if(lines.some(e=>nearSegment(a,c,e.x,e.z,e.u,e.v)<.42**2))continue
      const top=sample(a,c)
      for(const {mesh,b} of walk)assert(Math.abs(height(mesh,a-b.ox,c-b.oz)-top)<.025,'walk '+id)
      for(const mesh of far)assert(Math.abs(height(mesh,a,c)-top)<.045,'far '+id)
      countRays++
    }
    assert(countRays>=14,id)
    totals.rays+=countRays*5
    totals.upper+=r[7]-1
    totals.homes++
  }
}
assert.equal(totals.homes,16)
assert.equal(totals.upper,19)
assert.equal(totals.shutters,15)
assert.equal(totals.drives,8)
assert.equal(totals.walks,10)
assert.equal(totals.sides,2)
console.log(totals)
