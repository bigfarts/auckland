import {trackNear} from './streetscape-track-grade.js'
import {lens} from './signals.js'
import {stopDistance} from './traffic-controls.js'
import {streetNodes} from './intersection.js'
import {measuredApproach} from './streetscape-control-survey.js'
import {signalPads,padDistance} from './streetscape-signal-pads.js'
import {sealDistance} from './road-footprint.js'
import {vehicleAccess} from './streetscape-access.js'
import {roadLevel,gullySignalPhase} from './junctions.js'
import {gullyApproach,gullyPoint,gullyMasts,islandHeight} from './terrain-gully.js'

const coal=0x202221,rubber=0x121616
const yellow=0xe9b21e,metal=0x898f8c,edge=0xdadacc,fastener=0x3d4748
function lantern(b,x,y,phase,large=false,twin=false){
  const r=large?.15:.10
  const w=r*(twin?8.27:4.86),h=r*11.99
  const medium=b.level<2,fine=b.level===0
  const z=medium?.259:.178
  b.box(x,y,.081,w,h,.105,coal)
  if(medium){
    b.box(x,y,.139,w-.011,h-.011,.014,edge)
    b.box(x,y,.149,w-.039,h-.039,.017,rubber)
    b.box(x,y,.13,r*(twin?6.38:2.97),r*9.47,.194,0x323834)
    for(const s of [-1,1])b.box(x,y+s*r*4.88,.03,r*2.2,.072,.142,fastener,'metal')
  }
  // The supplementary right-turn bank shares the controller phase of
  // the approach. Do not invent a protected interval absent in traffic.
  for(let k=0;k<(twin?2:1);k++)for(let i=0;i<3;i++){
    const cx=x+(twin?(k-.5)*3.41*r:0)
    const height=y+(1-i)*3.12*r
    if(medium){
      b.pipe([cx,height,.223],[cx,height,.247],r*1.248,rubber,'paint',r*1.164,fine?22:10,false)
      const count=fine?16:6
      const hood=(j,d)=>{
        const a=-.23+(Math.PI+.46)*j/count
        return [cx+(1.16-d*.033)*r*Math.cos(a),height+(1.16-d*.033)*r*Math.sin(a),
          .24+d*r*(1.237+.698*Math.sin(a))]
      }
      for(let j=0;j<count;j++){
        b.face('paint',0x202525,hood(j,0),hood(j,1),hood(j+1,1),hood(j+1,0))
        if(fine)b.face('paint',0x101213,hood(j+1,0),hood(j+1,1),hood(j,1),hood(j,0))
      }
    }else b.box(cx,height,.15,r*2.26,r*2.25,.044,0x101211)
    lens(b,cx,height,z,r,phase,i,k)
  }
}
function pedestrian(b,phase,side){
  b.at(.161*side,2.413,-.136,Math.PI*.5*side,()=>{
    b.box(0,0,0,.323,.564,.189,0x2b2e2b)
    for(let i=0;i<2;i++){
      const h=.131-i*.263
      b.box(0,h,.099,.244,.247,.028,0x111314)
      b.box(0,h+.127,.17,.261,.017,.146,rubber)
      lens(b,0,h,.119,.11,phase,3+i)
    }
    b.box(-.136,-1.324,-.055,.153,.246,.142,yellow)
    b.pipe([-.136,-1.317,.015],[-.136,-1.317,.03],.052,0x343636,'metal',.049,12)
    b.pipe([-.136,-1.317,.03],[-.136,-1.317,.036],.034,0xb5b6aa,'metal',.031,12)
  })
}
// Tapered gooseneck with back-to-back lanterns on the same sleeve.
function cantilever(b,arm,phase,r){
  const bend=.958,slope=.211
  const count=b.level?4:8
  let start=[0,4.34,0]
  for(let i=1;i<=count;i++){
    const t=(Math.PI*.5-slope)*i/count
    const end=[bend*(1-Math.cos(t)),4.34+bend*Math.sin(t),0]
    b.pipe(start,end,r,metal,'metal',r,b.level?7:12,false)
    start=end
  }
  b.pipe(start,[arm,6.038,0],r,metal,'metal',.063,b.level?7:12,false)
  b.pipe([arm,5.811,0],[arm,7.302,0],.075,metal,'metal',.061,9)
  b.pipe([arm,7.302,0],[arm,7.471,0],.079,yellow,'paint',.071,9)
  for(const sign of [-1,1])b.at(arm,6.339,sign*.054,sign<0?Math.PI:0,()=>{
    lantern(b,0,0,phase,true,true)
  })
}
const radius=arm=>arm?.133:.071
const footing=arm=>radius(arm)+.056
function column(b,x,y,z,angle,phase,arm,side,walk=true,measured=false){
  const high=arm!==0,top=high?7.022:4.12
  b.at(x,y,z,angle,()=>{
    const r=radius(arm)
    const curved=measured&&high
    b.pipe([0,-.278,0],[0,curved?4.34:top,0],r,high?metal:yellow,'metal',high?.088:.062,b.level?7:12)
    if(curved)b.pipe([0,.222,0],[0,2.929,0],.137,yellow,'paint',.107,10,false)
    // The lantern is offset from the pole. Its brackets also need to
    // span that gap on distant poles seen from a hill or a long street.
    for(const h of [2.765,3.791])b.box(side*.17,h,.014,.43,.068,.088,metal,'metal')
    if(b.level<2){
      b.pipe([0,.01,0],[0,.231,0],footing(arm),fastener,'metal',r+.026,12)
      if(!curved)b.pipe([0,top,0],[0,top+.089,0],r*.87,0x515358,'metal',r*.69,9)
      if(high&&!curved){
        for(let i=0;i<5;i++)b.box(0,4.78+i*.27,.117,.11,.026,.146,fastener,'metal')
      }
      if(walk)pedestrian(b,phase,side)
    }
    lantern(b,side*.309,3.275,phase,false,measured&&side<0)
    if(curved)cantilever(b,arm,phase,.088)
    else if(arm){
      b.pipe([0,6.885,0],[arm+.24*side,6.979,0],.108,metal,'metal',.078,8)
      b.pipe([0,5.846,0],[1.676*side,6.91,0],.059,metal,'metal',.046,8)
      b.pipe([arm,6.962,-.024],[arm,5.71,-.024],.055,fastener,'metal',.051,7)
      lantern(b,arm,6.271,phase,true)
    }
    b.hit(0,0,r*2,r*2)
  })
}
// A corner tangent inferred from two street widths can still fall in
// the curve of the carriageway. Search along the approach first, then
// move back under the awning only when there is room at every height.
const offsets=[]
for(const shift of [0,.66,-.66,1.32,-1.32,2.1,-2.1,3.1,-3.1,4.3,-4.3,5.6,-5.6,7.3,-7.3,8.7,10.7,12.6])
  for(const setback of [.626,.946,.473,1.319,1.708,2.229,3.105,4.409])
    offsets.push({shift,setback,cost:Math.abs(shift)*.43+Math.abs(setback-.626)*.96})
offsets.sort((a,b)=>a.cost-b.cost)
// The kerb can sit beyond an adjacent turn pocket, especially where
// several one-way records share the same connected carriageway. Only
// use a farther kerb if there is uninterrupted seal back to the lane.
const outer=[]
for(const shift of [0,.39,-.39,1.01,-1.01,2.46,-2.46,3.78,-3.78,5.3,7.2,8.9])
  for(let step=0;step<30;step++){
    const setback=.416+step*.425
    outer.push({shift,setback,cost:7+Math.abs(shift)*.7+Math.abs(setback-.626)})
  }
// At a bridge abutment the measured stop line can sit over a void.
// Only after both near kerbs fail, seek the matching downstream corner.
for(const along of [-1.8,-3.06,-4.34,-5.93,-7.3,-8.67,-10.38,-12.2,-14.1,-16.33,-18.62])
  for(let i=0;i<27;i++){
    const setback=.541+i*.419
    outer.push({along,setback,cost:27-along*.59+setback})
  }
outer.sort((a,b)=>a.cost-b.cost)
function continuous(w,e,x,z,side,left,edge){
  for(let d=edge+.257;d<Math.abs(left)-1.2;d+=.614){
    if(sealDistance(w,x-d*side*e.tz,z+d*side*e.tx,.15)>.06)return false
  }
  return true
}
const walking=a=>!(a.flags&6)&&a.k>=12&&a.k<=14
const crossing=a=>!(a.flags&6)&&a.k===17
const cycleway=a=>!(a.flags&6)&&a.k===11

// Test only short moves on the same pavement, closest to the origin
// first. Keep the original mast on confined sites with no clear option.
const nearby=[]
for(let i=-8;i<=8;i++)for(let j=-4;j<=4;j++){
  const shift=i*.33,setback=j*.255
  const cost=.62*Math.hypot(shift,setback)+.31*Math.abs(setback)
  if(cost)nearby.push({shift,setback,cost})
}
nearby.sort((a,b)=>a.cost-b.cost)
const anchorCache=new WeakMap(),pavement=new WeakMap()
function anchor(b,j,e,avoid=null,expand=false,move=null){
  if(!move&&!avoid&&!expand&&anchorCache.has(e))return anchorCache.get(e)
  const w=b.region
  const back=move?(j.x-move.x)*e.tx+(j.z-move.z)*e.tz:stopDistance(e,j)-1.47
  const ref=roadLevel(w,j.x,j.z,e)
  const lateral=move?((move.x-j.x)*e.tz-(move.z-j.z)*e.tx)*move.side:e.width*.5
  const pads=move&&signalPads(w,j)
  const tries=move?nearby:expand?outer:offsets
  const overhead=(j.branch||j.midblock)&&e.width>=13.74&&e.n>=4
  let best,min=Infinity
  // On constrained single-way approaches the left edge can be a
  // splitter or a vertical drop. Check the opposite kerb from the same
  // stop line before omitting a lamp from the driver’s approach.
  for(const side of move?[move.side]:[1,-1])for(const {shift,setback,cost,along:far} of tries){
    if(cost>=min)break
    const along=far??back+shift,left=(lateral+setback)*side
    if((along<.72&&!far)||along>23.75)continue
    const x=j.x-e.tx*along+e.tz*left,z=j.z-e.tz*along-e.tx*left
    if(avoid?.some(q=>q!==move&&(q.x-x)**2+(q.z-z)**2<2.15))continue
    const edge=sealDistance(w,x,z,3.11)
    if(edge<.412||edge>3.1)continue
    let bias=cost+Math.abs(edge-.629)*.753+(!move&&side<0?4.731:0)
    if(move){
      // Prefer a button within 350 mm of the warning band and less
      // than 1 m from the kerb face (NZTA RTS 14, section 6.4).
      if(edge>1)bias+=.55
      if(bias>=min)continue
      const gap=padDistance(pads,x,z)
      if(gap<footing(move.arm)+.055)continue
      bias+=Math.min(1,Math.max(0,gap-.35)*3.1)
    }
    if(bias>=min||w.blocked(x,z,.341)||w.roadAt(x,z,.301,vehicleAccess))continue
    // Tactile paving marks the path a pedestrian follows into the
    // crossing. Prefer an adjacent verge even on a wide paved corner.
    if(w.roadAt(x,z,.203,cycleway)||w.roadAt(x,z,.729,crossing,true))continue
    const route=w.roadAt(x,z,1.56,walking,true)
    if(route){
      if(route.d<.535)continue
      bias+=Math.max(0,1.39-route.d)*2.53
      if(bias>=min)continue
    }
    if((expand||move)&&!continuous(w,e,x,z,side,left,edge))continue
    const y=b.ground(x,z)
    if(y<=0||Math.abs(y-ref)>2.8||trackNear(w,x,z,2.25,y)||w.motorways?.obscures(x,z,y,4.16,.46))continue
    // Reject a base balanced on a retaining wall, or above a lower deck.
    let ok=true
    for(const [dx,dz] of [[.441,0],[0,.441],[-.441,0],[0,-.441]])
      if(Math.abs(y-b.ground(x+dx,z+dz))>.154){ok=false;break}
    if(!ok)continue
    const cantilever=move?move.arm:overhead&&side>0||expand&&Math.abs(left)>6.86
    let arm=cantilever?Math.min(6.41,Math.abs(left)-1.23):0
    for(let d=0;d<=arm+.17;d+=.54){
      const u=x-side*d*e.tz,v=z+side*d*e.tx
      if(w.blocked(u,v,.216)||trackNear(w,u,v,1.87,y)||w.motorways?.obscures(u,v,y,7.05,.43)){arm=0;break}
    }
    if(move?.arm&&!arm)continue
    const phase=j.offset+(e.axis?24:0)
    min=bias
    best={x,z,side,angle:Math.atan2(-e.tx,-e.tz),phase,arm:arm*side,e,j}
  }
  if(!best&&!expand&&!move)best=anchor(b,j,e,avoid,true)
  if(!move&&!avoid&&!expand)anchorCache.set(e,best)
  return best
}
export function* signalColumns(b,pad=0){
  const entries=[]
  for(const j of streetNodes(b,29+pad)){
    if(!j.gate)continue
    for(const e of j.in){
      if(e.internal||e.flags&6)continue
      const plan=measuredApproach(j,e)
      if(plan){
        const angle=Math.atan2(-e.tx,-e.tz),phase=j.offset+(e.axis?24:0)
        for(const p of plan.masts)entries.push({...p,j,e,phase,angle,measured:true})
        continue
      }
      const p=anchor(b,j,e)
      if(p)entries.push(p)
    }
  }
  // Cross-sheet conflict resolution must not depend on insertion order.
  const crowded=p=>entries.some(q=>q!==p&&(p.x-q.x)**2+(p.z-q.z)**2<1.372**2&&
    (q.e.width>p.e.width||q.e.width===p.e.width&&q.e.key<p.e.key))
  const clear=[],adjust=[]
  for(const p of entries)(crowded(p)?adjust:clear).push(p)
  adjust.sort((a,b)=>b.e.width-a.e.width||(a.e.key<b.e.key?-1:a.e.key>b.e.key?1:0))
  for(const p of adjust){
    if(clear.some(q=>q.phase===p.phase&&p.e.tx*q.e.tx+p.e.tz*q.e.tz>.89&&
      (q.x-p.x)**2+(q.z-p.z)**2<9))continue
    const shifted=anchor(b,p.j,p.e,clear)
    if(shifted)clear.push(shifted)
  }
  // Resolve competition for a corner first. Cache the short move,
  // but recheck nearby columns when the next block shares the site.
  for(let i=0;i<clear.length;i++){
    const p=clear[i]
    if(p.measured)continue
    if(!pavement.has(p)){
      const pads=signalPads(b.region,p.j)
      const overlap=padDistance(pads,p.x,p.z)<footing(p.arm)+.022
      const target=overlap&&anchor(b,p.j,p.e,null,false,p)
      pavement.set(p,target||p)
    }
    const q=pavement.get(p)
    if(q===p)continue
    clear[i]=clear.some(a=>a!==p&&(a.x-q.x)**2+(a.z-q.z)**2<2.15)?
      anchor(b,p.j,p.e,clear,false,p)||p:q
  }
  for(const p of clear){
    if(p.x<b.ox-pad||p.z<b.oz-pad||p.x>=b.ox+b.size+pad||p.z>=b.oz+b.size+pad)continue
    yield p
  }
}
export function trafficLights(b){
  const span=b.region.bridges?.surveyed
  for(const {x,z,angle,phase,arm,side,j,e,measured} of signalColumns(b)){
    if(span&&gullyApproach(j.x,j.z,e.id))continue
    column(b,x,b.ground(x,z)+.121,z,angle,phase,arm,side,true,measured)
  }
  // The road surface and its raised islands supply the base of each
  // mast. Walking controls belong on the separate cycleway below.
  if(!span||!b.covers(1743,-127))return
  for(const [u,v,angle,side,arm,ramp] of gullyMasts){
    const [x,y,z]=gullyPoint(u,v,islandHeight(u,v))
    column(b,x,y,z,.58276+angle,gullySignalPhase()+ramp*24,arm*side,side,false)
  }
}
