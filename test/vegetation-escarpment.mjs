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
  let sx=0,sz=0,bury=0,gx=m[16],gz=m[18]
  if(mode===2){
    const weight=smooth(.068,.384,-v)
    sx=-.794*weight*rx
    sz=-.794*weight*rz
    bury=.298*weight
  }else if(mode>=3){
    const edge=(mode-3)%8192,rail=Math.floor((mode-3)/8192)*.348
    const angle=(edge%64)*.09817477,c=Math.cos(angle),s=Math.sin(angle)
    const room=Math.floor(edge/64)*.016
    const reach=Math.max(0,c*rx+s*rz-.64*room)
    const press=reach**2/(.36*room+reach)*(1-smooth(.177,.741,v*m[5]-rail))
    sx=-c*press
    sz=-s*press
    if(gx>6){
      const turn=Math.round(gx*.25),limit=Math.round(gz*.25)
      gx-=4*turn
      gz-=4*limit
      const axis=(turn-2)*Math.PI/32,radius=(limit-2)*.016
      const nx=Math.cos(axis),nz=Math.sin(axis)
      const depth=Math.max(0,(rx+sx)*nx+(rz+sz)*nz-.64*radius)
      const slide=depth**2/(.36*radius+depth)*(1-smooth(.177,.741,v*m[5]))
      sx-=nx*slide
      sz-=nz*slide
    }
  }
  const offset=mode<0?0:smooth(-1.218,-.507,v)*(1-smooth(-.021,.544,v))*
    clamp((a+sx)*gx+(d+sz)*gz,-1.634,.249)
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
  const road=t.rootForm>=3&&t.rootForm<8195&&world.roadAt(X,Z,5,r=>r.k<9)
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

// East Street is a steep crossfall. Test every woody vertex from the
// pavement to the fence cap, including the point at which the basal
// roots meet the trunk. The same marker must fit all three models.
{
  const x=13728.75,z=38182.25
  area(x,z,176)
  const b=new District(world,Math.floor(x/60)*60,Math.floor(z/60)*60,60,0,1)
  treesIn(b)
  const site=new PlantingSite(b)
  plantContacts(site,b.crowns)
  const t=b.crowns.find(a=>a.key===2339592700)
  assert(t&&t.rootForm>=8195)
  const [{form,data:m}]=treePacket([t],1)
  const edge=(t.rootForm-3)%8192,angle=(edge%64)*Math.PI/32
  const nx=Math.cos(angle),nz=Math.sin(angle),room=Math.floor(edge/64)*.016
  assert.equal(Math.floor((-1-m[17])/152),t.rootForm)
  let clear=0
  for(let level=0;level<=2;level++)for(const [g,name] of crown(form,level,forms)){
    if(!name.startsWith('treeWood'))continue
    const p=g.attributes.position.array
    for(let i=0;i<p.length;i+=3){
      if(p[i+1]*m[5]>2.3)continue
      const [u,y,v,a,c]=vertex(m,p[i],p[i+1],p[i+2])
      const X=b.ox+t.x+u,Z=b.oz+t.z+v
      const grade=site.elevation(X,Z)
      if(y<grade+.06||y>grade+1.54)continue
      if(a*nx+c*nz>room+.15)clear++
      assert(u*nx+v*nz<room+.084,'Tree crossed the entrance')
    }
  }
  assert(clear>25,'Fixture no longer tests the compressed side')
}

// A measured lime projects across the gate path as well as its
// boundary wall. The second press must preserve both height samples.
{
  const x=-74.91,z=2995.38
  area(x,z,176)
  const b=new District(world,-120,2940,60,0,1)
  treesIn(b)
  const site=new PlantingSite(b)
  plantContacts(site,b.crowns)
  const t=b.crowns.find(a=>a.key===300876712)
  assert(t&&t.walkEdge&&t.rootForm>=8195)
  const [{form,data:m}]=treePacket([t],1)
  const bearing=Math.round(m[16]/4)-2,room=(Math.round(m[18]/4)-2)*.016
  const nx=Math.cos(bearing*Math.PI/32),nz=Math.sin(bearing*Math.PI/32)
  assert.ok(Math.abs(m[16]-4*(bearing+2)-(t.gradeX??0))<.00005)
  assert.ok(Math.abs(m[18]-4*Math.round(m[18]/4)-(t.gradeZ??0))<.00005)
  let touched=0
  for(const [g,name] of crown(form,0,forms)){
    if(!name.startsWith('treeWood'))continue
    const p=g.attributes.position.array
    for(let i=0;i<p.length;i+=3){
      if(p[i+1]*m[5]>.177)continue
      const [u,,v,ax,az]=vertex(m,p[i],p[i+1],p[i+2])
      if(ax*nx+az*nz>room+.15)touched++
      assert(u*nx+v*nz<room+.0001,'Flare crossed a gate path')
    }
  }
  assert(touched>10)
}

console.log(total,'root contact probes across',cases.length,'steep banks and narrow verges')
