import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {frontagePlan} from '../src/auckland/streetscape-access.js'
import {marginQuads,accessFinish,finishFor} from '../src/auckland/access-surface.js'
import {boundaryRuns,frontageFixtures} from '../src/auckland/streetscape-fronts.js'
import {nearSegment,within} from '../src/auckland/world-math.js'
import {trunkInPath} from '../src/auckland/vegetation-measured.js'
import {walkSignature} from '../src/auckland/streetscape-entrance-walks.js'
import walks from '../src/auckland/streetscape-entrance-data.js'
import joins from '../src/auckland/streetscape-entrance-joins.js'
import {approachRecords} from '../src/auckland/streetscape-observations.js'

const {get,area,world}=district(),seen=new Set()
const mix=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v))
let control=0,probes=0
for(const [key,data] of Object.entries(walks)){
  for(const {id,code,stamp} of approachRecords(data)){
    if((code&3)!==2)continue
    const s=get(key),r=s.b.find(row=>row[0]===id)
    const x=s.x+.1*r[1][0],z=s.z+.1*r[1][1]
    area(x,z,125)
    const house=[...world.houses(x,z,47)].find(m=>m.id===id)
    const q=frontagePlan(new District(world,x-20,z-20,40,0,1),house)
    const slab=q.paths.find(p=>p.slab)
    assert.equal(q.foot.entranceWalk,code)
    if(!joins.has(id)){
      assert(!slab.gateFill)
      control++
      continue
    }
    assert.equal(joins.get(id),stamp)
    assert.equal(walkSignature(q),stamp)
    assert.equal(finishFor(slab).kind,finishFor(q.foot).kind)
    const [a,b,c,d]=slab.gateFill
    const local=new District(world,a[0]-9,a[1]-9,18,0,1)
    const quads=[],lines=boundaryRuns(local,2),fixtures=frontageFixtures(local,2)
    marginQuads(local,2,(...p)=>quads.push(p))
    for(const close of [false,true]){
      let path,fill
      const g={save(){},restore(){},beginPath(){path=[]},
        moveTo(...p){path.push(p)},lineTo(...p){path.push(p)},
        fill(){fill=path;assert.equal(this.fillStyle,'rgb(0,255,'+(code&4?18:8)+')')},
        transform(){},clip(){},closePath(){},quadraticCurveTo(){},fillRect(){},setLineDash(){},stroke(){}}
      accessFinish(g,slab,close)
      assert.deepEqual(fill,slab.gateFill)
    }
    for(let n=1;n<10;n++){
      const left=mix(a,b,n/10),right=mix(d,c,n/10)
      assert(quads.some(p=>within(p,...left)),id)
      assert(within(slab.slab.flat(),...right),id)
      assert(!trunkInPath(...left,...right,.19,world))
      for(let j=1;j<=7;j++){
        const [u,v]=mix(left,right,j/8)
        assert(within(slab.gateFill.flat(),u,v))
        assert(!world.blocked(u,v,.13))
        assert(!lines.some(p=>nearSegment(u,v,p.ax,p.az,p.bx,p.bz)<.18**2))
        assert(!fixtures.some(p=>Math.hypot(u-p.x,v-p.z)<p.r+.095))
        probes++
      }
    }
    seen.add(id)
  }
}
assert(seen.has(4078717))
assert.equal(seen.size,joins.size)
assert.equal(control,292-joins.size)
console.log(seen.size,'paved joins,',probes,'clear samples,',control,'retained setbacks')
