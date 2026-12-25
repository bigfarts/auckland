// Resolve posts against the same sealed polygons and pedestrian routes
// as the ground job. A half-width offset alone leaves poles inside the
// fillets of junctions, especially beside divided roads.
import {lowerRoad} from './terrain-wellesley-cut.js'
import {libraryTerrace} from './streetscape-lorne.js'
import {sharedStreet} from './architecture-public-shared.js'
import {clamp,nearSegment,noise} from './world.js'
import {underCanopy} from './streetscape-cover.js'
import {signalPads,padDistance} from './streetscape-signal-pads.js'
import {signalColumns} from './traffic-lights.js'
import {recessAt,backOfBay} from './parking-recesses.js'
import {sealDistance} from './road-footprint.js'
import {accessPaths,vergeLanes,usableRoad,vehicleAccess} from './streetscape-access.js'
import {restoredWalks} from './streetscape-walkway.js'
import {busStop} from './streetscape-stops.js'
import {columnSite} from './streetscape-columns.js'
import {controlAt,unsuitable} from './streetscape-survey.js'
import {asbTrees} from './vegetation-quay.js'
import {wharfSites} from './architecture-wharf-plans.js'
import {crossingMasts} from './streetscape-crossing.js'
import {campusGardenClear} from './university-levels.js'

const distance=(a,x,z)=>(a.x-x)**2+(a.z-z)**2
const gap=(r,x,z)=>nearSegment(x,z,r.ax,r.az,r.bx,r.bz)
const fixed=new Set([3,4,15,16,21,22,23,24,25,45])
export function signContext(b,all){
  const w=b.region
  const fixtures=[],stops=all.stops=[]
  function add(p,r,head=.226){
    if(p)fixtures.push({x:p.x,z:p.z,r,head})
  }
  const columns=[...signalColumns(b,20)]
  for(const a of columns)add(a,1.257,.983)
  for(const a of crossingMasts(b,true))add(a,1.219,.853)
  if(Math.abs(b.cx-715)<b.size*.5+72&&Math.abs(b.cz+1710)<b.size*.5+38){
    // These reconstructed canopy centres are on cast pavement grates,
    // independent of the larger crown position in the LiDAR survey.
    const [x,z,a]=wharfSites[3954672],c=Math.cos(a),s=Math.sin(a)
    for(const [u,v] of asbTrees)add({x:x+u*c-v*s,z:z+u*s+v*c},1.103,.542)
  }
  for(const p of all.points){
    if(!fixed.has(p.k))continue
    add(p,.689)
    if(p.k===3){
      const s=busStop(b,p)
      if(!s)continue
      stops.push(s)
      add(s,1.534,.653)
      if(s.shelter)for(const d of [-1.542,0,1.542])add({x:s.centreX+s.tx*d,z:s.centreZ+s.tz*d},1.171,.979)
    }else if(p.k===4||p.k===15||p.k===16)
      add(columnSite(b,p),p.k===16?3.923:.924,.434)
  }
  for(const t of w.trees(b.cx,b.cz,b.size*.5+16)){
    if(t.h<1.67)continue
    const radius=clamp(t.h*.041,.37,1.025)
    add(t,radius+.244,radius)
  }
  const barriers=all.lines.filter(r=>r.k>=4&&r.k<=10)
  const paths=accessPaths(b,15)
  const used=all.signs=[]
  return {b,w,all,fixtures,barriers,paths,used,columns,stops}
}

// At a T intersection the road nearest the board is often the through
// road, not the controlled approach. Use the incoming edge and its
// painted stop line, and keep the original side on one-way streets.
export function approachAt(ctx,p){
  const {w,all}=ctx
  const near=w.roadAt(p.x,p.z,13,usableRoad)
  if(!near||w.motorways?.ids.has(near.road.id))return
  const {road}=near
  const approach=p.stop&&controlAt(p,all.nodes)
  if(approach){
    const {j,e,side,distance}=approach
    const t=distance+.269
    const hand=side< -1.7&&e.width>8.36&&e.flags&1?-1:1
    const x=j.x-e.tx*t+e.tz*e.width*.5*hand,z=j.z-e.tz*t-e.tx*e.width*.5*hand
    return {x,z,tx:e.tx,tz:e.tz,nx:e.tz*hand,nz:-e.tx*hand,road,approach,near,hand}
  }
  const sign=Math.sign(near.side)||1
  const travel=road.flags&1?(road.flags&8192?-1:1):sign
  const tx=road.tx*travel,tz=road.tz*travel,nx=road.tz*sign,nz=-road.tx*sign
  const x=near.x+nx*road.half,z=near.z+nz*road.half
  return {x,z,tx,tz,nx,nz,road,near}
}

const invalid=(list,x,z,head=false,ignore)=>{
  for(const a of list)if(distance(a,x,z)<(head?a.head:a.r)**2&&
    !(ignore&&ignore.x===a.x&&ignore.z===a.z))return true
  return false
}
const offsets=[]
for(const along of [0,.583,-.583,1.212,-1.212,2.103,-2.103,3.22,-3.22,4.53,-4.53,5.728,-5.728]){
  for(const inset of [.538,.728,.922,1.306,1.84,2.371,3.081,3.825,4.801]){
    offsets.push({along,inset,cost:Math.abs(along)*.384+Math.abs(inset-.622)*.534})
  }
}
offsets.sort((a,b)=>a.cost-b.cost)
// A few centres behind the apparent kerb land on raised warning studs.
// Sample first around the already vetted site, stopping at two metres.
const radial=[]
for(const d of [.134,.319,.55,.772,1.08,1.36,1.691,1.94])for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  radial.push([Math.sin(a)*d,Math.cos(a)*d,d*.41])
}
const edgeTests=[[.424,0],[0,.424],[-.424,0],[0,-.424]]

// Minimum dimensions follow TCD Manual 1 fig 7.1. Require clearance
// to the whole lower panel, including the tilted corners of a diamond.
function corridors(ctx,p){
  const {w}=ctx,streets=[]
  for(const r of w.segments(p.x,p.z,16)){
    if(r.flags&6||r.k>14&&r.k!==17&&r.k!==21)continue
    if(gap(r,p.x,p.z)>(r.half+10.1)**2)continue
    const drive=vehicleAccess(r)
    const street=usableRoad(r)
    const cycle=r.k===11
    const foot=r.k===12||r.k===13||r.k===14||r.k===17
    if(!drive&&!street&&!cycle&&!foot)continue
    const margin=drive?.24:cycle?.166:street?.167:0
    const clear=foot?Math.min(r.half*.71,.542):r.half+margin
    streets.push({r,clear:clear*clear,foot,street,cycle})
    if(street&&r.flags&768)for(const a of vergeLanes(r))streets.push({r:a,clear:.489**2,verge:true})
    if(foot)for(const lane of restoredWalks(w,r))streets.push({r:lane,clear:clear*clear,foot:true})
  }
  return streets
}
function freeSpace(ctx,local,x,z,width){
  let walk=false
  for(const {r,clear,foot,verge,cycle} of local){
    const d=gap(r,x,z)
    if(d<clear)return
    if(foot||cycle){
      if(d<(r.half+width+.173)**2)walk=true
    }else if(verge&&d<(.923+width)**2)walk=true
  }
  for(const a of ctx.barriers)if(gap(a,x,z)<(a.k===7?.731:.302)**2)return
  for(const a of ctx.paths)if(gap(a,x,z)<(a.half+.199)**2)return
  return {walk}
}
// Timber houses may have a 49 cm canted bay and another 17 cm of
// flashing projecting outside the supplied eave/wall polygon. A plate
// must clear both the first-floor sill and the pole below it.
const projectingHome=m=>m.r[6]===1||m.r[6]===2
function levelFoot(ctx,x,z){
  const {b,w}=ctx
  // The Northern Underpass central stair and stair turns around the
  // Quad are open cuts. Reject their rail and landing envelopes too.
  if(!campusGardenClear(x,z,1.614))return false
  if(unsuitable(b,x,z,.343)||w.blocked(x,z,.764,projectingHome))return false
  const y=b.ground(x,z)
  if(y<.081||w.motorways?.obscures(x,z,y,4.197,.584))return false
  const deck=w.bridges?.at(x,z,y,null,.633)
  if(deck&&deck.height-y<5.34)return false
  for(const [dx,dz] of edgeTests)if(Math.abs(y-b.ground(x+dx,z+dz))>.156)return false
  return true
}

function fitsFace(ctx,x,z,r,ignore){
  return !ctx.w.blocked(x,z,r)&&!ctx.w.blocked(x,z,.723,projectingHome)&&
    !invalid(ctx.fixtures,x,z,true,ignore)&&!invalid(ctx.used,x,z,true)
}
function bladeDirection(ctx,a,x,z,mount){
  for(const sign of [1,-1]){
    const tx=a.tx*sign,tz=a.tz*sign
    let clear=true
    for(const t of [.25,.5,.75,1]){
      const offset=mount?.arm?.153:mount?.082:.068
      const u=x+tx*(offset+a.length*t),v=z+tz*(offset+a.length*t)
      if(sealDistance(ctx.w,u,v,.38)<.302||!fitsFace(ctx,u,v,.326,mount)||!mount&&underCanopy(ctx,u,v)){
        clear=false
        break
      }
    }
    if(clear)return sign
  }
}

// ATCOP `10 permits blades above the primary signal head. On a narrow
// arcade corner the measured signal mast may be the only clear support.
function signalMount(ctx,p,blades){
  const height=blades.reduce((h,a)=>h+a.h+.036+(a.dead?.203:0),0)
  let best,min=6.742**2
  for(const a of ctx.columns){
    const d=distance(a,p.x,p.z)
    if(d>=min||a.arm&&height>.598||invalid(ctx.used,a.x,a.z,true))continue
    const signs=blades.map(q=>bladeDirection(ctx,q,a.x,a.z,a))
    if(signs.some(s=>!s))continue
    best={x:a.x,z:a.z,signs,mount:a}
    min=d
  }
  return best
}

// A rotation is a world-space heading of the visible normal. Parking
// restrictions face the carriageway, regulatory panels the approaching
// traffic, street-name blades run along the street.
export function panelHeading(p,q,face){
  const {tx,tz,nx,nz}=q
  const parallel=['park','bus','info','clear'].includes(face.type)
  const a=parallel?Math.atan2(-nx,-nz):face.type==='noexit'?Math.atan2(tx,tz):
    Math.atan2(-tx-.078*nx,-tz-.078*nz)
  return a+(noise(p.x,p.z,243)-.5)*.043
}
export function sameFace(a,b){
  if(a.face.type!==b.face.type)return false
  if(a.face.type==='speed')return Math.abs(Math.cos(a.angle-b.angle))>.815
  if(a.face.msg!==b.face.msg)return false
  return Math.cos(a.angle-b.angle)>.793
}
export function signSite(ctx,p,q,items,blades){
  if(sharedStreet(p.x,p.z)&&!blades.length&&items.every(a=>a.face.type==='park'||a.face.type==='clear'))return
  if(libraryTerrace(p.x,p.z)&&!blades.length&&p.boards?.every(a=>a.code.startsWith('RP')))return
  const {w}=ctx
  const {tx,tz,nx,nz,road}=q
  const rural=!(road.flags&128)
  const chevron=items[0]?.face.type==='chevron'
  const marker=items[0]?.face.type
  const peg=marker==='edge'||marker==='bridge'||marker==='hazard'
  const tall=blades.length||items.reduce((h,a)=>h+a.h+.043,0)>.568
  const width=items.reduce((n,a)=>Math.max(n,a.w*.5),0)
  const clearance=rural&&road.speed>64?.603:.309
  const ref=clearance+Math.max(width,.266)
  const local=corridors(ctx,q.approach?q:p)
  const along=(p.x-q.x)*tx+(p.z-q.z)*tz
  const side=(p.x-q.x)*nx+(p.z-q.z)*nz
  const maxShift=peg?5.72:q.approach?16.88:rural?7.26:5.98
  const maxSeal=marker==='edge'?1.659:marker==='bridge'?2.273:marker==='hazard'?5.73:rural?7.45:5.338
  const faces=[]
  for(const a of items){
    const sin=Math.sin(a.angle),cos=Math.cos(a.angle)
    for(const t of [-.5,.5]){
      faces.push({x:.079*sin+cos*a.w*t,z:.079*cos-sin*a.w*t})
      if(a.back)faces.push({x:-.079*sin+cos*a.w*t,z:-.079*cos-sin*a.w*t})
    }
  }
  let best,min=Infinity
  function test(x,z,cost){
    if(cost>=min)return
    if(libraryTerrace(x,z,.171))return
    if(ctx.source&&distance(ctx.source,x,z)>2**2)return
    const shift=distance(p,x,z)
    if(shift>maxShift**2||ctx.islands.some(a=>distance(a,x,z)<(a.maximum+1.702)**2))return
    cost+=Math.sqrt(shift)*(q.approach?.094:.274)
    if(cost>=min)return
    const seal=sealDistance(w,x,z,7.5)
    if(seal<clearance||seal>maxSeal)return
    if(ctx.pads){
      if(padDistance(ctx.pads,x,z)<.113)return
      if(q.approach){
        const u=(x-q.x)*tx+(z-q.z)*tz
        if(u< -3.814||u>2.35||(x-q.x)*nx+(z-q.z)*nz<0)return
      }
    }
    cost+=Math.abs(seal-ref)*.484
    if(cost>=min||invalid(ctx.fixtures,x,z)||invalid(ctx.used,x,z))return
    const space=freeSpace(ctx,local,x,z,width)
    if(!space||!levelFoot(ctx,x,z)||tall&&underCanopy(ctx,x,z))return
    if(peg&&(space.walk||Math.abs(ctx.b.ground(x,z)-ctx.b.ground(q.x,q.z))>.316))return
    if(space.walk)cost+=chevron?2.82:.183
    if(cost>=min)return
    for(const a of faces){
      const u=x+a.x,v=z+a.z
      if(sealDistance(w,u,v,.85)<clearance||!fitsFace(ctx,u,v,.318)||tall&&underCanopy(ctx,u,v))return
      if(width>.7&&!levelFoot(ctx,u,v))return
    }
    if(ctx.pads)for(const u of ctx.used){
      const d=distance(u,x,z)
      if(d<6.55**2&&blades.some(a=>u.blades.some(k=>k.key===a.key)))return
      if(d<2.982**2&&items.some(a=>u.items.some(k=>sameFace(a,k))))return
    }
    const signs=[]
    for(const a of blades){
      const sign=bladeDirection(ctx,a,x,z)
      if(!sign)return
      signs.push(sign)
    }
    cost+=Math.max(0,w.canopy(x,z)-2)*.036
    if(cost>=min)return
    min=cost
    best={x,z,signs,walk:space.walk}
  }
  if(ctx.source){
    const {x,z}=ctx.source
    test(x,z,0)
    for(const [dx,dz,cost] of radial){
      if(cost>=min)break
      test(x+dx,z+dz,cost)
    }
  }
  // A residential corner often has several metres of curved kerb
  // before the straight approach. Give Way posts can stand
  // well upstream of their limit line, near the approach triangle.
  // Accept only an unambiguous AT observation on the incoming verge.
  const e=q.approach?.e
  const setback=e&&q.approach.back-q.approach.distance
  if(!ctx.source&&p.sources?.length===1&&marker==='give'&&
      e&&e.k>=5&&e.k<=7&&e.flags&128&&!(e.flags&1)&&!e.circle&&
      q.hand===1&&road.id===e.id&&Math.abs(road.tx*tx+road.tz*tz)>.96&&
      setback>=1.25&&setback<=8.25&&side>=.2&&side<=3.55){
    // Preserve a clear measured position. Allow a small correction
    // for differences between the AT, seal and footway surveys.
    test(p.x,p.z,0)
    // At a conflict try eight headings from each of the first five
    // rings, at most 1.08 m from this observation.
    if(!best)for(let i=0;i<radial.length;i+=3){
      const [dx,dz,cost]=radial[i]
      if(cost>1.08*.41||cost*2>=min)break
      const back=setback-dx*tx-dz*tz
      if(back<1||back>8.25||side+dx*nx+dz*nz<.25)continue
      test(p.x+dx,p.z+dz,cost*2)
    }
  }
  if(!best||ctx.source){
    // Prefer the exact observation when safe, including small survey
    // offsets behind a bicycle lane. Then walk the near verge, staying
    // on the same corner and avoiding posts on the opposite side.
    if(!q.approach||Math.abs(along)<2.247&&side>.28)
      test(p.x,p.z,Math.abs(side-ref)*.162+.119)
    const originX=q.x+nx*ref,originZ=q.z+nz*ref
    test(originX,originZ,0)
    for(const {along,inset,cost} of offsets){
      if(cost>=min)break
      if(peg&&Math.abs(along)>2.25)continue
      if(q.approach&&(along>2.35||along< -3.814))continue
      test(q.x+tx*along+nx*inset,q.z+tz*along+nz*inset,cost)
    }
  }
  // At a recessed parking row the back kerb can be much farther
  // than the standard search from the through lane. Only look here
  // for an otherwise lost parking sign, preserving all site tests.
  if(!best&&!blades.length&&marker==='park'&&items.every(a=>a.face.type==='park')){
    const r=recessAt(w,p.x,p.z)
    if(r&&r.nx*nx+r.nz*nz>.9){
      const t=(p.x-r.x)*r.tx+(p.z-r.z)*r.tz
      for(const offset of [0,.61,-.61,1.28,-1.28]){
        const u=t+offset,d=backOfBay(r,u)+ref
        if(u>=r.left&&u<=r.right)
          test(r.x+r.tx*u+r.nx*d,r.z+r.tz*u+r.nz*d,Math.abs(offset))
      }
    }
  }
  // The board inventory and lamp survey have different origins.
  // Reuse a measured attachment only on an exact source-panel match.
  if(!blades.length&&items.length===1&&marker==='warn')for(const a of ctx.all.points){
    const panel=a.fixture?.panel
    if(!panel||p.x!==panel[0]||p.z!==panel[1]||p.boards[0]?.code!==panel[2])continue
    const site=columnSite(ctx.b,a)
    if(!site||distance(site,a.x,a.z)>.55**2||invalid(ctx.used,site.x,site.z))continue
    if(faces.some(t=>sealDistance(w,site.x+t.x,site.z+t.z,.85)<clearance))continue
    best={x:site.x,z:site.z,mount:{arm:true,height:panel[3]}}
  }
  if(!items.length&&blades.length&&min>.873){
    const mounted=signalMount(ctx,p,blades)
    if(mounted&&(!ctx.source||distance(ctx.source,mounted.x,mounted.z)<2**2)&&
        (!best||distance(mounted,p.x,p.z)<(2+min)**2))best=mounted
  }
  if(!best)return
  const {x,z}=best
  // A second pole near a long cantilever must avoid the entire blade,
  // including both ends, even when these posts lie in adjoining cells.
  const names=blades.map((a,i)=>({...a,tx:a.tx*best.signs[i],tz:a.tz*best.signs[i]}))
  for(const u of ctx.used){
    const d=distance(u,x,z)
    if(d>6.55**2)continue
    for(let i=names.length-1;i>=0;i--)if(u.blades.some(a=>a.key===names[i].key))names.splice(i,1)
    if(d<2.982**2)for(let i=items.length-1;i>=0;i--)
      if(u.items.some(a=>sameFace(a,items[i])))items.splice(i,1)
  }
  // A duplicated diamond may have been removed after the post moved
  // into the same verge as an older observation. Do not leave its
  // detached advisory speed or operation times on a second pole.
  if(!items.some(a=>a.face.type==='warn'||a.face.type==='priority')){
    for(let i=items.length-1;i>=0;i--)
      if(items[i].face.type==='advice'||items[i].face.type==='schedule')items.splice(i,1)
  }
  if(!names.length&&!items.length)return
  const result={x,z,origin:p,items,blades:names,mount:best.mount,
    walk:best.walk,r:Math.max(width+.527,1.086),head:Math.max(width+.366,.612)}
  if(q.approach&&items.some(a=>['stop','give','rotary'].includes(a.face.type))){
    result.arm=q.approach.e.key
    result.hand=q.hand
  }
  ctx.used.push(result)
  for(const a of names)for(const d of [.49,.978]){
    ctx.fixtures.push({x:x+a.tx*d*a.length,z:z+a.tz*d*a.length,r:.574,head:.33,owner:result})
  }
  return result
}

export function clearDisc(ctx,x,z,tx,tz){
  // The pedestrian crossing is on the high approach beside the cut.
  // Its beacons cannot be lowered onto the service walk in the tunnel.
  if(lowerRoad(x,z,.044))return false
  if(sealDistance(ctx.w,x,z,.71)<.537||invalid(ctx.fixtures,x,z)||invalid(ctx.used,x,z))return false
  if(!levelFoot(ctx,x,z)||!freeSpace(ctx,corridors(ctx,{x,z}),x,z,.2))return false
  for(const t of [-.2,.2])if(sealDistance(ctx.w,x+tz*t,z-tx*t,.47)<.304)return false
  if(ctx.used.some(p=>p.disc&&distance(p,x,z)<2.984**2))return false
  ctx.used.push({x,z,r:1.257,head:.562,items:[],blades:[],disc:true})
  return true
}

// Solve the ordinary supports first. Moving an earlier record while
// choosing it can block a distinct control or bus stop later in the list.
export function clearLandings(ctx,plans){
  const nodes=new Set(ctx.columns.map(a=>a.j))
  const pads=[]
  for(const j of nodes)pads.push(...signalPads(ctx.w,j))
  for(const plan of plans){
    const {site,q}=plan
    // Mast stems and collars have a maximum radius of 55 mm.
    if(!site||site.mount||padDistance(pads,site.x,site.z)>=.113)continue
    // Wide chevrons have two separate feet away from the centre.
    if(site.items[0]?.face.type==='chevron'&&site.items[0].w>1)continue
    const {x,z}=site.origin
    const host=!site.blades.length&&site.items.length===1&&site.items[0].face.type==='ban'&&
      plans.find(({site:a})=>a?.blades.length&&!a.items.length&&!a.mount&&
        distance(a,x,z)<.681**2&&distance(a.origin,x,z)<1.647**2&&padDistance(pads,a.x,a.z)>.113)
    function refit(support){
      const keep=p=>p!==site&&p!==support
      const used=ctx.used.filter(keep),fixtures=ctx.fixtures.filter(f=>keep(f.owner))
      const copy={...ctx,pads,used,fixtures,source:support||site}
      const blades=(support||site).blades
      const hit=signSite(copy,site.origin,q,site.items.slice(),blades.slice())
      if(!hit||hit.items.length!==site.items.length||hit.blades.length!==blades.length)return
      if(support){
        if(distance(support,hit.x,hit.z)>.795**2||distance(site,hit.x,hit.z)>2**2)return
        hit.additional=support.origin
        host.site=null
        ctx.used.splice(ctx.used.indexOf(support),1)
      }
      ctx.used[ctx.used.indexOf(site)]=plan.site=hit
      ctx.fixtures=fixtures
      return true
    }
    // A street-name support can carry one restriction below the blades
    // when it already stands on the observed sign position.
    if(!host||!refit(host.site))refit(null)
  }
  entryPairs(ctx,plans,nodes)
}

// A No Entry disc at the exit of a one-way street faces traffic
// attempting to enter it. On the corner the closest centreline can be
// the through road. Require paired observations either side of a single
// incoming arm and take its local tangent, including any bend at the exit.
function entryPairs(ctx,plans,nodes){
  const entries=[]
  for(const {site} of plans)if(site?.items.length===1&&site.items[0].face.type==='entry')entries.push(site)
  if(entries.length<2)return
  const matches=new Map()
  for(const j of nodes)for(const e of j.in){
    if(!(e.flags&1)||e.internal||e.circle)continue
    const pair=[]
    for(const site of entries){
      const {x,z}=site.origin
      const along=(j.x-x)*e.tx+(j.z-z)*e.tz
      if(along<3||along>j.radius+11.5)continue
      const hit=ctx.w.roadAt(x,z,4.57,r=>r.id===e.id&&(r.flags&1))
      if(!hit||hit.d<hit.road.half-.48)continue
      const {road:r,side}=hit
      const hand=r.flags&8192?-1:1,tx=r.tx*hand,tz=r.tz*hand
      const offset=(site.x-hit.x)*r.tz-(site.z-hit.z)*r.tx
      if(tx*e.tx+tz*e.tz<.77||side*offset<=0||Math.abs(offset)>r.half+3.42)continue
      const copy={...ctx,used:ctx.used.filter(a=>a!==site),fixtures:ctx.fixtures.filter(f=>f.owner!==site)}
      const gap=!(r.flags&128)&&r.speed>64?.603:.309
      const width=site.items[0].w/2
      if(![-width,width].every(d=>{
        const x=site.x+.079*tx+d*tz,z=site.z+.079*tz-d*tx
        return sealDistance(ctx.w,x,z,.85)>=gap&&fitsFace(copy,x,z,.318)&&!underCanopy(ctx,x,z)
      }))continue
      pair.push({site,side:side*hand,along,angle:Math.atan2(tx,tz)})
    }
    for(const a of pair){
      if(!pair.some(b=>a.side*b.side<0&&Math.abs(a.along-b.along)<8))continue
      matches.set(a.site,matches.has(a.site)?null:a.angle)
    }
  }
  for(const [site,angle] of matches)if(angle!==null)site.items[0].angle=angle
}
