// Check recovered crowns inside the coarse roof mask at Panmure and
// Henderson. Walks keep a clear envelope, including the active stair
// and the rain garden above Waitakere Lane.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant,gardenForms} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {panmure,panmureRamp} from '../src/auckland/architecture-public-walk.js'
import {waitakere,terrace,waitakereFloor} from '../src/auckland/architecture-public-waitakere-lane.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {civicTrees,civicBeds} from '../src/auckland/vegetation-civic.js'

const {world,area}=district(),forms=new Map()
const local=(a,x,z)=>[(x-a.x)*a.c+(z-a.z)*a.s,(z-a.z)*a.c-(x-a.x)*a.s]
function eastern(b,x,z,y){
  const a=panmure,[u,v]=local(a,x,z)
  let h,room=2.41
  // The edge kerbs are 175 mm wide, centred on the two ramp limits.
  if(u>=a.left+.087&&u<=a.right-.087&&v>=a.front&&v<=a.end)h=panmureRamp(u,v)
  if(u>=a.left&&u<=a.side&&v>=a.back&&v<a.front)h=a.deck
  if(u>a.side&&u<a.side+a.going*a.stairs&&v>a.lo&&v<a.hi)h=a.deck-(u-a.side)*a.rise/a.going
  if(u>=-7.678&&u<a.left&&v>=6.314&&v<=11.112||
    u>=a.side+a.going*a.stairs&&u<31.776&&v>a.lo&&v<a.hi)h=groundAt(b,x,z)+.132
  if(Math.abs(u-a.sign[0])<.591&&Math.abs(v-a.sign[1])<.146){h=27.368;room=2.71}
  if(h!=null)assert(y<h+.04||y>h+room,'Panmure obstruction at '+[u,v,y])
}
function western(b,x,z,y){
  const [u,v]=local(waitakere,x,z)
  let h,room=2.4
  if(u>=-3.2&&u<=terrace.end&&v>0&&v<terrace.width)h=waitakereFloor(x,z,world)
  if(x>=-10501&&x<=-10477&&z>2293&&z<2297.5)h=groundAt(b,x,z)+.132
  if(u>=-3.2&&u<=24.07&&v>4.674+.148*u&&v<10+.144*u){
    const road=world.roadAt(x,z,10,r=>r.id===waitakere.lane)
    if(road&&road.d<road.road.half){h=groundAt(b,x,z);room=4.14}
  }
  if(h!=null)assert(y<h+.04||y>h+room,'Waitākere obstruction at '+[u,v,y])
}

let vertices=0
for(const [check,cx,cz,spanX,spanZ,count] of [
  [eastern,9238,4858,27,14,7],[western,-10460,2290,44,16,12]
]){
  area(cx,cz,248)
  const keys=new Set()
  let guards=0,beds=0
  for(let i=Math.floor((cx-spanX)/60);i<=Math.floor((cx+spanX)/60);i++)
    for(let j=Math.floor((cz-spanZ)/60);j<=Math.floor((cz+spanZ)/60);j++){
      const b=new District(world,i*60,j*60,60,0,1)
      const lot=new District(world,i*60,j*60,60,0,1)
      const site=new PlantingSite(lot)
      const survey=[...civicTrees(site,30)]
      civicBeds(site)
      const expected=new Set([...survey,...lot.crowns].map(t=>t.key))
      beds+=lot.crowns.length
      treesIn(b)
      for(const t of b.crowns){
        if(!expected.delete(t.key))continue
        if(t.reference){
          assert(!keys.has(t.key),'Duplicate trunk')
          keys.add(t.key)
          if(t.pit)guards++
        }
        const x=t.x+b.ox,z=t.z+b.oz
        assert(b.covers(x,z))
        assert(Math.abs(groundAt(b,x,z)-t.y)<.006)
        const [{form,data:m}]=treePacket([t],1)
        for(const level of [0,1,2]){
          const parts=gardenForms.has(form)?plant(form,level,forms):crown(form,level,forms)
          for(const [mesh] of parts){
            const p=mesh.attributes.position.array
            for(let k=0;k<p.length;k+=3){
              const u=p[k],h=p[k+1],v=p[k+2]
              check(b,x+m[0]*u+m[4]*h+m[8]*v,z+m[2]*u+m[6]*h+m[10]*v,
                m[13]+m[1]*u+m[5]*h+m[9]*v)
              vertices++
            }
          }
        }
      }
      assert.equal(expected.size,0,'Some planted positions missing')
    }
  assert.equal(keys.size,count)
  if(check===western)assert.equal(guards,8)
  assert(beds>(check===western?109:10))
}
console.log('Library avenues and paths',vertices,'vertex checks across all three detail levels')
