import {oldLloydRamp} from './architecture-lloyd-plan.js'
import {tihiPlants} from './maungawhau-garden.js'
import {tihiWay} from './maungawhau-survey.js'
import {deckLanes,deckInk,deckInfills} from './terrain-lanes.js'
import {applyPavement,bridgeKerb} from './terrain-sidewalks.js'
import {cookBridge} from './terrain-parking.js'
import {estuaryDeck,estuaryPlan,nearEstuary} from './terrain-estuary.js'
import {estuaryMesh} from './terrain-estuary-mesh.js'
import {nearPakuranga,pakurangaDeck,pakurangaWaypoints} from './terrain-pakuranga.js'
import {pakurangaMesh} from './terrain-pakuranga-mesh.js'
import {gullyMesh} from './terrain-gully-deck.js'
import {gullyWay,gullyDeck,nearGully} from './terrain-gully.js'
import {symondsWay,symondsDeck} from './terrain-wellesley-cut.js'
import {symondsMesh} from './terrain-wellesley-deck.js'
import {footbridgePlan,footbridgeAt,footbridgeMesh} from './terrain-wellesley.js'
import {tauraruaPlan,tauraruaAt} from './terrain-taurarua.js'
import {tauraruaMesh} from './terrain-taurarua-mesh.js'
import {seats} from './abutments.js'
import {joinDecks,spanAt,spanMeshes} from './terrain-spans.js'
import {joinEdges} from './terrain-span-geometry.js'
import {alignDeck,railSlab} from './terrain-deck-caps.js'
import {pierOnTrack} from './terrain-rail.js'
import {landingRail,rampGuard,stairFlight,outsideRim} from './terrain-landings.js'
import {wharfWalk} from './terrain-wharves.js'
import {portersPlan,portersMesh,portersDeck,liftPath} from './terrain-porters.js'
import {karangahape,southeast,cycleRim} from './karangahape.js'
import {onHarbour,isHarbour} from './crossing.js'
import {lightpathLines,lightpathPosts} from './night-lamps-lightpath.js'
import {stationSpan} from './station-spans.js'
import {clamp,mix} from './world.js'
import {graftonLevel,graftonFootway} from './architecture-grafton-plan.js'
import {graftonBridge,graftonApron} from './architecture-grafton.js'
import {pembridgeLink} from './architecture-pembridge-plan.js'
import {entranceDeck} from './architecture-pembridge.js'
import {upperBridge} from './architecture-waikohanga-plan.js'
import {flatsBridge} from './architecture-waikohanga.js'
import {officeBridge} from './architecture-link-office-plan.js'
import {officeDeck} from './architecture-link-bridge.js'
import {fitGallery,galleryAt} from './architecture-airlink-plan.js'
const hash=(i,j)=>i*32768+j
const tile=(x,z)=>hash(Math.floor(x/60),Math.floor(z/60))

// Store the two levels separately. An underpass never becomes a wall when
// crossing the projected centreline of a bridge overhead.
export class Bridges{
  constructor(lines,motorways,fit=true,sidewalks=true){
    this.motorways=motorways
    this.surveyed=fit
    this.estuary=[]
    this.pakuranga=new Map()
    this.cells=new Map()
    this.owners=new Map()
    for(const row of lightpathLines(lines)){
      if(fit&&oldLloydRamp(row))continue
      const [id,k,width,lanes,flags,speed,name,p]=row
      if(k===1||motorways?.ids.has(id))continue
      // Maungawhau has one continuous measured rim with stepped flights.
      if(fit&&tihiWay(id))continue
      // Bluestone Stairs and the Wharf at Northcote Point each have
      // individually modelled steps and landings between levels.
      // Lower path and timber turning platform below the Harbour Bridge.
      if(id===317864451)continue
      // Newton's crossing traverses the asphalt of the split ramp.
      // It has no separate, raised footbridge across the two lanes.
      if(id===1095592795)continue
      if(id===1085529063||fit&&liftPath(id))continue
      // City Works Depot's north stair landing is part of the open
      // steel tower and sits above the lower turn of the same stair.
      if(fit&&id===1085497990)continue
      // 60 Grafton Road carries the outer forecourt on the same slab
      // as its entrance. A second deck buries the three public steps.
      if(fit&&id===1087118430)continue
      // The LINZ Cook St span includes the ends of both old clipped
      // aisle stubs. Beyond it the survey already contains the ramp.
      if(fit&&k===21&&(id===291855483||id===291855487))continue
      // The real Wellesley footbridge lands on the park path and the
      // pavement. The old short transfer decks conflict with both ends.
      if(fit&&(id===118775767||id===36224134))continue
      // Pier 4 uses the articulated deck in quay-pier-four.js.
      if(id===154260847||id===903724976||id===903724977)continue
      if(wharfWalk(id))continue
      // Dedicated Student Commons gallery and upper Quad terrace. Their
      // east and west landings cross independently walkable lower paths.
      if(id===693448277||id===1343431863||id===1338980499)continue
      // Three hinged decks and their individual passenger lanes.
      if(k===12&&(id===903724961||id===903724964||id===903724966||id>=1212954156&&id<=1212954181))continue
      // The covered ramps under the two older sails have fixed landings,
      // sloping decks and rollers registered with the floating pontoons.
      if(k===12&&(id===903724967||id>=903724971&&id<=903724973||id===903724980||id===903724981||
        id===1165050639||id===1165050640||id>=1198261412&&id<=1198261418&&id!==1198261416))continue
      if(id===450304775||id===1207062685||id===1207062686)continue
      // Silo Park's open steel gantry and stairs have a walkable deck.
      if(id===193825488||id===657513357||id===657513358)continue
      // Ward Street and its two paths share a single continuous deck
      // above New Lynn's separately modelled lower railway level.
      if(id===951678088||id===951678089||id===951678091)continue
      if(stationSpan(id))continue
      if(fit&&id===1059198198)continue // Now part of the coastal stair landing.
      // Fitted to the actual stairs and bank at both Taurarua entrances.
      if(fit&&(id===50885215||id===886581586))continue
      if(flags&2&&isHarbour(p[0]*.05,p[1]*.05,k))continue
      if(id===697316975||id===697316977||id>=1192252449&&id<=1192252460||id>=1436244422&&id<=1436244426)continue
      const pink=id===341356646||id===1098188827
      const half=id===8371382?15.56:pink?(id===341356646?2.99:2.24):width*.005
      const route={id,k,lanes,flags,speed,name,half,ramp:!(flags&2),pink}
      const points=[]
      for(let i=0;i<p.length;i+=3){
        const x=p[i]*.05,z=p[i+1]*.05,y=p[i+2]*.01
        const prev=points.at(-1)
        if(prev&&Math.abs(prev.x-x)+Math.abs(prev.z-z)<.06)continue
        points.push({x,z,y})
      }
      if(points.length<2)continue
      alignDeck(id,points,fit)
      if(fit){
        if(sidewalks)applyPavement(route,points)
        graftonLevel(route,points)
        pembridgeLink(route,points)
        upperBridge(route,points)
        officeBridge(route,points)
        fitGallery(route,points)
        if(route.grafton)this.grafton=true
        if(id===291855485)cookBridge(route,points)
        if(symondsWay(id))route.symonds=true
        if(gullyWay(id))route.gully=true
        estuaryPlan(this.estuary,route,points)
        pakurangaWaypoints(this.pakuranga,route,points)
        portersPlan(route,points)
        footbridgePlan(route,points)
        tauraruaPlan(route,points)
        if(route.taurarua)this.taurarua=true
      }
      let length=0
      for(let i=0;i<points.length;i++){
        const a=points[Math.max(0,i-1)],b=points[i],c=points[Math.min(points.length-1,i+1)]
        const dx=c.x-a.x,dz=c.z-a.z,l=Math.max(.1,Math.hypot(dx,dz))
        b.nx=b.sideX??dz/l;b.nz=b.sideZ??-dx/l
        if(b.scale){b.nx*=b.scale;b.nz*=b.scale}
        b.len=length+=Math.hypot(b.x-a.x,b.z-a.z)
      }
      route.len=length
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i]
        const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5
        const d=b.len-a.len
        const segment={a,b,x,z,tx:(b.x-a.x)/d,tz:(b.z-a.z)/d,d,route,
          start:i===1,end:i===points.length-1}
        const key=tile(x,z)
        if(!this.owners.has(key))this.owners.set(key,[])
        this.owners.get(key).push(segment)
        const r=route.half+6
        for(let j=Math.floor((z-r)/60);j<=Math.floor((z+r)/60);j++)
          for(let u=Math.floor((x-r)/60);u<=Math.floor((x+r)/60);u++){
            const id=hash(u,j)
            if(!this.cells.has(id))this.cells.set(id,[])
            this.cells.get(id).push(segment)
          }
      }
    }
    joinEdges(this)
    this.seats=seats(this.owners)
    this.seats.pakuranga=this.pakuranga.size>0
    this.seats.taurarua=!!this.taurarua
    this.decks=joinDecks(this)
  }
  // For a pole, the entire height interval matters. A nearest-floor
  // query can prefer the supporting motorway, or miss a deck near the
  // top of the pole because it is beyond a walker's step tolerance.
  // Motorway decks have their own route-aware Freeways.obscures test.
  obstructs(x,z,low,high,margin=.08){
    return !!this.at(x,z,low,null,margin,null,high)
  }
  at(x,z,ground,prior=null,margin=.08,preferred=null,ceiling=null){
    const interval=ceiling!=null
    const bridge=onHarbour(x,z)
    if(bridge&&(!interval||bridge.height>=ground&&bridge.height<=ceiling)&&(prior===null||Math.abs(bridge.height-prior)<1.29||ground<-.1))return bridge
    if(this.surveyed&&x>1622&&x<1666&&z> -301&&z< -249){
      const upper=symondsDeck(x,z,prior,preferred,margin)
      if(upper&&(!interval||upper.height>=ground&&upper.height<=ceiling))return upper
    }
    if(this.surveyed&&nearGully(x,z)){
      const upper=gullyDeck(x,z,prior,preferred,margin)
      if(upper&&(!interval||upper.height>=ground&&upper.height<=ceiling))return upper
    }
    if(this.surveyed&&nearEstuary(x,z)){
      const upper=estuaryDeck(this.estuary,x,z,prior,margin,preferred,ground)
      if(upper&&(!interval||upper.height>=ground&&upper.height<=ceiling))return upper
    }
    if(this.pakuranga.size&&nearPakuranga(x,z)){
      const upper=pakurangaDeck(this.pakuranga,x,z,prior,margin,preferred)
      if(upper&&(!interval||upper.height>=ground&&upper.height<=ceiling))return upper
    }
    const key=tile(x,z),options=this.cells.get(key),extra=this.decks.cells.get(key)
    let best=interval||preferred?null:this.motorways?.at(x,z,ground,prior,margin)??null
    if(!options)return extra?spanAt(extra,x,z,ground,prior,best,preferred,ceiling):best
    let cost=best?(prior===null?0:Math.abs(best.height-prior))+.5*Math.abs(best.off)/best.radius:1e6
    for(const s of options){
      const {a,b,tx,tz,d,route}=s
      if(preferred&&route.id!==preferred.id&&!(route.name&&route.name===preferred.name&&route.k<10))continue
      if(route.symonds||route.gully||route.estuary||route.pakuranga)continue
      if(route.gallery){
        const deck=galleryAt(s,x,z,ground,prior,ceiling)
        if(deck)return deck
        continue
      }
      if(route.wellesley||route.taurarua){
        const deck=route.taurarua?tauraruaAt(s,x,z,prior,margin):footbridgeAt(s,x,z,prior,margin)
        if(deck&&(!interval||deck.height>=ground&&deck.height<=ceiling)&&(!best||!best.walk||prior==null&&deck.height>best.height||
            prior!=null&&Math.abs(deck.height+.052-prior)<Math.abs(best.height+.052-prior)))best=deck
        continue
      }
      if(a.flare){
        const deck=portersDeck(s,x,z,prior,margin)
        if(deck&&(!interval||deck.height>=ground&&deck.height<=ceiling))return deck
        continue
      }
      const u=x-a.x,v=z-a.z
      const f=u*tx+v*tz
      if(f<-.86||f>d+.86)continue
      if(route.entry&&(f<-.009||f>d+.009))continue
      const off=u*tz-v*tx
      const westTerrace=route.id===8371382&&off<0&&a.len+f>=southeast
      const t=clamp(f/d,0,1)
      const width=(route.half+(route.k>9?.03:.23))*mix(a.scale||1,b.scale||1,t)
      const radius=route.grafton?route.half+(route.k>9?.044:.254):
        route.graftonLink?.5*Math.abs(mix(a.span.outer-a.span.inner,b.span.outer-b.span.inner,t)):
        westTerrace?cycleRim:width
      if(Math.abs(off)>radius+margin)continue
      const height=mix(a.y,b.y,t)+(route.id===8371382&&Math.abs(off)>7.3?.162:(route.crossfall||0)*off)
      if(interval?height<ground||height>ceiling:height<ground-.43&&!preferred)continue
      const score=(prior===null?0:Math.abs(height-prior))+.5*Math.abs(off)/radius+Math.abs(f-d*t)
      // The closer road centreline can win on a kerb when arriving
      // from a lower lane. Follow the actual upper surface only within
      // the pavement, preserving footbridges and all lower crossings.
      const overlap=!preferred&&!interval&&best&&Math.abs(best.height-height)<.49
      // Another OSM segment can take over beneath the walk, including
      // the separately mapped cycleway on Carrington Road.
      if(overlap&&best.onWalk&&route.k<=11&&best.height>height)continue
      const raised=overlap&&route.roadBelow&&best.route?.k<=11&&height>best.height&&
        Math.abs(off)<=radius&&f>=-.025&&f<=d+.025
      if(!raised&&score>=cost)continue
      cost=score
      best={height,route,off,radius,dist:f}
      if(route.entry&&f>route.entry){
        best.walk=true
        if(route.niche&&f>route.niche.from)
          best.radius=Math.min(radius,off>0?route.niche.right:route.niche.left)
      }
      if(route.roadBelow)best.onWalk=Math.abs(off)<=radius&&f>=-.025&&f<=d+.025
    }
    if(extra)best=spanAt(extra,x,z,ground,prior,best,preferred,ceiling)
    if(prior!==null&&best&&Math.abs(best.height-prior)>1.04&&Math.abs(ground-prior)<Math.abs(best.height-prior))return null
    return graftonFootway(best,x,z)
  }
}

const concrete=0xa5a299,edgeColour=0xcfcabc
export function bridgeMeshes(b){
  const bridges=b.region.bridges
  const first=b.batches.get('stripe')?.c.length??0
  const infill=b.batches.get('road')?.c.length??0
  if(bridges?.surveyed){symondsMesh(b);gullyMesh(b);estuaryMesh(b);tihiPlants(b)}
  if(bridges?.grafton)graftonBridge(b)
  if(bridges?.pakuranga?.size)pakurangaMesh(b)
  spanMeshes(b)
  const list=bridges?.owners.get(tile(b.cx,b.cz))
  if(list)for(const segment of list){
    const {a,b:end,d,x,z,route}=segment
    const {k,half,lanes,flags,ramp}=route
    if(route.grafton||route.gallery)continue
    if(route.entry&&(entranceDeck(b,segment)||flatsBridge(b,segment)||officeDeck(b,segment)))continue
    if(route.graftonLink){graftonApron(b,segment);continue}
    if(route.id===8371382){karangahape(b,segment);continue}
    if(route.symonds||route.gully||route.estuary||route.pakuranga)continue
    if(route.wellesley){footbridgeMesh(b,segment);continue}
    if(route.taurarua){tauraruaMesh(b,a.taura);continue}
    if(route.porters){portersMesh(b,segment);continue}
    const road=k<=9
    // The separate busways have a narrow deck and no sidewalk inside
    // the parapets, but carry the same painted asphalt as the street.
    const sealed=road||k===16
    const shallow=railSlab(route.id)
    const slab=shallow||(route.crossfall?.518:route.pink?.998:road?Math.min(1.5,.27+half*.161):.287)
    const pt=(u,o,h=0)=>[u.x+u.nx*o,u.y+h+.052+(route.crossfall||0)*o,u.z+u.nz*o]
    const strip=(l,r,y,h,col,mat='paint',shading=1)=>{
      const w=mat==='bridgeRoad'?4.65:2.8
      const uv=[l/w,a.len/w,l/w,end.len/w,r/w,end.len/w,r/w,a.len/w]
      b.face(mat,col,pt(a,l,y),pt(end,l,y),pt(end,r,h),pt(a,r,h),uv,[shading,shading,1,1])
      if(mat==='bridgeRoad')deckLanes(b,l,r,route.lining?.half??half*.94,
        Math.max(1,lanes),route.lining?.centre)
    }
    const radius=half+(road?.25:.04)
    if(route.pink)strip(-radius,radius,0,0,0xfefcf4,'resin',.85)
    else if(route.crossfall)strip(-radius,radius,0,0,0xb4b0a8,'path')
    else if(k!==14||!stairFlight(b,segment,radius))strip(-radius,radius,0,0,sealed?0xe7e6df:0xe7e4dd,sealed?'bridgeRoad':'path')
    strip(radius,-radius,-slab,-slab,0x686764,'plaster')
    if(route.kerbSide)bridgeKerb(b,segment,radius,strip)
    for(const o of [-1,1]){
      const r=radius*o
      strip(r,r,o>0?0:-slab,o>0?-slab:0,concrete,'kerb',.57)
    }
    if(sealed){
      for(let i=0;i<=lanes;i++){
        const outside=i===0||i===lanes
        const r=route.lining?route.lining.centre+(2*i/Math.max(1,lanes)-1)*route.lining.half:
          outside?(i?.943:-.943)*half:(i/lanes*2-1)*half*.94
        if(outside||Math.floor(a.len/4)%2===0)strip(r-.054,r+.054,.007,.007,0xe4e2d3,'stripe')
      }
    }
    if(a.seat||end.seat){
      const material=route.pink?'resin':sealed?'road':'path'
      const col=route.pink?0xfefcf4:sealed?0xe7e6df:0xe7e4dd
      if(a.seat)footing(b,a,radius,slab,material,col,road)
      if(end.seat)footing(b,end,radius,slab,material,col,road)
    }
    if(ramp&&(k<11||k>14||b.level===2))continue
    const single=flags&1
    const above=(a.y+end.y)*.5-b.ground(x,z)
    const post=(point,size=1)=>{
      const height=point.y-b.ground(point.x,point.z)
      if(height<slab+1.1)return
      if(b.region.motorways?.obscures(point.x,point.z,point.y-height,height-.1,road?1.57:.91))return
      const r=(road?.729:route.pink?.563:.265)*size
      // A pedestrian slab is thinner than the insertion depth used for
      // the road piers. Stop its post below the wearing surface.
      const head=point.y-Math.max(.04,slab-.36)
      if(pierOnTrack(b.region,point.x,point.z,point.y-height-.46,head,r*(road?1.37:1)))return
      b.pipe([point.x,point.y-height-.46,point.z],[point.x,head,point.z],r,0x87857d,'plaster',r*(road?1.37:1),b.level?8:14)
      if(road&&!shallow)b.line(...pt(point,-radius*.84,-slab-.32),...pt(point,radius*.84,-slab-.32),.76,r*2.5,0x827f79,'plaster')
    }
    if(!ramp&&Math.floor(end.len/(road?31.5:15.8))>Math.floor(a.len/(road?31.5:15.8)))post(end)
    if(above>2.2&&road&&!shallow&&b.level!==2){
      for(const r of [-.69,0,.69])b.line(...pt(a,r*radius,-slab),...pt(end,r*radius,-slab),.587,.213,0x6f6d64)
    }
    for(const side of [-1,1]){
      const r=side*(radius-.069)
      if(route.pink){
        const modern=route.id===1098188827
        const ankle=.265,cap=modern?1.821:2.64
        const base=modern?0x34363a:0x686661
        strip(r-.114,r+.111,ankle,ankle,base,'pierFace')
        for(const offset of [-.093,.093])strip(r+offset,r+offset,-.186,ankle,base,'pierFace')
        const wall=(p,h)=>pt(p,r+side*h*(modern?.104:.021),h)
        if(!modern)b.face('screenGlass',0xffffff,wall(a,ankle),wall(end,ankle),wall(end,cap),wall(a,cap))
        b.line(...wall(a,cap),...wall(end,cap),.079,.086,base)
        if(b.level<2)b.pipe(wall(a,1.17),wall(end,1.17),.034,0x7a7b7c,'metal',.034,6)
        for(const p of lightpathPosts(segment)){
          b.line(...wall(p,ankle),...wall(p,cap),.113,.127,modern?0x27282c:0x424144)
          if(!modern&&side>0&&b.level<2)b.line(...pt(p,r-.071,.373),...pt(p,r-.025,cap-.092),.047,.103,0xdedccc)
        }
        if(modern)for(let u=Math.ceil(a.len/.246)*.246;u<end.len;u+=.246){
          const f=(u-a.len)/d
          const p={x:mix(a.x,end.x,f),z:mix(a.z,end.z,f),y:mix(a.y,end.y,f),nx:mix(a.nx,end.nx,f),nz:mix(a.nz,end.nz,f)}
          b.line(...wall(p,ankle),...wall(p,cap),.037,.089,0x353538)
        }
        continue
      }
      if((side>0?segment.sharedLeft:segment.sharedRight)>d*.42)continue
      const mid=pt({x,z,y:(a.y+end.y)*.5,nx:(a.nx+end.nx)*.5,nz:(a.nz+end.nz)*.5},r+side*.74)
      const beside=bridges.at(mid[0],mid[2],-10,mid[1],.98)
      let rail=road?segment:landingRail(segment,side)
      if(rail&&beside&&beside.route!==route&&Math.abs(beside.height-mid[1])<.69)
        rail=outsideRim(b,segment,side,beside,r,rail)
      if(ramp&&rail)rail=rampGuard(b,segment,rail,r)
      if(!rail)continue
      const parapet=road&&k<3,base=parapet?.775:road?.216:.039
      if(road)b.line(...pt(a,r,base/2),...pt(end,r,base/2),base,.227,edgeColour,'kerb')
      if(b.level===2)continue
      const top=road?1.066:1.183
      for(const y of [top,parapet?.86:.693]){
        b.pipe(pt(rail.a,r,y),pt(rail.b,r,y),.036,0x979996,'metal',.036,6)
      }
      // Normal sections borrow the next panel's first post. At the end
      // of a pedestrian way, the approach may have no guard at all.
      // Use the last picket as the terminal support. A connected ramp
      // can own a post at the actual joint, even in another block.
      const walk=k>=11&&k<=14,terminal=walk&&segment.end&&!rail.finish
      const foot=walk?-.023:base
      let span=rail.d
      if(terminal){
        const a=pt(rail.a,r),c=pt(rail.b,r)
        span=Math.max(span,Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2]))
      }
      const n=Math.ceil(span/(parapet?2.57:1.72))
      for(let j=0;j<n+(rail.finish||terminal?1:0);j++){
        const {a,b:end}=rail
        const f=(j===n&&terminal?j-1/9:j)/n
        const post={x:mix(a.x,end.x,f),z:mix(a.z,end.z,f),y:mix(a.y,end.y,f),nx:mix(a.nx,end.nx,f),nz:mix(a.nz,end.nz,f)}
        b.line(...pt(post,r,foot),...pt(post,r,top),.063,.063,0xb3b5b0,'metal')
        if(!b.level&&!parapet&&j<n)for(let l=1;l<9;l++){
          if(terminal&&j===n-1&&l===8)continue
          const t=(j+l/9)/n
          const v={x:mix(a.x,end.x,t),z:mix(a.z,end.z,t),y:mix(a.y,end.y,t),nx:mix(a.nx,end.nx,t),nz:mix(a.nz,end.nz,t)}
          b.pipe(pt(v,r,foot),pt(v,r,.694),.013,0x939691,'iron',.013,4,false)
        }
      }
    }
  }
  if(b.batches.has('bridgeRoad'))deckInk(b,first)
  deckInfills(b,infill)
}

// The extruded saddle overlaps both grids at the end of the measured
// span. Even on an oblique 4 m DTM triangle it presents a solid face.
function footing(b,p,radius,slab,material,col,road){
  const {grade,sign}=p.seat
  const point=(u,r,y)=>[p.x+r*p.nx-u*p.nz*sign,p.y+.052+u*grade+y,p.z+r*p.nz+u*p.nx*sign]
  const run=road?2.57:1.59
  const r=radius*sign
  const depth=-slab-.227
  // Close the end before blending with land. A wet or private end can
  // terminate in mid-air without needing a made-up ramp to the seabed.
  b.face('kerb',0x948f85,point(0,-r,depth),point(0,r,depth),point(0,r,0),point(0,-r,0))
  const land=b.ground(p.x-p.nz*sign*1.07,p.z+p.nx*sign*1.07)
  if(Math.abs(land-p.y)>.549)return
  b.face(material,col,point(0,-r,0),point(run,-r,-.019),point(run,r,-.019),point(0,r,0),
    [-r/4,0,-r/4,run/4,r/4,run/4,r/4,0])
  const edge=road?.036:.027
  b.face('paint',0x514d47,point(0,-r,.005),point(edge,-r,.005),point(edge,r,.005),point(0,r,.005))
  for(const o of [-1,1]){
    const side=r*o,h=o>0?depth:-.019,v=o>0?-.019:depth
    b.face('plaster',0x989389,point(0,side,h),point(run,side,h),point(run,side,v),point(0,side,v))
  }
  b.face('kerb',0x948f85,point(run,-r,depth),point(run,r,depth),point(run,r,-.019),point(run,-r,-.019))
}
