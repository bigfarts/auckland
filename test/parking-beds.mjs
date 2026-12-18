// node test/parking-beds.mjs [--all | i_j ...]
// Verify painting, grading, root positions and route clearance together.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {PlantingSite,resolvedTrees} from '../src/auckland/vegetation-sites.js'
import {parkingBeds,parkingDistance,treeBed} from '../src/auckland/vegetation-parking-beds.js'
import {parkingGarden,parkingBorders,parkingContact} from '../src/auckland/vegetation-parking-kerbs.js'
import {stripSide} from '../src/auckland/vegetation-parking-strips.js'
import survey,{sites} from '../src/auckland/parking-data.js'

const args=process.argv.slice(2)
const sample=['9_12','9_13','-3_-12','3_-3','1_-4','6_4']
const all=args.includes('--all')
const pages=all?[...new Set([...Object.keys(survey),...Object.keys(sites)])]:args.length?args:sample
const {world,sheet}=district()
const totals={islands:0,strips:0,meters:0,probes:0,details:0,faces:[0,0]}
const errors=new Map()
function fail(label,p){
  if(!errors.has(label))errors.set(label,[])
  errors.get(label).push(p)
}
const point=(x,z)=>[+x.toFixed(2),+z.toFixed(2)]
function owner(p,level=0){
  return new District(world,60*Math.floor(p.x/60),60*Math.floor(p.z/60),60,level,1)
}

// The alpha stamp keeps land cuts and darker tree contacts intact.
// A second stamp at identical coordinates must not accumulate shadow.
function shade(p,t){
  const b=new District(world,p.x-5,p.z-5,10,1,1)
  const site=new PlantingSite(b)
  const n=320,m=new Uint8Array(n*n*4).fill(255)
  for(let i=3;i<m.length;i+=112)m[i]=(i%97)+25
  const cuts=m.slice()
  parkingContact(site,t,m,n,0)
  let count=0
  for(let i=0;i<m.length;i++)if(cuts[i]!==m[i]){
    assert.equal(i%4,3)
    assert.ok(m[i]>=134&&m[i]<cuts[i])
    count++
  }
  assert.ok(count>160,count)
  const again=m.slice()
  parkingContact(new PlantingSite(b),t,m,n,0)
  assert.deepEqual(m,again)
}

function mesh(b,site,level){
  for(const [k,m] of b.batches){
    totals.faces[level]+=m.i.length/3
    assert.ok(m.p.every(Number.isFinite)&&m.n.every(Number.isFinite))
    for(let i=0;i<m.n.length;i+=3)assert.ok(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])>.984)
    if(k!=='plantBed'&&k!=='lawn')continue
    for(let i=0;i<m.i.length;i+=3){
      const value=j=>(m.p[m.i[i]*3+j]+m.p[m.i[i+1]*3+j]+m.p[m.i[i+2]*3+j])/3
      const x=value(0)+b.ox,z=value(2)+b.oz
      const height=value(1)-site.elevation(x,z)-.132
      if(height<.001||height>.183)fail('Fill outside kerb height '+level,point(x,z))
    }
  }
  totals.details+=b.crowns.length
}

function boundary(p,site,others){
  const a=.5*p.length,d=.5*p.width,r=p.corner
  const side=(u,n)=>p.strip?stripSide(p,u,n):n?d:-d
  function check(u,v){
    const x=p.x+p.tx*u-p.tz*v,z=p.z+p.tz*u+p.tx*v
    if(!site.clear(x,z,.019,.031))fail('Route or wall',point(x,z))
    for(const q of others)if(q!==p&&parkingDistance(q,x,z)<-.012)fail('Overlap',[point(x,z),q.key,p.key])
    totals.probes++
  }
  for(let i=0,n=Math.ceil((p.length-r*2)/.267);i<=n;i++){
    const u=(a-r)*(i*2/n-1)
    const l=side(u,0),h=side(u,1)
    check(u,l);check(u,h)
    if(p.strip)check(u,(l+h)*.5)
  }
  for(const end of [-1,1]){
    const l=side(end*a,0)+r,h=side(end*a,1)-r
    for(let i=0,n=Math.ceil((h-l)/.263);i<=n;i++)check(end*a,l+(h-l)*i/n)
    for(let i=1;i<4;i++){
      const u=end*(a-r+r*Math.cos(i*Math.PI/8)),v=r*(1-Math.sin(i*Math.PI/8))
      check(u,side(u,0)+v)
      check(u,side(u,1)-v)
    }
  }
}

let shaded=0
for(const [index,key] of pages.entries()){
  const block=sheet(key)
  const sources=new Map(),outlines=[...parkingBeds(block,4)]
  const checked=new Set()
  const track=outlines.filter(p=>block.covers(p.x,p.z))
  const sites=new Map()
  function resolve(b){
    const id=b.cx+','+b.cz
    if(!sites.has(id)){
      const site=new PlantingSite(b)
      sites.set(id,site)
      for(const t of resolvedTrees(site)){
        const p=treeBed(site,t)
        if(p&&!p.strip)sources.set(p.key,{b,site,t})
      }
    }
    return sites.get(id)
  }
  for(const p of track){
    const b=owner(p),site=resolve(b)
    const near=outlines.filter(q=>q!==p&&Math.hypot(q.x-p.x,q.z-p.z)<.754*(q.length+p.length))
    boundary(p,site,near)
    if(p.strip){
      totals.strips++
      totals.meters+=p.length
      if(!(shaded&1))shade(p,{h:0})
      shaded|=1
      if(!checked.has(site)){
        parkingBorders(site)
        checked.add(site)
      }
    }else{
      totals.islands++
      if(parkingDistance(p,p.stemX,p.stemZ)>-p.radius-.162)fail('Tight trunk',point(p.x,p.z))
      if(!sources.has(p.key)){
        for(const u of [-5,5])for(const v of [-5,5])resolve(owner({x:p.stemX+u,z:p.stemZ+v}))
      }
      const record=sources.get(p.key)
      if(!record){
        fail('Missing live owner',point(p.x,p.z))
        continue
      }
      assert.ok(parkingGarden(record.site,record.t))
      if(!(shaded&2))shade(p,record.t)
      shaded|=2
    }
  }
  for(const site of sites.values()){
    if(!site.block.batches.size)continue
    mesh(site.block,site,0)
    const b=owner({x:site.block.cx,z:site.block.cz},1)
    const tier=new PlantingSite(b)
    if(checked.has(site))parkingBorders(tier)
    for(const rec of sources.values())if(rec.site===site)parkingGarden(tier,rec.t)
    mesh(b,tier,1)
  }
  if(all&&index%50===49)console.log(index+1,pages.length,totals.islands,errors.size)
}
for(const [label,values] of errors)console.error(label,values.length,JSON.stringify(values.slice(0,24)))
if(!args.length||all){
  assert.ok(totals.strips>=11&&totals.meters>394&&totals.islands>60)
  assert.equal(shaded,3)
}
console.log(pages.length+' sheets',totals)
assert.equal(errors.size,0)
