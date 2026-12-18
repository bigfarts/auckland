import {noise,mix,clamp} from './world.js'
import {groundAt} from './streetscape-height.js'
import {sealDistance} from './road-footprint.js'
import {trackIndex,trackPoint,trackNear,crossingDistance,railLift,BRIDGE,TUNNEL,TRAM,SERVICE,CROSSOVER,DUAL} from './streetscape-track-grade.js'
import {lynnLocal,nearLynn,trenchSection} from './streetscape-lynn.js'
import {overhead} from './streetscape-track-wire.js'
import {stationTrack} from './station-index.js'
import {coveredTrack} from './station-tunnels.js'
import {junctionWay,junctionStructure,junctionPortal,junctionFront} from './terrain-trench.js'
import {crossings,crossingPatch,crossingLift} from './streetscape-level.js'

// The head is measured between running faces, not rail centres.
// Most of the Auckland network is 1,067 mm gauge. The dock tram and
// MOTAT's dual-gauge route use a different section and running surface.
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const point=(p,d,h=0)=>[p.x+p.nx*d,p.head+h,p.z+p.nz*d]
const joint=0x56473a,web=0x755544
const sleeperTints=[0xbfb7a6,0xb0a895,0xa69f90,0xc2bdb0,0xafa89b]
const timberTints=[0x685244,0x635145,0x675348,0x574234,0x715b47]

function corridor(x,z){
  if(!nearLynn(x,z))return false
  const [u,v]=lynnLocal(x,z)
  if(u< -476||u>394)return false
  const section=trenchSection(u)
  return v<section.n+.21&&v>section.s-.21
}

export function railProfile(b,e,t){
  const p=trackPoint(e,t),{x,z}=p
  const trench=corridor(x,z)
  // Deck centreline and platform are separately walkable structures
  // in New Lynn. The rail continues underneath all four street spans.
  const ground=trench?p.y-.19:b.ground(x,z)
  const tram=e.mask&TRAM
  const bridge=!trench&&!!(e.mask&BRIDGE||p.y-ground>.834)&&!tram
  const tunnel=!trench&&!!(e.mask&TUNNEL||ground-p.y>.968)&&!tram
  const paved=!tram&&b.gradeCrossings?.find(a=>crossingPatch(a,x,z))
  const d=trench||bridge||tunnel?5:paved?0:crossingDistance(b.region,x,z)
  const embed=tram?1:ease((2.21-d)/1.96)
  const y=embed&&b.level===0?groundAt(b,x,z):ground
  const road=embed&&(paved||sealDistance(b.region,x,z,.334)<.075)
  // Keep paved level crossings flush. Fade both the bed and sleepers
  // into the plank/rubber inserts before reaching the actual seal.
  const lift=tram||bridge||tunnel?.328:railLift(b.region,x,z,p.y)
  const ordinary=mix(p.y+.328,y+(paved?.02+crossingLift(paved,x,z):road?.017:.15),embed)
  const head=mix(ordinary,p.y+lift,ease((.328-lift)/.068))
  return {...p,head,ground,embed,trench,bridge,tunnel}
}

function panel(b,a,c,d,h,r,k,col,mat='metal',lo=1,hi=lo){
  const u=a.u*.44,v=c.u*.44,q=Math.hypot(r-d,k-h)*.44
  b.face(mat,col,point(a,d,h),point(c,d,h),point(c,r,k),point(a,r,k),
    [u,0,v,0,v,q,u,q],[lo,lo,hi,hi])
}

function rail(b,a,c,d,service,embed){
  const head=service?0xb2a08c:0xe2dfd4
  if(b.level===2){
    panel(b,a,c,d-.051,0,d+.051,0,head)
    return
  }
  // Curved running head catches sky highlights. The base and vertical
  // web are left oxidised and are occluded under the head overhangs.
  if(!b.level&&!embed){
    panel(b,a,c,d-.075,-.141,d-.01,-.128,joint,'metal',.77,.623)
    panel(b,a,c,d-.01,-.128,d-.01,-.043,web,'metal',.58,.935)
    panel(b,a,c,d+.01,-.043,d+.01,-.128,web,'metal',.935,.58)
    panel(b,a,c,d+.01,-.128,d+.075,-.141,joint,'metal',.623,.77)
  }
  const low=b.level?-.143:-.047
  panel(b,a,c,d-.034,low,d-.034,-.006,web,'metal',.694,1)
  panel(b,a,c,d+.034,-.006,d+.034,low,web,'metal',1,.694)
  if(!b.level){
    panel(b,a,c,d-.034,-.006,d-.024,0,head)
    panel(b,a,c,d-.024,0,d+.024,0,head)
    panel(b,a,c,d+.024,0,d+.034,-.006,head)
  }else panel(b,a,c,d-.034,-.006,d+.034,-.006,head)
}

function formation(b,a,c,service){
  const tint=service?0x897b69:0x989189
  const bed=(d,h)=>[point(a,d,h-a.embed*.106),point(c,d,h-c.embed*.106)]
  const panel=(d,h,r,k,lo,hi)=>{
    const [p,q]=bed(d,h),[s,t]=bed(r,k)
    const u=a.u*.54,v=c.u*.54
    b.face('aggregate',tint,p,q,t,s,[u,d*.54,v,d*.54,v,r*.54,u,r*.54],[lo,lo,hi,hi])
  }
  panel(-1.279,-.191,1.279,-.191,.904,.861)
  panel(-1.719,-.408,-1.279,-.191,.594,.904)
  panel(1.279,-.191,1.719,-.408,.861,.594)
  if(!b.level&&!service){
    // Oil and fine dark ballast between the chairs.
    panel(-.42,-.1904,.42,-.1904,.609,.609)
  }
}

function sleeper(b,p,service,k,half){
  const variant=Math.floor(noise(p.x,p.z,k+718)*5)
  const col=(service?timberTints:sleeperTints)[variant]
  const w=service?.226:.249
  const z=service?1.074:1.127
  const yaw=Math.atan2(-p.nx,-p.nz)
  b.at(p.x,p.head,p.z,yaw,()=>{
    if(b.level){
      b.face('paint',col,[-w*.5,-.151,z],[w*.5,-.151,z],[w*.5,-.151,-z],[-w*.5,-.151,-z])
      return
    }
    const cross=(l,r,h,k)=>{
      const x=w*.445
      b.face('paint',col,[-x,h,l],[x,h,l],[x,k,r],[-x,k,r])
      for(const side of [-1,1]){
        const t=side*x,q=side*w*.5
        const high=side>0?[r,k,l,h]:[l,h,r,k]
        b.face('paint',col,[q,-.205,high[0]],[t,high[1],high[0]],
          [t,high[3],high[2]],[q,-.205,high[2]],null,[.51,.872,.872,.51])
      }
    }
    if(service)cross(z,-z,-.151,-.151)
    else{
      cross(z,.326,-.147,-.147)
      cross(.326,.174,-.147,-.167)
      cross(.174,-.174,-.167,-.167)
      cross(-.174,-.326,-.167,-.147)
      cross(-.326,-z,-.147,-.147)
    }
    for(const side of [-1,1]){
      const l=z*side,t=side*w*.445,q=side*w*.5
      b.face('paint',col,[-q,-.205,l],[q,-.205,l],[t,-.147,l],[-t,-.147,l],null,[.47,.47,.86,.86])
      for(const dir of [-1,1]){
        const d=half*side+dir*.091
        b.face('metal',joint,[-.072,-.14,d+.039],[.072,-.14,d+.039],[.072,-.14,d-.039],[-.072,-.14,d-.039])
        b.face('metal',k%3?0x67422f:0x554536,[-.039,-.131,d+.028],[.039,-.131,d+.028],
          [.039,-.131,d-.028],[-.039,-.131,d-.028])
      }
    }
  })
}

function levelCrossing(b,a,c,centres,tram){
  for(const d of centres){
    // Flangeway and sealed steel edge leave a dark strip of rubber on
    // the gauge side. Do not draw an entire road panel over lane paint.
    panel(b,a,c,d-.092,-.01,d+.092,-.01,0x282927,'paint')
    const s=d>0?-1:1,l=d+s*.094
    panel(b,a,c,l-.011,-.008,l+.011,-.008,tram?0xa8a395:0x70716e)
  }
}

function bridgeDeck(b,a,c){
  const stone=0xb2afa1
  panel(b,a,c,-1.94,-.292,1.94,-.292,stone,'pierFace')
  panel(b,a,c,1.94,-.74,-1.94,-.74,0x928f83,'pierFace',.43)
  for(const s of [-1,1]){
    const k=s*1.94
    panel(b,a,c,k,-.79,k,-.227,stone,'pierFace',.619,.927)
    panel(b,a,c,k-.077,-.227,k+.077,-.227,0xd4cfc3,'pierFace')
    if(b.level<2){
      panel(b,a,c,s*1.016,-1.29,s*1.016,-.74,0x82796d,'pierFace',.772,.438)
      panel(b,a,c,s*1.218,-1.29,s*.814,-1.29,0x6b645b,'pierFace')
    }
  }
  // Stand columns off all traffic lanes below a rail overbridge.
  if(Math.floor(a.u/19.25)===Math.floor(c.u/19.25))return
  const x=(a.x+c.x)*.5,z=(a.z+c.z)*.5,y=(a.head+c.head)*.5
  const h=y-b.ground(x,z)-1.256
  if(h<1.35||sealDistance(b.region,x,z,2.8)<2.53||b.region.roadAt(x,z,1.39,r=>!(r.flags&6))||
     trackNear(b.region,x,z,2.08,y-h-1.256))return
  b.at(x,y-1.266,z,Math.atan2(-a.nx,-a.nz),()=>{
    b.box(0,-.22,0,1.41,.55,3.29,stone,'pierFace',.56)
    b.box(0,-h*.5-.297,0,1.13,h+.22,1.74,0xaba89c,'pierFace',.63)
  })
}

// The caller supplies the enclosing tunnel, platforms and overhead
// equipment. Keep the same track section and stationing inside.
export function undergroundTrack(b,e){
  tracks(b,e,true)
}

function tracks(b,e,underground=false){
  function profile(t){
    if(!underground)return railProfile(b,e,t)
    const p=trackPoint(e,t)
    return {...p,head:p.y+.328,ground:p.y-.19,embed:0,trench:true,bridge:false,tunnel:false}
  }
  const {mask}=e
  const tram=!!(mask&TRAM),service=!!(mask&SERVICE)
  const half=tram?.7515:.5675
  const centres=mask&DUAL?[-half,half-.216,half]:[-half,half]
  const span=b.level===0?4.881:b.level===1?6.347:9.584
  const n=Math.max(1,Math.ceil(e.len/span))
  let a=profile(0)
  const samples=[a]
  for(let i=1;i<=n;i++){
    const c=profile(i/n)
    function split(a,c,depth){
      if(depth===0||c.u-a.u<.261){samples.push(c);return}
      const t=((a.u+c.u)*.5-e.a.u)/e.len
      const q=profile(t)
      if(Math.abs(q.head-(a.head+c.head)*.5)>.017||a.tunnel!==c.tunnel||a.bridge!==c.bridge||
         (a.embed>0||c.embed>0||q.embed>0)&&c.u-a.u>(tram?.965:.668)){
        split(a,q,depth-1);split(q,c,depth-1)
      }else samples.push(c)
    }
    split(a,c,b.level===0?5:2)
    a=c
  }
  for(let j=1;j<samples.length;j++){
    const a=samples[j-1],c=samples[j]
    if(a.tunnel&&c.tunnel)continue
    const x=(a.x+c.x)*.5,z=(a.z+c.z)*.5
    if(!b.covers(x,z))continue
    const embedded=a.embed+c.embed>1.326
    if(!tram&&!embedded){
      formation(b,a,c,service)
      if(a.bridge||c.bridge)bridgeDeck(b,a,c)
    }
    if(embedded)levelCrossing(b,a,c,centres,tram)
    for(const d of centres)rail(b,a,c,d,service,embedded)
  }
  if(tram||b.level===2)return
  // Concrete sleepers on the approach and timber on sidings. Align
  // along the route chain, independent of path segmentation and LOD.
  const pitch=service?.714:.67
  let j=1
  for(let k=Math.ceil(e.a.u/pitch);k*pitch<e.b.u;k++){
    const u=k*pitch,p=trackPoint(e,(u-e.a.u)/e.len)
    if(!b.covers(p.x,p.z))continue
    while(j<samples.length-1&&samples[j].u<u)j++
    const a=samples[j-1],c=samples[j],t=clamp((u-a.u)/(c.u-a.u),0,1)
    if(a.tunnel||c.tunnel||mix(a.embed,c.embed,t)>.362)continue
    if(mask&CROSSOVER&&trackNear(b.region,p.x,p.z,1.68,p.y,e))continue
    p.head=mix(a.head,c.head,t)
    sleeper(b,p,service,k,half)
  }
}

export function railways(b){
  const index=trackIndex(b.region.at(b.cx,b.cz))
  if(!index)return
  b.gradeCrossings??=crossings(b.region,b.cx,b.cz,b.size*.5+32)
  const r=b.size*.5+1
  for(const e of index.sections){
    const {a,b:c}=e
    if(Math.min(a.x,c.x)>b.cx+r||Math.min(a.z,c.z)>b.cz+r||
       Math.max(a.x,c.x)<b.cx-r||Math.max(a.z,c.z)<b.cz-r)continue
    if(e.id===junctionWay){
      coveredTrack(b,e,undergroundTrack)
      junctionStructure(b,e,trackPoint)
      continue
    }
    if(!(e.mask&TRAM)&&(e.mask&TUNNEL&&!nearLynn(a.x,a.z,52)||stationTrack(e))){
      if(junctionPortal(e))junctionFront(b,e)
      coveredTrack(b,e,undergroundTrack)
      continue
    }
    tracks(b,e)
    overhead(b,e)
  }
}
