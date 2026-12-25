// Each constraint bounds a portion of the crown between two heights.
// A raised walkway leaves room beneath it. A low roof or an upslope
// street still allows branches above it. Use the same edge geometry
// as pedestrian placement, including footways on the road itself.
import {clamp,mix} from './world.js'
import {vergeLanes} from './streetscape-verge.js'
import {restoredWalks} from './streetscape-walkway.js'
import {stationLimits} from './vegetation-platforms.js'
import {approachClearance} from './architecture-entry-span.js'

function wallFace(t,house,reach,add,houses){
  const {x,z}=t,{a,b,c,d,r,s}=house
  if(r[6]===11||r[6]===13||x+reach<a||z+reach<b||x-reach>c||z-reach>d)return
  const top=(r[2]+r[3])*.1
  if(top<t.y+.2&&(!houses||(r[2]+r[4])*.1<t.y+.2))return
  const p=r[1],u=(x-s.x)*10,v=(z-s.z)*10
  let nearest=reach*reach*100,nx,nz
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const ax=p[j]-u,az=p[j+1]-v,dx=p[i]-p[j],dz=p[i+1]-p[j+1]
    const f=clamp(-(ax*dx+az*dz)/(dx*dx+dz*dz||1),0,1)
    const a=ax+dx*f,b=az+dz*f,dist=a*a+b*b
    if(dist>=nearest)continue
    nearest=dist;nx=a;nz=b
  }
  if(nx===undefined||nearest<.01)return
  const d0=Math.sqrt(nearest)
  // On the inner-city shared streets the survey footprint omits the
  // projecting shop cornices, beads and balcony edges facing the trees.
  if(top>=t.y+.2)add(nx/d0,nz/d0,d0*.1-(t.street?.312:.063),0,top+.175,false)
  if(houses&&(r[6]===1||r[6]===2||r[6]===9)&&!r[11]?.length)
    houses.push({x:nx/d0,z:nz/d0,room:d0*.1,house})
}

export function crownLimits(site,t,houses){
  const {world}=site,{x,z,y,h}=t
  const reach=Math.max(t.rx,t.rz)*1.532+Math.hypot(t.dx,t.dz)*1.41+.18
  const unit=.097*h
  const cuts=[]
  function add(nx,nz,gap,base,top,lift=true,walkDeck=false){
    if(gap>reach||top<y+.041||base>y+h*1.115)return
    const high=Math.min(23,Math.floor(2*(top-y-.055)/unit))
    const low=base?Math.max(0,Math.floor(2*(base-y-.18)/unit)):0
    if(high<low)return
    const room=Math.max(.106,gap)
    // A road may have dozens of short chords on the same alignment.
    for(const a of cuts)if(a.x*nx+a.z*nz>.969&&a.low===low&&a.high===high){
      if(a.room<=room)return
      a.x=nx;a.z=nz;a.room=room;a.walkDeck=walkDeck
      return
    }
    cuts.push({x:nx,z:nz,room,low,high,lift,walkDeck})
  }

  function strip(r,walk){
    if(r.k===12&&r.flags&2&&approachClearance(world,r,x,z,add))return
    const dx=r.bx-r.ax,dz=r.bz-r.az,u=r.ax-x,v=r.az-z
    const f=clamp(-(u*dx+v*dz)/(dx*dx+dz*dz||1),0,1)
    const a=u+dx*f,b=v+dz*f,d2=a*a+b*b
    if(d2<.0001||d2>(reach+r.half)**2)return
    const d=Math.sqrt(d2),gap=d-r.half
    const nx=a/d,nz=b/d
    const elevation=site.elevation(x+a,z+b)
    const top=walk?2.205:r.k<=5?4.161:r.k<=8?3.412:2.529
    // Ramp segments often lack the bridge flag even though their
    // decks continue over the cut, e.g. the Market Road approach.
    const cell=Math.floor((x+a)/60)*32768+Math.floor((z+b)/60)
    const deck=r.id&&world.bridges?.cells.has(cell)&&world.bridges.at(x+a,z+b,elevation,null,.14,r)
    if(deck){
      add(nx,nz,gap-.139,deck.height-1.19,deck.height+top+.14,true,walk&&deck.height>y+1.78)
    }else if(!(r.flags&2)){
      // A few leaves may trail just past a kerb. Narrow verges and
      // parallel paths share that allowance but never the traffic lane.
      add(nx,nz,gap+(walk?.112:.161),0,elevation+top)
    }
  }

  for(const house of site.houses)wallFace(t,house,reach,add,houses)
  stationLimits(t,reach,add)
  for(const r of world.segments(x,z,reach+6)){
    if(r.flags&4||r.k===1||r.k===2||r.k>14&&r.k!==21)continue
    strip(r,r.k>=10&&r.k<=14)
    if(r.k===12)for(const lane of restoredWalks(world,r))strip(lane,true)
    if(r.k>=3&&r.k<=8&&!(r.flags&2)&&r.flags&768&&r.id!==t.well?.id)
      for(const lane of vergeLanes(r))strip(lane,true)
  }
  // Ordinary route widths omit the sealed shoulders and merging
  // triangles. Sample every overlapping deck on a motorway interchange.
  for(const {a,b,tx,tz,d} of world.motorways?.near(x,z)||[]){
    if(a.roof||b.roof)continue
    const u=x-a.x,v=z-a.z,along=u*tx+v*tz
    if(along<-.88||along>d+.88)continue
    const f=clamp(along/d,0,1),off=u*tz-v*tx
    const width=off<0?mix(a.right,b.right,f):mix(a.left,b.left,f)
    const sign=Math.sign(off)||1,level=mix(a.y,b.y,f)+sign*width*mix(a.bank,b.bank,f)
    add(-tz*sign,tx*sign,Math.abs(off)-width-.046,level-1.19,level+4.69)
  }
  return cuts
}
