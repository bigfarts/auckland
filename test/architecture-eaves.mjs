// node test/architecture-eaves.mjs [--all] [--mesh]
// Verify the registered far model against a fresh pack for each building.
// --mesh also emits walking geometry at two distances on every tested site.
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {parkingBay} from '../src/auckland/architecture-open-bays.js'
import {boatSurvey} from '../src/auckland/coastal-boatshed-plan.js'
import {previous} from '../scripts/auckland/roof-spans.mjs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,hash} from '../src/auckland/world.js'
import {withSeed} from '../src/mesh.js'
import {corners,edges,housePeak,houseWall,openingHeight} from '../src/auckland/roofs.js'
import {frontage,dwelling} from '../src/auckland/architecture-front.js'
import {residence} from '../src/auckland/architecture-residence.js'
import {commercial} from '../src/auckland/architecture-commercial.js'
import {shoppingBlock} from '../src/auckland/architecture-mall.js'
import {stepPlan} from '../src/auckland/architecture-steps.js'
import {eavePages} from '../src/auckland/architecture-eaves-data.js'
import {adjustPackedEaves,surveyedEaves,fitPackedEaves} from '../src/auckland/architecture-eaves.js'
import {packRoofs} from '../scripts/auckland/packed-roofs.mjs'
import {outlook} from '../src/auckland/outlook-build.js'

const {get,area,world}=district()
const all=process.argv.includes('--all'),mesh=process.argv.includes('--mesh')
const pages=Object.keys(eavePages).sort((a,b)=>eavePages[b].length-eavePages[a].length)
const keys=all?pages:pages.filter((key,i)=>i<7||i%Math.max(1,Math.floor(pages.length/14))===0)
const stats={pages:keys.length,superseded:0,buildings:0,vertices:0,doors:0,bays:0,service:0,triangles:0,
  byUse:{},byForm:{},maxError:0,ms:0}
const near=(a,b,epsilon=.001)=>Math.abs(a-b)<epsilon
const short=(p,n,axis,k)=>(p[n*axis+k]|p[n*(axis+1)+k]<<8)<<16>>16

function entrances(m,lines,fitted){
  const f=frontage({region:world},m,lines)
  const cover=openingHeight({...m,r:fitted},lines)
  for(const unit of f.units||[f]){
    const {door,garage,service}=unit
    if(door){
      const tread=unit.steps?.y??stepPlan(world,m,f)?.y??door.y
      const y=Math.max(tread,door.y??tread)
      for(const t of [-.5,0,.5]){
        const h=cover(door.x+t*door.w*door.nz,door.z-t*door.w*door.nx)
        assert(h-y>=2.38,'entrance '+m.id)
      }
      stats.doors++
    }
    if(garage){
      for(const t of [-.5,0,.5]){
        const h=cover(garage.x+t*garage.w*garage.nz,garage.z-t*garage.w*garage.nx)
        assert(h-garage.y>=2.08,'garage '+m.id)
      }
      stats.bays++
    }
    if(service){
      for(const t of [-.5,0,.5]){
        const h=cover(service.x+t*service.w*service.nz,service.z-t*service.w*service.nx)
        assert(h-service.y>=1.98,'service '+m.id)
      }
      stats.service++
    }
  }
}

function detailed(m,home,low,high){
  for(const level of [0,2]){
    const b=new District(world,Math.floor(m.x/60)*60,Math.floor(m.z/60)*60,60,level,1)
    const outline=corners(m.r[1],m.s),lines=edges(outline)
    const build=home?residence:commercial
    withSeed(hash(m.x,m.z,m.id),()=>build(b,m,outline,lines,m.r[2]*.1,null,m.r[5]))
    let lo=Infinity,hi=-Infinity
    for(const part of b.finish().parts){
      for(const array of [part.p,part.n,part.u,part.c])assert(array.every(Number.isFinite))
      assert(part.i.every(k=>k<part.p.length/3))
      stats.triangles+=part.i.length/3
      if(part.id!=='archIron'&&part.id!=='panTiles')continue
      for(let k=1;k<part.p.length;k+=3){
        lo=Math.min(lo,part.p[k])
        hi=Math.max(hi,part.p[k])
      }
    }
    assert(near(high,hi,.034)&&lo<=low+.034,'roof of '+[m.id,level,lo,hi,low,high])
  }
}

for(const key of keys){
  const [i,j]=key.split('_').map(Number)
  const sheet=get(key)
  const url=new URL('../Auckland-data/outlook/'+key+'.js',import.meta.url)
  const raw=gunzipSync(Buffer.from(readFileSync(url,'utf8').split('"')[3],'base64'))
  const offset=16+raw.readUInt32LE(8)*14,n=raw.readUInt32LE(offset)
  const p=raw.subarray(offset+8)
  const position=new Int16Array(3*n),uv=new Int16Array(2*n)
  for(let k=0;k<n;k++){
    for(let t=0;t<3;t++)position[k*3+t]=short(p,n,2*t,k)
    uv[2*k+1]=short(p,n,14,k)
  }
  const registered=new Map()
  const begin=performance.now()
  const applied=adjustPackedEaves(i,j,p,n,position,uv,null,q=>registered.set(q.id,q))
  stats.ms+=performance.now()-begin
  assert.equal(applied,registered.size)
  assert.equal(adjustPackedEaves(i,j,p,n,position,uv),0,'double fit')
  const city=outlook(raw).city,used=new Uint8Array(city.position.length/3)
  for(const k of city.index)used[k]=1
  const independent=r=>{
    const bay=parkingBay({s:sheet,r})
    return (bay&&!bay.core)||!!boatSurvey(r)
  }
  for(const r of sheet.b){
    // A fully open carport or surveyed pile shed is emitted before
    // drawResidence would reach the ordinary house-height adjustment.
    if(independent(r))continue
    const fitted=surveyedEaves(sheet,r)
    if(fitted===r)continue
    const id=r[0],q=registered.get(id)
    assert(q,'absent far span '+id)
    registered.delete(id)
    const m={id,r,s:sheet,...pathBounds(r[1],.1,sheet.x,sheet.z)}
    const home=r[6]===9||dwelling(r)
    const ring=corners(r[1],sheet),lines=edges(ring)
    assert.equal(surveyedEaves(sheet,fitted),fitted,'double fit '+id)
    for(const index of [1,2,3,4,6,7,8,10,11,12,13,14]){
      const changed=r.slice()
      if(index===1){
        changed[1]=changed[1].slice()
        changed[1][0]++
      }else if(index<10)changed[index]++
      else changed[index]=[1]
      assert.equal(surveyedEaves(sheet,changed),changed,'stale estimate '+id)
    }
    const edited=r.slice()
    edited[3]+=q.wall
    edited[4]+=q.peak
    assert.deepEqual(fitted,edited)
    if(home){
      assert(near(houseWall(fitted,ring,lines),fitted[3]*.1))
      assert(near(housePeak(fitted,ring,lines),fitted[4]*.1))
    }
    const expected=fitted.slice(0,15)
    if(home)expected[9]=[0x979895,0,r[6]===9?10:12]
    const fresh=packRoofs(i,j,[expected])
    const count=fresh.readUInt32LE(0),block=fresh.subarray(8)
    assert.equal(q.end-q.first,count)
    let high=-Infinity,low=Infinity,moved=0
    for(let v=0;v<count;v++){
      const k=q.first+v,at=3*k
      assert(used[k],'uncited vertex of '+id)
      const x=short(block,count,0,v),y=short(block,count,2,v),z=short(block,count,4,v)
      assert.equal(position[at],x)
      assert.equal(position[at+2],z)
      const error=Math.abs(position[at+1]-y)/32
      stats.maxError=Math.max(stats.maxError,error)
      assert(error<=1/32,'excessive drift '+id)
      assert.equal(position[at+1],city.position[at+1],'replaced vertex '+id)
      const material=p[11*n+k]
      if(material===19){
        low=Math.min(low,y/32)
        high=Math.max(high,y/32)
      }
      if(position[at+1]!==short(p,n,2,k))moved++
      if((material>>5)===4){
        assert.equal(position[at+1],short(p,n,2,k),'changed foundation')
        assert.equal(uv[2*k+7],short(block,count,14,v+3),'changed floor count')
        assert(Math.abs(uv[2*k+1]-short(block,count,14,v))<=3,'facade level '+id)
      }
    }
    assert(moved>0)
    assert(near(low,(r[2]+fitted[3])*.1,.017),'eave '+id)
    assert(high<=(r[2]+fitted[4])*.1+.017,'summit '+id)
    // The position signature must also fail independently of the
    // double-application guard, on intact source vertices.
    if(stats.buildings===0){
      const check=position.slice(),map=uv.slice()
      for(let k=q.first;k<q.end;k++)check[3*k+1]=short(p,n,2,k)
      assert(!fitPackedEaves({...q,hash:(q.hash+1)>>>0},p,n,check,map),'stale digest')
      assert.equal(adjustPackedEaves(i,j,p,n,check,map,[{first:q.first,end:q.first+1}]),0)
      assert(fitPackedEaves(q,p,n,check,map),'valid source span')
      assert.deepEqual(check,position)
    }
    area(m.x,m.z,118+Math.max(m.c-m.a,m.d-m.b)*.5)
    if(home)entrances(m,lines,fitted)
    if(mesh||stats.buildings%41===0)detailed(m,home,low,high)
    stats.buildings++
    stats.vertices+=count
    stats.byUse[r[6]]=(stats.byUse[r[6]]||0)+1
    stats.byForm[r[8]]=(stats.byForm[r[8]]||0)+1
  }
  // The raw eave table predates individual plane and shell surveys.
  // A newer roof must own the whole old range in the skyline and the
  // same building in the walking sheet. No index may use the old span.
  if(registered.size){
    const replaced=previous(i,j,p,n,raw.readUInt32LE(offset+4))
    for(const [id,q] of registered){
      const claims=replaced.filter(a=>a.first<q.end&&a.end>q.first)
      assert.equal(claims.length,1,'expected one replacement for '+id)
      const [a]=claims
      assert.deepEqual([a.first,a.end,a.r?.[0]],[q.first,q.end,id],'wrong far replacement '+id)
      const row=sheet.b.find(r=>r[0]===id)
      assert(row&&(surveyedEaves(sheet,row)===row||independent(row)),'wrong near replacement '+id)
      assert.deepEqual(a.r.slice(1,5),row.slice(1,5),'unmatched envelope '+id)
      assert.equal(used.subarray(q.first,q.end).some(Boolean),false,'stale skyline '+id)
      stats.superseded++
    }
  }
}
// A large two-storey shop streams its glass and canopy with the footpath.
// All three separate elevations must meet the adjusted first floor.
{
  const s=get('8_12'),id=4140417,r=s.b.find(row=>row[0]===id)
  const m={id,r,s,...pathBounds(r[1],.1,s.x,s.z)}
  area(m.x,m.z,216)
  const b=new District(world,Math.floor(m.x/60)*60,Math.floor(m.z/60)*60,60,0,1)
  const wall=surveyedEaves(s,r)[3]*.1
  assert(near(wall,6.6)&&r[3]===61)
  const {fronts}=shoppingBlock(b,m)
  assert.equal(fronts.size,3)
  for(const a of fronts.values())assert(a.distributed&&near(a.cap,wall/2))
}
assert(stats.buildings>0&&stats.vertices>0)
console.log(stats)
