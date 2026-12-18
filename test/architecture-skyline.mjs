// node test/architecture-skyline.mjs
// Rebuild silhouettes from the resident skyline in isolation. Testing
// indices as well as positions catches disconnected or degenerate
// fragments hidden by the rest of the city in the wide reference view.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {blocks} from '../src/auckland/outlook-build.js'
import {upperFloors,podiumHeight} from '../src/auckland/architecture-towerlines.js'
import {profile} from '../src/auckland/architecture-elevation.js'
import {pathBounds} from '../src/auckland/world.js'

const raw=readFileSync('Auckland-data/skyline.js','utf8').split('"')[3]
const {skyline}=JSON.parse(gunzipSync(Buffer.from(raw,'base64')))
const expected=new Map([
  [3973360,171.39],[3973081,125.87],[-810172303,186.72],[3973126,133.5],
  [-810720945,241.48],[3919684,47.48],[3919653,74.60],[3919876,74.69],
  [3920630,75.17],[3920636,72.95],[3920967,71.21],[3920983,68.01],
  [-147112324,68.75],[3972721,92.60],[3972994,98.57],[3920640,72.95],
  [3920642,66.70],[3920598,34.75],[3920606,29.11],[3920963,41.56],
  [3920971,52.67],[-494051518,53.43]
])
const count=expected.size
let triangles=0,plates=0,awnings=0
for(const [i,j,group] of skyline){
  const s={x:1200*i,z:1200*j}
  for(const r of group){
    const [id,path,ground,wall]=r
    if(r[10]?.length){
      const m={...pathBounds(path,.1,s.x,s.z),id,s,r}
      const p=profile(m),h=podiumHeight(p,wall*.1)
      const tiers=upperFloors(s,p,h,r[10])
      for(const tier of tiers){
        assert(Number.isFinite(tier.start+tier.h)&&tier.start<tier.h,'Inverted face '+id)
        assert(tier.start<=h+.051||tiers.some(a=>a!==tier&&a.h>=tier.start-.051&&a.start<tier.start),
          'Upper storey without a lower volume '+id)
        plates++
      }
    }
    const canopy=id===-439261515||id===-894461635
    if(!expected.has(id)&&!canopy)continue
    const {position:v,index:g}=blocks([[i,j,[r]]])
    assert(g.length>0&&g.length%3===0)
    let high=-Infinity,low=Infinity
    for(let k=0;k<g.length;k+=3){
      const a=g[k]*3,b=g[k+1]*3,c=g[k+2]*3
      const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
      const l=v[c]-v[a],q=v[c+1]-v[a+1],t=v[c+2]-v[a+2]
      assert(Math.hypot(y*t-z*q,z*l-x*t,x*q-y*l)>2e-7,'Invalid triangle '+id)
      high=Math.max(high,v[a+1],v[b+1],v[c+1])
      low=Math.min(low,v[a+1],v[b+1],v[c+1])
      triangles++
    }
    if(canopy){
      assert(high-low<.28&&low>ground*.1+2.5,'Canopy extruded into a solid wall '+id)
      awnings++
    }else{
      assert(low<ground*.1&&Math.abs(high-expected.get(id))<1.26,'Check surveyed envelope '+id)
      expected.delete(id)
    }
  }
}
assert.equal(expected.size,0,'Missing marks '+[...expected.keys()])
assert.equal(awnings,2)
console.log({count,triangles,plates,awnings})
