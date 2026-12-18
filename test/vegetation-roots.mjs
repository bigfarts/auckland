// node test/vegetation-roots.mjs
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {rootContact} from '../src/auckland/root-contact.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {plantContacts,measuredRoots} from '../src/auckland/vegetation-contact.js'
import {maskWidth,rootShadows} from '../src/auckland/vegetation-root-atlas.js'
import {treeAxes} from '../src/auckland/vegetation-packet.js'

// The alpha channel below the terrain threshold belongs to ground cuts.
// Empty mask borders prevent discontinuities as a patch slides past.
for(const [form,[radius,code]] of Object.entries(rootShadows)){
  const mask=Buffer.from(code,'base64')
  assert.equal(mask.length,maskWidth**2,form)
  assert.ok(radius>0&&Math.max(...mask)<=121&&Math.max(...mask)>88,form)
  for(let i=0;i<maskWidth;i++){
    assert.equal(mask[i]+mask[mask.length-1-i],0,form)
    assert.equal(mask[i*maskWidth]+mask[(i+1)*maskWidth-1],0,form)
  }
}
const b={ox:-411,oz:2013,size:8},n=512
const tree={x:b.ox+4,z:b.oz+4,y:30,h:11,dx:0,dz:0,rx:4,rz:2,
  form:'plane',key:719,yaw:0}
const place=(trees,patch=b)=>{
  const m=new Uint8Array(n*n*4).fill(255)
  rootContact(patch,m,n,0,trees)
  return m
}
const a=place([tree])
const alpha=(x,z)=>4*(z*n+x)+3
const centre=alpha(n/2,n/2)
assert.ok(a[centre]<155)
let influence=0
for(let i=0;i<a.length;i++){
  if(a[i]===255)continue
  assert.equal(i%4,3)
  assert.ok(a[i]>=134)
  influence++
}
assert.ok(influence>3800&&influence<14000,influence)
assert.ok(measuredRoots(tree))
for(const props of [{wet:true},{deck:true},{vessel:{}},{market:true},{h:2.04},{rx:1,rz:1}]){
  const t={...tree,...props}
  assert.ok(!measuredRoots(t))
  assert.equal(place([t]).findIndex(v=>v!==255),-1)
}
const cut=a.slice()
for(const byte of [0,3,107,130]){
  cut[centre]=byte
  rootContact(b,cut,n,0,[tree,tree])
  assert.equal(cut[centre],byte)
}
cut[centre]=a[centre]
assert.deepEqual(cut,a)

// A quarter turn of the actual anisotropic stem must rotate the mask,
// and changing the stream origin must leave every shared sample intact.
const turned=place([{...tree,yaw:Math.PI/2}])
const shifted=place([tree],{...b,ox:b.ox+2})
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  assert.equal(a[alpha(i,j)],turned[alpha(j,n-1-i)])
  if(i>=128)assert.equal(a[alpha(i,j)],shifted[alpha(i-128,j)])
}

// The marker stores a kerb or front boundary outward normal, its
// distance in 16 mm increments and an optional height. The mask at
// ground level always receives the full inverse deformation.
const room=.256
const compressed=(theta=0,tier=0)=>place([{...tree,
  rootForm:3+tier*8192+64*(room/.016)+theta}])
const fitted=compressed(0)
assert.deepEqual(fitted,compressed(0,6))
let moved=0
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i+.5-n*.5)*b.size/n,t=alpha(i,j)
  if(x<=room*.64)assert.equal(a[t],fitted[t])
  if(x>=room){
    assert.equal(fitted[t],255)
    if(a[t]<255)moved++
  }
}
assert(moved>280,'kerb compression missed the flare')
const constrainedTurn=place([{...tree,yaw:Math.PI/2,rootForm:3+64*(room/.016)+48}])
for(let j=0;j<n;j++)for(let i=0;i<n;i++)
  assert.equal(fitted[alpha(i,j)],constrainedTurn[alpha(j,n-1-i)])
const along=place([{...tree,rootForm:3+8192+64*(room/.016)}],{...b,ox:b.ox+2})
for(let j=0;j<n;j++)for(let i=128;i<n;i++)
  assert.equal(fitted[alpha(i,j)],along[alpha(i-128,j)])

// Fitted instances store an alternate set of axes when the canopy is
// rotated or clipped to clear a building. Exercise nonzero shear and
// confirm that occlusion never propagates beyond the transformed rim.
const fittedAxes=new Float32Array(12)
treeAxes(fittedAxes,0,{...tree,yaw:.782},tree.form)
fittedAxes[8]*=.64
const skew=place([{...tree,fittedAxes}])
const [ax,,az,,,,,,dx,,dz]=fittedAxes
const det=ax*dz-az*dx
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  if(skew[alpha(i,j)]===255)continue
  const x=((i+.5)/n-.5)*b.size,z=((j+.5)/n-.5)*b.size
  const r=Math.hypot(dz*x-dx*z,ax*z-az*x)/Math.abs(det)
  assert.ok(r<=rootShadows.plane[0])
}
assert.ok(skew[centre]<155)

// At Dryden Street the road fitter turns the lime canopy. Compare a
// rolling 48 m terrain patch with the actual 60 m vegetation stream.
{
  const {world,area}=district(),x=-1167.5,z=313.5
  area(x,z,190)
  const lot=new District(world,-1200,300,60,0,2)
  treesIn(lot)
  const stem=lot.crowns.find(t=>Math.hypot(t.x+lot.ox-x,t.z+lot.oz-z)<.018)
  assert.ok(stem&&measuredRoots(stem))
  const patch=new District(world,-1188,288,48,1,2)
  plantContacts(new PlantingSite(lot),lot.crowns)
  assert.ok(stem.rootForm>=3,'Dryden path constraint missing')
  const actual=place(undefined,patch),expected=place([{...stem,x,z}],patch)
  let samples=0
  for(let i=0;i<expected.length;i+=4)if(expected[i+3]<255){
    assert.equal(actual[i+3],expected[i+3])
    samples++
  }
  assert.ok(samples>40)
}

// An uphill street gate and a garden wall. The tree worker and the
// ground patch use different tile sizes and origins. They must still
// agree on the boundary and leave the path side completely clear.
{
  const {world,area}=district()
  for(const [key,x,z] of [[2339592700,13728.75,38182.25],[300876712,-74.91,2995.38],
    [228478881,1938,-730.5]]){
    area(x,z,176)
    const lot=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,2)
    treesIn(lot)
    plantContacts(new PlantingSite(lot),lot.crowns)
    const t=lot.crowns.find(c=>c.key===key)
    assert.ok(t&&t.rootForm>=8195,'Missing boundary treatment '+key)
    if(key===300876712)assert(t.walkEdge,'Missing second plane at corner')
    const stem={...t,x:lot.ox+t.x,z:lot.oz+t.z}
    const originX=Math.floor(x/48)*48,originZ=Math.floor(z/48)*48
    const patch=new District(world,originX,originZ,48,1,2)
    const actual=place(undefined,patch)
    const expected=place([stem],patch)
    const raw=place([{...stem,rootForm:0}],patch)
    const edge=(stem.rootForm-3)%8192,angle=(edge%64)*Math.PI/32
    const room=Math.floor(edge/64)*.016
    let covered=0,freed=0
    for(let row=0;row<n;row++)for(let col=0;col<n;col++){
      const a=alpha(col,row)
      const u=(col+.5)*48/n+originX-stem.x,v=(row+.5)*48/n+originZ-stem.z
      if(expected[a]<255){
        assert.ok(u*Math.cos(angle)+v*Math.sin(angle)<room+.0001)
        if(stem.walkEdge){
          const turn=(stem.walkEdge-3)%64*Math.PI/32
          const gap=Math.floor((stem.walkEdge-3)/64)*.016
          assert.ok(u*Math.cos(turn)+v*Math.sin(turn)<gap+.0001)
        }
        assert.ok(actual[a]<=expected[a])
        covered++
      }else if(raw[a]<255&&actual[a]===255)freed++
    }
    assert(covered>24&&freed>3,'Unchanged edge '+key+' '+covered+' '+freed)
  }
}

console.log(Object.keys(rootShadows).length+' stem masks, ground cuts, rotating branches and streamed edges passed.')
