// Frontage details are local reconstructions. Building outlines set the
// scale and period, roads and paths set the edge and gate openings. Never
// fence over a mapped drive, footpath, entrance or an adjoining street.
import {bankWall,bankEdge} from './architecture-landing-bank.js'
import {previousCentre} from './architecture-placement.js'
import {puhiRail} from './maungawhau-puhi.js'
import {tauraFence,bayRail} from './terrain-taurarua-rails.js'
import {followsStones} from './maungawhau-court-plan.js'
import {originalSummitEdge} from './maungakiekie-road.js'
import {shade,withSeed} from '../mesh.js'
import {bin,cap} from '../joinery.js'
import {gatePartition} from './architecture-entry-gates.js'
import {courtWalls,courtPaving} from './architecture-entry-courts.js'
import {axisGuide} from './streetscape-axis.js'
import {clearSpans,trimCurve} from './streetscape-open.js'
import {trimGarden,hedgePost} from './streetscape-edges.js'
import {picketBoard} from './streetscape-pickets.js'
import {panelGap,omitPanel} from './streetscape-panel-gaps.js'
import {boxPlan,letterbox} from './streetscape-letterboxes.js'
import {wingRoof} from './architecture-wing-roof.js'
import {sideBed} from './streetscape-side-beds.js'
import {yardPartition} from './streetscape-yard-survey.js'
import {yardGate} from './streetscape-yard-gate.js'
import {clamp,mix,noise,hash} from './world.js'
import {dwelling,frontage} from './architecture-front.js'
import {accessPaths,frontagePlan,vehicleAccess,usableRoad,vergeLanes} from './streetscape-access.js'
import {fenceKind,fenceTint,fenceHeight} from './streetscape-fence-record.js'
import {mappedPanel,stockSpan,palisade} from './streetscape-stock-fence.js'
import {hockeyStop} from './streetscape-hockey-stops.js'
import {meshFence,meshSpan} from './streetscape-mesh-fence.js'
import {annexSite} from './architecture-annex-plan.js'
import {terminalGate} from './streetscape-terminal-gate.js'
import {wellesleyEdge} from './terrain-wellesley-cut.js'
import {clockLocal,nearPrinces} from './streetscape-princes.js'
import {unsuitable,survey} from './streetscape-survey.js'
import {motorwayWall} from './streetscape-motorway-edge.js'
import {nearCut} from './streetscape-retaining.js'
import {trackNear} from './streetscape-track-grade.js'
import {sealDistance} from './road-footprint.js'
import {groundAt} from './streetscape-height.js'
import {clinicX,clinicWalls} from './streetscape-eden.js'
import {albanFront} from './streetscape-alban.js'
import {displayLip} from './streetscape-display-court.js'
import {shopCrossings} from './streetscape-shop-courts.js'
import {shopGaps} from './streetscape-shop-gaps.js'
import {localEdge,freeIntervals,lotLines} from './streetscape-lot-lines.js'
import {inPlaza} from './streetscape-plaza-layout.js'
import {gardenWall,wallTone} from './streetscape-masonry.js'
import {attachedSteps} from './streetscape-attached.js'
import {courtyards,courtyardWalls} from './streetscape-row-screens.js'
import {gardenPath} from './streetscape-garden.js'
import {stationEdge} from './station-index.js'
import {stationOpenings} from './station-openings.js'
import {restoredWalks} from './streetscape-walkway.js'
import {returnPaths} from './streetscape-turns.js'
import {correctedTrees} from './vegetation-sites.js'
import {trunkSize} from './vegetation-species.js'
import {fenceClearance} from './vegetation-root-edge.js'

const chalk=0xf3f1e8,lead=0x505756
const whites=[chalk,0xe9e6da,0xe3e6df,0xd8d6c9,0xece5d9]
const painted=[0xdbd9d0,0xe7d8ba,0xf1efe7]
const paleFinish=(code,key)=>shade(painted[code>>6],.912+.021*(key%7))
const timber=[0x927761,0x877666,0xb0a18b,0x705446,0x71655a]
const screens=[0xa79785,0xb8a997,0x98958a,0x927d6c,0xbab6ad,0xa89687,0x846d5e,0xb0a091]
const dark=[0x354336,0x334142,0x2e3235,0x465451,0x63514c]
const rock=[0x71695e,0x635f56,0x807a70,0x555655,0x716f64]
// Some fallback footprints use a negative OSM identifier.
const from=(a,k)=>a[(k>>>0)%a.length]

function geology(e){
  const slope=(e.ground(0,-1.55)-e.ground(0,.77))/2.32
  const rise=Math.max(0,slope)
  return {slope,base:clamp(rise*1.57,.0,.557),steep:slope>.106}
}
function palette(b,e,f){
  const point=f.seedPoint??e
  const key=hash(point.x,point.z,f.m.id)
  const centre=previousCentre(f.m)
  const roll=noise(centre.x,centre.z,934)
  const {steep,base}=geology(e)
  const legacy=f.f.period==='villa'||f.f.period==='bungalow'
  const modern=f.f.period==='modern'||f.f.period==='terrace'
  if(f.observed){
    const {kind,rise:h}=f.observed
    return {kind,h,col:kind==='basalt'?0x645f54:0xe7e6de,key,legacy:true,steep,base}
  }
  // Pale, narrow tops in the ortho often belong to painted coping.
  // Keep the measured height and any existing path or garage cuts.
  // Material and pier details beneath the cap are still inferred.
  const guide=f.lot?.guide||axisGuide(f),code=guide?.coping
  if(code&&(guide.height||f.foot||f.drive)){
    const h=guide.height||(code&63)*.04
    const kind=legacy&&!steep&&h<1.16&&key%3===1?'picket':'wall'
    return {kind,h,col:paleFinish(code,key),key,legacy,steep,base}
  }
  if(guide?.height)return {kind:'timber',h:guide.height,
    col:from(screens,key),key,legacy,steep,base}
  // An open driveway or low measured hedge has no solid front screen.
  if(f.f.slab)return {kind:'open',h:0,col:lead,key,legacy,steep,base}
  // Older sites with a substantial bank and space for a thick retaining
  // wall are the likeliest candidates for rough stonework.
  const width=guide?.length??f.f.front.w
  const bank=steep&&base>(legacy?.178:.275)&&width>9.8
  const stone=bank&&(!modern||base>.389)
  // Raw returns can retain a low, repeated edge underneath a tree.
  // The alignment and height are observed, the materials are inferred.
  const edge=guide?.profile
  const hint=!f.unit&&(guide?.frontHint||guide?.crest||(edge?.open?1:edge?.hint))
  if(hint){
    if((hint&255)===1)return {kind:'open',h:0,col:lead,key,legacy,steep,base}
    const h=(hint&63)*.04,tone=(hint>>6)&3
    if(edge?.pale)return {kind:'timber',h,col:from(whites,key),key,legacy,steep,base}
    // The measured crest governs the section. Infer the construction
    // underneath from the roof age, setback, terrain and strip tone.
    const low=h<=1.24,shallow=f.depth-f.rim<3.2
    let kind
    if(tone===1)kind=legacy&&low&&!steep?'picket':'wall'
    else if(tone===2)kind=bank||low||legacy?'brick':'timber'
    else if(stone&&low&&roll<.47)kind='basalt'
    else if(bank||h<.78)kind=modern?'block':'wall'
    else if(low&&legacy&&tone!==3)kind='picket'
    else if(low&&tone===3)kind='steel'
    else kind=modern&&(shallow||roll<.56)?'slat':'timber'
    const col=kind==='picket'||kind==='wall'?from(whites,key):
      kind==='brick'||kind==='block'?wallTone(key,kind):
      kind==='basalt'?from(rock,key):kind==='steel'||tone===3?from(dark,key):
      tone===2?from(timber,key):from(screens,key)
    let opening=hint>>>8
    if(!opening&&guide.crest&&guide.apron){
      // A crown may hide a low edge but must not close a separately
      // measured vehicle crossing. Preserve the minimum observed width.
      const centre=(guide.apron&127)*2,half=guide.apron&128?12:10
      opening=Math.max(0,centre-half)|Math.min(255,centre+half)<<8
    }
    return {kind,h,col,key,legacy,steep,base,opening}
  }
  const open=noise(point.x,point.z,237)<(legacy?.14:modern?.324:.269)
  const kind=steep&&stone&&roll<.531?'basalt':open&&steep?'wall':open?'open':
    legacy?(roll<.47?'picket':roll<.644?'wall':roll<.773?'brick':roll<.91?'basalt':'timber'):
    modern?(roll<.412?'slat':roll<.58?'wall':roll<.711?'block':roll<.845?'steel':'timber'):
    roll<.253?'timber':roll<.376?'picket':roll<.53?'wall':roll<.703?'slat':
      roll<.834?'brick':stone||roll<.923?'basalt':'block'
  const value=noise(point.x,point.z,88)
  const wall=kind==='brick'||kind==='block'||kind==='basalt'||kind==='wall'
  const rail=wall&&noise(point.x,point.z,47)<(legacy?.519:kind==='wall'?.173:.335)?
    .388+noise(point.x,point.z,111)*.211:0
  const h=kind==='picket'?.842+value*.346:wall?
    clamp(.483+.423*value+base+rail,.572,1.298+rail*.546):
    kind==='steel'?.964+value*.322:1.053+.523*value
  const col=kind==='picket'||kind==='wall'?from(whites,key):kind==='basalt'?from(rock,key):
    kind==='brick'||kind==='block'?wallTone(key,kind):
    kind==='steel'||modern&&value<.603?from(dark,key):from(timber,key)
  return {kind,h,col,key,legacy,steep,base,rail,inferred:true}
}

// Seed irregular stone centres in the plane of the wall. A clipped
// Voronoi cell gives each piece of scoria its own perimeter and naturally
// matching neighbours. Bevel only the broken outer edges, keeping broad
// flat faces on the stone and leaving a narrow joint down to the mortar.
function fieldstone(b,a,c,bottom,top,k){
  // Broad field stones rather than the smaller dressed garden blocks.
  basalt(b,a,c,bottom,top,k,1.424)
}
function basalt(b,a,c,bottom,top,k,scale=1,stone){
  const high=top-bottom,span=c-a
  const rows=Math.max(2,Math.round(high/(.209*scale))),cols=Math.max(1,Math.round(span/(.311*scale)))
  const cells=[]
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const seed=hash(k+i,j,91)
    const x=a+span*(j+.14+.72*noise(seed,11))/cols
    const y=bottom+high*(i+.09+.82*noise(seed,31))/rows
    cells.push({x,y,seed})
  }
  for(const p of cells){
    let outline=[[a,bottom],[c,bottom],[c,top],[a,top]]
    for(const q of cells){
      if(q===p)continue
      const dx=q.x-p.x,dy=q.y-p.y
      if(Math.abs(dx)>.84*scale||Math.abs(dy)>.62*scale)continue
      const weight=dy*1.72,limit=(dx*dx+dy*weight)*.5
      const clip=([x,y])=>(x-p.x)*dx+(y-p.y)*weight-limit
      let cut=false
      for(const v of outline)if(clip(v)>0){cut=true;break}
      if(!cut)continue
      const result=[]
      let prev=outline.at(-1),old=clip(prev)
      for(const v of outline){
        const f=clip(v)
        if((f>0)!==(old>0)){
          const t=old/(old-f)
          result.push([mix(prev[0],v[0],t),mix(prev[1],v[1],t)])
        }
        if(f<=0)result.push(v)
        prev=v;old=f
      }
      outline=result
    }
    const {seed,x,y}=p
    const depth=.126+.023*noise(seed,53)
    const dx=.073*(noise(seed,16)-.5),dy=.093*(noise(seed,17)-.5)
    const col=shade(stone?.fill??from(rock,seed),.492+.208*noise(seed,182))
    const joint=stone?.joint??.044
    const uv=(a,c)=>[a*.987+(seed&63)*.093,c*.994+(seed>>6&127)*.112]
    const outer=[],inner=[]
    for(const [i,[u,v]] of outline.entries()){
      const slope=dx*(u-x)+dy*(v-y)
      const taper=.111+.082*noise(seed,i,46)
      outer.push([mix(u,x,joint),mix(v,y,joint),.1139])
      inner.push([mix(u,x,taper),mix(v,y,taper),depth+slope])
    }
    const face=(u,v,w,t)=>b.face('basaltWall',col,u,v,w,t,
      [...uv(...u),...uv(...v),...uv(...w),...(t?uv(...t):[])])
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length
      face(outer[i],outer[j],inner[j],inner[i])
      if(i>0&&j)face(inner[0],inner[i],inner[j])
    }
  }
}

function picketSpan(b,a,c,s,y,v,col,h){
  const inset=.061
  const run=c-a-2*inset
  if(run<.056)return
  const pitch=s.boards?.pitch??[.099,.112,.114,.123][(s.key>>>11)&3]
  const n=Math.max(1,Math.round(run/pitch))
  const step=run/n,w=Math.min(.07,.792*step)
  const profile=s.boards?.level?1:(s.key>>>8)&3
  for(let k=0;k<n;k++){
    const u=a+inset+(k+.5)*step
    const t=(u-a)/(c-a),x=(k+.5)/n
    const base=mix(y,v,t)
    const dip=(profile===1?0:profile===2?-.046:.071)*Math.sin(Math.PI*x)
    const low=base+.034,high=base+h-.019-dip
    const colour=shade(col,.923+.111*noise(u,k,s.key))
    if(b.level){
      const l=u-w*.5,r=u+w*.5
      b.face('far',colour,[l,low,0],[r,low,0],[r,high,0],[l,high,0],null,[.68,.68,1,1])
    }else picketBoard(b,u,low,high,w,colour,s.key,k+Math.round(a*100),h,s.boards?.head)
  }
}

function slats(b,a,c,y,v,s,grade,kind,col,h){
  if(kind==='palisade')return palisade(b,a,c,y,v,col,h)
  if(kind==='sleeper'||kind==='sheet'||kind==='glass')return mappedPanel(b,a,c,y,v,kind,col,h,grade)
  const m=(a+c)*.5,span=c-a
  const bar=(low,w,d,p,color)=>{
    if(b.level||kind!=='slat'&&kind!=='timber'&&kind!=='picket')return b.beam(a,y+low,c,v+low,p,w,d,color)
    sawnTie(b,m,(y+v)*.5+low,p,w,Math.hypot(c-a,v-y),d,
      Math.atan2(v-y,c-a)-Math.PI*.5,color,s.key+Math.round(low*841),false,kind==='slat'||kind==='picket')
  }
  // Short, square lattice above a run of close-boarded palings. The
  // openings are real, with the top rail at the measured fence height.
  const grid=s.boards?.lattice
  if(kind==='timber'&&grid){
    const [rise,pitch,strip]=grid
    const low=h-rise,top=h-.031
    bar(h-.004,.052,.106,0,shade(col,1.041))
    const rows=Math.max(2,Math.round((top-low)/pitch))
    for(let j=1;j<rows;j++)bar(low+(top-low)*j/rows,strip,.022,.019,col)
    const count=Math.max(2,Math.round(span/(b.level?pitch*2:pitch)))
    for(let j=1;j<count;j++){
      const t=j/count
      const x=mix(a,c,t),level=mix(y,v,t)+(low+top)*.5
      b.box(x,level,-.004,b.level?strip*1.47:strip,top-low+.008,.024,
        shade(col,.824+.114*noise(x,j,s.key)),'paint')
    }
    h=low
  }
  if(kind==='slat'){
    const {boards}=s,flush=boards?.flush
    const n=b.level?5:boards?Math.max(1,Math.round((h-.077)/boards.pitch)):Math.ceil(h/.117)
    const step=(h-.077)/n,gap=boards?step*boards.open:b.level?.023:.014
    for(let i=0;i<n;i++){
      const colour=shade(col,.84+.244*noise(m,i,s.key))
      bar(.056+(i+.5)*step,step-gap,flush?.022:.042,flush?.044:.017,colour)
    }
    // Narrow cleats behind the open boards, between the structural posts.
    if(flush&&!b.level){
      const count=Math.max(1,Math.round(span/.702))
      for(let j=1;j<count;j++)sawnTie(b,mix(a,c,j/count),mix(y,v,j/count)+h*.5,.006,
        .078,h-.083,.052,0,shade(col,.941),s.key+29*j,true)
    }
    return
  }
  if(kind==='wire'){
    for(let j=0;j<4;j++)bar(h*(.233+.246*j),.016,.012,0,lead)
    return
  }
  const picket=kind==='picket',rail=kind==='steel'
  for(const d of rail?[.122,h-.032]:[.207,h-.189])bar(d,rail?.053:.074,.047,picket?-.033:-.036,shade(col,picket?.909:.796))
  if(picket)return picketSpan(b,a,c,s,y,v,col,h)
  const count=Math.max(1,Math.round(span/(rail?.139:.151)))
  const width=span/count
  // A straight cap crosses dips in the terrain. Extend the foot of
  // the palings into each dip without moving the top, rails or nails.
  const dip=rail||b.level?0:Math.max(0,(y+v)*.5-grade(m))
  for(let i=0;i<count;i++){
    const t=(i+.5)/count,u=a+t*span,low=mix(y,v,t)
    const tall=h-(rail?.102:.018)
    const colour=shade(col,.867+.194*noise(m,i,s.key))
    const w=rail?.022:width-.009
    const left=u-w/2,right=u+w/2
    if(rail||b.level){
      const lower=low+(rail?.106:.012),upper=lower+tall
      if(b.level)b.face('far',colour,[left,lower,0],[right,lower,0],[right,upper,0],[left,upper,0],null,[.68,.68,1,1])
      else b.box(u,lower+tall*.5,0,w,tall,.026,colour,'metal')
      continue
    }
    if(w>.072){
      const z=.005+.0014*(noise(m,i,666)-.5)
      const toe=Math.min(.18,.005+.04*Math.abs(y-v)+dip*(.25+3.6*t*(1-t)))
      const bottom=low+.012-toe,top=low+.012+tall
      const start=1+Math.abs(s.key+i*61)%239
      const ground=1152+4*Math.round(tall*20)+.25-toe,upper=ground+tall+toe
      b.face('paling',colour,[left,bottom,z+.018],[right,bottom,z+.018],[right,top,z+.018],[left,top,z+.018],
        [start+.005,ground,start+.995,ground,start+.995,upper,start+.005,upper],[.651,.63,1,1])
      b.face('paling',colour,[right,bottom,z-.018],[left,bottom,z-.018],[left,top,z-.018],[right,top,z-.018],
        [-start-.995,ground,-start-.005,ground,-start-.005,upper,-start-.995,upper],[.651,.63,1,1])
      const dark=shade(colour,.72)
      for(const edge of [left,right]){
        const d=edge===left?-.018:.018
        b.face('paint',dark,[edge,bottom,z+d],[edge,bottom,z-d],[edge,top,z-d],[edge,top,z+d])
      }
      continue
    }
    b.box(u,low+tall*.5+.012,.005,w,tall,.036,colour,'paint',.634)
  }
  if(!rail)bar(h+.017,.043,.106,.002,shade(col,1.038))
}

// The local x axis follows the fence. Local +z is the visible street side.
// In the flight view a paling is a fraction of a pixel. Reuse the
// actual boundary intervals, elevation, colour and gate cuts. At this
// distance a sloped ribbon with a bright coping and dark foot reads as
// one solid wall without repeating hundreds of posts and pickets.
function distantFence(b,lo,hi,grade,kind,h,col){
  const id=b.batches.has('far')?'far':'paint'
  const solid=kind==='wall'||kind==='basalt'||kind==='brick'||kind==='block'
  const spaced=kind==='wire'||kind==='rail'||kind==='steel'||kind==='glass'||kind==='palisade'
  const n=Math.max(1,Math.ceil((hi-lo)/4.93))
  const width=solid?.131:spaced?.056:.084
  const top=spaced?h*.939:h+.032
  const low=spaced?Math.max(.04,h-(kind==='glass'?.138:kind==='palisade'?.261:kind==='rail'?.284:.476)):-.187
  const tint=kind==='picket'?.824:spaced?.703:1
  const colour=tint===1?col:shade(col,tint)
  let a=lo,y=grade(a)
  for(let i=1;i<=n;i++){
    const c=mix(lo,hi,i/n),v=grade(c)
    b.face(id,colour,[a,y+low,0],[c,v+low,0],[c,v+top,0],[a,y+top,0],null,[.344,.344,.915,.915])
    if(id==='paint')b.face(id,colour,[c,v+low,0],[a,y+low,0],[a,y+top,0],[c,v+top,0],null,[.344,.344,.915,.915])
    b.face(id,col,[a,y+top,width],[c,v+top,width],[c,v+top,-width],[a,y+top,-width])
    a=c;y=v
  }
}

// Three-dimensional open rails retain their sightlines even at block
// distance. The rail heads follow a single measured level, with each
// post extended separately to the slope below it.
function trellis(b,e,lo,hi,{boards,col,key}){
  const {top,spacing,rails,depth}=boards
  const count=Math.max(1,Math.round((hi-lo)/spacing))
  const beam=(x,y,z,w,h,d,angle,tint,seed,post)=>{
    if(!b.level)sawnTie(b,x,y,z,w,h,d,angle,tint,seed,post)
    else b.box(x,y,z,angle?h:w,angle?w:h,d,tint,'paint')
  }
  const width=.119
  for(let i=0;i<=count;i++){
    const x=mix(lo,hi,i/count),low=e.ground(x)-.151
    beam(x,(low+top)/2,0,width,top-low,width,0,shade(col,.81),key+43*i,true)
  }
  for(const [i,drop] of rails.entries()){
    const y=top-drop,z=width/2+.016
    beam((lo+hi)/2,y,z,depth,hi-lo+.072,.041,-Math.PI/2,col,key+631*i,false)
    if(!b.level)for(let j=0;j<=count;j++){
      const x=mix(lo,hi,j/count)
      b.pipe([x,y,z+.019],[x,y,z+.024],.008,0x433f3a,'metal',.008,5)
    }
  }
  if(b.level<2)b.hit((lo+hi)/2,0,hi-lo,width)
}

function fence(b,e,lo,hi,s,join=false){
  const {kind,h,col}=s
  if(kind==='open'||hi-lo<.357)return
  if(kind==='trellis')return trellis(b,e,lo,hi,s)
  if(b.level===2)return distantFence(b,lo,hi,e.ground,kind,h,col)
  if(kind==='basalt'||kind==='wall'||kind==='brick'||kind==='block')
    return gardenWall(b,e,lo,hi,s,join,s.fieldstone?fieldstone:basalt)
  const size=kind==='picket'?.122:kind==='steel'||kind==='glass'?.069:kind==='sleeper'?.186:.112
  const grade=e.ground
  const n=s.boards?.bays??Math.max(1,Math.ceil((hi-lo)/(kind==='palisade'?2.821:2.147)))
  const timberPost=kind==='slat'||kind==='timber'||kind==='sleeper'
  // Share each terrain sample between the post and its two panels.
  let a=lo,y=grade(lo)
  for(let i=0;i<=n;i++){
    const x=mix(lo,hi,i/n),v=i?grade(x):y
    if(i)slats(b,a,x,y,v,s,grade,kind,col,h)
    a=x;y=v
    if(join&&i===0)continue
    const flush=s.boards?.flush
    const top=y+h+(flush?-.035:.064)
    const colour=timberPost?shade(col,.81):col
    if(kind==='palisade'){
      b.box(x,(y-.154+top)*.5,0,size,top-y+.154,size,col,'metal',.64)
      if(!b.level)for(const t of [y+.087,top-.032])b.box(x,t,0,.158,.078,.158,col,'metal')
    }else if((timberPost||kind==='picket')&&!b.level)
      sawnTie(b,x,(y-.142+top)*.5,timberPost?-.022:0,size,top-y+.142,size,0,colour,
        s.key+i*137,true,kind==='picket')
    else b.box(x,(y-.142+top)*.5,timberPost?-.022:0,size,top-y+.142,size,colour,'paint',.59)
    if(flush)continue
    if(!b.level&&kind==='picket')cap(b,x,top,size,colour)
    else if(!b.level&&timberPost)timberCap(b,x,top,-.022,size,colour,s.key+i*137,kind==='slat')
    else b.box(x,top+.022,0,size+.021,.042,size+.018,colour)
  }
  b.hit((lo+hi)*.5,0,hi-lo,kind==='sleeper'?.273:Math.max(size,.119))
}

// A midpoint between house centres is useful on shared sites, but can
// leave a gap where a street meets a real side boundary. Keep the
// midpoint on curves, corner sites and overlapping or divided lots.
function separateLots(q,p,e,sign){
  if(p.unit||p.lot?.outline?.length!==2)return false
  const a=q.lot.guide,c=p.lot.guide
  if(a===c||Math.abs(a.tx*c.tx+a.tz*c.tz)<.963)return false
  const end=Math.max(sign*e.distance(a.ax,a.az),sign*e.distance(a.bx,a.bz))
  const start=Math.min(sign*e.distance(c.ax,c.az),sign*e.distance(c.bx,c.bz))
  return start>=end-.005
}

function extent(q,e,peers,style){
  const {m}=q
  if(q.observed)return [(q.observed.start-e.z)/e.tz,(q.observed.end-e.z)/e.tz]
  let lo=-3.22,hi=3.22
  const raw=m.r[1]
  for(let i=0;i<raw.length;i+=2){
    const x=m.s.x+raw[i]*.1,z=m.s.z+raw[i+1]*.1
    const t=e.distance(x,z)
    lo=Math.min(lo,t-1.096);hi=Math.max(hi,t+1.096)
  }
  lo=Math.max(lo,-11.64);hi=Math.min(hi,11.64)
  let span
  if(q.lot){
    const flip=e.tx*q.tx+e.tz*q.tz<0
    const left=flip?-q.lot.right:q.lot.left,right=flip?-q.lot.left:q.lot.right
    lo=Math.max(left+.042,-13.34)
    hi=Math.min(right-.042,13.34)
    if(style&&!q.unit&&q.lot.outline.length===2&&right-left<=28){
      // Complete the longer side of a frontage at an off-centre house.
      // Keep the end post just inside the parcel.
      const inset=style.kind==='picket'?.075:style.kind==='steel'?.046:
        style.kind==='timber'||style.kind==='slat'?.067:.17
      span=[Math.max(left+inset,-18),Math.min(right-inset,18)]
    }
  }
  if(q.unit){
    const span=q.f.front.w*.5-.042
    lo=Math.max(lo,-span)
    hi=Math.min(hi,span)
  }
  const turn=!q.lot&&returnPaths(q.road.k,q.road.flags,q.road.half,q.road.r[7])
  for(const other of peers){
    if(other===q)continue
    const parallel=other.nx*q.nx+other.nz*q.nz
    const x=other.x+other.nx*other.rim,z=other.z+other.nz*other.rim
    if(turn&&other.road.id===q.road.id&&parallel>-.13&&parallel<.963){
      // Stop two inferred fences where their tangents to a turning head
      // actually meet. Otherwise one can run several metres up a drive.
      const cross=e.tx*other.nx+e.tz*other.nz
      const at=((x-e.x)*other.nx+(z-e.z)*other.nz)/cross
      if(at*cross<0||Math.abs(at)<.62||Math.hypot(x-e.x-at*e.tx,z-e.z-at*e.tz)>12.83)continue
      if(at>0)hi=Math.min(hi,at-.052)
      else lo=Math.max(lo,at+.052)
      continue
    }
    if(parallel<.864)continue
    if(Math.abs(e.normal(x,z))>2.171)continue
    const t=e.distance(x,z)
    if(Math.abs(t)<2.638){
      if(other.depth<q.depth||other.depth===q.depth&&other.m.id<m.id)return
      continue
    }
    if(span){
      const sign=t>0?1:-1,slot=sign>0?1:0
      const at=t*.5-.073*sign
      if(sign*(span[slot]-at)>0&&(parallel<.963||!separateLots(q,other,e,sign)))span[slot]=at
    }
    if(t>0)hi=Math.min(hi,t*.5-.073)
    else lo=Math.max(lo,t*.5+.073)
  }
  return span&&lo<hi?[lo,hi,span]:[lo,hi]
}

// A narrow central median may be a valid midpoint for a long surveyed
// barrier even though both ends cross motorway lanes. Test the entire
// remaining span against the banked profiles, preserving the passages
// at other levels. Step further on clear ground, slowly along a kerb.
function trimTraffic(b,e,gaps,h,kerb,rail=false){
  const w=b.region,fw=w.motorways
  const traffic=fw?.near(e.x,e.z)?.length
  if(!traffic&&!kerb&&!rail)return
  for(const [a,c] of gaps.result()){
    let t=a
    for(;;){
      const x=e.x+e.tx*t,z=e.z+e.tz*t
      const distance=kerb?sealDistance(w,x,z,3.73):3.73
      const hit=traffic&&fw.obscures(x,z,b.ground(x,z),h,.672)
      const cross=rail&&trackNear(w,x,z,2.013,b.ground(x,z))
      if(hit||cross||distance<.343)gaps.cut(t-.416,t+.416)
      if(t>=c)break
      t=Math.min(c,t+clamp(distance-.25,.215,(traffic||rail)?.44:3.45))
    }
  }
}

function rangeCuts(b,e,paths,all,gaps,footways=true,reach=15,poleGap=.53){
  for(const r of b.region.segments(e.x,e.z,reach)){
    if(r.flags&6)continue
    if(footways&&r.flags&768&&usableRoad(r))
      for(const p of vergeLanes(r))gaps.avoid(p,p.half+.173)
    if(footways&&r.k===12)
      for(const p of restoredWalks(b.region,r))gaps.avoid(p,p.half+.173)
    if(usableRoad(r)||vehicleAccess(r)||[10,11,12,13,14,17].includes(r.k))
      gaps.avoid(r,r.half+(usableRoad(r)?.844:.194))
  }
  for(const p of paths)if(!p.enclosed)gaps.avoid(p,p.half+.187)
  for(const p of all.points)if([3,4,15,16,22,23,24,29,45].includes(p.k)&&Math.abs(e.normal(p.x,p.z))<.56){
    const t=e.distance(p.x,p.z)
    gaps.cut(t-.464,t+.464)
  }
  for(const p of all.columns||[])if(Math.abs(e.normal(p.x,p.z))<.384){
    const t=e.distance(p.x,p.z)
    gaps.cut(t-.423,t+.423)
  }
  for(const p of all.fittings||[]){
    if(Math.abs(e.normal(p.x,p.z))>p.radius+.192)continue
    const d=Math.max(.07,p.w-.12)
    gaps.avoid({ax:p.x-p.tx*d,az:p.z-p.tz*d,bx:p.x+p.tx*d,bz:p.z+p.tz*d},p.d+.191)
  }
  for(const p of all.stops||[]){
    if(Math.abs(e.normal(p.x,p.z))<.516){
      const t=e.distance(p.x,p.z)
      gaps.cut(t-.433,t+.433)
    }
    if(p.shelter)gaps.avoid({
      ax:p.centreX-p.tx*1.693,az:p.centreZ-p.tz*1.693,
      bx:p.centreX+p.tx*1.693,bz:p.centreZ+p.tz*1.693
    },p.compact?.766:1.053)
  }
  for(const p of all.signs||all.posts)if(Math.abs(e.normal(p.x,p.z))<poleGap){
    const t=e.distance(p.x,p.z)
    gaps.cut(t-.342,t+.342)
  }
}
// For each chord of the surveyed frontage, keep the local positive Z
// direction toward the street. This preserves the joins with oblique
// side boundaries, including the short chords around a cul-de-sac.
export function frontSections(b,q,axis,lo,hi,span){
  const {x,z,tx,tz,nx,nz,lot,foot}=q
  const side=axis.tx*tx+axis.tz*tz<0?-1:1
  const station=(foot?.t||0)*side
  if(!lot?.outline)return [{e:axis,lo,hi,t:station,gate:true}]
  const row=lot.outline
  const sections=[]
  let best=null,cost=Infinity
  for(let i=1;i<row.length;i++){
    const [a,p]=side>0?row[i-1]:row[row.length-i]
    const [c,v]=side>0?row[i]:row[row.length-i-1]
    const left=side*a,right=side*c
    let l=Math.max(left,lo),r=Math.min(right,hi)
    const dz=v-p
    if(Math.abs(dz)>.001){
      const gate=t=>left+(right-left)*(t-p)/dz
      const d=gate(q.path+.513),h=gate(q.depth-.319)
      l=Math.max(l,Math.min(d,h))
      r=Math.min(r,Math.max(d,h))
    }else if(p<q.path+.513||p>q.depth-.319)continue
    if(r-l<.336)continue
    const at=t=>{
      const d=p+dz*(t-left)/(right-left)
      return [x+tx*t*side+nx*d,z+tz*t*side+nz*d]
    }
    const [ax,az]=at(l),[cx,cz]=at(r)
    const dx=cx-ax,dy=cz-az,len=Math.hypot(dx,dy),half=len*.5
    const e=localEdge(b,(ax+cx)*.5,(az+cz)*.5,dx/len,dy/len)
    let t=(station-l)*len/(r-l)-half
    if(foot&&!foot.joined){
      const u=e.normal(foot.ax,foot.az),w=e.normal(foot.bx,foot.bz)
      if(u*w<0&&Math.abs(w-u)>.03){
        const f=-u/(w-u)
        t=e.distance(mix(foot.ax,foot.bx,f),mix(foot.az,foot.bz,f))
      }
    }
    const entry={e,lo:-half,hi:half,t,gate:false}
    if(span){
      // Keep the original local origin and gate station. Changing the
      // length of a side panel must not move a latch or mailbox.
      const valid=u=>{
        const d=p+dz*(u-left)/(right-left)
        return d>=q.path+.513&&d<=q.depth-.319
      }
      if(l===lo&&valid(span[0]))entry.lo+=(span[0]-lo)*len/(r-l)
      if(r===hi&&valid(span[1]))entry.hi+=(span[1]-hi)*len/(r-l)
    }
    const error=Math.max(0,l-station,station-r)
    if(error<cost){best=entry;cost=error}
    sections.push(entry)
  }
  if(best)best.gate=true
  return sections
}

// The clear strip beside the public crossing can start beyond the end of
// the broader private slab. A circular clearance at that end would push
// the box along the boundary, sometimes all the way to the next garden.
function apronPost(b,q,style,paths,fixtures){
  const [x,z]=q.f.slab.post
  if(b.region.blocked(x,z,.34))return
  for(const p of paths){
    const u=x-p.ax,v=z-p.az,dx=p.bx-p.ax,dz=p.bz-p.az
    const length=Math.hypot(dx,dz)
    if(length<.01||Math.abs(u*dz-v*dx)>(p.half+.36)*length)continue
    const t=(u*dx+v*dz)/length
    if(t>-.62&&t<length+.62)return
  }
  const e=localEdge(b,x,z,-q.nz,q.nx)
  const mount=boxPlan(0,e,q,style)
  if(!mount)return
  if(fixtures){
    fixtures.push({kind:'letterbox',x:x-e.tz*mount.z,z:z+e.tx*mount.z,r:.361})
    return
  }
  b.at(x,0,z,e.yaw,()=>letterbox(b,0,e,q,style,from(dark,style.key)))
}

// A timber skirt below a raised verandah, with vertical open balusters
// above it. Keep the rail level even when the drive climbs underneath.
function verandahRail(b,e,len,top,col,key){
  const y=top-1.086,bottom=Math.min(e.ground(0),e.ground(len))-.14
  if(b.level===2)return distantFence(b,0,len,e.ground,'slat',y-bottom,col)
  const count=Math.max(1,Math.ceil((y-bottom)/.116)),span=(y-bottom)/count
  b.box(len*.5,(bottom+y)*.5,-.036,len,y-bottom,.054,shade(col,.364))
  for(let i=0;i<count;i++){
    const level=bottom+(i+.5)*span,paint=shade(col,.83+noise(i,len,key)*.216)
    if(b.level)b.box(len*.5,level,0,len,span-.013,.04,paint)
    else sawnTie(b,len*.5,level,0,span-.013,len,.04,-Math.PI*.5,paint,key+13*i)
  }
  for(const h of [y+.081,top-.035])b.box(len*.5,h,0,len+.013,.076,.088,col)
  const n=Math.max(2,Math.ceil(len/.143))
  for(let j=0;j<=n;j++){
    const w=j&&j<n?.046:.092
    b.box(len*j/n,(y+top)*.5,0,w,1.065,w,shade(col,.899+noise(j,len,key)*.125))
  }
  b.hit(len*.5,0,len,.105)
}

// A small standalone enclosure absent from the mapped footprints.
// Reuse the roof projection and the house's registered ground datum.
// Only the upper plane and rim are visible from above.
function gardenShed(b,q,out){
  const {base,shed:[box,plane,col,paint]}=q.yard
  const [ox,oz,c,s]=base,[l,r,a,d]=box
  const at=(u,w)=>[ox+c*u+s*w,oz+s*u-c*w]
  const inset=.081
  const corners=[[l+inset,a+inset],[r-inset,a+inset],[r-inset,d-inset],[l+inset,d-inset]]
    .map(([u,w])=>at(u,w))
  const points=corners.map(([x,z])=>[x,b.ground(x,z),z])
  const {r:record}=q.m
  const sections={base,roofs:[[box,[plane]]],joints:[]}
  const roof=wingRoof(out?null:b,{sections,r:record},[],col)
  const floor=Math.min(...points.map(p=>p[1]))-.138
  for(const [i,[x,y,z]] of points.entries()){
    const [u,v,w]=points[(i+1)%4],length=Math.hypot(u-x,w-z)
    const top=roof(x,z)-.061,end=roof(u,w)-.061
    if(out){
      out.push({x:(x+u)*.5,z:(z+w)*.5,ax:x,az:z,bx:u,bz:w,length,kind:'shed',height:(top+end-y-v)*.5})
      continue
    }
    b.face(b.level<2?'batten':'far',paint,[x,floor,z],[u,floor,w],[u,end,w],[x,top,z],
      [0,0,length,0,length,end-floor,0,top-floor],[.67,.67,.87,.87])
    if(!b.level)b.box(x,(top+floor)*.5,z,.064,top-floor,.064,col,'metal')
  }
  if(!out)b.hit(...at((l+r)*.5,(a+d)*.5),r-l-2*inset,d-a-2*inset,Math.atan2(-s,c))
}

// The outer screen and its two returns close against a house corner.
// Keep the raised platform level behind the slats as the garden falls.
function enclosedFloor(b,{base:[x,z,c,s],floor:{trace,y,colour}}){
  const point=([u,w])=>[x+c*u+s*w,y,z+s*u-c*w]
  const [a,l,r,d,e]=trace.map(point),corner=point([trace[4][0],trace[0][1]])
  b.face('paint',colour,a,l,r,corner)
  b.face('paint',colour,corner,r,d,e)
  for(const [p,q] of [[a,l],[l,r],[r,d],[d,e]])
    b.line(p[0],y-.071,p[2],q[0],y-.071,q[2],.133,.049,shade(colour,.846))
  if(b.level)return
  // Follow the tapered ends. Close the short return at the same
  // interval as the long boards wrapping the corner of the house.
  const cross=(p,q,w)=>point([mix(p[0],q[0],(w-p[1])/(q[1]-p[1])),w])
  for(let w=trace[0][1]-.13;w>trace[1][1];w-=.13)
    b.line(...cross(trace[0],trace[1],w),...cross(trace[2],trace[3],w),.004,.007,shade(colour,.54))
  for(let w=trace[0][1];w<trace[4][1];w+=.13)
    b.line(...point([trace[4][0],w]),...cross(trace[2],trace[3],w),.004,.007,shade(colour,.54))
}

function settledGarden(b,q,out,fixtures,physical){
  const {walls,box,swing}=q.yard
  if(fixtures){
    if(box)fixtures.push({kind:'letterbox',x:box[0],z:box[1],r:.354})
    return
  }
  if(q.yard.shed)gardenShed(b,q,out)
  if(q.yard.floor&&!out)enclosedFloor(b,q.yard)
  for(const {ax,az,bx,bz,kind,height,col,boards,crest} of walls){
    const length=Math.hypot(bx-ax,bz-az)
    const x=(ax+bx)*.5,z=(az+bz)*.5
    const top=kind==='skirt'?height:crest
    const h=top==null?height:top-b.ground(x,z)-.132
    if(out){
      // A screen built on a level frame can extend below the bank.
      // Contact shading must see just the exposed part of the boards.
      const exposed=boards?.datum==null?h:Math.max(.01,boards.datum+h-b.ground(x,z)-.132)
      out.push({ax,az,bx,bz,x,z,length,kind:kind==='skirt'?'slat':kind,height:exposed})
      continue
    }
    const e=localEdge(b,ax,az,(bx-ax)/length,(bz-az)/length)
    if(boards?.datum!=null)e.ground=()=>boards.datum
    const key=hash(ax,az,q.m.id)
    b.at(ax,0,az,e.yaw,()=>{
      if(kind==='skirt')verandahRail(b,e,length,height,col,key)
      else if(kind==='mesh')meshSpan(b,e,0,length,h,false)
      else fence(b,e,0,length,{kind,h,col,key,boards})
    })
  }
  function gateway({ax,az,bx,bz,kind,col,height,crest,panel}){
    const length=Math.hypot(bx-ax,bz-az),half=length*.5,x=(ax+bx)*.5,z=(az+bz)*.5
    // A gate head can be tied to the wall survey instead of rising
    // with the generic gate height on a sloped path.
    if(crest!=null)height=crest-b.ground(x,z)-.132
    if(out)out.push({ax,az,bx,bz,x,z,length,kind,height})
    else if(!b.level){
      const e=localEdge(b,x,z,(bx-ax)/length,(bz-az)/length)
      const style={kind,col,h:height,key:hash(x,z,q.m.id),panel}
      b.at(x,0,z,e.yaw,()=>yardGate(b,q,e,0,[-length,-half],[half,length],style,sawnTie))
    }else if(crest!=null&&panel?.edge){
      const bottom=crest-height+panel.clearance,h=crest-bottom
      b.at(x,bottom+h*.5,z,Math.atan2(az-bz,bx-ax),()=>{
        b.box(0,0,0,length-.137,h,.078,panel.edge,'metal')
        b.box(0,0,0,length-.313,h-.113,.096,panel.col,'paint')
      })
    }
  }
  if(swing&&!physical){
    const {bx:ax,bz:az,kind,col,height}=walls[swing[0]],{ax:bx,az:bz}=walls[swing[1]]
    gateway({ax,az,bx,bz,kind,col,height})
  }
  if(!physical)for(const gate of q.yard.gates??[])gateway(gate)
  if(!out&&box&&!b.level){
    const [x,z,col,observedSlot,h,pose]=box,{tx,tz}=pose??q
    const e=localEdge(b,x,z,tx,tz)
    const style={kind:h?'timber':'open',h:h||0,key:hash(x,z,q.m.id),finish:col,
      observedSlot,slotLevel:pose?.slot,gable:!pose?.flat}
    b.at(x,0,z,e.yaw,()=>letterbox(b,0,e,q,style,col))
  }
}

function garden(b,q,peers,paths,all,out,fixtures,physical=false,inspect){
  const side=sideBed(q.m)
  if(side?.walls.length)settledGarden(b,{...q,yard:side},out,fixtures,physical)
  if(q.yard)return settledGarden(b,q,out,fixtures,physical)
  const {x,z,nx,nz,rim,depth,m}=q
  if(m.id===4024200)return
  // The building pass already owns this measured entrance and its
  // letterbox. Pass its actual wall location to planting and sky masks.
  if(q.unit?.steps?.court){
    if(out)courtWalls(b,q.unit.steps,out)
    return
  }
  const X=x+nx*rim,Z=z+nz*rim
  const axis=localEdge(b,X,Z,-nz,nx)
  if(!out&&!fixtures)gardenPath(b,q)
  if(unsuitable(b,X,Z,.17)||depth<rim+.515)return
  const style=palette(b,axis,q)
  if(q.f.slab?.post&&style.kind==='open'){
    if(!out&&(!b.level||fixtures))apronPost(b,q,style,paths,fixtures)
    return
  }
  const edge=extent(q,axis,peers,style)
  if(!edge)return
  if(out&&style.kind==='open')return
  let prev
  for(const section of frontSections(b,q,axis,...edge))
    prev=gardenSection(b,q,paths,all,style,section,prev,out,fixtures,physical,inspect)
}

// Retain the planning span so the foliage fit can bend the roots.
// Only cut a finished panel if the actual bole would meet it.
const stems=new WeakMap()
function stemGaps(b,e,lo,hi,style,gaps){
  if(!style.measured){
    let raw=stems.get(b)
    if(!raw){
      raw=[]
      for(const p of b.region.trees(b.cx,b.cz,b.size*.5+18)){
        if(p.h>2.88&&Math.max(p.rx,p.rz)>1.052)raw.push(p)
      }
      stems.set(b,raw)
    }
    // A canopy cell can be offset from its corrected base. Longer
    // surveyed sides can reach outside this normal frontage window.
    if(!raw.some(p=>{
      if(Math.abs(e.normal(p.x,p.z))>.719)return false
      const t=e.distance(p.x,p.z)
      return t>=lo-.843&&t<=hi+.843
    }))return false
  }
  const mid=.5*(lo+hi),r=4+.5*(hi-lo)
  const cx=e.x+mid*e.tx,cz=e.z+mid*e.tz
  const local=Object.assign(Object.create(b),{cx,cz,ox:cx-r,oz:cz-r,size:2*r})
  const pier=['basalt','wall','block','brick'].includes(style.kind)?.196:.077
  let used=false
  for(const tree of correctedTrees(local)){
    const {x,z,rx,rz}=tree
    const w=Math.max(rx,rz)*trunkSize(tree)
    const radius=style.measured?Math.max(.196,w+.095):fenceClearance(w),d=e.normal(x,z)
    if(Math.abs(d)>=radius)continue
    const t=e.distance(x,z),beside=Math.max(lo-t,t-hi,0)
    if(d*d+beside*beside>=radius*radius)continue
    const half=pier+Math.max(.231,(w>.57?1.456:1.312)*w)
    gaps.cut(t-half,t+half)
    used=true
  }
  return used
}

// A detached garage or the wing of the next house can occupy the
// return of a different parcel. The midpoint is often on clear grass
// even when several boards at a corner run through the building.
function buildingCuts(b,e,gaps,lo,hi,m){
  const mid=(lo+hi)*.5,r=(hi-lo)*.5
  const x=e.x+e.tx*mid,z=e.z+e.tz*mid
  const tx=Math.abs(e.tx),tz=Math.abs(e.tz)
  for(const other of b.region.houses(x,z,r+.71,true)){
    if(other.r[6]===11||other.r[6]===13)continue
    const space=other===m?.709:.262
    const dx=.5*(other.c-other.a),dz=.5*(other.d-other.b)
    const nx=e.normal(other.a+dx,other.b+dz)
    if(Math.abs(nx)>dx*tz+dz*tx+space)continue
    const pt=other.r[1],{x:u,z:v}=other.s
    for(let i=0,j=pt.length-2;i<pt.length;j=i,i+=2){
      const ax=u+pt[j]*.1,az=v+pt[j+1]*.1
      const bx=u+pt[i]*.1,bz=v+pt[i+1]*.1
      gaps.avoid({ax,az,bx,bz},space)
    }
  }
}

function gardenSection(b,q,paths,all,style,{e,lo,hi,t,gate},prev,out,fixtures,physical,inspect){
  if(fixtures&&!gate)return
  const {rim,m}=q
  const {x:X,z:Z}=e
  if(q.lot&&(unsuitable(b,X,Z,.17)||sealDistance(b.region,X,Z,.68)<.33))return
  const gaps=freeIntervals(e,lo,hi)
  if(style.opening){
    // The frontage may run backwards and can be clipped at either
    // end. Derive both positions in its local frame before trimming.
    const {ax,az,tx,tz}=q.lot.guide
    const origin=e.distance(ax,az),step=(tx*e.tx+tz*e.tz)/8
    const a=origin+(style.opening&255)*step,c=origin+(style.opening>>>8)*step
    gaps.cut(Math.min(a,c)-.129,Math.max(a,c)+.129)
  }
  stationOpenings(e,gaps,Math.max(Math.abs(lo),Math.abs(hi)))
  rangeCuts(b,e,out&&!physical?paths.filter(p=>p.drive):paths,all,gaps,true,Math.max(15,3-lo,hi+3),.28)
  const guide=q.lot?.guide||axisGuide(q)
  const profile=guide?.profile
  const trim=profile&&!profile.open&&!q.unit&&!q.observed
  if(trim&&!profile.planted)trimGarden(e,guide,gaps,lo,hi)
  buildingCuts(b,e,gaps,lo,hi,m)
  for(const line of all.lines)if(line.k>=4&&line.k<=7)gaps.avoid(line,1.07)
  trimTraffic(b,e,gaps,style.h,true)
  if((!out||physical)&&q.foot&&!q.foot.joined)gaps.cut(t-.729,t+.729)
  const fittings=gate&&(!b.level||fixtures)&&m.id!==4023813
  let post
  if(trim&&profile.planted){
    if(!out&&fittings&&q.foot&&!q.foot.joined)post=hedgePost(b.region,e,guide,gaps.result(),t)
    trimGarden(e,guide,gaps,lo,hi)
  }
  // Drop isolated fragments beside drives. Retain short returns
  // at gates, between units and along measured barriers.
  const inferred=q.lot?.guide&&!q.unit&&!q.lot.guide.height&&!q.lot.guide.coping
  const wide=(a,c)=>c-a>.548&&(!inferred||c-a>1.112||
    gate&&q.foot&&Math.min(Math.abs(a-t),Math.abs(c-t))<1.092)
  const pieces=gaps.result().filter(([a,c])=>{
    const x=X+e.tx*(a+c)*.5,z=Z+e.tz*(a+c)*.5
    return wide(a,c)&&!b.region.blocked(x,z,.274)
  })
  if(!pieces.length&&post===undefined)return
  const curves=style.kind!=='open'&&q.lot?.outline?.curves
  const removed=gate&&!curves&&(!out||physical)&&panelGap(q,guide,style,e,lo,hi,t,pieces,inspect)
  if(out){
    if(physical&&stemGaps(b,e,lo,hi,style,gaps)){
      const remaining=gaps.result().filter(([a,c])=>wide(a,c)&&pieces.some(([u,v])=>a>=u&&c<=v))
      pieces.splice(0,pieces.length,...remaining)
    }
    // The dry planting pass still protects the original line. Opening
    // a measured lawn must not replace the old boards with a new hedge.
    if(physical&&curves)trimCurve(q,e,curves,pieces,gaps,wide)
    if(removed)omitPanel(removed,pieces)
    for(const [a,c] of pieces){
      const mid=(a+c)*.5
      out.push({ax:X+e.tx*a,az:Z+e.tz*a,bx:X+e.tx*c,bz:Z+e.tz*c,
        x:X+e.tx*mid,z:Z+e.tz*mid,length:c-a,height:style.h,kind:style.kind})
    }
    return
  }
  // The geometry and the planting pass use identical gate cuts and
  // offsets. Reserve the whole lid and rear wheel bar on a rotated bin.
  let box,wheelie,standalone=false
  if(fittings){
    const positions=pieces.filter(([a,c])=>c-a>.845).map(([a,c])=>clamp(t,a+.375,c-.375))
    positions.sort((a,c)=>Math.abs(a-t)-Math.abs(c-t))
    box=positions[0]
    if(post!==undefined&&(box===undefined||Math.abs(box-t)>1.718)){
      box=post
      standalone=true
    }else if(box!==undefined&&noise(m.x,m.z,43)<.188&&q.depth>rim+3.635){
      const v=box+(Math.sign(box-t)||1)*.656
      if(pieces.some(([a,c])=>v>a+.369&&v<c-.369)&&
         !b.region.blocked(X+e.tx*v+q.nx*.829,Z+e.tz*v+q.nz*.829,.396))wheelie=v
    }
  }
  // Keep the landing clear where paving crosses the former panel.
  // On open turf retain the mailbox station and planting allowance.
  if(removed?.paved){
    if(box>removed.a&&box<removed.c)box=undefined
    if(wheelie>removed.a&&wheelie<removed.c)wheelie=undefined
  }
  if(fixtures){
    if(box!==undefined)fixtures.push({kind:'letterbox',x:X+e.tx*box,z:Z+e.tz*box,r:standalone?.361:.524})
    if(wheelie!==undefined)fixtures.push({kind:'bin',
      x:X+e.tx*wheelie+e.tz*.829,z:Z+e.tz*wheelie-e.tx*.829,r:.536})
    return
  }
  if(pieces.length&&style.kind!=='open'&&stemGaps(b,e,lo,hi,style,gaps)){
    const clear=gaps.result().filter(([a,c])=>wide(a,c)&&
      pieces.some(([u,v])=>a>=u&&c<=v))
    if(!clear.length&&!standalone)return
    pieces.splice(0,pieces.length,...clear)
    if(!standalone&&box!==undefined&&!pieces.some(([a,c])=>box>a+.307&&box<c-.307))box=undefined
    if(wheelie!==undefined&&!pieces.some(([a,c])=>wheelie>a+.369&&wheelie<c-.369))wheelie=undefined
  }
  if(removed){
    omitPanel(removed,pieces)
    if(box>removed.a&&box<removed.c)standalone=true
  }
  // Keep the original gate-side fittings. Change the mailbox to its
  // freestanding form if the panel supporting it has been removed.
  if(curves&&trimCurve(q,e,curves,pieces,gaps,wide)&&box!==undefined&&
      !pieces.some(([a,c])=>box>a+.307&&box<c-.307))standalone=true
  b.at(X,0,Z,e.yaw,()=>{
    for(const [a,c] of pieces){
      const shared=prev&&Math.hypot(X+e.tx*a-prev.x,Z+e.tz*a-prev.z)<.044
      fence(b,e,a,c,style,shared)
    }
    if(!gate||b.level)return
    const left=pieces.find(([a,c])=>Math.abs(c-t+.729)<.181)
    const right=pieces.find(([a,c])=>Math.abs(a-t-.729)<.181)
    if(q.foot&&!q.foot.joined&&(!q.entry||q.entry.depth>rim+.644)&&left&&right&&style.kind!=='open'&&noise(X,Z,581)<.686){
      yardGate(b,q,e,t,left,right,style,sawnTie)
    }
    if(box!==undefined)letterbox(b,box,e,q,
      standalone?{...style,kind:'open',h:0,rail:false}:style,from(dark,style.key))
    if(wheelie!==undefined)withSeed(style.key,()=>bin(b,wheelie,e.ground(wheelie,-.829),-.829))
  })
  if(!pieces.length)return
  const end=pieces.at(-1)[1]
  return {x:X+e.tx*end,z:Z+e.tz*end}
}

// A narrow staggered crossing often has an unqualified OSM fence.
// On the central refuge it is a galvanized pedestrian rail. KartaView
// 433123181 and 376646772 show the rounded hoops at Lincoln Road.
function medianRail(b,line,x,z){
  if(line.k!==4||line.spec||line.h>1.24||line.length>58.19)return false
  const w=b.region
  const one=r=>r.k>=2&&r.k<=6&&r.flags&1&&!(r.flags&6)
  const lead=w.roadAt(x,z,3.417,one)
  if(!lead)return false
  const r=lead.road
  const axis=t=>t.flags&8192?-1:1
  const other=w.roadAt(x,z,5.599,t=>one(t)&&t.id!==r.id&&
    (t.tx*r.tx+t.tz*r.tz)*axis(t)*axis(r)<-.603)
  return !!other&&(Math.abs(lead.side)>r.half-2.48&&Math.abs(other.side)>other.road.half-2.48)
}

function pedestrianRail(b,e,half,all){
  const world=b.region
  const valid=(x,z)=>{
    if(sealDistance(world,x,z,.314)<.19||world.blocked(x,z,.23))return false
    if(world.motorways?.obscures(x,z,b.ground(x,z),1.08,.51))return false
    if(world.roadAt(x,z,1.16,t=>!(t.flags&6)&&(t.k===11||t.k===17),true))return false
    if(world.roadAt(x,z,.74,t=>!(t.flags&6)&&(t.k===12||t.k===13),true))return false
    if((all.columns||[]).some(p=>(p.x-x)**2+(p.z-z)**2<.375**2))return false
    return true
  }
  const n=Math.max(1,Math.ceil(half*2/2.156))
  for(let i=0;i<n;i++){
    const s=mix(-half,half,(i+.5)/n)
    const x=e.x+e.tx*s,z=e.z+e.tz*s
    let hit
    for(let j=0;j<=16&&!hit;j++){
      const d=(j%2?1:-1)*Math.ceil(j*.5)*.183
      const u=x-e.tz*d,v=z+e.tx*d
      if(!valid(u,v))continue
      let m=half/n-.062
      const clear=a=>valid(u+e.tx*a,v+e.tz*a)
      while(m>.355&&!(clear(m)&&clear(-m)))m-=.148
      if(m>=.355)hit={u,v,m}
    }
    if(!hit)continue
    const {u,v,m}=hit
    const a=groundAt(b,u-e.tx*m,v-e.tz*m)+.132,c=groundAt(b,u+e.tx*m,v+e.tz*m)+.132
    const h=Math.max(a,c)+.978,col=0xadb3af
    b.at(u,0,v,e.yaw,()=>{
      if(b.level===2){
        const mat=b.batches.has('far')?'far':'paint'
        b.face(mat,col,[-m,h-.106,0],[m,h-.106,0],[m,h,0],[-m,h,0])
        return
      }
      const radius=.156
      const pipe=(p,q)=>b.pipe([...p,0],[...q,0],.036,col,'metal',.036,b.level?4:7,false)
      for(const sign of [-1,1]){
        const x=m*sign,y=sign>0?c:a
        pipe([x,y-.091],[x,h-radius])
        b.pipe([x,y-.026,0],[x,y+.033,0],.091,0x6f7471,'metal',.076,7)
        const n=b.level?1:4
        const p=i=>{
          const f=i/n*Math.PI*.5
          return [x-sign*radius*(1-Math.cos(f)),h-radius+radius*Math.sin(f)]
        }
        for(let j=1;j<=n;j++)pipe(p(j-1),p(j))
      }
      pipe([-m+radius,h],[m-radius,h])
      b.hit(0,0,m*2+.075,.088)
    })
  }
}

// Fences mapped along the edge of a raised footway belong on that
// deck. Its parapets are modelled by bridges.js at the correct level.
// Test direction too, preserving the banks under a transverse bridge.
function upperParapet(b,line,x,z){
  const key=Math.floor(x/60)*32768+Math.floor(z/60)
  const list=b.region.bridges?.cells?.get(key)
  if(!list)return false
  for(const {a,b:end,tx,tz,d,route} of list){
    if(!(route.flags&2)||Math.abs(tx*line.tx+tz*line.tz)<.947)continue
    const u=(x-a.x)*tx+(z-a.z)*tz,v=(x-a.x)*tz-(z-a.z)*tx
    if(u<-.112||u>d+.112||Math.abs(v)>route.half+(route.k>9?1.68:.719))continue
    if(mix(a.y,end.y,clamp(u/d,0,1))-b.ground(x,z)>.607)return true
  }
  return false
}

// Reuse the actual render intervals when integrating ground shelter.
// Opaque types include inferred timber on unqualified mapped runs.
// Keep specialised barriers and open rails out of these two masks.
const opaqueTypes=new Set(['basalt','wall','brick','block','sleeper','slat','timber','sheet'])
export function mappedScreens(b,pad,all=survey(b,34),paths=accessPaths(b,30)){
  const runs=[]
  mapped(b,all,paths,all.lines,{runs,reach:b.size*.5+pad})
  return runs
}

function mapped(b,all,paths,lines=all.lines,shade){
  for(const line of lines){
    const {ax,az,tx,tz,length,k,spec,h}=line
    if(k===5&&spec==='Albert Barracks Wall')continue
    if(k===8&&puhiRail(line)||k===4&&followsStones(line))continue
    const taura=k===4&&b.region.bridges?.taurarua&&tauraFence(line)
    if(taura==='deck')continue
    if(originalSummitEdge(line))continue
    if(k<4||k>10||k===7||k===9||k===6&&spec==='Bluestone Wall')continue
    const n=Math.max(1,Math.ceil(length/10.57))
    const kind=fenceKind(k,spec,line.record)
    if(shade&&(!opaqueTypes.has(kind)||line.stop||taura||/mesh|chain|wire|net|rail|gate|open/i.test(spec)))continue
    const bank=k===5&&bankEdge(b,line)
    if(shade&&bank)continue
    const stock=kind==='stock'||kind==='electric'||kind==='barbed_wire'||
      kind==='split_rail'||kind==='post_and_rail'||kind==='knee_rail'
    let previous=-Infinity
    for(let i=0;i<n;i++){
      const x=ax+tx*length*(i+.5)/n,z=az+tz*length*(i+.5)/n
      const reach=shade&&shade.reach+length/(2*n)
      if(shade?Math.max(Math.abs(x-b.cx),Math.abs(z-b.cz))>reach:!b.covers(x,z))continue
      if(unsuitable(b,x,z,.034))continue
      if((k===4||k===6)&&wellesleyEdge(x,z))continue
      // The suspended Te Wānanga promenade owns these parapets.
      if(k===4&&x>1430&&x<1508&&z> -1533&&z< -1497)continue
      if(k===4&&nearPrinces(x,z)){
        const [u,v]=clockLocal(x,z)
        // Low bed edging on the ClockTower frontage, and wrought iron
        // on the Albert Park boundary across the zebra.
        if(u> -8.81&&u< -7.12&&v> -57&&v< -6||
          u> -43&&u< -40.5&&v> -64&&v<81)continue
      }
      if((shade||k===4||k===8||k===10)&&upperParapet(b,line,x,z))continue
      const motorway=motorwayWall(b,line,x,z)
      if(motorway==='omit'||shade&&motorway==='concrete')continue
      if(k===4&&x>430&&x<736&&z> -300&&z<390){
        // Both sides of the Lightpath and the K Road art panels are
        // already modelled at deck height. Never repeat them at grade.
        if(spec==='All Fresco: Overbridge Stories'||spec==='Kia Kaha Karangahape')continue
        if(b.region.roadAt(x,z,3,r=>r.id===341356646))continue
        if(nearCut(b.region,x,z,1.67)?.e.west)continue
      }
      if(k===6&&[-.4,0,.4].some(f=>nearCut(b.region,x+tx*length*f/n,z+tz*length*f/n,1.09)))continue
      const e=localEdge(b,x,z,tx,tz),half=length/(2*n)
      if(stationEdge(x,z))continue
      if(shade&&(e.median||k===6&&inPlaza(x,z,4)))continue
      if(medianRail(b,line,x,z)){
        if(!shade)pedestrianRail(b,e,half,all)
        continue
      }
      const gap=freeIntervals(e,-half,half)
      stationOpenings(e,gap,half)
      rangeCuts(b,e,paths,all,gap,k===4||k===5)
      if(k!==6)for(const wall of all.lines)if(wall.k===6){
        const parallel=Math.abs(tx*wall.tx+tz*wall.tz)>.982
        gap.avoid(wall,parallel?.146:.39)
      }
      for(const p of all.points)if(p.k===21&&Math.abs(e.normal(p.x,p.z))<.88){
        const t=e.distance(p.x,p.z)
        gap.cut(t-1.543,t+1.543)
      }
      const key=hash(ax,az,887)
      const mesh=(k===4||kind==='net')&&motorway!=='concrete'?
        meshFence(b.region,x,z,tx,tz,kind==='net'?'wire_mesh':spec,h):null
      const height=line.stop?.height??clamp(fenceHeight(k,h,kind,line.record,mesh),.34,3.874)
      if(shade&&(mesh||height<.55))continue
      trimTraffic(b,e,gap,height,k===4||k===5,true)
      const col=shade?null:fenceTint(line.record)||(kind==='basalt'?from(rock,key):
        kind==='timber'||kind==='sleeper'||kind==='slat'||stock?from(timber,key):
        kind==='picket'?from(whites,key):kind==='sheet'?0x90938b:
        kind==='wall'?0xc0b9a9:kind==='brick'||kind==='block'?wallTone(key,kind):lead)
      const emit=()=>{
        for(const [a,c] of gap.result()){
          const l=e.ground(a),m=e.ground((a+c)*.5),r=e.ground(c)
          if(Math.max(Math.abs(l-m),Math.abs(r-m))>.289*(c-a)+.23)continue
          if(shade){
            if(c-a>=.357)shade.runs.push({ax:x+tx*a,az:z+tz*a,bx:x+tx*c,bz:z+tz*c,kind,height})
            continue
          }
          if(bank){bankWall(b,e,a,c);continue}
          if(taura)bayRail(b,e,a,c,taura==='guard')
          else if(line.stop)hockeyStop(b,e,a,c,line,length*(i+.5)/n,half)
          else if(mesh)meshSpan(b,e,a,c,height,mesh.sport)
          else if(stock){
            if(c-a<.357)continue
            const u=length*(i+.5)/n
            stockSpan(b,e,a,c,kind,height,col,key,Math.abs(u+a-previous)<.008)
            previous=u+c
          }else if(b.level===2){
            if(c-a>.416)distantFence(b,a,c,e.ground,motorway==='concrete'?'wall':kind,
              motorway==='concrete'?.958:k===6&&inPlaza(x,z,4)?.34:height,motorway==='concrete'?0xa19e96:col)
          }else if(motorway==='concrete'){
            const height=.958
            b.beam(a,l+.374,c,r+.374,0,1.159,.29,0x979589,'pierFace')
            b.beam(a,l+height,c,r+height,0,.089,.311,0xaca89c,'pierFace')
            b.hit((a+c)*.5,0,c-a,.31)
          }else if(k===6&&inPlaza(x,z,4)){
            // Low cast returns at the vehicle entrance on Hamer St.
            b.beam(a,l+.083,c,r+.083,0,.441,.228,0x98988f,'pierFace')
            b.beam(a,l+.309,c,r+.309,0,.034,.24,0xb6b6ad,'pierFace')
            b.hit((a+c)*.5,0,c-a,.228)
          }else if(kind!=='rail')fence(b,e,a,c,{kind,h:height,col,key,
            fieldstone:((line.record>>5)&7)===1||spec==='rock'})
          else{
            const count=Math.max(1,Math.ceil((c-a)/2.03))
            for(let j=0;j<=count;j++){
              const u=mix(a,c,j/count)
              b.box(u,e.ground(u)+height*.427,0,.105,height*1.23,.089,lead,'metal')
            }
            b.beam(a,e.ground(a)+height,c,e.ground(c)+height,0,k===8?.253:.057,.069,0x8c9393,'metal')
          }
        }
      }
      if(shade)emit()
      else b.at(x,0,z,e.yaw,emit)
    }
  }
}

// Paired low scoria walls and the double-sided clinic sign at the
// Dexter Avenue crossing. Measured features in KartaView 363639477.
function clinic(b){
  if(Math.abs(b.cx+205)>b.size*.5+22||Math.abs(b.cz-3135)>b.size*.5+28)return
  const angle=Math.atan2(-1,-.276),scale=Math.hypot(1,.276)
  for(const {start,end,lo,hi} of clinicWalls){
    const z=(start+end)*.5,x=clinicX(z)
    if(!b.covers(x,z))continue
    const half=(end-start)*.5*scale
    const style={kind:'basalt',col:0x6b685e,h:hi-lo+.088,key:hash(x,z,3818)}
    b.at(x,0,z,angle,()=>{
      fence(b,{ground:()=>lo+.131},-half,half,style)
      if(b.level===2)return
      for(const s of [-1,1]){
        const edge=half*s
        b.box(edge,hi+.184,0,.349,.118,.338,0x615d54,'aggregate')
        b.box(edge,hi+.263,0,.377,.064,.382,0x85837c,'rock')
      }
    })
  }
  const x=-205.76,z=3134.9
  if(b.level===2||!b.covers(x,z))return
  b.at(x,55.145,z,-2.941,()=>{
    const white=0xe6e6dd
    for(const side of [-1,1])b.box(side*.424,.877,0,.077,2.494,.092,white,'paint',.62)
    b.box(0,1.65,0,1.056,1.26,.103,white,'paint')
    for(const side of [0,Math.PI])b.at(0,1.65,0,side,()=>{
      b.label('Total Therapy',0,0,.056,1.031,1.237,0x314e5a,white,'clinic')
    })
    b.hit(0,0,1.046,.125)
  })
}

const palingColours=[
  0xa29179,0x908373,0xa49883,0x695346,0x978a74,
  0x7a766b,0x88725c,0x6d695d,0xb19c83,0x706859,
  0x54564d,0x736858,0x938577,0x8e795d,0x7a6850
]
// Same grain for the posts and transoms. Rotate the timber member so
// local Y always follows the fibres, including on a sloping site.
// Each 4 m band on a rail carries the paint flag. A pair of bands
// records the width of a cut to 1/300 m so the face and the two narrow
// returns have bevels of the same size. Code zero is for older seat UVs.
const railV=(width,painted)=>(painted?776:772)+8*Math.round(Math.min(width,.148)*300)+.11

// Fit a shallow bevel and overhang to the post. Grain runs along the
// ledge. The cap remains centred on the upright on both sides of a slope.
function timberCap(b,x,y,z,size,col,key,painted){
  const r=size*.5+.011
  const corners=[[1,1],[1,-1],[-1,-1],[-1,1]]
  const ring=(radius,rise)=>corners.map(([s,t])=>[x+radius*s,y+rise,z+radius*t])
  const lip=ring(r-.003,-.002),rim=ring(r,.023),top=ring(r-.017,.043)
  const run=railV((r-.017)*2,painted)+noise(key,49)*.79
  function strip(a,c,w,j,tint,shadow){
    const u=1.5+Math.abs(key+j*71)%233,v=railV(w,painted)
    const left=u-w/.298,right=u+w/.298,k=(j+1)%4
    b.face('paling',tint,a[j],a[k],c[k],c[j],
      [left,v,left,v+2*r,right,v+2*r,right,v],shadow)
  }
  for(let i=0;i<4;i++){
    strip(lip,rim,.025,i,shade(col,.918),[.74,.74,1,1])
    strip(rim,top,.026,i,shade(col,1.07))
  }
  const span=(r-.017)*2,u=1.5+Math.abs(key+7)%227
  const half=Math.min(.148,span)/.298
  const a=u-half,c=u+half
  b.face('paling',col,...top,[a,run,c,run,c,run+span,a,run+span])
  b.face('paint',shade(col,.52),lip[3],lip[2],lip[1],lip[0])
}

function sawnTie(b,x,y,z,w,h,d,angle,col,seed,post=false,painted=false){
  b.at(x,y,z,0,()=>{
    const a=w*.5,q=d*.5,u=h*.5
    const tint=post?[.559,.541,.918,.96]:[.89,.884,1,.983]
    const face=(s,t,f,g,start,depth)=>{
      const low=post?768.11:railV(depth,painted),top=low+h
      // Negative U marks a painted post. Its vertical datum still
      // follows the soil, independent of the height of the top rail.
      const sign=post&&painted?-1:1
      const left=sign*(1.5+Math.abs(seed+start*767)%233-Math.min(.148,depth)/.298)
      const right=left+sign*Math.min(.148,depth)/.149
      b.face('paling',col,[s,-u,t],[f,-u,g],[f,u,g],[s,u,t],
        [left,low,right,low,right,top,left,top],tint)
    }
    face(-a,q,a,q,0,w)
    face(a,-q,-a,-q,1,w)
    face(a,q,a,-q,2,d)
    face(-a,-q,-a,q,3,d)
    b.face('paint',col,[-a,u,q],[a,u,q],[a,u,-q],[-a,u,-q])
    b.face('paint',col,[a,-u,q],[-a,-u,q],[-a,-u,-q],[a,-u,-q])
  },0,angle)
}
function timberBay(b,l,r,y,v,h,t,col,seed,post,capped,screen=false){
  // Rough-sawn 150 mm palings on three arrises. The support side is
  // visible through adjacent yards. Grain runs up every board.
  const c=y+h,d=v+t
  const face=(a,q,k,o,depth,tint,bottom=.47)=>{
    const a0=[a[0],a[1],depth],a1=[q[0],q[1],depth],b0=[o[0],o[1],depth],b1=[k[0],k[1],depth]
    if(depth>=0)b.face('paint',tint,a0,a1,b1,b0,null,[bottom,bottom,1,.944])
    else b.face('paint',tint,a1,a0,b0,b1,null,[bottom,bottom,.944,1])
  }
  const frame=shade(col,.724)
  const shadow=shade(col,.242)
  const front=()=>[[l,y-.167],[r,v-.167],[r,d-.032],[l,c-.032]]
  for(const sign of [-1,1])face(...front(),sign*.008,shadow)
  const n=Math.max(2,Math.round((r-l)/.151))
  for(let i=0;i<n;i++){
    const left=(i+.017)/n,right=(i+.983)/n
    const a=mix(l,r,left),u=mix(l,r,right)
    const rise=capped?.003:(noise(seed,i,142)-.5)*.058
    const colour=shade(col,.814+.321*noise(seed,i,354))
    const z=.016+.007*noise(seed,i,883)
    const bottom=mix(y,v,left)-.141,end=mix(y,v,right)-.141
    const top=mix(c,d,left)+rise,high=mix(c,d,right)+rise
    const start=2+Math.abs(seed+i*1051)%241
    const h0=Math.round(mix(h,t,(left+right)*.5)*40)
    const ground=(Math.min(h,t)>1.385?0:384)+h0*4+.25,low=ground-.141,upper=ground+h0/40+rise
    const k=start+.005,j=start+.995
    b.face('paling',colour,[a,bottom,z],[u,end,z],[u,high,z],[a,top,z],
      [k,low,j,low,j,upper,k,upper],[.597,.604,1,.97])
    b.face('paling',colour,[u,end,-z],[a,bottom,-z],[a,top,-z],[u,high,-z],
      [-j,low,-k,low,-k,upper,-j,upper],[.604,.597,.97,1])
    b.face('paint',colour,[a,top,z],[u,high,z],[u,high,-z],[a,top,-z])
  }
  const offsets=Math.min(h,t)>1.385?[.164,.518,.877]:[.217,.815]
  const rail=(a,k,z,w,o,key)=>{
    sawnTie(b,(l+r)*.5,(a+k)*.5,z,w,Math.hypot(r-l,k-a),o,
      Math.atan2(k-a,r-l)-Math.PI*.5,frame,key)
  }
  for(const f of offsets)rail(y+h*f,v+t*f,-.047,.089,.055,seed+Math.round(f*458))
  if(screen){
    const a=Math.atan2(d-c,r-l)-Math.PI*.5,span=Math.hypot(r-l,d-c)
    sawnTie(b,(l+r)*.5,(c+d)*.5-.016,.029,.039,span+.012,.031,a,shade(col,.76),seed+319)
    sawnTie(b,(l+r)*.5,(c+d)*.5+.025,-.011,.051,span+.018,.139,a,shade(col,1.127),seed)
  }else if(capped)rail(c+.019,d+.019,0,.039,.078,seed)
  const pier=(u,a,q)=>{
    const height=a+q+.039
    sawnTie(b,u,(a+height-.139)*.5,-.092,.111,height-a+.139,.109,0,frame,seed+367,true)
    b.box(u,height+.003,-.092,.115,.013,.113,col)
  }
  if(post)pier(l+.049,y,h)
  pier(r-.049,v,t)
}

function lotFence(b,p,l,r){
  const {x,z,tx,tz}=p
  if(p.wire){
    const e=localEdge(b,x,z,tx,tz)
    b.at(x,0,z,e.yaw,()=>meshSpan(b,e,l,r,2.18,false))
    return
  }
  const hashKey=hash(p.ax,p.az,638)
  const col=p.screen&&p.coping?paleFinish(p.coping,hashKey):
    from(p.screen?screens:palingColours,hashKey)
  const fullHeight=p.height||1.54+noise(p.ax,p.az,416)*.287
  const ends=[l,r].map(t=>{
    const a=x+t*tx,c=z+t*tz
    const road=b.region.roadAt(a,c,13,usableRoad)
    if(!road||Math.abs(road.road.tx*tx+road.road.tz*tz)>.845)return 12.5
    return Math.max(0,road.d-road.road.half)
  })
  const station=t=>{
    const x0=x+t*tx,z0=z+t*tz
    const base=(!b.level||p.sideBands?groundAt(b,x0,z0):b.ground(x0,z0))+.132
    // A metre DEM smooths the sharp top of a retaining board. The
    // street-side ground immediately behind the fence gives the top
    // of this lost step. Embed a plinth back into the sloping bank.
    // The local bands are already measured above the ground here.
    let y=base
    if(p.screen&&!p.sideBands){
      const a=x0-tz*1.275,c=z0+tx*1.275
      const path=b.ground(a,c)*.5+.25*(b.ground(a-tx*1.316,c-tz*1.316)+b.ground(a+tx*1.316,c+tz*1.316))
      y+=clamp(path+.125-base,0,1.197)
    }
    const road=Math.min(ends[0]+t-l,ends[1]+r-t)
    // Rake down the end of each screened side at a junction. It
    // still meets the lower fence on the incoming street frontage.
    const h=p.screen?
      fullHeight-Math.max(0,fullHeight-1.447)*clamp((9.43-road)/2.016,0,1):
      fullHeight-Math.max(0,fullHeight-1.153)*clamp((9.54-road)/3.54,0,1)
    return {y,h,base}
  }
  // Shorter chords keep a measured low panel seated on the coarse mesh.
  const step=b.level===2?(p.sideBands?3.1:5.84):p.screen?2.087:2.493
  const n=Math.max(1,Math.ceil((r-l)/step))
  let a=l,start=station(a)
  const id=b.batches.has('far')?'far':'paint'
  let first=true
  b.at(x,0,z,Math.atan2(-tz,tx),()=>{
    for(let j=1;j<=n;j++){
      const c=mix(l,r,j/n),end=station(c),{y,h}=start,{y:v,h:t}=end
      const mid=(a+c)*.5
      // Inferred parcel divisions sometimes run down a bank into the
      // tide. Keep measured screens and mapped waterfront guards intact.
      const dry=p.k!==2||Math.min(start.base,end.base)>.271
      const safe=dry&&Math.abs(y-v)<.67*(c-a)+.15&&!stationEdge(x+mid*tx,z+mid*tz,.362)
      if(safe){
        if(!b.level){
          if(y>start.base+.081||v>end.base+.081){
            const base=shade(col,.493)
            for(const side of [-1,1]){
              const z=.049*side
              const sideA=[a,start.base-.255,z],sideB=[c,end.base-.255,z]
              const topA=[a,y-.062,z],topB=[c,v-.062,z]
              if(side===1)b.face('paint',base,sideA,sideB,topB,topA,null,[.334,.36,.918,.954])
              else b.face('paint',base,sideB,sideA,topA,topB,null,[.36,.334,.954,.918])
            }
            for(const u of [a+.054,c-.054]){
              const left=u<mid,lo=(left?start.base:end.base)-.178
              const hi=(left?y:v)+.147
              sawnTie(b,u,(lo+hi)*.5,-.082,.119,hi-lo,.136,0,base,hashKey+j*167,true)
            }
            b.beam(a,y-.142,c,v-.142,0,.087,.123,shade(col,.73))
          }
          timberBay(b,a,c,y,v,h,t,col,hashKey+j*1453,first,hashKey%5===0,p.screen)
        }
        else{
          const depth=b.level===1?.073:.081
          const low=start.base-.207,lower=end.base-.207,high=y+h,upper=v+t
          b.face(id,col,[a,low,0],[c,lower,0],[c,upper,0],[a,high,0],null,[.366,.366,1,.962])
          if(id==='paint')b.face(id,col,[c,lower,0],[a,low,0],[a,high,0],[c,upper,0],null,[.366,.366,.962,1])
          b.face(id,col,[a,high,depth],[c,upper,depth],[c,upper,-depth],[a,high,-depth])
          if(b.level===1){
            b.face(id,0x675948,[c,lower,-.017],[c-.118,lower,-.017],[c-.118,upper,-.017],[c,upper,-.017])
            b.face(id,0x675948,[c-.118,lower,.017],[c,lower,.017],[c,upper,.017],[c-.118,upper,.017])
          }
        }
        if(b.level<2)b.hit((a+c)*.5,-.046,c-a,.164)
      }
      first=!safe
      a=c
      start=end
    }
  })
}

export function* propertySpans(b,all,paths,pad=0){
  for(const p of lotLines(b.region,b.cx,b.cz,b.size*.5+pad,1)){
    const {x,z,length,tx,tz}=p
    if(unsuitable(b,x,z,.156))continue
    const e=localEdge(b,x,z,tx,tz)
    const gaps=freeIntervals(e,-length*.5,length*.5)
    // Crossings are clipped to the actual sealed approach in the survey.
    // Match both the 25 mm parcel centre key and the span's type/length.
    const key=Math.round(x*40)*8388608+Math.round(z*40)
    yardPartition(paths,key,p,gaps)
    const cuts=shopCrossings.get(key)
    if(cuts)for(const [kind,size,a,c] of cuts){
      if(kind===p.k&&Math.round(length*100)===size)gaps.cut(a*.01,c*.01)
    }
    // A parcel can pass through a ground-floor shop where the surveyed
    // outline follows the upper storey. Only remove the verified crossing,
    // and only if this is still the same unmeasured boundary.
    if(p.k===2&&!p.height&&gatePartition(paths,key,p))continue
    const opening=p.k===2&&!p.height&&shopGaps.get(key)
    if(opening&&Math.round((p.bx-p.ax)*20)===opening[0]&&Math.round((p.bz-p.az)*20)===opening[1]){
      for(let i=2;i<opening.length;i+=2)gaps.cut(opening[i]*.01,opening[i+1]*.01)
    }
    if(length>21||b.level<2)rangeCuts(b,e,paths,all,gaps)
    else for(const a of paths)if(!a.enclosed)gaps.avoid(a,a.half+.181)
    for(const line of all.lines)if(line.k>=4&&line.k<=8)gaps.avoid(line,line.k===7?.994:.523)
    trimTraffic(b,e,gaps,p.height||1.875,false)
    for(const [l,r] of gaps.result()){
      if(r-l<=.854)continue
      const m=(l+r)*.5
      const sx=x+tx*m,sz=z+tz*m
      if(b.region.blocked(sx,sz,.272)||nearCut(b.region,sx,sz,.653))continue
      if(p.clear)yield* clearSpans(p,l,r)
      // Short industrial return between Eastport and the loader. Keep
      // its posts and blocking line but continue the adjoining mesh.
      else if(key===764806116949&&p.k===2&&!p.height&&
        Math.round(p.ax*20)===45561&&Math.round(p.az*20)===-25822&&
        Math.round(p.bx*20)===45611&&Math.round(p.bz*20)===-25805&&
        b.region.at(x,z)?.b.some(q=>q[0]===-165253605588&&annexSite.unit(q)))yield {p:{...p,wire:true},l,r}
      else yield {p,l,r}
    }
  }
}

// A fitted entrance can survive without a complete paved route to the
// street, e.g. on a short, steep or oblique drive. Leave manoeuvring room
// at the opening itself, even if the property faces a different road.
function reserveDoors(b,e,gaps,half){
  function clear(door,reach){
    if(!door)return
    const {x,z,nx,nz,w}=door
    gaps.avoid({ax:x,az:z,bx:x+nx*reach,bz:z+nz*reach},w*.5+.178)
  }
  for(const m of b.region.houses(e.x,e.z,half+9,true)){
    if(!dwelling(m.r)&&m.r[6]!==9)continue
    const f=frontage(b,m)
    if(!f)continue
    for(const part of f.units||[f]){
      clear(part.door,2.66)
      clear(part.service,2.66)
      clear(part.garage,5.49)
    }
    clear(f.wing?.garage,5.49)
  }
}

// A home can face one street and have a second long privacy screen
// along the other. Require a continuous measured crest at the parcel
// boundary. A street frontage with a gate already owns its treatment.
export function* secondaryScreens(b,all,paths,pad=0,peers=frontPeers(b,pad),physical=true){
  const w=b.region
  let extra
  for(const edge of lotLines(w,b.cx,b.cz,b.size*.5+pad,0)){
    if(!edge.height&&(!edge.sideBands||(edge.frontHint&255)===1))continue
    const {x,z,tx,tz,length}=edge
    const road=w.roadAt(x,z,13.66,r=>usableRoad(r)&&Math.abs(tx*r.tx+tz*r.tz)>.838)
    if(!road||road.d<road.road.half+.411||road.road.flags&80||road.road.speed>80)continue
    const dir=(road.z-z)*tx>(road.x-x)*tz?1:-1
    const e=localEdge(b,x,z,dir*tx,dir*tz)
    const half=length*.5
    let used=false
    const gaps=freeIntervals(e,-half+.05,half-.05)
    for(const q of peers){
      const own=edge===q.lot?.guide
      if(own&&(!edge.sideBands||length<=28||q.unit)){used=true;break}
      if(!own&&Math.abs(q.tx*tx+q.tz*tz)<.866)continue
      const a=q.x+q.rim*q.nx,c=q.z+q.rim*q.nz
      const t=Math.abs(e.distance(a,c)),n=Math.abs(e.normal(a,c))
      if(!own&&t<=half+1.337&&n<=2.784){used=true;break}
      if(!edge.sideBands||t>half+18.6||n>11.93)continue
      // A garden may own just part of a long corner frontage. A
      // neighbouring frontage can also project into this parcel from
      // beyond its end. Reserve their actual chords, gates included.
      const axis=localEdge(b,a,c,-q.nz,q.nx)
      const span=extent(q,axis,peers,palette(b,axis,q))
      if(!span)continue
      for(const {e:v,lo,hi} of frontSections(b,q,axis,...span)){
        gaps.avoid({ax:v.x+v.tx*lo,az:v.z+v.tz*lo,bx:v.x+v.tx*hi,bz:v.z+v.tz*hi},own?.147:.59)
      }
    }
    if(used||unsuitable(b,x,z,.257))continue
    if(edge.sideBands){
      reserveDoors(b,e,gaps,half)
      // Reserve both independently measured gaps. The direction in
      // the survey is fixed, even where the road reverses direction.
      const hint=edge.frontHint>>>8
      if(hint){
        const a=dir*((hint&255)/8-half),c=dir*((hint>>>8)/8-half)
        gaps.cut(Math.min(a,c)-.18,Math.max(a,c)+.18)
      }
      if(edge.apron){
        const t=dir*((edge.apron&127)*.25-half),width=edge.apron&128?1.75:1.49
        gaps.cut(t-width,t+width)
      }
    }
    const reach=half+5
    all??=survey(b,pad+29)
    paths??=accessPaths(b,pad+15)
    if(reach>15&&!extra)extra=accessPaths(b,pad+28)
    rangeCuts(b,e,extra||paths,all,gaps,true,Math.max(15,reach))
    for(const line of all.lines)if(line.k>=4&&line.k<=8)gaps.avoid(line,line.k===7?1.11:.585)
    stationOpenings(e,gaps,half)
    for(const t of w.trees(x,z,half+.84)){
      const d=Math.abs(e.normal(t.x,t.z))
      const r=clamp(t.h*.014,.142,.532)
      if(d>r+.115)continue
      const u=e.distance(t.x,t.z)
      gaps.cut(u-r-.107,u+r+.107)
    }
    trimTraffic(b,e,gaps,edge.height||2.24,true,true)
    for(const [a,c] of gaps.result()){
      const n=Math.ceil((c-a)/.56)
      for(let i=0;i<=n;i++){
        const u=mix(a,c,i/n),X=x+u*e.tx,Z=z+u*e.tz
        if(w.blocked(X,Z,.38)||nearCut(w,X,Z,.41)||b.ground(X,Z)<.16)gaps.cut(u-.487,u+.487)
      }
    }

    // The dry pass supplies the initial foliage exclusion. Only after
    // planting has a position can a finished run fit around each stem.
    if(physical&&edge.sideBands&&gaps.result().length)
      stemGaps(b,e,-half,half,{kind:'timber',measured:true},gaps)
    const p={...edge,tx:e.tx,tz:e.tz,screen:true}
    for(const [l,r] of gaps.result()){
      if(r-l<=1.618)continue
      if(!edge.sideBands){yield {p,l,r};continue}
      for(const {a,b,h,pale} of edge.sideBands){
        const lo=Math.max(l,dir>0?a-half:half-b)
        const hi=Math.min(r,dir>0?b-half:half-a)
        if(hi-lo>2.63)yield {p:{...p,height:h,coping:p.coping||(pale?1:0)},l:lo,r:hi}
      }
    }
  }
}

const frontCache=new WeakMap()
function frontPeers(b,pad=0){
  const saved=frontCache.get(b)
  if(saved&&saved.pad>=pad)return saved.peers
  const peers=[]
  const include=q=>{
    if(q&&(q.foot||q.drive||q.f?.mappedGate)&&q.road.flags&128&&q.depth>q.rim+.5)peers.push(q)
  }
  for(const m of b.region.houses(b.cx,b.cz,b.size*.5+54+pad)){
    if(m.r[6]!==1&&m.r[6]!==2)continue
    const q=frontagePlan(b,m)
    include(q)
    q?.terraces?.forEach(include)
  }
  frontCache.set(b,{peers,pad})
  return peers
}

// Tie each chord to the centre of the actual public walking surface.
// U and V fall back onto that surface. The returned gap excludes the
// width of the path, leaving broad tree berms distinct from short strips
// of paving where a city villa opens directly onto the pavement.
export function frontageFootways(b,pad=0,emit){
  const peers=frontPeers(b,pad),result=[]
  const r=b.size*.5+pad+15
  for(const q of peers){
    const {x,z,nx,nz,rim,path,road}=q
    if(emit&&q.unit?.steps?.court&&courtPaving(q,emit))continue
    if(!path||q.observed||q.depth<rim+.514)continue
    const X=x+nx*rim,Z=z+nz*rim
    if(Math.abs(X-b.cx)>r||Math.abs(Z-b.cz)>r)continue
    const edge=localEdge(b,X,Z,-nz,nx),limits=extent(q,edge,peers)
    if(!limits)continue
    for(const {e,lo,hi} of frontSections(b,q,edge,...limits)){
      if(hi-lo<.548)continue
      const ax=e.x+e.tx*lo,az=e.z+e.tz*lo
      const bx=e.x+e.tx*hi,bz=e.z+e.tz*hi
      const a=(ax-x)*nx+(az-z)*nz-path,d=(bx-x)*nx+(bz-z)*nz-path
      result.push({ax,az,bx,bz,ux:ax-nx*a,uz:az-nz*a,vx:bx-nx*d,vz:bz-nz*d,
        gapA:a-.845,gapB:d-.845,period:q.f.period,road})
    }
  }
  return result
}

// Query fixtures separately. An open front can have a letterbox but
// no wall, and bins sit almost a metre behind their frontage.
// The optional offline survey sees the original intervals before any
// verified pavement and garden openings are applied.
export function frontageFixtures(b,pad=0,inspect){
  const peers=frontPeers(b,pad),r=b.size*.5+pad
  const fixtures=[]
  let paths,all
  for(const q of peers){
    if(Math.abs(q.x+q.nx*q.rim-b.cx)>=r||Math.abs(q.z+q.nz*q.rim-b.cz)>=r)continue
    all??=survey(b,pad+19)
    paths??=accessPaths(b,pad+15)
    garden(b,q,peers,paths,all,null,fixtures,false,inspect)
  }
  return fixtures
}

// A dry geometry pass for planting and clearance checks. Deliberately
// retain the gate slot so no plant can grow through an opening gate.
export function frontageFences(b,pad=0){
  const peers=frontPeers(b,pad)
  const out=Array.from(courtyardWalls(b,pad))
  const r=b.size*.5+pad
  let paths,all
  for(const q of peers){
    if(Math.abs(q.x+q.nx*q.rim-b.cx)>=r||Math.abs(q.z+q.nz*q.rim-b.cz)>=r)continue
    all??=survey(b,pad+19)
    paths??=accessPaths(b,pad+15)
    garden(b,q,peers,paths,all,out)
  }
  for(const {p,l,r} of secondaryScreens(b,all,paths,pad,peers,false)){
    const {x,z,tx,tz}=p
    const m=(l+r)*.5
    out.push({x:x+tx*m,z:z+tz*m,ax:x+tx*l,az:z+tz*l,bx:x+tx*r,bz:z+tz*r,
      kind:'timber',height:p.height,length:r-l})
  }
  return out
}

// Only opaque runs intercept sky light. Use the renderer's actual
// pedestrian openings, not the extra gate area reserved for planting.
export function boundaryRuns(b,pad=15,shade=0){
  const peers=frontPeers(b,pad)
  const out=Array.from(courtyardWalls(b,pad))
  const r=b.size*.5+pad
  const all=survey(b,pad+19),paths=accessPaths(b,pad+15)
  for(const q of peers){
    if(Math.abs(q.x+q.nx*q.rim-b.cx)>=r||Math.abs(q.z+q.nz*q.rim-b.cz)>=r)continue
    garden(b,q,peers,paths,all,out,null,true)
  }
  function side({p,l,r}){
    if(p.wire)return
    const {x,z,tx,tz}=p
    const ax=x+tx*l,az=z+tz*l,bx=x+tx*r,bz=z+tz*r
    const ay=b.ground(ax,az),by=b.ground(bx,bz)
    if(p.k===2&&Math.min(ay,by)<.15||Math.abs(ay-by)>.67*(r-l)+.15)return
    if(stationEdge((ax+bx)*.5,(az+bz)*.5,.362))return
    out.push({ax,az,bx,bz,kind:'timber',height:p.height||1.54+noise(p.ax,p.az,416)*.287})
  }
  for(const piece of secondaryScreens(b,all,paths,pad,peers))side(piece)
  for(const piece of propertySpans(b,all,paths,pad))side(piece)
  if(shade)out.push(...mappedScreens(b,shade,all,paths))
  return out
}

export function boundaries(b,all){
  if(b.level===2&&!b.batches.has('far')&&!b.batches.has('paint')){
    // Empty park cells still need their share of the high ball stops.
    if(all.lines.some(l=>l.stop))mapped(b,all,accessPaths(b,15),all.lines.filter(l=>l.stop))
    return
  }
  clinic(b)
  albanFront(b)
  displayLip(b)
  const paths=accessPaths(b,15)
  attachedSteps(b,paths)
  courtyards(b,paths)
  const peers=frontPeers(b)
  for(const q of peers)if(b.covers(q.x+q.nx*q.rim,q.z+q.nz*q.rim))garden(b,q,peers,paths,all)
  mapped(b,all,paths)
  terminalGate(b)
  for(const {p,l,r} of secondaryScreens(b,all,paths,0,peers))lotFence(b,p,l,r)
  for(const {p,l,r} of propertySpans(b,all,paths))lotFence(b,p,l,r)
}
