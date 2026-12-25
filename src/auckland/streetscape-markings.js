import {priorityStop,prioritySurvey} from './priority.js'
import {observedYield,observedRamp} from './streetscape-turn-paint.js'
import {observedPointers} from './streetscape-pointers.js'
import {controlCentre} from './streetscape-control-line.js'
// World-space road paint. Use the same directed approaches as the traffic
// graph. Positive local y is back up the approach and x < 0 is the near lane.
import {edenBreaks,edenMedians,edenMedian,edenPitch,edenPanels,edenRoad,edenHydrant,medianSpacing} from './streetscape-eden.js'
import {surveyedTurns,turnMask,turnPitch,turnCount,turnShapes,separatorTail} from './streetscape-arrows.js'
import {sealDistance} from './road-footprint.js'
import {acrossMerge} from './streetscape-merge.js'
import {usableRoad} from './streetscape-access.js'
import {busStop} from './streetscape-stops.js'
import {closest,controlAt,junctions,stopCode,stopDistance,survey,verge} from './streetscape-survey.js'
import {surveyGroups} from './streetscape-names.js'
import {measuredApproach,surveyTables} from './streetscape-control-survey.js'
import {splitters,islandSurface,turningFan,medianApproaches,medianGuide} from './streetscape-splitters.js'

const tar='#ff0000',white='#ff00ff',yellow='#ffffff',green='#ffff00'
const beacon=p=>p.boards.some(a=>a.code==='PW 65')
const controlled=p=>p.boards.some(a=>stopCode(a.code))
const valid=e=>!e.over&&!e.internal&&!(e.flags&70)

// The merged survey gives a lane count without a direction split. A
// three-lane undivided arterial commonly has a turning median between
// two running lanes. Do not put a line down the centre of a vehicle path.
// Five-lane approaches keep the two through lanes per side of the spine.
export function lanesAcross(w,n,flags,name,id){
  if(edenRoad(id))return {count:4,pitch:edenPitch,median:edenMedian,left:w*.5,single:false}
  const single=!!(flags&1)
  const count=single||n<2?n:n-n%2
  const left=name==='Karangahape Road'?Math.min(w*.5,6.67):w*.5
  const flush=n===3&&!single&&w>=9.24&&flags&128&&!(flags&16)&&left>4.5
  const median=flush?Math.min(.794,(left-3.18)*.437):0
  const pitch=Math.min(name==='Karangahape Road'?3.27:3.36,(left-median)*2/count)
  return {count,pitch,median,left,single}
}

// White, 2:1 diagonal hatch inside the solid boundary of a flush median.
export function medianLine(g,item,median){
  const {x,z,p,speed}=item
  const step=speed>80?20:speed>50?14:8
  const lineWidth=speed>80?1.2:speed>50?.9:.6
  const width=lineWidth*Math.sqrt(5)
  let d=0
  let next=step*.5
  for(let i=2;i<p.length;i+=2){
    const ax=x+p[i-2]*.05,az=z+p[i-1]*.05
    const dx=x+p[i]*.05-ax,dz=z+p[i+1]*.05-az
    const length=Math.hypot(dx,dz)
    if(length<.009)continue
    const tx=dx/length,tz=dz/length
    for(;next<d+length;next+=step){
      const t=next-d
      if(t<2*median+width*.5||t>length-2*median-width*.5)continue
      g.save()
      orient(g,ax+tx*t,az+tz*t,tx,tz)
      g.transform(1,2,0,1,0,0)
      mark(g,white,-median,-width*.5,median*2,width)
      g.restore()
    }
    d+=length
  }
}

// Four lanes plus a hatched central reserve on the St Albans stretch.
// The paired green and white lines break on the approach to side streets.
// Each interval is measured along the road, not in canvas pixels.
export function edenPaint(g,item){
  if(!edenRoad(item.id))return false
  const {x,z,p}=item
  const side=edenPitch+edenMedian
  for(let i=2;i<p.length;i+=2){
    const ax=x+p[i-2]*.05,az=z+p[i-1]*.05
    const dx=x+p[i]*.05-ax,dz=z+p[i+1]*.05-az
    const len=Math.hypot(dx,dz)
    if(dz<.1)continue
    const tx=dx/len,tz=dz/len
    const d=u=>(u-az)/tz
    g.save()
    g.transform(tx,tz,tz,-tx,ax,az)
    for(const [lo,hi] of edenMedians){
      if(hi<az||lo>az+dz)continue
      const l=Math.max(0,d(lo)),r=Math.min(len,d(hi))
      for(const s of [-1,1])mark(g,white,l-.025,s*edenMedian-.055,r-l+.05,.11)
      for(const u of [lo,hi])if(u>=az&&u<az+dz)
        mark(g,white,d(u)-.056,-edenMedian,.112,2*edenMedian)
      const gap=medianSpacing(lo,hi)
      for(let mid=lo+gap*.5;mid<hi;mid+=gap){
        if(mid<az||mid>=az+dz)continue
        g.save()
        g.transform(1,0,2,1,d(mid),0)
        mark(g,white,-.671,-edenMedian,1.342,edenMedian*2)
        g.restore()
      }
    }
    for(let k=0;k<2;k++){
      const s=k===1?1:-1
      const y=side*s
      const breaks=edenBreaks[k]
      function pair(l,r){
        if(r<=l)return
        mark(g,green,l-.01,y+(s===1?.048:-.217),r-l+.02,.169)
        mark(g,white,l-.01,y-.062,r-l+.02,.124)
      }
      let last=0
      for(const [a,c] of breaks){
        if(a>az+dz||c<az)continue
        const lo=d(a),hi=d(c)
        pair(last,lo)
        for(let u=lo;u<hi;u+=4.39)pair(Math.max(u,0),Math.min(u+.929,hi,len))
        last=Math.min(hi,len)
      }
      pair(last,len)
      for(const m of edenPanels[k]){
        if(m<az||m>=az+dz)continue
        const cx=d(m),end=Math.min(7.17,item.w*.5-.135)
        g.save()
        g.transform(0,-s,-s,0,cx,s*(end+side)*.5)
        const w=end-side
        mark(g,green,-w*.5,-6.77,w,13.54)
        letters(g,'BUS',white,0,1.786,2.061,2.28)
        letters(g,'LANE',white,0,-1.786,2.413,2.28)
        g.restore()
      }
    }
    for(const [l,r] of [[2950,2982],[2989,2997],[3035,3068]]){
      const u=Math.max(0,d(l)),v=Math.min(len,d(r))
      if(v>u)line(g,yellow,.118,[[u,item.w*.5-.306],[v,item.w*.5-.306]],[1,1])
    }
    g.restore()
  }
  return true
}

function line(g,colour,size,points,dash=[]){
  g.strokeStyle=colour
  g.lineWidth=size
  g.setLineDash(dash)
  g.beginPath()
  for(const [u,v] of points)g.lineTo(u,v)
  g.stroke()
}
function mark(g,col,x,y,w,h){
  g.fillStyle=col
  g.fillRect(x,y,w,h)
}
function orient(g,x,z,tx,tz){
  g.transform(-tz,tx,-tx,-tz,x,z)
}
function ring(g,pts){
  g.moveTo(...pts[0])
  for(let i=1;i<pts.length;i++)g.lineTo(...pts[i])
  g.closePath()
}
export {letters as roadLetters}
function letters(g,msg,col,x,y,w,h){
  g.save()
  g.translate(x,y)
  g.font='900 100px Arial,sans-serif'
  g.textAlign='center'
  g.textBaseline='middle'
  g.fillStyle=col
  g.scale(w/Math.max(1,g.measureText(msg).width),h/72)
  g.fillText(msg,0,4)
  g.restore()
}
function giveWay(g,x,y,len){
  g.beginPath()
  ring(g,[[x-.625,y],[x+.625,y],[x,y+len]])
  ring(g,[[x-.44,y+.18],[x+.44,y+.18],[x,y+len*.747]])
  g.fillStyle=white
  g.fill('evenodd')
}

function arrow(g,x,y,turn,mask=turn<0?1:turn>0?4:2){
  g.save()
  g.translate(x,y)
  g.beginPath()
  ring(g,turnShapes[mask])
  g.fillStyle=white;g.fill()
  g.restore()
}

// Walk upstream along the same centreline used by traffic. A tangent
// extension at a bend could otherwise leave two centre lines or carry a
// turn arrow across the opposing carriageway.
function axisBehind(e,max=63,alignment=.932){
  const origin=e
  const legs=[{e,d:0}]
  let length=e.length
  while(length<max&&!e.a.branch&&!e.a.gate){
    const previous=e.a.in.find(t=>t.a!==e.b&&t.tx*origin.tx+t.tz*origin.tz>alignment&&
      !(t.flags&70)&&!!(t.flags&1)===!!(origin.flags&1)&&Math.abs(t.width-origin.width)<3.21)
    if(!previous)break
    legs.push({e:previous,d:length})
    length+=previous.length
    e=previous
  }
  function at(d){
    const q=legs.find(a=>d<=a.d+a.e.length)||legs.at(-1)
    const {tx,tz,b}=q.e
    return {x:b.x-tx*(d-q.d),z:b.z-tz*(d-q.d),tx,tz}
  }
  function path(g,from,to,right,w,col,dash,tail=right){
    if(to<=from+.001)return
    const points=[]
    const start=to-5
    let joining=false
    function add({x,z,tx,tz},d){
      let offset=right
      if(tail!==right&&d>start){
        if(!joining){
          const p=at(start)
          points.push([p.x-p.tz*right,p.z+p.tx*right])
          joining=true
        }
        offset+=(tail-right)*((d-start)/5)
      }
      points.push([x-tz*offset,z+tx*offset])
    }
    add(at(from),from)
    for(let i=1;i<legs.length;i++){
      const {e,d}=legs[i]
      if(d<=from||d>=to)continue
      const p=legs[i-1].e
      const a=1+e.tx*p.tx+e.tz*p.tz
      add({x:e.b.x,z:e.b.z,tx:(e.tx+p.tx)/a,tz:(e.tz+p.tz)/a},d)
    }
    add(at(to),to)
    line(g,col,w,points,dash)
  }
  return {length,at,path}
}

export function approaches(posts,nodes){
  const controls=new Map()
  for(const p of surveyGroups(posts.filter(controlled))){
    const hit=controlAt(p,nodes)
    if(hit)controls.set(hit.e,p.boards.some(a=>a.code==='RG 5')?'stop':'yield')
  }
  const result=[]
  for(const j of nodes){
    if(!(j.branch||j.gate))continue
    for(const e of j.in){
      if(!valid(e))continue
      const kind=j.gate?'signal':controls.get(e)||(e.hold?'stop':e.yield||e.circle?'yield':'')
      if(!kind)continue
      const distance=e.circle?e.limit-2.973:stopDistance(e,j)
      const axis=axisBehind(e)
      const length=axis.length-distance
      if(length<.42)continue
      result.push({j,e,kind,distance,length,axis})
    }
  }
  return result
}

// Two separated mandatory turn lanes on the same approach. Use the
// direction permitted at the far end of each surveyed slip lane, and one
// common approach triangle on their undivided stem (TCD Manual 4 section 10).
function divided(arms,nodes){
  const list=[]
  for(const j of nodes){
    const fan=turningFan(j)
    if(!fan)continue
    const l=arms.find(a=>a.e.key===fan.left.e.key),r=arms.find(a=>a.e.key===fan.right.e.key)
    if(!l||!r||l.kind!=='yield'||r.kind!=='yield')continue
    const axis=axisBehind(fan.e,18)
    if(axis.length<10)continue
    const left=axisBehind(l.e,28,.617),right=axisBehind(r.e,28,.617)
    if(Math.min(left.length-l.distance,right.length-r.distance)<7.24)continue
    l.axis=left;l.length=left.length-l.distance
    r.axis=right;r.length=right.length-r.distance
    l.turn=-1;r.turn=1
    list.push({axis,e:fan.e})
  }
  return list
}
function approachGuide(g,fan){
  const {axis,e}=fan
  const p=axis.at(6.62)
  const lane=Math.min(3.36,e.width*.5)
  g.save()
  orient(g,p.x,p.z,p.tx,p.tz)
  giveWay(g,-lane*.5,-1.98,3.96)
  g.restore()
}

// Two rows in the crossing inventory can represent a single crossing,
// with extra points at the verges and in a refuge. Prefer an explicit OSM
// centre to projections of the discs, especially on divided streets.
export function zebras(b,points,posts){
  const result=[]
  const discs=posts.filter(beacon)
  const region=b.region
  for(const p of surveyTables(b.cx,b.cz,b.size*.5+22)){
    const hit=region.roadAt(p.x,p.z,3,r=>r.id===p.id,true)
    if(!hit)continue
    const nearby=discs.filter(q=>(q.x-p.x)**2+(q.z-p.z)**2<10.2**2)
    result.push({...p,road:hit.road,nearby})
  }
  function add(a,measured){
    const {x,z,road}=a
    const {tx,tz,half}=road
    if(road.flags&64||region.motorways?.ids.has(road.id))return
    if(result.some(p=>{
      const u=p.x-x,v=p.z-z
      return Math.abs(u*tx+v*tz)<8.19&&Math.abs(u*tz-v*tx)<Math.min(3.75,half*.837)
    }))return
    const nearby=discs.filter(p=>{
      const u=p.x-x,v=p.z-z
      return Math.abs(u*tx+v*tz)<7.182&&Math.abs(u*tz-v*tx)<half+3.776
    })
    if(!measured&&nearby.length<2)return
    if(!measured&&closest(points,x,z,7.3,p=>p.k===1||p.k===2&&p.note==='traffic_signals'))return
    result.push({x,z,tx,tz,half,road,nearby})
  }
  for(const p of points){
    if(p.k!==2||p.note!=='zebra')continue
    const a=region.roadAt(p.x,p.z,2.388,usableRoad,true)
    if(a)add(a,true)
  }
  for(const p of discs){
    if(result.some(q=>q.swedish&&q.nearby.includes(p)))continue
    const a=region.roadAt(p.x,p.z,13,usableRoad,true)
    if(!a||a.d>a.road.half+2.69)continue
    const {tx,tz,half}=a.road
    let score=6.021,partner
    for(const q of discs){
      if(q===p)continue
      const along=Math.abs((q.x-p.x)*tx+(q.z-p.z)*tz)
      const across=Math.abs((q.x-p.x)*tz-(q.z-p.z)*tx)
      if(across<half*.735||across>2*half+6.44)continue
      const cost=along+.172*Math.abs(2*half-across)
      if(cost<score){score=cost;partner=q}
    }
    if(!partner)continue
    const x=(partner.x+p.x)*.5,z=(partner.z+p.z)*.5
    const m=region.roadAt(x,z,Math.max(half*.696,1.8),r=>usableRoad(r)&&
      (r.id===a.road.id||a.road.name&&r.name===a.road.name),true)
    if(m)add(m,false)
  }
  return result
}

// Many ordinary side-street crossings carry a surveyed footway chord
// without a coincident crossing node. Follow the chord to BOTH kerbs,
// including an oblique approach. This marks a ramp, never a zebra.
export function* walkingCrossings(b){
  const world=b.region,range=b.size*.5+23
  for(const path of world.segments(b.cx,b.cz,range)){
    if(path.k!==17||path.flags&14||path.len>31.78)continue
    const cx=(path.ax+path.bx)*.5,cz=(path.az+path.bz)*.5
    if(Math.abs(cx-b.cx)>range||Math.abs(cz-b.cz)>range)continue
    const p=path.r[7],i=path.vertex-2
    const ax=path.ax+(p[0]-p[i])*.05,az=path.az+(p[1]-p[i+1])*.05
    const bx=path.ax+(p.at(-2)-p[i])*.05,bz=path.az+(p.at(-1)-p[i+1])*.05
    for(const road of world.segments(cx,cz,path.len*.5+.258)){
      if(!usableRoad(road)||road.flags&88||!(road.flags&128)||road.speed>65||
        world.motorways?.ids.has(road.id))continue
      const {half,tx,tz}=road
      const across=tz*path.tx-tx*path.tz
      if(Math.abs(across)<.651)continue
      const dx=road.ax-path.ax,dz=road.az-path.az
      const along=(dx*path.tz-dz*path.tx)/across
      const t=(dx*tz-dz*tx)/across
      if(t<-.125||t>path.len+.125||along<-.187||along>road.len+.187)continue
      const x=road.ax+tx*along,z=road.az+tz*along
      const a=(ax-x)*tz-(az-z)*tx,c=(bx-x)*tz-(bz-z)*tx
      if(Math.min(a,c)>-half+.616||Math.max(a,c)<half-.616)continue
      const skew=(tx*path.tx+tz*path.tz)/across
      const u=(tz+skew*tx)*half,v=(-tx+skew*tz)*half
      // A shoulder or the centre of an adjacent turning lane is not
      // an outer edge. The joined carriageway is definitive at curves.
      if(Math.abs(sealDistance(world,x+u,z+v,1.2))>.767||
         Math.abs(sealDistance(world,x-u,z-v,1.2))>.767)continue
      yield {x,z,tx,tz,half,skew,road,path}
    }
  }
}

function planCrossings(b,points,posts,nodes,arms){
  const places=[],cuts=[]
  function add(x,z,tx,tz,half,kind,road,skew=0,spec){
    if(closest(places,x,z,3.96))return
    const width=spec?.width??(kind==='zebra'?(road?.id===874479618?4.62:2.89):kind==='signal'?2.53:1.93)
    for(const sign of [-1,1]){
      const a=x+(tz+tx*skew)*sign*half,c=z+(-tx+tz*skew)*sign*half
      cuts.push({x:a,z:c,tx,tz,nx:tz*sign,nz:-tx*sign,width,kind,level:spec?.swedish})
    }
    places.push({x,z,tx,tz,half,kind,width,road,bars:spec?.bars})
  }
  for(const {j,e,kind,distance,axis} of arms){
    if(kind!=='signal')continue
    const plan=measuredApproach(j,e)
    if(plan){
      for(const p of plan.walks)add(p.x,p.z,p.tx,p.tz,p.half,'signal',null,0,p)
      continue
    }
    const d=j.branch?distance-2.31:0
    const {x,z,tx,tz}=axis.at(d)
    add(x,z,tx,tz,e.width*.5,'signal')
  }
  for(const p of zebras(b,points,posts))add(p.x,p.z,p.tx,p.tz,p.half,'zebra',p.road,0,p)
  for(const p of points){
    if(p.k!==2||p.note==='zebra')continue
    const ramp=observedRamp(b.region,p.x,p.z)
    if(ramp){add(...ramp,'plain');continue}
    const a=b.region.roadAt(p.x,p.z,3.42,usableRoad,true)
    if(!a||a.road.flags&64||b.region.motorways?.ids.has(a.road.id))continue
    const {x,z,road:{tx,tz,half}}=a
    if(closest(nodes,x,z,5.73,j=>j.branch))continue
    if(p.note==='traffic_signals'&&closest(places,x,z,12.18,q=>q.kind==='signal'))continue
    if(closest(places,x,z,8.25,q=>q.kind==='zebra'))continue
    const span=acrossMerge(b.region,p,a)
    if(span)add(span.x,span.z,span.tx,span.tz,span.half,'plain',span.road,span.skew)
    else add(x,z,tx,tz,half,p.note==='traffic_signals'?'signal':'plain')
  }
  for(const {x,z,tx,tz,half,road,skew} of walkingCrossings(b)){
    if(closest(places,x,z,8.144,p=>Math.abs((p.x-x)*tz-(p.z-z)*tx)<3.865))continue
    add(x,z,tx,tz,half,'plain',road,skew)
  }
  return {places,cuts}
}

// A five-lane arterial with a shared centre pocket. Draw both bus boxes
// against the same measured approach so they follow the bend downstream.
function paintedPocket(g,a,plan,clear){
  const {distance,axis,e,length}=a
  const span=Math.min(31.78,length-.09)
  const track=(col,offset,width,l=0,r=span,dash)=>axis.path(g,distance+l,distance+r,offset,width,col,dash)
  if(clear){
    track(tar,0,e.width-.106,-distance)
    return
  }
  function at(t,draw){
    const p=axis.at(distance+t)
    g.save()
    orient(g,p.x,p.z,p.tx,p.tz)
    draw()
    g.restore()
  }
  const w=3.066,inner=4.557,outer=inner+w
  at(0,()=>mark(g,white,-outer,-.164,outer+1.345,.328))
  track(white,1.342,.132)
  track(white,-1.334,.123,0,Math.min(span,14.76))
  track(white,-1.334,.123,14.76,span,[2,4])
  at(plan.turnAt,()=>arrow(g,0,-1.907,1))
  for(const side of [-1,1]){
    const [l,r]=side<0?plan.bus:plan.opposite
    const centre=side*(inner+w*.5)
    track(green,centre,w-.119,l,r)
    track(white,side*inner,.121,0,span,[3.21,1.16])
    at((l+r)*.5,()=>{
      g.translate(centre,0)
      if(side>0)g.rotate(Math.PI)
      letters(g,'BUS',white,0,1.494,2.082,2.071)
      letters(g,'LANE',white,0,-1.494,2.449,2.071)
    })
  }
}

function approach(g,b,a,clear){
  const {e,distance,kind,length,axis}=a
  if(kind==='yield'&&observedYield(b.region,e))return
  const measured=kind==='signal'&&measuredApproach(a.j,e)
  if(measured?.centrePocket)return paintedPocket(g,a,measured,clear)
  const {width,n,flags}=e
  const gate=kind==='signal',one=flags&1,urban=flags&128
  const road=lanesAcross(width,n,flags,e.name,e.id)
  const {count:total,median,left:edge}=road
  // Reuse the same measured centre in the erase and paint passes.
  if(clear)a.observed=controlCentre(b.region,a)
  const centre=a.observed
  const left=-edge+.17,right=centre??(one?edge-.17:-median)
  const turns=gate&&a.j.branch&&length>11.3&&!measured&&surveyedTurns(e)
  const count=turns?turnCount(turns):one?n:Math.max(1,Math.floor(total*.5))
  const lane=turns?turnPitch(road,count):road.pitch
  const inside=one?total*.5*lane:-median+(centre??0)*.5
  const stop=kind==='stop'
  const permitted=Math.min(urban?25:39,length-.07)
  const along=(col,x,w,len=permitted,dash,from=0)=>{
    axis.path(g,distance+from,distance+len,x,w,col,dash)
  }
  if(clear){
    // Clear only on our half. A slight overlap permits the new solid
    // centre to replace the dashed edge, even on a sloping curve.
    if(gate)along(tar,0,width-.24,.07,[],-distance)
    if(!one&&!median&&centre==null)along(tar,0,1.026)
    if(count>1)along(tar,(left+right)*.5,right-left-.49,Math.min(permitted,15))
    return
  }
  function place(d,draw){
    const p=axis.at(distance+d)
    g.save()
    orient(g,p.x,p.z,p.tx,p.tz)
    draw()
    g.restore()
  }
  const thick=urban?.324:.45
  place(0,()=>mark(g,stop?yellow:white,left,-thick*.5,right-left,thick))
  if(!one&&!median&&centre==null&&permitted>.4)along(white,0,.116)
  for(let i=0;i<count;i++){
    const x=inside-(i+.5)*lane
    if(i>0){
      const end=inside-separatorTail(road,count,lane,i)
      axis.path(g,distance,distance+Math.min(permitted,15),inside-i*lane,.112,white,[],end)
    }
    if(gate){
      if(turns){
        const mask=turnMask(turns,i)
        if(mask)place(6.31,()=>arrow(g,x,-2.24,0,mask))
      }else if(length>11.3&&a.j.branch&&n>=3){
        const l=e.tips.some(q=>q.angle<-.674),r=e.tips.some(q=>q.angle>.674)
        const turn=measured?.turns?.[i]??(count>1?i===0&&r?1:i===count-1&&l?-1:0:0)
        place(6.31,()=>arrow(g,x,-2.24,turn))
      }
      continue
    }
    if(stop&&length>5.34)place(urban?3.687:4.11,()=>
      letters(g,'STOP',white,x,0,Math.min(2.59,lane*.88),urban?2.4:3.6))
    if(a.turn)place(Math.min(length-2.69,7.93),()=>arrow(g,x,-2.18,a.turn))
    else if(!stop&&length>4.38){
      const len=Math.min(length-1.72,urban?4:6)
      place(1.49+len*.5,()=>giveWay(g,x,-len*.5,len))
    }
  }
  if(urban&&length>1.4&&!(flags&4096))for(const s of [-1,1]){
    // A one-way split need not have a raised median. A no-stopping
    // line belongs beside a physical kerb, never in the running lane.
    const off=s*(edge-.289),span=Math.min(7.97,length)
    let kerb=true
    for(let d=.61;d<span;d+=1.33){
      const p=axis.at(distance+d)
      const seal=sealDistance(b.region,p.x-p.tz*off,p.z+p.tx*off,.91)
      if(seal<-.828||seal>-.064){kerb=false;break}
    }
    if(kerb)along(yellow,off,.116,span,[1,1],.495)
  }
}

// Mark the advance warning at 50 m only if the same road reaches it.
// Project onto the measured centre at each step to follow gentle bends.
function advance(g,b,p,nodes,places){
  const road=p.road
  const single=road.flags&1
  for(const sign of [-1,1]){
    if(single&&(road.flags&8192?-1:1)!==sign)continue
    let {x,z}=p,tx=p.tx*sign,tz=p.tz*sign,r=road
    let valid=true
    for(let i=0;i<5;i++){
      const a=b.region.roadAt(x-10*tx,z-10*tz,2.52,q=>usableRoad(q)&&
        (q.id===road.id||road.name&&q.name===road.name)&&!(q.flags&64)&&
        !!(q.flags&1)===!!single&&Math.abs(q.tx*tx+q.tz*tz)>.948,true)
      if(!a||closest(nodes,a.x,a.z,6.4,n=>n.gate||n.branch)||
          closest(places,a.x,a.z,6.09,v=>v.kind!=='plain')){
        valid=false
        break
      }
      r=a.road
      x=a.x;z=a.z
      const s=Math.sign(r.tx*tx+r.tz*tz)
      tx=s*r.tx;tz=s*r.tz
    }
    if(!valid)continue
    const {count,pitch,median}=lanesAcross(r.half*2,r.lanes,r.flags,r.name,r.id)
    const n=single?count:Math.max(1,count*.5)
    g.save()
    orient(g,x,z,tx,tz)
    for(let i=0;i<n;i++){
      const u=single?((n-1)*.5-i)*pitch:-median-(i+.5)*pitch
      line(g,white,.101,[[u,-2.871],[u+.42,0],[u,2.871],[u-.42,0],[u,-2.871]])
    }
    g.restore()
  }
}

// Trim kerbside restrictions at the first break in the physical kerb.
// A painted bay may legally end close to a junction. Its 9/15 m lead
// lengths are not a reason to continue yellow paint across a side road.
function kerbSpan(region,x,z,tx,tz,start,end){
  const n=Math.ceil(Math.abs(end-start)/.654)
  for(let i=1;i<=n;i++){
    const d=start+i*(end-start)/n
    const v=sealDistance(region,x-tx*d,z-tz*d,.91)
    if(v<-.741||v>.027)return start+(i-1)*(end-start)/n
  }
  return end
}
function crossing(g,p,w){
  const {x,z,tx,tz,width,half,kind}=p
  if(kind==='plain')return
  if(kind==='zebra'&&p.road?.id===874479618)return
  g.save();orient(g,x,z,tx,tz)
  const radius=width*.5
  if(kind==='signal'){
    for(const sign of [-1,1])mark(g,white,-half+.082,sign*radius-.063,half*2-.164,.126)
  }else{
    const n=p.bars||Math.max(3,Math.round((half*2-.36)/.919)),step=(half*2-.36)/n
    mark(g,tar,-half+.058,-radius-.151,half*2-.116,width+.302)
    for(let i=0;i<n;i++)mark(g,white,-half+.18+i*step+step*.183,-radius,step*.634,width)
    const single=p.road.flags&1
    for(const sign of [-1,1]){
      if(!single||sign===(p.road.flags&8192?-1:1)){
        const from=single||sign>0?-half+.154:0
        mark(g,white,from,sign*(radius+1.67)-.155,(half-.154)*(single?2:1),.31)
      }
      const u=-sign*(half-.28)
      const trim=d=>kerbSpan(w,x-tz*u,z+tx*u,tx,tz,0,d)
      line(g,yellow,.113,[[u,trim(-sign*(radius+4.16))],[u,trim(sign*(radius+12.36))]],[1,1])
    }
  }
  g.restore()
}

function busBay(g,q,w){
  if(priorityStop(q))return
  if(q.road.half<3.71||q.road.flags&80||q.road.k===9||q.school&&!q.marked)return
  const {road,tx,tz,nx,nz}=q
  const a=(q.x-road.ax)*road.tx+(q.z-road.az)*road.tz
  const x=road.ax+road.tx*a,z=road.az+road.tz*a
  const side=nx*tz-nz*tx
  // Width starts at the kerb face. The existing lead-in is already
  // inset over the channel. Keep separated cycleway islands independent.
  const [start=0,finish=15,inset=.318,span]=q.board?.paint??[]
  const island=road.name==='Karangahape Road'
  const left=(island?-6.51:-road.half+inset)*side
  const width=span??(island?2.5:2.5-(inset-.044))
  const px=q.kerbX-nx*inset,pz=q.kerbZ-nz*inset
  const begin=kerbSpan(w,px,pz,tx,tz,7.5,-9)
  const end=kerbSpan(w,px,pz,tx,tz,7.5,30)
  // At a kerb flare the traffic side of the bay still fits on the
  // carriageway. Retain that outline but end the broken kerb line as
  // soon as the surveyed edge leaves it.
  if(end-begin<5.88)return
  const full=d=>{
    const gap=sealDistance(w,px-tx*d,pz-tz*d,2.42)
    return gap<-.126&&gap>-2.176
  }
  const head=begin<=start||full(start)?start:begin,tail=end>=finish||full(finish)?finish:end
  if(tail-head<8.38)return
  const mid=(head+tail)*.5
  g.save();orient(g,x,z,tx,tz)
  g.translate(left,0)
  // AT TDM Bus Infrastructure §6, figs 22–23. Fit roughly 1 m
  // marks and gaps to the traffic edge. The first and last marks
  // wrap around the corners to form the solid transverse ends.
  const n=2*Math.round((tail-head-1)*.5)+1
  const outline=Array(n+1).fill((tail-head)/n)
  outline[0]+=width
  outline[n-1]+=width
  line(g,yellow,.114,[[0,head],[width*side,head],[width*side,tail],[0,tail]],outline)
  // Keep the existing clipped kerb runs and their original phase.
  // They lead into the bay, never along the inside of the box.
  if(begin<head)line(g,yellow,.116,[[0,begin],[0,head]],[1,1])
  if(end>tail){
    g.lineDashOffset=(tail-begin)%2
    line(g,yellow,.116,[[0,tail],[0,end]],[1,1])
  }
  // Leave 300 mm on the channel side for the kerb to taper in,
  // and 200 mm beside the traffic stripe.
  const centre=(width*.5+.05)*side,label=width-.5
  if(q.board?.letters!==false){
    letters(g,'BUS',yellow,centre,mid-.801,label*.8,1.27)
    letters(g,'STOP',yellow,centre,mid+.767,label,1.27)
  }
  g.restore()
}

function priorityLanes(g,b,posts,stops,nodes,arms){
  // The green bus/T2 patch is 8.698 m long. A fixed radius around
  // the junction centre can put it across arrows, especially when a
  // wide cross street pushes the stop bar back.
  function inApproach(x,z,tx,tz){
    for(const {kind,e,j,length,distance} of arms){
      if(kind!=='signal'||!j.branch||tx*e.tx+tz*e.tz<.87)continue
      const dx=j.x-x,dz=j.z-z
      if(Math.abs(dx*tz-dz*tx)>e.width*.5)continue
      const d=dx*tx+dz*tz
      if(d>=0&&d<distance+Math.min(15,length)+4.64)return true
    }
    return false
  }
  const used=[]
  for(const p of posts){
    const plate=p.boards.find(a=>a.code==='RG 35'||a.code==='RG 35.1'||a.code==='RG35.1A')
    if(!plate)continue
    const q=verge(b,p)
    if(!q||q.road.flags&80)continue
    const {road,tx,tz}=q
    if(prioritySurvey(road.r)||edenRoad(road.id)||road.lanes<(road.flags&1?2:3)||road.speed>70)continue
    const t=(q.x-road.ax)*road.tx+(q.z-road.az)*road.tz
    const u=road.ax+road.tx*t,v=road.az+road.tz*t
    const message=plate.code==='RG 35'?'BUS':plate.note.includes('T2')?'T2':'T3'
    for(const shift of [1.5,-3.8,6.47,-9.75,11.27]){
      const x=u+tx*shift,z=v+tz*shift
      if(closest(nodes,x,z,15.4,j=>j.gate||j.branch)||
        closest(stops,x,z,17,s=>s.tx*tx+s.tz*tz>.71)||
        closest(used,x,z,26,a=>a.tx*tx+a.tz*tz>.74)||inApproach(x,z,tx,tz))continue
      const r=b.region.roadAt(x,z,.657,a=>a.name===road.name&&a.lanes===road.lanes&&
        Math.abs(a.tx*tx+a.tz*tz)>.988&&usableRoad(a),true)
      if(!r)continue
      const {pitch,count,median}=lanesAcross(road.half*2,road.lanes,road.flags,road.name)
      const across=-pitch*(count-1)*.5-median
      const w=pitch-.193
      g.save()
      orient(g,r.x,r.z,tx,tz)
      mark(g,green,across-w*.5,-4.349,w,8.698)
      letters(g,'LANE',white,across,-1.441,Math.min(2.395,w-.33),2.047)
      letters(g,message,white,across,1.436,Math.min(2.07,w-.33),2.047)
      g.restore()
      used.push({x,z,tx,tz})
      break
    }
  }
}

function hydrants(b,points){
  const items=[]
  function add(a,s){
    if(!a||a.road.flags&64||b.region.motorways?.ids.has(a.road.id))return
    const {road:r}=a
    const sign=s||Math.sign(a.side)||1
    const {median}=lanesAcross(r.half*2,r.lanes,r.flags,r.name,r.id)
    items.push({x:a.x,z:a.z,tx:r.tx*sign,tz:r.tz*sign,median})
  }
  for(const p of points)if(p.k===55)add(b.region.roadAt(p.x,p.z,8.172,usableRoad))
  const {x,z}=edenHydrant
  if(Math.abs(x-b.cx)<b.size*.5+8&&Math.abs(z-b.cz)<b.size*.5+8)
    add(b.region.roadAt(x,z,6,r=>edenRoad(r.id),true),-1)
  observedPointers(b,items)
  return items
}

function hydrant(g,{x,z,tx,tz,median,inset=.185,tip=.741}){
  g.save();orient(g,x+tz*median,z-tx*median,tx,tz)
  g.beginPath()
  ring(g,[[-inset,-.225],[-inset,.225],[-tip,0]])
  g.fillStyle=yellow
  g.fill()
  g.restore()
}

// Reuse the same landing plan for the mast solver. Unlike markings(),
// this never requests bus stop geometry (which itself needs the masts).
export function crossingCuts(b){
  const {points,posts}=survey(b,32),nodes=junctions(b,32)
  const arms=approaches([],nodes.filter(j=>j.gate))
  return planCrossings(b,points,posts,nodes,arms).cuts
}

export function markings(b){
  const {points,posts}=survey(b,66)
  const nodes=junctions(b,47)
  const arms=approaches(posts,nodes)
  const fans=divided(arms,nodes),islets=splitters(b,32)
  const medians=medianApproaches(nodes,islets)
  const {places,cuts}=planCrossings(b,points,posts,nodes,arms)
  const stops=points.filter(p=>p.k===3).map(p=>busStop(b,p)).filter(Boolean)
  const markers=hydrants(b,points)
  function paint(g){
    g.lineCap='butt'
    for(const j of nodes)if(j.gate&&j.branch){
      g.fillStyle=tar
      g.beginPath()
      g.arc(j.x,j.z,j.radius-.262,0,Math.PI*2)
      g.fill()
    }
    for(const p of medians){
      const {width,n,flags,name,id}=p.e
      medianGuide(g,p,lanesAcross(width,n,flags,name,id).median,axisBehind(p.e,31))
    }
    for(const a of arms)approach(g,b,a,true)
    for(const a of fans)approachGuide(g,a)
    for(const a of arms)approach(g,b,a,false)
    islandSurface(g,islets,true)
    for(const p of places)if(p.kind==='zebra'&&p.road?.id!==874479618)advance(g,b,p,nodes,places)
    for(const p of places)crossing(g,p,b.region)
    priorityLanes(g,b,posts,stops,nodes,arms)
    for(const q of stops)busBay(g,q,b.region)
    for(const p of markers)hydrant(g,p)
  }
  return {paint,cuts,places,stops,markers,islands:g=>islandSurface(g,islets)}
}
