// Survey returns on very steep motorway cuttings, near the original
// Grafton Gully retaining edge and on narrow kerbside berms. Probe each
// model's bottom ring with the same transform as the colour and depth
// passes. A centre-point test misses the downhill edge of wide trunks.
import assert from 'node:assert/strict'
import {district} from './district.mjs'
import {District} from '../src/auckland/batch.js'
import {treesIn} from '../src/auckland/forest.js'
import {groundAt} from '../src/auckland/streetscape-height.js'
import {treePacket} from '../src/auckland/vegetation-packet.js'
import {plant,gardenForms} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {PlantingSite} from '../src/auckland/vegetation-sites.js'
import {clamp} from '../src/auckland/world.js'
import {plantContacts} from '../src/auckland/vegetation-contact.js'

const cases=[
  [2415370315,3156.5,2763.5],
  [147506025,-3561.5,1552.5],
  [1977912235,-12161.226,-4865.141],
  [3293291937,348.347,-627.299],
  [1569032550,282.5,-836.5],
  [1390868686,1478.204,7290.767],
  [4272072935,-3552.5,1551.5],
  [3365686431,5478.5,5367.5],
  [4131960713,-3511.5,1545.5],
  [3041554335,5389.5,5268.5],
  [1221059853,1768.65,-136.306],
  [4240355136,3655.312,5253.789],
  [4269897177,1161.70057,-24820.626],
  // Hamilton Road. The crown centres project onto the intertidal
  // shelf. Verify the base on the ledge and the airborne height above.
  [3601989322,-1187.25,-1804.461,14.37],
  [1527747171,-1157.24,-1799.626,20.66],
  [3567398724,-1136.37,-1809.04,19.66],
  [1658301542,-1121.08,-1824.74,22.15]
]
const {world,area}=district(),forms=new Map()
const smooth=(a,b,t)=>(s=>s*s*(3-2*s))(clamp((t-a)/(b-a),0,1))

function vertices(form,l){
  const parts=gardenForms.has(form)?plant(form,l,forms):crown(form,l,forms)
  const wood=[]
  let min=Infinity
  for(const [g,id] of parts){
    if(!id.startsWith('treeWood'))continue
    const p=g.attributes.position.array
    for(let i=0;i<p.length;i+=3){
      if(p[i+1]>=-.029)continue
      min=Math.min(min,p[i+1])
      wood.push([p[i],p[i+1],p[i+2]])
    }
  }
  return wood.filter(p=>p[1]<min+.108)
}

// CPU equivalent of followSlope in vegetation-bark.js
function vertex(m,u,v,w){
  const a=m[0]*u+m[8]*w,d=m[2]*u+m[10]*w
  const mode=m[17]<0?Math.floor((-1-m[17])/152):-1
  const rx=a+m[4]*v,rz=d+m[6]*v
  let sx=0,sz=0,bury=0
  if(mode===2){
    const weight=smooth(.068,.384,-v)
    sx=-.794*weight*rx
    sz=-.794*weight*rz
    bury=.298*weight
  }else if(mode>=3){
    const edge=mode-3,angle=(edge%64)*.09817477,c=Math.cos(angle),s=Math.sin(angle)
    const room=Math.floor(edge/64)*.016
    const reach=Math.max(0,c*rx+s*rz-.64*room)
    const press=reach**2/(.36*room+reach)*(1-smooth(.177,.741,v*m[5]))
    sx=-c*press
    sz=-s*press
  }
  const offset=mode<0?0:smooth(-1.218,-.507,v)*(1-smooth(-.021,.544,v))*
    clamp((a+sx)*m[16]+(d+sz)*m[18],-1.634,.249)
  return [rx+sx,m[13]+Math.max(mode===1?-.413:-100,m[5]*v+offset-bury),rz+sz,rx,rz]
}

let total=0,kerbs=0
for(const [key,x,z,top] of cases){
  area(x,z,222)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  treesIn(b)
  plantContacts(new PlantingSite(b),b.crowns)
  const t=b.crowns.find(t=>t.key===key)
  assert(t,'Missing trunk '+key)
  const [{form,data:m}]=treePacket([t],1)
  const X=m[12]+b.ox,Z=m[14]+b.oz
  if(top){
    assert(t.bluff&&t.grove&&t.y>4.8)
    assert(Math.hypot(X-x,Z-z)<.01)
    assert(Math.abs(t.y+t.h-top)<.16)
    assert(!new PlantingSite(b).paved(x,z))
    for(const level of [1,2]){
      const size=level===2?120:60
      const d=new District(world,Math.floor(x/size)*size,Math.floor(z/size)*size,size,level,1)
      treesIn(d)
      const near=d.crowns.filter(p=>p.key===key)
      assert.equal(near.length,1)
      assert(Math.hypot(d.ox+near[0].x-X,d.oz+near[0].z-Z)<.01)
      assert(Math.abs(near[0].y+near[0].h-top)<.21)
    }
  }
  if(key===1221059853||key===3293291937)assert(t.bankRoot)
  const road=t.rootForm>=3&&world.roadAt(X,Z,5,r=>r.k<9)
  let radius=0,original=0
  for(const level of [0,1,2]){
    const ring=vertices(form,level)
    assert(ring.length>2)
    for(const p of ring){
      const [dx,y,dz,u,v]=vertex(m,...p)
      assert(y<groundAt(b,X+dx,Z+dz)+.159,'Exposed root base '+key)
      if(road){
        const a=(road.x-X)/road.d,c=(road.z-Z)/road.d
        radius=Math.max(radius,a*dx+c*dz)
        original=Math.max(original,a*u+c*v)
      }
      total++
    }
  }
  if(road){
    assert(radius<road.d-road.road.half-.18&&radius<original-.085)
    kerbs++
  }
}
assert.equal(kerbs,2)
console.log(total,'root contact probes across',cases.length,'steep banks and narrow verges')
