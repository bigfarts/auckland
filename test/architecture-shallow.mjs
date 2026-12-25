// node test/architecture-shallow.mjs [--all] [--catalog path.json]
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {withSeed} from '../src/mesh.js'
import {hash,pathBounds} from '../src/auckland/world.js'
import {appearanceFor} from '../src/auckland/architecture-appearance.js'
import {nativeRoofs} from '../src/auckland/architecture-native.js'
import {finishes,pitchCover} from '../src/auckland/architecture-residence.js'
import {recoverRoof} from '../src/auckland/architecture-recovery.js'
import {attachedCandidate,isAttached} from '../src/auckland/architecture-attached.js'
import {setbackRecord} from '../src/auckland/architecture-setback-plan.js'
import {tierRecord} from '../src/auckland/architecture-tier-plan.js'
import {measuredRow} from '../src/auckland/architecture-row-pitch.js'
import {bandSurvey} from '../src/auckland/architecture-band-plan.js'
import {housePeriod,dwelling} from '../src/auckland/architecture-front.js'
import {corners} from '../src/auckland/roofs.js'
import {homes,roofColour} from '../src/auckland/homes.js'

const live=district()
const checked=new Set()
const controls=new Map([
  ['-11_2',[3703447,3750633]],
  ['-10_2',[-154260169510]],
  ['-7_-8',[3870713]],
  ['-5_3',[3757751]],
  ['9_32',[1196529]],
  ['-4_-24',[-1106729306]],
  ['-4_-10',[-1391265214]],
  ['-2_-8',[3878702]]
])
const stats={changed:0,nearFlat:0,protected:0,mixed:0,stacks:0,pages:0,meshes:0}
const all=process.argv.includes('--all')
const out=process.argv.indexOf('--catalog'),catalog=[]
const tiles='panTiles'
function verify(m,skin,rgb){
  const {x,z,id}=m
  live.area(x,z,161)
  for(const level of [0,1,2]){
    const b=new District(live.world,x-.05,z-.05,.1,level,1)
    const emit=b.face
    let area=0
    b.face=function(material,colour,a,d,c,e,uv,...rest){
      if((material===tiles||material==='archIron')&&colour===rgb&&uv){
        assert.equal(material,skin===tiles?tiles:'archIron','mixed covering '+[id,level])
        area+=Math.abs((d[0]-a[0])*(c[2]-a[2])-(d[2]-a[2])*(c[0]-a[0]))*.5
        if(level===2&&!nativeRoofs[id]){
          const scale=material===tiles?1:.615
          const run=Math.hypot(a[0]-d[0],a[1]-d[1],a[2]-d[2])
          assert(Math.abs(run-Math.hypot(uv[0]-uv[2],uv[1]-uv[3])*scale)<1e-6,'pitch scale '+id)
        }
      }
      return emit.call(this,material,colour,a,d,c,e,uv,...rest)
    }
    homes(b)
    assert(area>8,'missing roof '+[id,level])
    const {parts}=b.finish()
    for(const {p,u,n} of parts){
      assert(p.every(Number.isFinite)&&u.every(Number.isFinite)&&n.every(Number.isFinite))
    }
    stats.meshes++
  }
  checked.add(id)
}

for(const key of all?live.keys:controls.keys()){
  const s=live.get(key)
  let count=0
  for(const r of s.b){
    if(!dwelling(r))continue
    const closed=recoverRoof(r),q=closed[12]
    if(!q?.length)continue
    const id=r[0],check=controls.get(key)?.includes(id)
    const slopes=q.filter((_,i)=>i%5===1).map(Math.abs)
    if(!check&&Math.min(...slopes)>=17)continue
    const m={s,r,id,...pathBounds(r[1],.1,s.x,s.z)}
    const finish=withSeed(hash(m.x,m.z,id),()=>finishes(m,housePeriod(null,m),roofColour(r[5])))
    if(finish.skin!==tiles&&!check)continue
    const hasSource=appearanceFor(id,0)?.cover||nativeRoofs[id]
    const skin=pitchCover(closed,finish.skin)
    const low=Math.max(...slopes)<17
    if(hasSource||!low){
      assert.equal(skin,finish.skin,'overwritten finish '+id)
      if(hasSource)stats.protected++
      else stats.mixed++
    }else if(r[8]&&!r[11]?.length&&closed[4]-closed[3]>=2){
      assert.equal(skin,'roof','low plane '+id)
    }
    if(skin!==finish.skin){
      const ring=corners(r[1],s)
      if(bandSurvey(r)||tierRecord(m,ring)||setbackRecord(m,ring)||measuredRow(m))continue
      if(attachedCandidate(r)){
        live.area(m.x,m.z,114)
        if(isAttached(live.world,m))continue
      }
      if(r[13]?.length)stats.stacks++
      if(Math.max(...slopes)<10)stats.nearFlat++
      if(out>=0)catalog.push([key,id,r[1]])
      stats.changed++
      count++
    }
    if(check)verify(m,skin,finish.roof)
  }
  if(count)stats.pages++
}
assert.deepEqual(checked,new Set([...controls.values()].flat()))
assert(stats.changed&&stats.mixed&&stats.protected)
if(out>=0)writeFileSync(process.argv[out+1],JSON.stringify(catalog))
console.log(stats)
