// Garden frontages where the two sides of a boundary have different
// house setbacks. Compare the real collision envelopes at both street
// levels, including the far side of each driveway and any tree cuts.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {boundaries} from '../src/auckland/streetscape-fronts.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {survey} from '../src/auckland/streetscape-survey.js'

const {world,area}=district()
function sample(x,z,level){
  const b=new District(world,x-52,z-52,104,level,1)
  boundaries(b,survey(b,31))
  return b
}
function frontage(x,z,yaw,offset){
  area(x,z,376)
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const across=(a,d)=>(a-x)*c-(d-z)*s
  const along=(a,d)=>(x-a)*s+(z-d)*c
  const near=sample(x,z,0),mid=sample(x,z,1)
  const runs=b=>{
    const panels=[]
    for(const [a,d,h,,angle] of b.obstacles){
      const t=along(a,d)
      if(Math.abs(across(a,d)-offset)>.21||Math.abs(Math.cos(angle-yaw))>.122)continue
      if(t+h>0&&t-h<20)panels.push([t-h,t+h])
    }
    return panels.sort((a,b)=>a[0]-b[0])
  }
  const panels=runs(near)
  assert.deepEqual(runs(mid),panels)
  return {near,across,along,panels}
}

// Meadowbank Road. The two neighbouring capped timber screens meet
// at the return, even though the houses are staggered. The UV range
// 1152–1536 identifies rough-sawn street boards in the shared batch.
const {near,across,along,panels}=frontage(6504.3145,1932.038,-2.7042,-3.9)
const join=panels[1][0]-panels[0][1]
assert(join>.108&&join<.155)
const {p,u,i:indices}=near.batches.get('paling')
let boards=0,daylight=-Infinity
for(let t=0;t<indices.length;t+=3){
  if(indices[t]===indices[t-3])continue
  const i=indices[t]*2
  if(u[i]<0||u[i+1]<1152||u[i+1]>=1536)continue
  const j=i*1.5
  const x=(p[j]+p[j+3])*.5+near.ox,z=(p[j+2]+p[j+5])*.5+near.oz
  if(Math.abs(across(x,z)+3.9)>.2||along(x,z)<0||along(x,z)>13)continue
  daylight=Math.max(daylight,p[j+1]-groundAt(near,x,z)-.132)
  boards++
}
assert(boards>70&&daylight<.036)

// Prospect Terrace. Continue the boundary on both sides of the
// existing tree, keeping its buttress and both drive openings clear.
const prospect=frontage(13502.9895,37872.7845,.151,-2.05).panels
assert(prospect.some(([l,r])=>l>6&&l<6.4&&r>8.4&&r<8.84))
assert(prospect.some(([l,r])=>l>10.55&&l<11.1&&r>12&&r<12.4))
for(const [l,r] of prospect){
  assert(r<1.24||l>6)
  assert(r<8.84||l>10.55)
  assert(r<12.4||l>15.41)
}

// Marine Parade. The panel between the private drive and neighbouring
// hedge should reach the property division, leaving the drive open.
const marine=frontage(-2197.74,-1177.0766,2.5133,-1.93).panels
assert(marine.some(([l,r])=>l>14.1&&l<14.51&&r>18.12))
for(const [l,r] of marine)assert(r<11.45||l>14.1)

// Low garage wings and neighbouring house corners missed by the
// owner's building outline. The end posts and collision boxes stop
// before reaching any of these walls.
for(const [x,z] of [[4681.015,-3151.04],[22923.927,-8028.598],
  [22964.247,-8053.83],[-2184.825,-1191.666]]){
  area(x,z,355)
  assert(world.blocked(x,z,.132))
  const b=sample(x,z,0)
  for(const [a,d,h,w,t] of b.obstacles){
    const u=(x-a)*Math.cos(t)-(z-d)*Math.sin(t)
    const v=(x-a)*Math.sin(t)+(z-d)*Math.cos(t)
    assert(Math.abs(u)>h+.097||Math.abs(v)>w+.097)
  }
}
console.log({boards,daylight,join})
