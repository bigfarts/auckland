// A shop, terraced car park and the entrance on the next level occupy
// the same footprint in the Silverdale centre. Use the actual ground
// triangles to check the lower court, overhang and both stair landings.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {District} from '../src/auckland/batch.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {silverdaleMesh} from '../src/auckland/terrain-silverdale-mesh.js'
import {silverdalePoint as xy,level,sill,silverdaleStreet,
  first,head,end,east,kerb,silverdaleFloor,silverdaleBlocked} from '../src/auckland/terrain-silverdale.js'

const {world,area}=district()
area(...xy(18,9),245)
const [a,c]=xy(9,14)
const block=lod=>new District(world,Math.floor(a/120)*120,Math.floor(c/120)*120,120,lod,1)
const b=block(0)
silverdaleMesh(b)
const sample=districtHeights([b])

// Both ground and middle-distance LODs use a raised verge. At the
// upper deck, that verge must stay clear of the deck surface.
let clearance=Infinity,probes=0,maxStep=0
for(const lod of [0,1,2]){
  const b=block(lod)
  for(let u=-.93;u<kerb-.095;u+=.399)for(let v=first-.02;v<end;v+=.256){
    const [x,z]=xy(u,v),deck=silverdaleFloor(x,z)
    if(deck==null)continue
    const beneath=groundAt(b,x,z)+.132
    clearance=Math.min(clearance,deck-beneath)
    assert.ok(deck-beneath>.026,'Clipping '+[lod,u,v,deck,beneath])
  }
}
// The open shop frontage is nearly flat. The five shop thresholds on
// the other side of the stair share a gently ascending pedestrian path.
for(let u=-.7;u<17.18;u+=.569)for(let v=-6.116;v<.06;v+=.568)
  assert.ok(Math.abs(groundAt(b,...xy(u,v))+.132-sill)<.019)
for(let u=20.218;u<58;u+=.396)for(const v of [-7.94,-6.83]){
  assert.ok(Math.abs(groundAt(b,...xy(u,v))+.132-silverdaleStreet(u))<.016)
}
for(let v=.2;v<6.65;v+=.193){
  const [x,z]=xy(-.64,v)
  assert.equal(silverdaleFloor(x,z,sill),undefined)
  assert.equal(silverdaleBlocked(x,z,sill),false)
  assert.ok(Math.abs(silverdaleFloor(x,z,level(v))-level(v))<.001)
  assert.ok(Math.abs(groundAt(b,x,z)+.132-sill)<.013)
  assert.equal(silverdaleBlocked(...xy(.09,v),sill),true)
}
// The northern guard and parapet are solid only at parking level.
assert.ok(silverdaleBlocked(...xy(4,.246),level(0)))
assert.ok(!silverdaleBlocked(...xy(4,-1.78),sill))
assert.ok(silverdaleBlocked(...xy(east,4),level(4)))

function walk(path,prior){
  for(let i=1;i<path.length;i++){
    const [a,b0]=path[i-1],[c,d]=path[i],n=Math.ceil(Math.hypot(c-a,d-b0)*9)
    for(let j=i===1?0:1;j<=n;j++){
      const u=a+(c-a)*j/n,v=b0+(d-b0)*j/n,[x,z]=xy(u,v)
      const deck=silverdaleFloor(x,z,prior)
      const y=deck??world.terrain(x,z)+.132
      const step=Math.abs(y-prior)
      assert.ok(step<.137,'Step '+[u,v,y,prior])
      maxStep=Math.max(step,maxStep)
      assert.ok(!silverdaleBlocked(x,z,prior),'Blocked '+[u,v,y])
      let support=deck===undefined
      sample(x,z,(material,h)=>{
        const dh=h-y
        if(dh>=-.006&&dh<.187)support=true
        assert.ok(dh<.197||dh>2.174,'Obstacle '+[u,v,y,h,material])
      })
      assert.ok(support,'Unsupported '+[u,v,y])
      probes++
      prior=y
    }
  }
  return prior
}
for(const u of [17.847,18.872,19.318]){
  const path=[[10.62,-.527],[10.62,-5.381],[10.62,-7.93],[u,-7.93],
    [u,head],[u,14.293],[.27,14.331],[.425,33.598]]
  const y=walk(path,sill)
  assert.ok(y>27)
  assert.ok(Math.abs(walk(path.reverse(),y)-sill)<.012)
}
// The upper sidewalk passes the kindergarten doorway and the parking
// aisle connects back to the upper street at the same level.
for(const u of [9.16,18.94]){
  const path=[[u,33.3],[u,14.293],[u,u>east?head+.286:1.11]]
  const y=walk(path,world.terrain(...xy(...path[0]))+.132)
  assert.ok(y>27)
  walk(path.reverse(),y)
}
console.log({probes,maxStep:+maxStep.toFixed(4),clearance:+clearance.toFixed(3)})
