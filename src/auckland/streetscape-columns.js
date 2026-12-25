// The pole survey predates some of the measured kerb and footpath
// changes. Resolve the mast once for the lamp, cable endpoints, bus
// stops and traffic signs. Auckland Transport Code of Practice `19.5
// gives 700 mm kerb-to-column and a 1.5 m clear pedestrian passage.
import {clamp,nearSegment} from './world.js'
import {signalColumns} from './traffic-lights.js'
import {sealDistance} from './road-footprint.js'
import {vergeLanes,vehicleAccess,accessPaths} from './streetscape-access.js'
import {underCanopy} from './streetscape-cover.js'
import {survey,unsuitable,harbourLamp} from './streetscape-survey.js'
import {restoredWalks} from './streetscape-walkway.js'
import {libraryTerrace} from './streetscape-lorne.js'
import {tauraLocal,tauraPaths} from './terrain-taurarua.js'
import {nearPakuranga,pakurangaAxes,pakurangaStart,pakurangaEnd} from './terrain-pakuranga.js'

const cells=new WeakMap(),candidates=new WeakMap(),sites=new WeakMap()
const distance=(a,x,z)=>(a.x-x)**2+(a.z-z)**2
const gap=(a,x,z)=>nearSegment(x,z,a.ax,a.az,a.bx,a.bz)
// The upper part of Puhi Huia Road is pedestrian-priority. Use its
// surveyed seal as the guide so the pole moves beyond the concrete
// footpath when both the footpath and shared road are in range.
const road=r=>!(r.flags&6)&&(r.k>=2&&r.k<=8||r.k===16||r.id===590305700)
const walk=r=>!(r.flags&6)&&r.k>=11&&r.k<=14
const solid=new Set([4,15,16,20,21,22,23,24,25,26,27,29,32,34,45])
const column=p=>p.k===4||p.k===15||p.k===16
const reach=60

// Federal Street's two covered crossings have soffit lights under the
// bridge. Keep a free-standing pole or its projecting arm out of the
// two measured spans, including columns adjusted sideways at an awning.
function coveredCrossing(x,z){
  return x>=1099.6&&x<=1112.8&&z>=-805.2&&z<=-797||
    x>=1107.2&&x<=1120.8&&z>=-827&&z<=-817.2
}

function environment(source,x,z){
  const w=source.region
  const s=w.at(x,z)
  if(!s)return
  let map=cells.get(s)
  if(!map){map=new Map();cells.set(s,map)}
  const ox=Math.floor(x/reach)*reach,oz=Math.floor(z/reach)*reach
  const key=ox*2097152+oz
  if(map.has(key))return map.get(key)
  const b={region:w,ox,oz,size:reach,cx:ox+reach*.5,cz:oz+reach*.5,ground:source.ground}
  const all=survey(b,24)
  const fixed=[]
  let signals=false
  for(const p of all.points){
    if(p.k===1)signals=true
    if(!solid.has(p.k))continue
    const r=p.k===16?2.48:p.k===27?2.06:p.k===22?1.27:column(p)?1.359:.679
    fixed.push({p,r})
  }
  if(signals)for(const p of signalColumns(b,8))fixed.push({p,r:1.187})
  for(const p of w.trees(b.cx,b.cz,reach*.5+9))if(p.h>2.1)
    fixed.push({p,r:clamp(p.h*.052,.321,1.144)+.179})
  const barriers=all.lines.filter(a=>a.k>=4&&a.k<=10)
  const ctx={w,b,fixed,barriers,paths:accessPaths(b,8)}
  map.set(key,ctx)
  return ctx
}

function footprint(w,p){
  const streets=[]
  for(const r of w.segments(p.x,p.z,14)){
    if(r.flags&6||gap(r,p.x,p.z)>(r.half+8.5)**2)continue
    if(vehicleAccess(r))streets.push({r,d:r.half+.276})
    else if(r.k===11||r.k===17)streets.push({r,d:r.half+.347})
    else if(r.k>=12&&r.k<=14){
      streets.push({r,d:0})
      for(const lane of restoredWalks(w,r))streets.push({r:lane,d:0})
    }
    else if(road(r)){
      streets.push({r,d:r.half+.271})
      if(r.flags&768)for(const a of vergeLanes(r))streets.push({r:a,d:0})
    }
  }
  return streets
}

function clear(b,ctx,streets,p,x,z,gapToKerb,path,avoid){
  const {w}=ctx
  if(libraryTerrace(x,z,.214)||p.k===4&&coveredCrossing(x,z))return false
  if(avoid&&avoid(x,z))return false
  for(const {r,d} of streets)if(gap(r,x,z)<(d||path)**2)return false
  if(sealDistance(w,x,z,1.26)<gapToKerb)return false
  for(const {p:a,r} of ctx.fixed){
    if(a===p||distance(a,x,z)>=r*r)continue
    // A surveyed street light on a distribution pole is a bracket,
    // not a second freestanding mast occupying the same footprint.
    if(p.k===15&&a.k===4&&'note' in a&&distance(p,a.x,a.z)<1.056**2)continue
    return false
  }
  for(const e of ctx.barriers)if(gap(e,x,z)<(e.k===7?.846:.415)**2)return false
  for(const e of ctx.paths)if(gap(e,x,z)<(e.half+.236)**2)return false
  if(unsuitable(b,x,z,p.k===15?.356:.272)||underCanopy(ctx,x,z))return false
  const y=b.ground(x,z)
  if(w.motorways?.obscures(x,z,y,p.h||8,.524))return false
  const below=nearPakuranga(x,z)&&w.bridges?.pakuranga?.size
  const deck=w.bridges?.at(x,z,y,null,below?3.808:.91)
  // The Rā Hihi Super T beams occupy the upper 1.7 m of the void
  // above Reeves Road. Reserve clearance to the lantern as well.
  if(deck?.route?.pakuranga&&deck.height-y<(p.h||8)+1.984)return false
  if(deck&&deck.height-y<(p.h||8)+.328)return false
  return true
}

const stations=[]
for(const along of [0,.672,-.672,1.379,-1.379,2.278,-2.278,3.279,-3.279,4.34,-4.34])
  for(const inset of [.918,1.288,1.708,2.196,2.582,3.157,3.698,4.284]){
    const cost=along**2+(inset-.9)**2
    stations.push({along,inset,cost})
  }
stations.sort((a,b)=>a.cost-b.cost)

// The point survey has no separate elevation for a light on an
// overbridge. Keep lights beside genuine lower roads or paths there when
// headroom permits. Motorway masts belong to the viaduct pass. On local
// bridges place surveyed posts on the same interpolated parapet as the
// bridge mesh, including footbridges adjacent to a main deck.
function deckColumn(b,p){
  const w=b.region,{x,z}=p,h=b.ground(x,z)
  const deck=w.bridges?.at(x,z,h,null,2.059)
  if(!deck||deck.height<h+1.11)return
  const {route}=deck
  if(route.pakuranga)return false
  if(deck.freeway&&route.k===1&&route.flags&2&&
    Math.abs(Math.abs(deck.off)-deck.radius)<2.181)return false
  const under=w.roadAt(x,z,1.343,r=>!(r.flags&6)&&(road(r)||walk(r)))
  if(under&&h>-.17&&deck.height-h>(p.h||8)+.57)return
  if(deck.freeway||route.id===8371382||route.pink||route.k===1)return false
  const key=Math.floor(x/60)*32768+Math.floor(z/60)
  const segments=w.bridges.cells?.get(key)
  let best=null,cost=Infinity
  for(const {a,b:end,tx,tz,d,route:r} of segments||[]){
    if(r!==route)continue
    const t=clamp(((x-a.x)*tx+(z-a.z)*tz)/d,0,1)
    const u=a.x+(end.x-a.x)*t,v=a.z+(end.z-a.z)*t
    const error=(u-x)**2+(v-z)**2
    if(error>=cost)continue
    const side=Math.sign((x-u)*tz-(z-v)*tx)||1
    const nx=(a.nx+(end.nx-a.nx)*t)*side,nz=(a.nz+(end.nz-a.nz)*t)*side
    const offset=r.half+(r.k<10?.181:-.029)
    const q={x:u+nx*offset,z:v+nz*offset,nx,nz,
      deck:a.y+(end.y-a.y)*t+.052,road:r.k<10?r:null}
    if((x-q.x)**2+(z-q.z)**2>2.441**2||
       w.motorways?.obscures(q.x,q.z,q.deck,p.h||8,.43))continue
    best=q;cost=error
  }
  return best||false
}

function resolve(b,p,avoid){
  const w=b.region
  // Rā Hihi has paired centre-barrier lights over the approaches.
  // The former ramp lines have no separate side-mounted lamps.
  if(p.road?.name==='Rā Hihi'&&w.bridges?.pakuranga?.size){
    const a=pakurangaAxes(p.x,p.z)
    if(a&&a.u>=pakurangaStart-1.92&&a.u<=pakurangaEnd+1.92)return
  }
  if(p.k===4&&(harbourLamp(p.x,p.z)||coveredCrossing(p.x,p.z)))return
  if(p.k===4&&!p.road){
    const mount=deckColumn(b,p)
    if(mount!==undefined)return mount||undefined
  }
  const ctx=environment(b,p.x,p.z)
  if(!ctx)return
  const inferred=!!p.road,pole=p.k===15
  const near=inferred?null:w.roadAt(p.x,p.z,7.1,road)
  const street=p.road||near?.road
  const lane=street?null:w.roadAt(p.x,p.z,4.29,walk,true)
  const guide=street||lane?.road
  const sign=inferred?1:Math.sign(near?.side||lane?.side)||1
  const nx=inferred?p.nx:guide?guide.tz*sign:1
  const nz=inferred?p.nz:guide?-guide.tx*sign:0
  if(p.k===16){
    if(unsuitable(b,p.x,p.z,.862))return
    return {x:p.x,z:p.z,nx,nz,road:street}
  }
  let attached=false
  if(!inferred)for(const {p:a} of ctx.fixed){
    if(p===a||!('note' in a)||distance(a,p.x,p.z)>1.056**2)continue
    if(p.k===4&&a.k===15)return
    if(pole&&a.k===4)attached=true
  }
  const streets=footprint(w,p)
  const acceptable=(x,z,relax=false)=>{
    if(inferred&&w.canopy(x,z)>6.74)return
    if(!clear(b,ctx,streets,p,x,z,pole&&!attached?.434:.891,relax?.693:.911,avoid))return
    return {x,z,nx,nz,road:street,attached,light:!pole||sealDistance(w,x,z,1)>.89}
  }
  // Keep an independently observed shaft at its actual site when
  // it passes the fallback footway test. All other clearances still apply.
  const initial=acceptable(p.x,p.z,!!p.fixture)
  if(initial)return initial
  if(!guide)return
  const along=near||lane
  const delta=inferred?-.918:guide.half-Math.abs(along.side)
  const x=p.x+nx*delta,z=p.z+nz*delta
  // Keep the surveyed chainage for cables and pole-mounted lamps.
  // Where the footway leaves only a narrow berm, permit a smaller
  // transverse adjustment before considering a move along the road.
  let best,score=Infinity
  const budget=inferred?9.84:28.6
  for(const {along:t,inset:d,cost} of stations){
    if(inferred&&cost>=score)break
    const shift=(delta+d)**2+t*t
    if(shift>budget)continue
    const weight=inferred?cost:shift+t*t*.677
    if(weight>=score)continue
    const a=x+nx*d-nz*t,c=z+nz*d+nx*t
    const q=acceptable(a,c)
    if(q){best=q;score=weight}
  }
  if(!best&&!inferred){
    const kept=acceptable(p.x,p.z,true)
    if(kept)return kept
    for(const {along:t,inset:d} of stations){
      if((delta+d)**2+t*t>budget)continue
      const q=acceptable(x+nx*d-nz*t,z+nz*d+nx*t,true)
      if(q)return q
    }
  }
  return best
}

function candidate(b,p){
  if(!candidates.has(p))candidates.set(p,resolve(b,p))
  return candidates.get(p)
}

// Two original measurements can project to the same gap between an
// awning and a driveway. Choose the smaller displacement, independently
// of which section was built first. Retain cable supports preferentially.
function selected(b,p,q){
  if(!q||p.k!==4)return q
  const shift=distance(q,p.x,p.z)
  for(const {p:a} of environment(b,p.x,p.z).fixed){
    if(p===a||!('note' in a)||a.k!==4&&a.k!==15||distance(a,q.x,q.z)>7.021**2)continue
    const other=candidate(b,a)
    if(!other||distance(other,q.x,q.z)>=1.652**2)continue
    const cost=distance(other,a.x,a.z)
    if(a.k===15||cost<shift||cost===shift&&(a.x<p.x||a.x===p.x&&a.z<p.z))return
  }
  return q
}

export function columnSite(b,p){
  if(!sites.has(p))sites.set(p,selected(b,p,candidate(b,p)))
  return sites.get(p)
}

export function infillSite(b,point,avoid){
  // Tāmaki Drive runs parallel to the inland steps at Point Resolution.
  // A kerb fit here can leave a post directly in the run-out. Move the
  // unmeasured spacing point along the road and fit it to the berm again.
  if(point.road?.id===119880449){
    const stairs=tauraPaths.get(223210052),foot=stairs.rows.at(-1)
    const [u,v]=tauraLocal(point.x,point.z),[end,landing]=tauraLocal(foot.x,foot.z)
    if(Math.abs(u-end)<stairs.half+3.14&&Math.abs(v-landing)<3.8){
      const d=landing+5.47-v,r=point.road
      point={...point,x:point.x-r.tx*d,z:point.z-r.tz*d}
    }
  }
  return resolve(b,point,avoid)
}
