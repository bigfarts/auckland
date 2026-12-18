// node test/parking-lines.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {streetBays,reservedSpace} from '../src/auckland/streetscape-bays.js'
import {streetParking} from '../src/auckland/parking.js'
import {lengthOf} from '../src/auckland/fleet.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import rows from '../src/auckland/streetscape-bays-data.js'

const {area,world}=district()
const tally={access:0,loading:0,spaces:0,letters:0,hatch:0,borders:0,probes:0,cars:0}
const visited=new Set()
for(const [u,v] of rows){
  const x=u*.01,z=v*.01
  area(x,z,191)
  const matches=Array.from(streetBays(x,z,0)).filter(q=>q.u===x&&q.v===z)
  assert.equal(matches.length,1)
  const [p]=matches
  assert(!visited.has(p))
  visited.add(p)
  assert(p.length>=4&&p.length<=45&&p.width>=2&&p.width<=3)
  assert(p.length>=p.spaces*5.6)
  tally[p.spaces?'access':'loading']++
  tally.spaces+=p.spaces
  if(p.form==='hatch')tally.hatch++
  if(!p.spaces&&p.form)tally.letters++
  const {tx,tz,width:w,length:l}=p
  assert(reservedSpace(p.x,p.z))
  const n=Math.ceil(l/.235)
  for(let i=0;i<=n;i++){
    const t=l*(i/n-.5)
    const a=x+tx*t,c=z+tz*t
    const ox=Math.floor(a/60)*60,oz=Math.floor(c/60)*60
    if(ox!==Math.floor(x/60)*60||oz!==Math.floor(z/60)*60)tally.borders++
    assert([...streetBays(ox+30,oz+30,30)].includes(p))
    assert(Math.abs(sealDistance(world,a,c,1))<.346,'Off kerb '+[u,v])
    for(const d of [.4,w*.5,w]){
      const j=a-tz*d,k=c+tx*d
      tally.probes++
      assert(sealDistance(world,j,k,1)<-.047,'Paint on footway '+[u,v,i,d])
      assert(reservedSpace(j,k))
    }
  }
  const b=new District(world,x-30,z-30,60,0,1)
  streetParking(b)
  for(const [uid,k,j,,h,yaw] of b.cars){
    tally.cars++
    const q=Math.abs(Math.cos(yaw)*tx-Math.sin(yaw)*tz)
    const r=Math.abs(Math.sin(yaw)*tx+Math.cos(yaw)*tz)
    const m=lengthOf(uid,k)*.5
    assert(Math.abs((j-p.x)*tx+(h-p.z)*tz)>l*.5+.976*q+r*m||
      Math.abs((j-p.x)*tz-(h-p.z)*tx)>w*.5+.976*r+q*m,'Car on reserved bay '+[u,v])
  }
}
console.log(tally)
assert(tally.access>=90&&tally.loading>=50&&tally.spaces>=120)
assert(tally.letters>=15&&tally.hatch>=6&&tally.borders>30&&tally.cars>120)
