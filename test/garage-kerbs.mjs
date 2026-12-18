// Replay both directions across the actual cast kerb, door reveal and
// threshold. The seal of the road need not be parallel to the building.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {districtHeights} from './district-heights.mjs'
import {home,toVilla} from '../src/auckland/archive.js'
import {District} from '../src/auckland/batch.js'
import {frontage} from '../src/auckland/architecture-front.js'
import {homes} from '../src/auckland/homes.js'
import {roadLayers,gridSampler} from '../src/auckland/paving.js'
import {apronVertex} from '../src/auckland/quay-profile.js'
import {sealDistance} from '../src/auckland/road-footprint.js'
import {Stream} from '../src/auckland/stream.js'
import {accessPaths} from '../src/auckland/streetscape-access.js'
import {createKerbs} from '../src/auckland/streetscape-curbs.js'
import {retain} from '../src/auckland/streetscape-cut.js'
import {meshVertex,groundStep} from '../src/auckland/streetscape-height.js'
import {markings} from '../src/auckland/streetscape-markings.js'
import {GardenSteps,rampTiles,rampFloor} from '../src/auckland/streetscape-stair-index.js'

const {world,area}=district(),groups=new Map()
const stream=Object.assign(Object.create(Stream.prototype),{world,groups,marina:{},
  traffic:{used:false},trains:{},obstacles:new Map(),gardenSteps:new GardenSteps()})
const sites=[
  [3927240,1158,728.9], [3926448,1171,658.15], // Greenwich Place, set back and flush
  [3998480,4618.35,2791.55], // Remuera Road
  [3919015,471.75,-767.9], [4015135,2738.95,62.15], // Sale Street and Gibraltar Crescent bends
  [3989047,3149.45,2870.65], // Remuera station beneath the Market Road deck
  [3717699,-8650.55,9573.6,true] // South Titirangi Road pedestrian cut takes precedence
]
let checks=0,walked=0,worst=0,upstand=0,opening=0
for(const [id,x,z,pedestrian] of sites){
  area(x,z,330)
  const m=[...world.houses(x,z,.5)].find(p=>p.id===id)
  const house=new District(world,m.x-.01,m.z-.01,.02,0,1)
  const g=frontage(house,m).garage,base=m.r[2]*.1+g.y
  const point=(u,d)=>[g.x+g.nz*u+g.nx*d,g.z-g.nx*u+g.nz*d]
  homes(house)
  const facade=districtHeights([house])
  stream.gardenSteps.rebuild([house.finish()])

  const i=Math.floor(g.x/120),j=Math.floor(g.z/120)
  const districtBlock=()=>new District(world,i*120,j*120,120,0,1)
  const b=districtBlock(),{items,kerbs}=roadLayers(b,2),cuts=markings(b).cuts
  const paths=accessPaths(b,3.76),step=groundStep(b),n=120/step+1
  const y=new Float32Array(n*n),slope=new Int16Array(n*n*2)
  for(let l=0;l<n;l++)for(let k=0;k<n;k++){
    const u=b.ox+l*step,v=b.oz+k*step
    y[l+k*n]=apronVertex(u,v,meshVertex(b,u,v,step),step)
  }
  const h=gridSampler(b,y,n,step,retain(b,y,slope,n,step))
  const build=(block,paths)=>{
    const mask=new Uint8Array(768*768*4)
    createKerbs(block,kerbs,mask,768,items,paths,cuts,h)
    return mask
  }
  if(id===3989047){
    assert(world.bridges.at(g.x,g.z,world.terrain(g.x,g.z)))
    assert(!paths.garageCuts?.some(p=>p.id===id),'Garage on a station undercroft')
    continue
  }
  const mask=build(b,paths)
  assert(paths.garageCuts?.some(p=>p.id===id),'Missing measured opening '+id)
  if(pedestrian){
    // Replay with only ordinary driveways and check every cast face,
    // tactile triangle and aperture in the mask for this block.
    assert(cuts.length&&b.batches.has('tactile'))
    const old=districtBlock()
    assert.deepEqual(build(old,[...paths]),mask)
    for(const mat of ['kerb','tactile'])assert.deepEqual(b.batches.get(mat).p,old.batches.get(mat).p)
    continue
  }
  const road=districtHeights([b])
  groups.clear()
  groups.set('ground'+i+'_'+j,{ramps:rampTiles(b.finish())})
  for(const lane of [-.88,-.53,0,.53,.88]){
    const side=lane*g.w*.5
    let left=-.25,right=2
    for(let k=0;k<17;k++){
      const mid=(left+right)*.5
      if(sealDistance(world,...point(side,mid),1)>0)left=mid
      else right=mid
    }
    const edge=(left+right)*.5
    for(const reverse of [false,true]){
      let previous,prior,hit=0
      for(let k=0;k<30;k++){
        const d=edge+.396-(reverse?29-k:k)*.021
        if(d<.005)continue
        const [a,c]=point(side,d),[u,v]=toVilla(a,c),floor=stream.floor(u,v,prior)
        if(prior!=null&&d>=.225){
          assert(!stream.blocked(u,v,prior),'Blocked '+id)
          worst=Math.max(worst,Math.abs(floor-prior))
          walked++
        }
        prior=floor
        if(d>edge+.34)continue
        let top=-Infinity
        road(a,c,(mat,h)=>{if(mat==='kerb')top=Math.max(top,h)})
        if(d>=edge-.073)assert(Number.isFinite(top),'Missing kerb '+id)
        facade(a,c,(mat,h)=>{if(mat==='plaster'&&h<base+.3)top=Math.max(top,h)})
        assert(Number.isFinite(top),'Unsupported threshold '+id)
        if(previous!=null)upstand=Math.max(upstand,Math.abs(top-previous))
        previous=top
        const bed=world.terrain(a,c)
        if(rampFloor(groups,a,c,bed)==null)continue
        assert(Math.abs(floor+home.alt-top)<.00011,'Walk surface '+id)
        assert.equal(rampFloor(groups,a,c,bed+1.45),undefined)
        assert.equal(rampFloor(groups,a,c,bed-1.45),undefined)
        hit++;checks++
      }
      assert(hit>10,'Short contact '+id)
    }
  }
  // A second horizontal sill previously poked through the downhill
  // end as a pale triangle, visible across much of the door reveal.
  for(let d=-.12;d<.091;d+=.032)for(let k=0;k<19;k++){
    let slab=-Infinity,trim=-Infinity
    facade(...point(g.w*((k+.5)/19-.5),d),(mat,y)=>{
      if(mat==='plaster'&&y<base+.33)slab=Math.max(slab,y)
      if(mat==='paint'&&Math.abs(y-base+.012)<.001)trim=y
    })
    if(!Number.isFinite(slab))continue
    assert(trim<slab+.0002,'Paint breaks through the slab '+id)
    opening++
  }
}
assert(worst<.04&&upstand<.04&&walked>1000&&opening>470)
console.log('Garage kerbs',{walked,checks,opening,worst,upstand})
