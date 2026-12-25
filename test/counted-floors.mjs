// node test/counted-floors.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {pathBounds,within} from '../src/auckland/world.js'
import {unpackSheet} from '../src/auckland/archive.js'
import {outlook,blocks} from '../src/auckland/outlook-build.js'
import {registeredBuildings} from '../src/auckland/architecture-registration.js'
import {compactTerraces,previousTerrace,terraceRanges} from '../src/auckland/architecture-compact-terraces.js'
import {countedPages,countedHome,countedPlan,surveyedDeck} from '../src/auckland/architecture-counted-floors.js'
import {corners,edges,openingHeight} from '../src/auckland/roofs.js'
import {homes} from '../src/auckland/homes.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {floorCount} from '../src/auckland/architecture-mall.js'
import {upperFloors} from '../src/auckland/architecture-towerlines.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'

const read=name=>gunzipSync(Buffer.from(readFileSync(new URL('../Auckland-data/'+name+'.js',import.meta.url),'utf8').split('"')[3],'base64'))
const {world,get,area}=district()
const stats={homes:0,apartments:0,replaced:0,planes:0}
for(const [key,page] of Object.entries(countedPages)){
  const s=get(key),coarse=unpackSheet(read('sheets/'+key))
  const buf=read('outlook/'+key),k=16+14*buf.readUInt32LE(8)
  const n=buf.readUInt32LE(k),size=buf.readUInt32LE(k+4),p=buf.subarray(k+8)
  assert.deepEqual([n,size],page.size)
  const registered=()=>registeredBuildings(s.i,s.j,p,n,size)
  const rows=registered(),used=new Set(outlook(buf).city.index)
  for(const site of page.sites){
    const {source,span:[first,count,,tint]}=site
    const id=source[0],r=s.b.find(row=>row[0]===id)
    assert.deepEqual(r,countedPlan(site))
    assert.deepEqual(previousTerrace(key,r),source)
    assert.deepEqual(coarse.b.find(row=>row[0]===id),r)
    assert.deepEqual(r.slice(0,3),source.slice(0,3))
    assert.deepEqual(r[13],source[13])
    for(const change of [q=>q[1][2]++,q=>q[3]++,q=>q[6]++,q=>q[7]++,q=>q[9]='new',q=>q[13]=[1]]){
      const changed=structuredClone(source)
      change(changed)
      const before=structuredClone(changed)
      const candidate=[changed]
      compactTerraces(s.i,s.j,candidate)
      assert.deepEqual(candidate,[before])
    }
    // The range must be unambiguous, unused by the page and protected
    // against a revision of even one quantised coordinate.
    const replaced=rows.filter(a=>a.first<first+count&&a.end>first)
    assert.equal(replaced.length,1)
    const old=replaced[0]
    assert.deepEqual(old.r,countedPlan(site,tint))
    assert.equal(old.end,first+count)
    for(let v=first;v<old.end;v++)assert(!used.has(v))
    assert(terraceRanges(s.i,s.j).slice(2).some(([k,len])=>k===first&&len===count))
    p[first]^=1
    try{assert(!registered()?.some(q=>q.r?.[0]===id))}
    finally{p[first]^=1}
    const packed=blocks([[s.i,s.j,[old.r]]])
    assert(packed.position.length>0&&packed.position.every(Number.isFinite))
    stats.replaced++

    const m={s,id,r,...pathBounds(r[1],.1,s.x,s.z)}
    area(m.x,m.z,200)
    const b=new District(world,m.x-.01,m.z-.01,.02,0,1)
    homes(b)
    const packet=b.finish()
    assert(packet.parts.length&&packet.parts.every(q=>q.p.every(Number.isFinite)))
    if(r[6]===3){
      const p=profile(m)
      assert(p.residential&&p.form!==7)
      assert.equal(floorCount(p,r[3]*.1,r[7]),site.levels)
      const levels=upperFloors(s,p,r[3]*.1,r[10]??[])
      assert.equal(levels.length,site.tiers?.length??0)
      assert.equal(surveyedDeck(r),!!site.tiers)
      let height=r[3],path=r[1]
      for(const [i,level] of levels.entries()){
        const [rise,plan]=site.tiers[i]
        assert(Math.abs(level.start-height*.1)<1e-6&&level.rows===1)
        for(let j=0;j<plan.length;j+=2)assert(within(path,plan[j],plan[j+1]))
        height=rise
        path=plan
      }
      const peak=Math.max(...packed.position.filter((_,v)=>v%3===1))
      assert(peak>=(r[2]+height)*.1-.02&&peak<(r[2]+height)*.1+1.6)
      stats.apartments++
      continue
    }
    assert.equal(countedHome(structuredClone(r)),site)
    assert(!countedHome(source))
    assert(!countedHome([...r,1]))
    const a=s.d.filter(([x,z])=>within(r[1],x,z,.1))
    assert.equal(a.length,1)
    const f=frontage(b,m),d=f.door
    assert(d&&!f.garage&&f.number===a[0][2]&&f.street===a[0][3])
    assert(!world.blocked(d.x+d.nx*.83,d.z+d.nz*.83,.47))
    if(site.kind===1){
      const plan=frontagePlan(b,m)
      assert(plan.entry&&plan.foot)
    }
    const panes=packet.parts.find(q=>q.id==='housePane')
    const y=panes.p.filter((_,k)=>k%3===1)
    assert(Math.max(...y)>r[2]*.1+4.5&&Math.min(...y)<r[2]*.1+2)
    const lines=edges(corners(r[1],s))
    const before=openingHeight({...m,r:source},lines),after=openingHeight(m,lines)
    for(const e of lines)for(let v=0;v<e.w;v+=.07){
      const x=e.x+v*e.nz,z=e.z-v*e.nx
      assert(Math.abs(before(x,z)-after(x,z))<1e-7)
      stats.planes++
    }
    stats.homes++
  }
}
assert.equal(stats.homes,4)
assert.equal(stats.apartments,3)
console.log(stats)
