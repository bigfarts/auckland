// The measured railway avoids station platforms, covered sections and
// tunnels here. A line crossing the property is insufficient. Both the
// centre line and the rail grade must intersect the inferred solid.
import assert from 'node:assert/strict'
import {trackIndex,BRIDGE,COVER,TUNNEL,TRAM,SERVICE,trackPoint} from '../../src/auckland/streetscape-track-grade.js'
import {stationTrack} from '../../src/auckland/station-index.js'
import {within} from '../../src/auckland/world.js'
import approved from './architecture-rail-decks.json' with {type:'json'}

export const railDecks=new Map(Object.entries(approved).map(([id,row])=>[Number(id),row]))
export function railSamples(r,i,j){
  const [id,ring,base,,peak]=r,[a,b,...ways]=railDecks.get(id)
  assert.equal(i,a)
  assert.equal(j,b)
  assert(id< -100000000000&&[1,2].includes(r[6])&&r.length===9)
  const x=i*1200,z=j*1200
  const visited=new Set(),axis=[]
  for(const e of trackIndex({i,j,x,z}).sections){
    if(!ways.includes(e.id))continue
    assert((e.mask&BRIDGE)&&!(e.mask&(TRAM|COVER|TUNNEL|SERVICE))&&!stationTrack(e))
    const steps=Math.ceil(e.len/.57)
    for(let k=0;k<=steps;k++){
      const q=trackPoint(e,k/steps)
      const hit=offset=>within(ring,q.x+q.nx*offset-x,q.z+q.nz*offset-z,.1)
      const onAxis=hit(0)
      if(!onAxis&&!hit(-1.32)&&!hit(1.32))continue
      assert(q.y+.328<=(base+peak)*.1+.78&&q.y+.328>=base*.1-.7,'Grade changed '+id)
      if(onAxis)axis.push(q)
      visited.add(e.id)
    }
  }
  assert.equal(visited.size,ways.length,'Missing bridge intersections '+id)
  assert(axis.length>=30,'Short overlap '+id)
  return axis
}
