// Overhead services and street lighting. Support locations, spans and
// recorded luminaires come from the survey. Only add infill columns where
// an urban street has no local lighting or suitable distribution poles.
import {clamp,hash,noise,mix} from './world.js'
import {threeLamps} from './monument-sites.js'
import {edenLights,edenRoad} from './streetscape-eden.js'
import {graftonLamps,graftonRoute} from './architecture-grafton-plan.js'
import {courtNear} from './architecture-party-court.js'
import {serviceEntrance} from './streetscape-shop-returns.js'
import {nathanPlan} from './architecture-nathan-plan.js'
import {closest,support,junctions} from './streetscape-survey.js'
import {usableRoad,vehicleAccess} from './streetscape-access.js'
import {groundAt} from './streetscape-height.js'
import {motorwayLamp} from './streetscape-motorway-edge.js'
import {columnSite,infillSite} from './streetscape-columns.js'
import {sealDistance} from './road-footprint.js'
import {overhead,localArm,measuredTop} from './streetscape-supply.js'
import {pin,conductor,armPins,lowerGap,messenger,tie,streetSpan,streetWires} from './streetscape-conductors.js'
import {sideSpan,crossSpan} from './streetscape-brackets.js'

const steel=0x868e8e,band=0x555e5f,wire=0x292829,iron=0x444a48,wood=0x82786a
const beamCol=[0xb5b1a6,0xa7a79e,0x99978d,0xb8b7af]
const sideLamp=p=>p.k===4
const utility=p=>p.k===15||p.k===16
const link=e=>e.k===14||e.k===15
const sector=(x,z)=>Math.round(x*10)*4194304+Math.round(z*10)

function lightHead(b,y,z,col,large){
  const w=large?.404:.312,l=large?.887:.697
  if(b.level){
    b.box(0,y,z,w,.127,l,col,'metal')
    return
  }
  // Shallow chamfered cast housing with a recessed LED lens and a
  // separate driver compartment at the heel.
  const outline=[[-.379,-.48],[.379,-.48],[.469,-.298],[.5,.181],[.39,.426],
    [.157,.5],[-.157,.5],[-.39,.426],[-.5,.181],[-.469,-.298]]
  const point=([x,s],d=0,h=0)=>[x*w*(1-d),y+h,z+s*l*(1-d)]
  for(let i=0;i<outline.length;i++){
    const a=outline[i],c=outline[(i+1)%outline.length]
    const u=point(a,0,-.044),v=point(c,0,-.044)
    const m=point(a,.022,.028),n=point(c,.022,.028)
    const p=point(a,.201,.077),q=point(c,.201,.077)
    b.face('metal',col,u,m,n,v)
    b.face('metal',col,m,p,q,n)
    b.face('metal',col,[0,y+.077,z],q,p)
    b.face('metal',band,[0,y-.044,z],u,v)
  }
  b.box(0,y-.046,z+l*.074,w*.788,.029,l*.544,0xb7beba,'metal')
  b.box(0,y-.063,z+l*.074,w*.674,.016,l*.471,0xd5d9ce)
  b.box(0,y-.057,z-l*.301,w*.58,.035,l*.135,iron,'metal')
  b.pipe([0,y+.067,z-l*.264],[0,y+.119,z-l*.264],.047,0x506271,'paint',.043,7)
}

function elbow(h,reach,bend){
  const radius=bend??(reach>2.05?1.114:Math.min(.527,reach*.36))
  const angle=reach>2.05?.217:.119
  const offset=radius*(1-Math.sin(angle))
  const top=h-radius*Math.cos(angle)-(reach-offset)*Math.tan(angle)
  return {top,radius,sweep:Math.PI*.5-angle}
}

function luminaire(b,h,reach,col,fastened=false,bend){
  const sides=b.level?4:8
  const beam=(l,y,r,v,d=.041,s=d)=>b.pipe([0,y,l],[0,v,r],d,col,'metal',s,sides,false)
  if(fastened){
    beam(.075,h-.74,reach*.58,h-.19)
    beam(reach*.58,h-.19,reach,h)
    if(!b.level){
      beam(.083,h-1.17,reach*.61,h-.169,.022)
      b.box(0,h-.96,.119,.106,.655,.045,band,'metal')
    }
  }else if(reach>.08){
    const {radius,top,sweep}=elbow(h,reach,bend)
    let last=[0,top]
    const steps=b.level?3:7
    for(let i=1;i<=steps;i++){
      const phi=i/steps*sweep
      const next=[radius*(1-Math.cos(phi)),top+radius*Math.sin(phi)]
      beam(last[0],last[1],next[0],next[1],.053-.009*i/steps,.053-.009*(i+1)/steps)
      last=next
    }
    beam(last[0],last[1],reach,h,.043,.036)
  }
  lightHead(b,h,reach+.226,col,reach>2.05)
}

// Pendant luminaires use the measured projection to the middle of the
// lens. Their twin curved braces and round side plaque face along the
// lane. Keep the lens in the same pass as the night-light survey.
function pendant(b,p){
  const {x,z,h,fixture:{nx,nz,reach,colour}}=p
  const tall=h+.068,tip=h+.558
  const distant=b.level===2,sides=distant?4:b.level?6:10
  const mat=distant?b.batches.has('far')?'far':'paint':'metal'
  b.at(x,groundAt(b,x,z)+.132,z,Math.atan2(-nx,-nz),()=>{
    const stem=(bottom,top,r,u=r,c=colour,at=0)=>
      b.pipe([0,bottom,at],[0,top,at],r,c,mat,u,sides,false)
    stem(-.23,tall,.098,.065)
    if(!distant){
      stem(-.12,1.406,.139,.117)
      for(const [height,r] of [[.081,.158],[.153,.148],[1.31,.128],[1.386,.142],[1.647,.119]])
        stem(height-.024,height+.024,r)
      stem(1.409,1.633,.115,.086)
    }
    function arch(a,l,u,t,d,sag){
      let last=[0,l,a]
      const n=distant?3:b.level?5:11
      for(let i=1;i<=n;i++){
        const f=i/n,at=a+(u-a)*f
        const rise=f*f*(3-2*f)
        const next=[0,l+(t-l)*rise-sag*4*f*(1-f),at]
        b.pipe(last,next,d,colour,mat,d,sides,false)
        last=next
      }
    }
    arch(-.758*reach,h-.092,reach,tip,.026,.19)
    if(!distant){
      arch(-.81*reach,h-.866,.592*reach,h+.374,.023,.443)
      b.pipe([-.022,h-.45,-.414],[.022,h-.45,-.414],.321,0x797d54,mat,.321,b.level?10:24)
    }
    stem(h+.291,tip+.019,.031,.026,colour,reach)
    stem(h+.049,h+.36,.239,.066,colour,reach)
    stem(h+.033,h+.073,.253,.231,colour,reach)
    if(!distant){
      stem(h+.009,h+.049,.132,.151,0xb2baba,reach)
      b.box(0,h+.008,reach,.183,.016,.178,0xd5d9ce)
      b.hit(0,0,.245,.245)
    }
  })
}

function column(b,p,street=true){
  const {x,z,nx,nz,h}=p
  const reach=p.reach??(h>=10?2.926:h>=8?1.85:h>=6?.927:0)
  const dark=!street||p.road?.k<5&&!edenRoad(p.road.id)&&b.region.zone(x,z)===1
  const col=dark?0x414a4e:steel
  const s=b.level?5:9
  const floor=p.deck??groundAt(b,x,z)+.132
  b.at(x,floor,z,Math.atan2(-nx,-nz),()=>{
    const r=h<6?.064:h<9?.087:.107
    if(b.level===2){
      // Same solved kerb/deck anchor and head position as the near
      // street light. Fold the bend into one span on aerial views.
      const mat=b.batches.has('far')?'far':'paint'
      const lift=reach>.08?h-Math.min(reach*.356,1.08):h
      b.pipe([0,-.326,0],[0,lift,0],r*1.29,col,mat,.074,4,false)
      if(reach>.08)b.pipe([0,lift-.058,0],[0,h,reach],.078,col,mat,.059,3,false)
      const l=reach+.226,w=reach>2?.211:.168
      b.face(mat,col,[-w,h,l+.391],[w,h,l+.391],[w,h,l-.391],[-w,h,l-.391])
      return
    }
    const top=reach>.08?elbow(h,reach,p.bend).top:h
    b.pipe([0,-.23,0],[0,top,0],r,col,'metal',.053,s,false)
    if(!b.level){
      b.pipe([0,-.067,0],[0,.204,0],r*1.24,band,'metal',r*1.09,s)
      const w=1.17*r
      b.box(0,.919,r*.873,w,.372,.014,iron,'metal')
      b.box(0,.919,r*.934,w*.857,.352,.017,col,'metal')
      b.box(0,.799,r*1.054,.016,.012,.008,0x3c4243,'metal')
      b.box(0,1.99,r*.874,.066,.136,.007,0xd3d3c7)
      for(let j=0;j<4;j++)b.box(0,1.951+j*.019,r*.93,.046,.011,.008,iron)
    }
    luminaire(b,h,reach,col,false,p.bend)
    // Deck posts do not obstruct walking directly below the structure.
    if(p.deck==null)b.hit(0,0,r*2,r*2)
  })
}

// The Grafton posts are modelled with the glass and bronze parapets.
// The survey attributes most to a footway, a few to the road. Match
// the original position before the generic kerb offset moves it.
function bridgeLantern(p){
  if(Math.abs(p.x-1345)>119||Math.abs(p.z-317)>96)return false
  return graftonLamps.some(([x,z])=>(p.x-x)**2+(p.z-z)**2<2.12**2)
}

function lamps(b,all){
  const {region:w}=b
  const measured=all.points.filter(sideLamp),utilityPoles=all.points.filter(utility)
  const added=[]
  // A curved mast beside the angled office. The shaft, mounting height
  // and overhang are resolved independently in the BA32 3602 cloud.
  if(courtNear(b,20)&&!closest(measured,861.11,-1079.56,2.17)){
    const q={x:861.11,z:-1079.56,nx:.985,nz:.173,h:9.39,reach:2.39,bend:.89}
    added.push(q)
    all.columns.push(q)
    if(b.covers(q.x,q.z))column(b,q)
  }
  for(const p of measured){
    if(bridgeLantern(p))continue
    const q=columnSite(b,p)
    if(!q)continue
    all.columns.push(q)
    if(!b.covers(p.x,p.z))continue
    // OSM node 630951303 is also tagged as a street light. Retain
    // the exclusion for infill, with the surveyed triple bracket rendered
    // independently and the matched night lenses in night-lamps-data.
    if(Math.abs(p.x-threeLamps.x)<.16&&Math.abs(p.z-threeLamps.z)<.34)continue
    const h=clamp(p.h||(q.road?q.road.k<=4?10:8:4),3.6,14)
    if(p.fixture?.pendant){
      pendant(b,{...q,h,fixture:p.fixture})
      continue
    }
    const highway=!p.h&&motorwayLamp(b,q)
    column(b,highway||{...q,h,reach:p.fixture?.reach,bend:p.fixture?.bend},!!q.road||!!highway)
  }
  function avoid(x,z){
    if(closest(all.signs||all.posts,x,z,1.652)||closest(added,x,z,12.882))return true
    if(closest(all.points,x,z,3.41,p=>p.k===3||p.k===2))return true
    for(const p of all.stops||[]){
      if((x-p.x)**2+(z-p.z)**2<2.917**2)return true
      if(p.shelter&&(p.centreX-x)**2+(p.centreZ-z)**2<2.558**2)return true
    }
    return false
  }
  function install(r,x,z,nx,nz,h){
    const d=r.half+.918
    const q=infillSite(b,{x:x+nx*d,z:z+nz*d,k:4,nx,nz,road:r,h},avoid)
    if(!q)return false
    // Only inferred lamps go through this branch. Consume the station
    // where the signed court confirms a clear vehicle approach.
    if(serviceEntrance(w,r.id,q.x,q.z))return true
    // The 2024 point survey, 7.5 cm ortho and completed elevations
    // show clear kerbs here. Retire only these two estimated masts.
    // Consume the spacing point so it cannot jump across the road.
    if((r.id===616971254&&Math.hypot(q.x-2746.576,q.z-752.732)<.04||
        r.id===1423202360&&Math.hypot(q.x-2755.838,q.z-728.25)<.04)&&
      w.at(q.x,q.z)?.b.some(nathanPlan))return true
    all.columns.push(q)
    added.push(q)
    column(b,{...q,h})
    return true
  }
  const seen=new Set()
  for(const a of w.segments(b.cx,b.cz,b.size*.5+21)){
    if(!usableRoad(a)||a.flags&88||!(a.flags&128)||a.speed>65||a.half<2.663||w.motorways?.ids.has(a.id))continue
    if(graftonRoute(a.id))continue
    if(edenRoad(a.id)&&a.bz>2843){
      for(const [station,sign] of edenLights){
        if(station<a.az||station>=a.bz)continue
        const z=station,x=a.ax+a.tx*(z-a.az)/a.tz
        if(!b.covers(x,z)||seen.has(sector(x,z))||closest(measured,x,z,12))continue
        seen.add(sector(x,z))
        const nx=sign*a.tz,nz=-sign*a.tx
        install(a,x,z,nx,nz,10.475)
      }
      continue
    }
    const major=a.k<=4,wide=a.half>6.14
    const spacing=wide?28.84:major?36.4:41.75
    const start=spacing*noise(a.id,0,225)
    for(let i=Math.ceil((a.offset-start)/spacing);;i++){
      const t=i*spacing+start-a.offset
      if(t>=a.len)break
      const x=a.ax+t*a.tx,z=a.az+t*a.tz
      if(!b.covers(x,z)||seen.has(sector(x,z)))continue
      seen.add(sector(x,z))
      if(closest(measured,x,z,24)||closest(utilityPoles,x,z,22.47)||
          closest(added,x,z,19)||closest(all.nodes??=junctions(b,10),x,z,9.27,j=>j.gate||j.branch))continue
      const side=(hash(a.id,0,716)+(wide?i:0))&1?1:-1
      for(const sign of [side,-side]){
        const nx=sign*a.tz,nz=-sign*a.tx
        if(install(a,x,z,nx,nz,major?10:8))break
      }
    }
  }
}

export function supportData(b,x,z){
  const info=support(b.region,x,z)
  if(!info)return
  const {p,lines}=info
  const tower=p.k===16
  const site=columnSite(b,p)
  if(!site)return
  const {x:u,z:v}=site
  let nx=site.nx,nz=site.nz,major=false,longest=0,secondary=false
  for(const e of lines){
    if(!link(e)||e.spec===sideSpan||e.spec===crossSpan)continue
    if(Math.abs(e.ax-x)+Math.abs(e.az-z)>.028&&Math.abs(e.bx-x)+Math.abs(e.bz-z)>.028)continue
    major||=e.k===14
    secondary||=e.spec===overhead
    // Preserve the alignment of an existing through line where the
    // added street span terminates on a measured pole.
    const rank=e.length+(e.spec===overhead?0:80)
    if(rank<=longest)continue
    nx=e.tz;nz=-e.tx;longest=rank
  }
  const fixture=p.fixture
  if(fixture?.arm){
    const length=Math.hypot(...fixture.arm)
    nx=fixture.arm[0]/length;nz=fixture.arm[1]/length
  }
  secondary=(secondary||!!fixture)&&!tower&&!major
  const min=fixture?6.3:p.note===overhead?8.46:tower?16:6.8
  const peak=(!p.h||p.note===localArm)&&!tower&&!major&&!secondary&&measuredTop(b.region,p,site)
  const fit=peak?.links?peak:null
  const h=clamp(p.h||peak?.h||(tower?31.5:major?12.53:8.72+noise(u,v,781)*.916),min,tower?68:17)
  const s={x:u,z:v,y:b.ground(u,v)+.132,nx,nz,tower,h,road:site.road?site:null,major,
    secondary:secondary||!!fit,fit,fixture,single:!!(fixture?.eye||fit?.single)}
  return tower?towerFoundation(b,s):s
}

// High-voltage lines cross steep banks and tracks. Test all four feet
// independently, before drawing either the steelwork or its conductors.
// Keep the surveyed span centre and narrow only the bottom frame where
// a carriageway or wall would cut through a corner of the foundation.
function towerFoundation(b,s){
  const {x,z,nx,nz}=s,w=b.region
  for(const base of [2.614,2.23,1.914,1.622]){
    let ok=true,high=s.y
    for(const u of [-base,base])for(const v of [-base,base]){
      const a=x+nx*u-nz*v,c=z+nz*u+nx*v
      if(sealDistance(w,a,c,.904)<.733||w.blocked(a,c,.576)||
         w.roadAt(a,c,.475,r=>vehicleAccess(r)||!(r.flags&6)&&r.k>=11&&r.k<=14)){
        ok=false
        break
      }
      high=Math.max(high,b.ground(a,c)+.087)
    }
    if(ok)return {...s,base,y:high}
  }
}

// Tapered precast support with an open web between the two flanges.
// The slot sides catch light at grazing angles. Keep the solid centre
// at the foot, the crossarms, and the band and marker elevations.
function concretePost(b,foot,h,col,material){
  const point=(x,y,z)=>[x*(.153-.059*y/h),y,z*(.124-.042*y/h)]
  const face=(a,c,d,e,shade=col)=>b.face(material,shade,a,c,d,e)
  const wall=(x,a,c,sign,shade)=>face(point(x,a,sign),point(x,a,-sign),point(x,c,-sign),point(x,c,sign),shade)
  function panel(l,r,a,c){
    for(const v of [-1,1])face(point(v*l,a,v),point(v*r,a,v),point(v*r,c,v),point(v*l,c,v))
  }
  function end(y,v,t){
    face(point(-t,y,v),point(t,y,v),point(t,y,-v),point(-t,y,-v))
  }
  wall(-1,foot,h,-1)
  wall(1,foot,h,1)
  end(h,1,1)
  let start=foot
  if(!b.level)for(let a=.972;a+.598<h-2.166;a+=.819){
    const c=a+.598
    panel(-1,1,start,a)
    // The front and back of the two flanges share identical widths.
    panel(-1,-.403,a,c)
    panel(.403,1,a,c)
    wall(-.403,a,c,1,0x837f75)
    wall(.403,a,c,-1,0x837f75)
    end(a,1,.403)
    end(c,-1,.403)
    start=c
  }
  panel(-1,1,start,h)
}

// Distant measured lines still end on their outer pins. Keep those
// connections in the pole batch without introducing a new material.
function rod(b,a,c,r,t){
  const far=b.level===2
  b.pipe(a,c,r,iron,far?'paint':'metal',t,far?3:5,false)
}

// Lightweight brackets on the opposite verge have a short crossarm
// facing the road crossing. The through wires fasten below that arm.
function sidePost(b,s,foot,material,count){
  const h=s.h,y=h-.222
  const col=s.fixture.box?0x706558:0x999389
  // Two observed painted bases. Split at the colour change and keep
  // the original taper so no extra shell intersects the main shaft.
  const coat=b.level===2?0:s.fixture.coat
  const radius=coat?.125-.042*(coat-foot)/(h-foot):.125
  if(coat)b.pipe([0,foot,0],[0,coat,0],.125,0xcac7bb,material,radius,count,false)
  b.pipe([0,coat||foot,0],[0,h,0],radius,col,material,.083,count,b.level<2)
  b.box(0,y,0,1.364,.096,.078,0x635948)
  const pins=armPins(s,0)
  for(let i=0;i<pins.length;i++){
    if(b.level===2&&i!==0&&i!==pins.length-1)continue
    const offset=pins[i],end=tie(s,i)
    rod(b,[offset,y+.039,0],[offset,y+.241,0],.044,.035)
    rod(b,[0,end[1],end[2]],end,.023,.024)
  }
  if(b.level===2)return
  b.box(0,h-s.fixture.eye,.081,.242,.204,.036,band,'metal')
  if(s.fixture.box)b.box(0,h-2.262,.125,.172,.348,.118,0x3a3933,'metal')
  if(b.level)return
  for(const sign of [-1,1])b.line(0,y-.627,.063,.426*sign,y,.063,.026,.024,steel,'metal')
  b.pipe([.102,-.08,0],[.089,h-.218,0],.012,band,'metal',.012,5,false)
}

export function utilityPost(b,s,light){
  const {x,y,z,nx,nz,h,road}=s
  const col=beamCol[hash(x,z,113)%beamCol.length]
  const lower=s.secondary&&!s.single
  const count=b.level===0?8:5
  const pole=b.level===0?'kerb':'paint'
  b.at(x,y,z,Math.atan2(-nz,nx),()=>{
    const foot=Math.min(-.326,groundAt(b,x,z)-y-.129)
    if(s.fixture?.eye){
      sidePost(b,s,foot,pole,count)
      b.hit(0,0,.25,.25)
      return
    }
    if(s.fixture)b.pipe([0,foot,0],[0,h,0],.149,0x786f63,pole,.102,count,b.level<2)
    else if(s.secondary)concretePost(b,foot,h,col,pole)
    else b.pipe([0,foot,0],[0,h,0],.155,col,pole,.09,count,b.level<2)
    const arm=h-.222
    b.box(0,arm,0,2.394,.125,.098,wood)
    if(lower)b.box(0,arm-lowerGap(s),0,2.421,.115,.114,0x766f60)
    b.hit(0,0,.302,.302)
    if(b.level===2&&!s.fixture)return
    for(let row=0;row<=(lower?1:0);row++){
      const y=arm-row*lowerGap(s)
      for(const a of armPins(s,row)){
        if(b.level===2&&Math.abs(a)<1)continue
        rod(b,[a,y+.057,0],[a,y+.241,0],.044,.038)
        if(!b.level)for(let i=0;i<3;i++)b.pipe([a,y+.108+i*.044,0],[a,y+.131+i*.044,0],
          .067,0x545348,'paint',.059,6,false)
      }
      if(!b.level&&s.secondary){
        for(const sign of [-1,1]){
          b.box(0,y,sign*.074,.231,.159,.082,band,'metal')
          b.box(sign*.071,y,sign*.12,.024,.024,.019,0x343330)
          if(row)b.line(0,y-.547,.075,.754*sign,y,.075,.031,.029,steel,'metal')
        }
      }
    }
    if(s.fixture?.stub){
      const y=h-s.fixture.stub
      b.box(0,y-.119,0,.096,.091,1.36,wood)
      for(const d of armPins(s,3))if(b.level!==2||Math.abs(d)>.5)
        rod(b,[0,y-.095,d],[0,y+.019,d],.04,.037)
    }
    if(b.level===2)return
    if(!s.single)b.box(0,h+messenger(s),.097,.194,.113,.102,iron,'metal')
    if(lower)b.box(0,h+messenger(s),.136,.138,.082,.068,band,'metal')
    if(!b.level){
      for(const sign of [-1,1]){
        b.line(.03*sign,arm-.856,.075,.882*sign,arm,.075,.035,.033,steel,'metal')
        b.box(0,arm-.728,sign*.097,.203,.076,.039,iron,'metal')
        for(let j=0;j<5;j++)b.box(0,h-1.65+j*.218,sign*.089,.041,.024,.014,0x43413e)
      }
      if(s.fixture)b.pipe([0,-.106,0],[0,1.284,0],.151,0xd4d0c3,'paint',.146,8,false)
      else if(s.secondary)b.box(0,1.683,0,.317-.187/h,.102,.253-.133/h,0xd9a139)
      else b.pipe([0,1.637,0],[0,1.739,0],.147,0xd9a139,'paint',.146,8,false)
      const front=s.secondary?.128-.104/h:.136
      b.box(0,2.51,front,.077,.163,.012,0x373831)
      b.box(0,2.55,front+.008,.062,.041,.011,0xceccc1)
      if(s.secondary)b.pipe([.089,-.06,-.14],[.071,h-2.04,-.104],.022,band,'metal',.022,5,false)
      else b.pipe([0,-.06,-.132],[0,h-2.04,-.132],.022,band,'metal',.022,5,false)
    }
  })
  if(light&&road){
    const lamp=s.fixture?.lamp
    const mount=lamp?-lamp[0]:lower?(s.fit?.lamp?-1.988:-2.276):(s.single?.726:-1.07)
    b.at(x,y,z,Math.atan2(-road.nx,-road.nz),()=>
      luminaire(b,h+mount,lamp?.[1]??(s.single?2.22:1.786),steel,true))
  }
}

const rows=[[.674,3.683],[.794,4.547],[.91,3.751]]
function tower(b,s){
  const {x,y,z,nx,nz,h,base}=s
  const top=.884
  const bar=(a,c,w=.084)=>b.pipe(a,c,w,steel,'metal',w,4,false)
  b.at(x,y,z,Math.atan2(-nz,nx),()=>{
    const pts=(f,r)=>[[-r,h*f,r],[r,h*f,r],[r,h*f,-r],[-r,h*f,-r]]
    const low=pts(0,base),mid=pts(.56,top),high=pts(1,.417)
    for(let i=0;i<4;i++){
      const [u,,v]=low[i]
      const bottom=groundAt(b,x+nx*u-nz*v,z+nz*u+nx*v)-y-.436
      b.box(u,(.361+bottom)*.5,v,.931,.361-bottom,.931,0xb1af9e,'kerb')
      if(!b.level)b.hit(u,v,.934,.934)
      bar(low[i],mid[i],.121);bar(mid[i],high[i],.093)
    }
    const levels=b.level===2?5:9
    for(let i=0;i<levels;i++){
      const station=j=>{const f=j/levels;return pts(f,f<=.56?mix(base,top,f/.56):mix(top,.417,(f-.56)/.44))}
      const a=station(i),c=station(i+1)
      for(let k=0;k<4;k++){
        const j=(k+1)%4
        bar(a[k],c[j],.046)
        bar(a[j],c[k],.046)
        bar(c[k],c[j],.057)
      }
    }
    for(const [offset,reach] of rows){
      const y=h*offset
      for(const sign of [-1,1]){
        const u=sign*reach
        bar([0,y,0],[u,y,0])
        bar([0,y+1.54,0],[u,y,0],.071)
        bar([u,y,0],[u,y-1.23,0],.107)
        if(b.level<2)for(let i=0;i<7;i++)
          b.pipe([u,y-.24-i*.128,0],[u,y-.31-i*.128,0],.149,0x656f63,'paint',.144,6,false)
      }
    }
  })
}

function cables(b,e,a,c){
  const measured=e.spec===sideSpan||e.spec===crossSpan
  if(measured||e.spec===overhead||e.spec===localArm||a.fit?.links.has(c.fit)){
    const profile=streetSpan(b,a,c,e)
    if(profile)return streetWires(b,a,c,profile)
    // An existing mapped span still has its original upper circuit if
    // the lower arm would no longer have clearance on a revised road.
    if(measured||e.spec===overhead||e.spec===localArm)return
  }
  const major=e.k===14
  const span=Math.hypot(c.x-a.x,c.z-a.z)
  if(span<1.86||span>(major?672:138))return
  const reverse=a.nx*c.nx+a.nz*c.nz<0?-1:1
  const steps=clamp(Math.ceil(span/(major?11:6)),5,major?48:12)
  let sag=clamp(span*(major?.031:.0184),.114,major?10.75:1.38)
  // The messenger wire is below the crossarm. Limit its sag first,
  // and omit impossible chords on a ridge rather than burying spans.
  const socket=s=>s.y+(s.tower?s.h*rows[0][0]-1.23:s.h-2.014)
  let headroom=Infinity
  for(const t of [.21,.491,.79]){
    const x=mix(a.x,c.x,t),z=mix(a.z,c.z,t)
    const clear=mix(socket(a),socket(c),t)-b.ground(x,z)
    headroom=Math.min(headroom,(clear-3.14)/(4*t*(1-t)))
  }
  if(headroom< -1.581)return
  const lowWire=headroom>.206
  sag=Math.min(sag,Math.max(.098,lowWire?headroom/1.37:headroom+1.889))
  function strand(offset,row=0,low=false){
    function point(t){
      const socket=(s,v)=>{
        if(!major&&!s.tower)return pin(s,v,low?2:0)
        const r=s.tower?Math.sign(v)*rows[row][1]:v
        return [s.x+s.nx*r,s.y+(s.tower?s.h*rows[row][0]-1.23:s.h+(low?-2.014:.029)),s.z+s.nz*r]
      }
      const p=socket(a,offset),q=socket(c,offset*reverse)
      return [mix(p[0],q[0],t),mix(p[1],q[1],t)-sag*4*t*(1-t)*(low?1.37:1),mix(p[2],q[2],t)]
    }
    let p=point(0)
    const r=major?.03:low?.022:.0132
    for(let i=1;i<=steps;i++){
      const q=point(i/steps)
      if(b.covers((p[0]+q[0])*.5,(p[2]+q[2])*.5)){
        if(major)b.pipe(p,q,r,wire,'paint',r,b.level?3:4,false)
        else conductor(b,p,q,r)
      }
      p=q
    }
  }
  if(major&&(a.tower||c.tower)){
    for(let i=0;i<3;i++)for(const v of [-1,1])strand(v,i)
  }else{
    strand(-1.07);strand(1.07)
    if(!b.level){strand(-.391);strand(.391)}
    if(b.level<2&&lowWire)strand(0,0,true)
  }
}

export function utilities(b,all){
  all.columns=[]
  const cache=new Map()
  function pole(x,z){
    const key=sector(x,z)
    if(!cache.has(key))cache.set(key,supportData(b,x,z))
    return cache.get(key)
  }
  if(b.level<2)lamps(b,all)
  for(const p of all.points){
    if(!utility(p))continue
    if(!b.covers(p.x,p.z)){
      if(b.level<2){
        const site=columnSite(b,p)
        if(site)all.columns.push(site)
      }
      continue
    }
    const s=pole(p.x,p.z)
    if(!s)continue
    all.columns.push(s)
    if(s.tower)tower(b,s)
    else{
      const light=b.level<2&&s.road&&(s.fixture?!!s.fixture.lamp:s.road.attached||s.fit?.lamp||
        !s.single&&s.road.light&&s.road.road.flags&128&&noise(p.x,p.z,14)<.65&&
        !closest(all.points,p.x,p.z,21,sideLamp))
      utilityPost(b,s,light)
    }
  }
  for(const e of all.lines)if(link(e)){
    if(Math.max(e.ax,e.bx)<b.ox-11||Math.min(e.ax,e.bx)>b.ox+b.size+11||
      Math.max(e.az,e.bz)<b.oz-11||Math.min(e.az,e.bz)>b.oz+b.size+11)continue
    const a=pole(e.ax,e.az),c=pole(e.bx,e.bz)
    if(a&&c)cables(b,e,a,c)
  }
  // At flight distance add silhouettes to an existing house or
  // utility batch only. Empty blocks stay empty.
  if(b.level===2&&(b.batches.has('far')||b.batches.has('paint')))lamps(b,all)
}
