// Replay physical yard barriers, kerb cuts, garden planting and the
// actual terrain paint on all routes. No source rasters are required.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {garageToLane,yardTurnout} from '../src/auckland/architecture-turnouts.js'
import {laneLinks} from '../src/auckland/architecture-lane-aprons.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {accessFinish} from '../src/auckland/access-surface.js'
import {survey} from '../src/auckland/streetscape-survey.js'
import {boundaries,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {treesIn} from '../src/auckland/forest.js'
import {kerbOutline} from '../src/auckland/streetscape-curbs.js'
import {roadLayers} from '../src/auckland/paving.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {vehicleAccess} from '../src/auckland/streetscape-verge.js'
import {nearSegment} from '../src/auckland/world.js'
import turns,{garageLinks} from '../src/auckland/architecture-turnout-data.js'
import doors from '../src/auckland/architecture-yard-doors.js'

const cases=[
  [1021261,"-2_35",[]],
  [3680350,"-9_-3",[]],
  [3958916,"0_4",[]],
  [3959250,"0_4",[]],
  [4067559,"5_10",[]],
  [4070446,"4_11",[]],
  [2612658,'-10_-3',[[0,3.1],[-1,4.81]]],
  [3664677,'-9_5',[[0,2.29],[1.13,3.85]]],
  [3709511,'-8_0',[[0,6.91],[1.25,8.88]]],
  [3736913,'-10_0',[[0,2.17],[-1.04,3.19]]],
  [4016276,'-4_2',[]],
  [4134792,'12_4',[[0,4.11],[-1,6],[-16,6.98],[-21.85,7.84],[-26.1,6.61]]]
]
const {world,get}=district()
const stats={yards:0,sections:0,lanes:0,kerbs:0,probes:0,rise:0}
function area(p){
  let rect
  accessFinish({
    save(){},restore(){},
    transform(...args){this.M=args},
    fillRect(l,t,w,h){
      const [a,b,c,d,u,v]=this.M
      rect=(x,z)=>{
        const i=a*(x-u)+b*(z-v),j=c*(x-u)+d*(z-v)
        return i>=l&&i<=l+w&&j>=t&&j<=t+h
      }
    }
  },p,false)
  return rect
}

for(const [id,key,via]of cases){
  const s=get(key)
  world.tiles.clear()
  world.tiles.set(key,s)
  const m=[...world.houses(s.x+600,s.z+600,600)].find(m=>m.id===id)
  const b=new District(world,m.x-40,m.z-40,80,0,1)
  const f=frontage(b,m)
  const {garage:g,approach:pad}=f
  const link=garageLinks.get(id),turn=link??turns.get(id)
  const segments=laneLinks(b,m),last=segments.at(-1)
  assert(segments[0].ax===g.x&&segments[0].az===g.z)
  const stale=turn.slice()
  stale[2]++
  if(link){
    assert(segments.length===1&&segments[0].half>g.w*.5&&!pad)
    assert(!garageToLane(world,m,f,stale))
    assert(!garageToLane(world,m,{...f,garage:{...g,w:g.w+.14}},link))
  }else{
    assert.equal(doors.get(id)[0],turn[0])
    assert.equal(segments.length,turn.length-4)
    assert(segments[0].half===pad.half)
    assert(!yardTurnout(world,id,pad,turn[0]+1))
    assert(!yardTurnout(world,id,pad,turn[0],stale))
  }
  const p=accessPaths(b,1).filter(v=>v.courtHouse===id)
  assert.deepEqual(p,segments)
  const all=survey(b,17)
  const fixtures=frontageFixtures(b,3)
  boundaries(b,all)
  const solids=b.finish().solids.map(([x,z,w,d,a])=>({x,z,w,d,c:Math.cos(a),s:Math.sin(a)}))
  const planted=new District(world,b.ox,b.oz,b.size,0,1)
  treesIn(planted)
  const xy=([u,v])=>[g.x+g.nz*u+g.nx*v,g.z-g.nx*u+g.nz*v]
  const lanes=segments.map(area)
  const knots=[xy([0,.32]),...via.map(xy),[last.bx,last.bz]]
  for(const a of segments){
    assert(a.drive&&a.fullPaving)
    const close=(x,z,r)=>nearSegment(x,z,a.ax,a.az,a.bx,a.bz)<(a.half+r)**2
    assert(!all.points.some(t=>close(t.x,t.z,.098)),id+' pole')
    assert(!fixtures.some(t=>close(t.x,t.z,.16)),id+' fixture')
    for(const t of planted.crowns){
      if(t.h>.35)assert(!close(planted.ox+t.x,planted.oz+t.z,.16),id+' '+t.form)
    }
    // Check the path index from a separate block at the far end too.
    const endpoint=new District(world,a.bx-.1,a.bz-.1,.2,0,1)
    assert(accessPaths(endpoint,1).some(q=>q.courtHouse===id&&q.bx===a.bx&&q.bz===a.bz))
    stats.sections++
  }
  if(!link&&turn[3]===1){
    assert.equal(segments.filter(t=>!t.joined).length,1)
    assert(!last.joined&&sealDistance(world,last.bx,last.bz,1)<-.18)
    const {kerbs}=roadLayers(b,3)
    const drops=kerbs.flatMap(({x,z,rings})=>rings.flatMap((path,j)=>
      kerbOutline(b,x,z,path,!!j,[last],[]).events))
    assert(drops.length===1&&drops[0].w>last.half,id+' dropped kerb')
    stats.kerbs++
  }else{
    assert(segments.every(t=>t.joined))
    assert(world.roadAt(last.bx,last.bz,0,r=>r.id===turn[1]&&vehicleAccess(r)))
    stats.lanes++
  }
  for(let i=1;i<knots.length;i++){
    const [a,b]=knots[i-1],[c,d]=knots[i]
    const length=Math.hypot(c-a,d-b),n=Math.ceil(length/.09)
    for(const u of [-.79,0,.79]){
      let last
      for(let j=0;j<=n;j++){
        const x=a+(c-a)*j/n+(d-b)*u/length,z=b+(d-b)*j/n-(c-a)*u/length
        const y=world.terrain(x,z)
        assert(lanes.some(hit=>hit(x,z)),id+' paint')
        assert(!world.blocked(x,z,.22),id+' walls')
        for(const p of solids){
          const dx=x-p.x,dz=z-p.z
          assert(Math.abs(dx*p.c-dz*p.s)>p.w*.5+.21||Math.abs(dx*p.s+dz*p.c)>p.d*.5+.21,id+' barriers')
        }
        if(last!=null)stats.rise=Math.max(stats.rise,Math.abs(y-last))
        last=y
        stats.probes++
      }
    }
  }
  stats.yards++
}
assert(stats.yards===turns.size+garageLinks.size&&stats.kerbs===5&&stats.lanes===1+garageLinks.size&&stats.rise<.041)
console.log(stats)
