import {parkingBay,bayWall} from './architecture-open-bays.js'
import {bayRoof} from './architecture-parking-cover.js'
import {facetTag,shallowFacets} from './architecture-facet-planes.js'
import {nativeRoofs} from './architecture-native.js'
import {stackCover} from './architecture-stack-covers.js'
import {continuousRoof} from './architecture-stack-survey.js'
import {fitLeaf,fitUpperLights,rimPoint} from './architecture-lintels.js'
import {appearanceFor} from './architecture-appearance.js'
import {mappedWall} from './architecture-house-wall.js'
import {surveyTone} from './architecture-colour.js'
import {V,pick,rand,rgb,shade,withSeed} from '../mesh.js'
import {shadeEave,recess} from './architecture-recess.js'
import {clamp,noise,hash,within,nearSegment} from './world.js'
import {corners,edges,eaveCorners,ridge,roof,fascia,pitchStations,houseWall,housePeak,edgeLevel,eaveDrop,openingHeight} from './roofs.js'
import {spoutPlan,outlet,finishSpouting} from './architecture-spouting.js'
import {setbackRecord} from './architecture-setback-plan.js'
import {setbackRoof,setbackWall} from './architecture-setback-roof.js'
import {measuredRow} from './architecture-row-pitch.js'
import {drawFold} from './architecture-folds.js'
import {bandSurvey,surveyedProjection} from './architecture-band-plan.js'
import {observedWall,observedReturn} from './architecture-oblique.js'
import {steppedWalls} from './architecture-stepped-wall.js'
import {wingRoof} from './architecture-wing-roof.js'
import {downpipes} from './architecture-wing-fittings.js'
import {bandResidence} from './architecture-band-front.js'
import {tierRecord} from './architecture-tier-plan.js'
import {tierRoof,closeTier,tierApproach} from './architecture-tier-roof.js'
import {classroomWing} from './architecture-campus.js'
import {garageRow} from './architecture-garage-rows.js'
import {frontage,housePeriod} from './architecture-front.js'
import {characterDetails} from './architecture-character.js'
import {stepPlan} from './architecture-steps.js'
import {houseStoreys,wingStoreys} from './architecture-storeys.js'
import {terrainBand,foundation,baseTrim,finishBaseTrims} from './architecture-foundation.js'
import {bays,elevation} from './architecture-elevation.js'
import {upperFloors} from './architecture-towerlines.js'
import {windowFrame,entrance,roller,projectingBay,doorOpening,garageOpening,garageApron} from './architecture-joinery.js'
import {coveredSills,clearOpening,wallBlocked} from './architecture-opening-clearance.js'
import {cappedFitting} from './architecture-entry-fixtures.js'
import {displayWall} from './architecture-display.js'
import {patternEdge,windowRuns} from './architecture-openings.js'
import {bead,boardCount,cutWall,frieze,trimBetween,gableCourse,boardOffset,battenWidth,sidingSpan,sidingOrigin} from './architecture-panelling.js'
import {veneerUV} from './architecture-veneer.js'
import {measuredSides,sampledTones,panelPaint,panelFinish,sideFinish,setbackFinish,measuredWindows,intervalWindows,windowBlocksEntry} from './architecture-street-cladding.js'
import {cornerRows,cornerFace} from './architecture-corner-rows.js'
import {cornerOpenings,cornerDetails,cornerCoping,copingDepth,ventScreen} from './architecture-corner-lights.js'
import {composition,surround} from './architecture-arrangement.js'
import {joineryPalette,periodWindows} from './architecture-suburbs.js'
import {barge,rafters} from './architecture-gables.js'
import {rooftopSolar} from './architecture-solar.js'
import {raisedEnds} from './architecture-dormers.js'
import {nearDormer} from './architecture-dormer-plan.js'
import {deck} from './architecture-balcony.js'
import {recessedWindow} from './architecture-casements.js'
import {roomCoordinates} from './architecture-rooms.js'
import {pavilionEdge,sunBaffles} from './architecture-pavilions.js'
import {eyebrow} from './architecture-cottages.js'
import {cornice} from './architecture-victorian.js'
import {surveyedEaves} from './architecture-eaves.js'
import {recoverRoof} from './architecture-recovery.js'
import {joinReturns} from './architecture-dripline.js'
import {shelter,soffit,wallReturn} from './architecture-overhang.js'
import {partyLevel,domesticFittings} from './architecture-household.js'
import {coordinatedPaint,infillPaint} from './architecture-home-colour.js'
import {placement,placementEdge,previousCentre} from './architecture-placement.js'
import {facadeModel} from './architecture-primary.js'
import {clearSpans,lowReturns} from './architecture-balcony-survey.js'
import {datedDetails} from './architecture-history.js'

const offwhite=0xf2efe6
const weatherboard=[0xe8e3d4,0xf0efe7,0xd9dfdf,0xc5ccc6,0xe2dccb,0xf4eee3,0x9faba7,0xc3b597,0x808e94,0xe5dfd4,0xd9d8d2]
const plaster=[0xdddace,0xecebe3,0xe1dfd9,0xc2c0b3,0x9e9d96,0xf0ede1,0xcaccc8,0xb1aa9f]
const brickwork=[0xa8654b,0xb17557,0xc59a70,0xe3c08a,0x875345,0x976d59]
const cedar=[0xaa7b52,0x8c6646,0xbf9070,0x966c4e,0x393938,0x575651,0x444746]
const graphite=[0x393c3d,0x424442,0x494c4b,0x33393c,0x4f5457]
const redClay=[0x985e4d,0x8c5340,0xad6654,0xbc866f,0x7c4c3e]
const accents=[0x34524d,0x554339,0x39584e,0x334352,0x506267,0x62403a,0xe2e0d1,0x2f3437]
const aluminium=[0x303333,0x242725,0x4f585d,0x747570,0x393c3b]
const hardware=[0x576769,0xb6b9b2,0x7b8684,0xc3c3ba,0xa7ada7]

export function finishes(m,period,roof,archive=false){
  m=facadeModel(m)
  const old=period==='villa'||period==='bungalow'
  const modern=period==='modern'||period==='terrace'
  const shed=period==='shed',brick=period==='brick'
  const frame=old?pick(accents):modern||rand()<.52?pick(aluminium):offwhite
  const trim=old?pick([0xf9f7ef,0xeee9dd,0xf3f5ec]):modern?frame:rand()<.73?offwhite:pick(hardware)
  let body=shed?pick(hardware):brick?pick(brickwork):modern?pick(plaster):pick(weatherboard)
  const accent=modern?pick(cedar):pick(accents)
  const tiled=!old&&!shed&&m.r[8]>0&&m.r[8]<3&&rand()<(brick?.89:modern?.332:.546)
  const salt=hash(m.x,m.z,m.id+91)&1023
  let material=shed?'batten':brick?'archBrick':modern?'plaster':'siding'
  const compact=period==='terrace'||m.r[7]>1&&Math.min(m.c-m.a,m.d-m.b)<11.58
  const pattern=noise(m.x,m.z,m.id+539)
  // Dark metal, western red cedar and red brick occur in neighbouring
  // runs of townhouses. Use the same base tone for the distant shell.
  if(modern&&pattern<(compact?.253:.108)){
    material='batten';body=graphite[salt%graphite.length]
  }else if(modern&&pattern>(compact?.817:.903)){
    material='archBrick';body=redClay[salt%redClay.length]
  }else if(modern&&pattern>.677)material='siding'
  if(old&&pattern>.941)body=[0x617675,0x57626c,0x6d726c,0x7e8582][salt%4]
  else if(old&&pattern<.329)body=[0xecebe5,0xe2e5e4,0xeee8dc,0xeeeae0][salt%4]
  const treatment=characterDetails(m,period)
  if(treatment.cottage&&treatment.family===6)
    body=[0xd5d2c0,0xede8d9,0x9db1ae,0xc4d2cd,0xd3be9d,0xd6d6d3][salt%6]
  if(treatment.pavilion&&treatment.family===5&&material==='siding'&&pattern<.483)
    body=[0x808276,0x5b6866,0x847868,0xd9d7cb][salt%4]
  // Keep the same roof, door and hardware draws. Select the appropriate
  // paint family before applying an optional explicit wall colour.
  const mapped=mappedWall(m)
  if(mapped?.material)material=mapped.material
  const p={...treatment,period,old,modern,brick:material==='archBrick',shed,bungalow:period==='bungalow',compact,
    id:m.id,salt,body,frame,trim,accent,
    material,roof,skin:tiled?'panTiles':'roof'}
  const q=archive?p:coordinatedPaint(m,p)
  const row=shed&&garageRow(m.r)
  if(row)return {...q,body:row.body,trim:row.body,material:'plaster'}
  if(mapped){
    q.mappedWall=true
    q.body=mapped.tone??q.body
  }
  const data=appearanceFor(m.id)
  // Apply a measured roof only after drawing the original trim and door palette.
  if(!data){
    const measured=surveyTone(m.r,m.s)
    if(measured!=null)q.roof=measured
    return q
  }
  const mat={brick:'archBrick',wood:'siding',metal:'batten',concrete:'plaster',stone:'rock'}[data.finish]??q.material
  return {...q,body:data.wall??q.body,material:mat,brick:mat==='archBrick',roof:data.roof??q.roof,
    skin:data.cover==='tile'?'panTiles':data.cover==='iron'?'roof':q.skin}
}

// Fold the apron up against the casing. Each corner samples the local
// roof so the lip bears against the sheet even halfway up a pitch.
function boot(b,skin,x,z,c,s,flue){
  function ring(w,d,rise){
    function at(u,v){
      let a=x+c*u-s*v,q=z+s*u+c*v
      if(skin.trimApron)[a,q]=skin.trimApron(x,z,a,q)
      return [a,skin(a,q)+rise,q]
    }
    return [at(-w,d),at(w,d),at(w,-d),at(-w,-d)]
  }
  const apron=flue?ring(.261,.261,.008):ring(.583,.476,.008)
  const lower=!b.level&&(flue?ring(.264,.264,-.014):ring(.587,.48,-.014))
  const w=flue?.117:.4215,d=flue?.117:.3255
  const knee=ring(w+.032,d+.032,.024)
  const curb=ring(w+.007,d+.007,flue?.074:.124)
  const lap=flue?ring(.061,.061,.086):!b.level&&ring(w-.028,d-.028,.139)
  for(let k=0;k<4;k++){
    const j=(k+1)%4
    if(lower)b.face('paint',0x393933,lower[k],lower[j],apron[j],apron[k],null,[.23,.23,.59,.59])
    b.face('plaster',0x525655,apron[k],apron[j],knee[j],knee[k],null,[.93,.84,.29,.38])
    b.face('plaster',0x525550,knee[k],knee[j],curb[j],curb[k],null,[.36,.32,.76,.87])
    if(lap)b.face('paint',0x72756f,curb[k],curb[j],lap[j],lap[k],null,[.85,.82,.26,.29])
  }
}

function shaftCase(b,h,colour,brick,salt){
  if(!brick)return b.box(0,h*.5,0,.843,h,.651,colour,'plaster',.29)
  // Carry the running bond around the stack. Align to the top course
  // under the projecting coping and use the older firing lots.
  const batch=b.batch('homeBrick'),first=batch.u.length
  b.box(0,h*.5,0,.843,h,.651,colour,'homeBrick',.29)
  const lot={salt:6+(salt%10)}
  const u=(salt%43)*.24+.028,v=((salt>>3)%29)*.172+.008
  for(const [k,l,r] of [[0,0,.843],[1,1.494,2.337],[2,.843,1.494],[3,2.337,2.988]]){
    const uv=veneerUV(lot,l+u,r+u,v-h,v)
    for(let j=0;j<8;j++)batch.u[first+8*k+j]=uv[j]
  }
}

// Keep both the old plan and the top of the recorded return. Pot height,
// coping, brick firing and the number of openings are visual estimates.
function stackHead(b,h,colour,brick,salt){
  const ring=(w,d,y)=>[[-w,y,d],[w,y,d],[w,y,-d],[-w,y,-d]]
  const bed=[0x776f65,0x8b8273,0x706b60,0x826f60][salt&3]
  // Stagger successive courses. Offset both coordinates by whole
  // units of the bond so different stacks do not repeat a scorch.
  const lot={salt:6+salt%10},u=(salt%43)*.24+.028,v=((salt>>3)%29)*.172
  let prev=ring(.424,.328,h-.243)
  function course(w,d,y,tint,low,high){
    const edge=ring(w,d,y)
    for(let k=0;k<4;k++){
      const j=(k+1)%4
      const fired=brick&&tint===colour
      const start=u+[0,2*w,2*(w+d),4*w+2*d][k]
      const bottom=v+(y<h-.11?.001:.087)
      const uv=fired?veneerUV(lot,start,start+(k%2?2*d:2*w),bottom,bottom+.084):null
      b.face(fired?'homeBrick':'plaster',tint,prev[k],prev[j],edge[j],edge[k],uv,[low,low,high,high])
    }
    prev=edge
  }
  course(.449,.353,h-.209,colour,.33,.52)
  course(.449,.353,h-.126,colour,.74,.52)
  if(!b.level)course(.476,.372,h-.104,0x595147,.42,.78)
  course(.476,.372,b.level?h:h-.032,brick&&salt%3?colour:bed,.82,.95)
  if(!b.level)course(.445,.34,h,bed,.91,.87)
  b.face('plaster',bed,...prev,null,[.78,.69,.74,.81])
}

const clayRing=Array.from({length:21},(_,i)=>{
  const a=i*Math.PI/10
  return [Math.cos(a),-Math.sin(a)]
})
function clayPot(b,x,y,rise,salt){
  const clay=[0x824c38,0x905340,0x734638,0x875740,0x835341][(salt>>2)%5]
  const sides=b.level?8:20
  const lip=y+rise
  const r=.131+(salt%6)*.003
  if(b.level){
    b.pipe([x,y-.037,0],[x,lip-.046,0],r,clay,'paint',r*.79,sides,false)
    b.pipe([x,lip-.046,0],[x,lip,0],r*.98,clay,'paint',r,sides,false)
    b.disc(x,lip,0,r,0x49322b,'paint',sides)
    return
  }
  // Share the two vertices at each seam between adjacent sectors.
  // Darkening follows the inner edge of the lip with a few short
  // soot streaks and an uneven upper edge below the surveyed tip.
  const g=b.batch('plaster'),point=V(),n=V(),tile=b.mat.plaster.userData.tile||1
  const band=clayRing.map((_,k)=>{
    const phase=salt*.833
    const a=k*Math.PI/10
    return .46+.27*Math.sin(3*a+phase)+.14*Math.cos(5*a-phase)+.125*Math.cos(7*a+phase)
  })
  let last=r*1.09,base=y-.011,wear=0,weather=0
  function edge(width,h,tone,lo,hi,chip,soot){
    const tint=rgb(tone),first=g.p.length/3
    for(let k=0;k<=sides;k++){
      const [c,s]=clayRing[k],f=band[k]
      const u=(salt%11)*.223+2*Math.PI*r*k/(sides*tile)
      n.set(c*(h-base),last-width,s*(h-base)).normalize()
      point.set(x+last*c,base-wear*f,last*s)
      b.vert(g,point,n,tint,u,(base-y)/tile,lo*(1-weather*f))
      point.set(x+width*c,h-chip*f,width*s)
      b.vert(g,point,n,tint,u,(h-y)/tile,hi*(1-soot*f))
      const i=first+2*k
      if(k)g.i.push(i-2,i,i+1,i-2,i+1,i-1)
    }
    last=width
    base=h
    wear=chip
    weather=soot
  }
  edge(r*.81,lip-.068,clay,.35,.83,.0017,.33)
  edge(r*.985,lip-.051,clay,.38,.84,.0024,.31)
  edge(r,lip-.01,clay,.96,.76,.0036,.49)
  edge(r*.705,lip,0x5e3b2e,.77,.28,.0052,.61)
  edge(r*.703,lip-.054,0x30251f,.38,.11,0,.62)
  b.disc(x,lip-.054,0,r*.732,0x211d1b,'paint',12)
}

function steelFlue(b,h,salt){
  const sides=b.level?8:12
  const zinc=[0x6e7471,0x818a89,0x616665,0x919790][salt&3]
  b.pipe([0,0,0],[0,h-.145,0],.103,zinc,'metal',.103,sides,false)
  b.pipe([0,h-.308,0],[0,h-.265,0],.12,0x727774,'metal',.119,sides,false)
  b.pipe([0,h-.164,0],[0,h-.054,0],.127,0x383e3d,'paint',.122,sides,false)
  if(!b.level)b.pipe([0,h-.078,0],[0,h-.054,0],.183,0x525957,'paint',.183,sides,false)
  b.pipe([0,h-.056,0],[0,h,0],.183,0x929b96,'metal',.074,sides,false)
  b.disc(0,h,0,.074,0x7c837f,'metal',sides)
}

// Resolve only the silhouette visible from above. A narrow return with
// no recognisable crossbars receives no aerial head or invented pot.
function mast(b,x,y,z,h,angle){
  b.at(x,y,z,-(angle??0)*Math.PI/180,()=>{
    b.pipe([0,0,0],[0,h,0],.037,0x858986,'metal',.024,6)
    if(angle==null||b.level)return
    b.box(0,h-.089,0,1.62,.034,.033,0x787d7b,'metal')
    for(let j=0;j<7;j++)b.box(.254*(j-3),h-.065,0,.021,.022,.803-.064*j,0x7c807d,'metal')
  })
}

function chimney(b,m,lines,skin,p,dormers){
  const measured=m.r[13]
  if(!skin.style||p.shed||p.modern&&!measured)return
  const centre=previousCentre(m),seed=noise(centre.x,centre.z,m.id+82)
  if(!measured&&seed>(p.old?.486:p.brick?.286:.221))return
  // Preserve the original inferred flue position. A newly separated
  // return is not evidence for a second stack or one on the lean-to.
  const axis=skin.distance?ridge(lines.map(e=>[e.x,e.z]),lines,m.r[8]):skin.basis
  const {s,c,xmin,xmax,zmin,zmax}=axis
  const u=xmin+(xmax-xmin)*(seed<.348?.334:.683)
  const v=zmin+(zmax-zmin)*((p.id&2)?.362:.63)
  const x=measured?m.s.x+measured[1]*.1:u*c-v*s,z=measured?m.s.z+measured[2]*.1:u*s+v*c
  if(!within(m.r[1],x-m.s.x,z-m.s.z,.1)||lines.some(e=>nearSegment(x,z,e.x,e.z,e.u,e.v)<.94)||
     m.r[11]?.some(path=>within(path,x-m.s.x,z-m.s.z,.1)))return
  if(!measured&&(nearDormer(dormers,x,z)||!skin.distance&&continuousRoof(m,x,z)))return
  if(skin.distance){
    const side=skin.distance(x,z)
    if(Math.abs(side)<.879||!measured&&side<0)return
  }
  const cover=stackCover(m,x,z)
  const kind=cover?.kind
  if(kind==='clear')return
  const base=skin(x,z)
  const rise=measured?measured[5]*.1:Math.min(skin.peak+1.087-base,1.733)
  const bottom=base-.794,top=base+rise
  const h=top-bottom
  const brick=seed<.495,colour=brick?0x99563f:0xbab5a2
  const pin=kind==='pin'||kind==='aerial'
  const flue=kind?kind==='flue':p.modern||!p.old&&!p.brick&&seed>.38
  if(b.level===2){
    const w=pin?.081:flue?.272:.843,d=pin?.081:flue?.272:.651
    b.at(x,bottom,z,Math.atan2(-s,c),()=>b.box(0,h*.5,0,w,h,d,pin||flue?0x727977:colour,'paint',.548))
    return
  }
  if(pin)return mast(b,x,bottom,z,h,cover.angle)
  const salt=p.salt??(hash(x,z,p.id)&1023)
  boot(b,skin,x,z,c,s,flue)
  b.at(x,bottom,z,Math.atan2(-s,c),()=>{
    if(flue)return steelFlue(b,h,salt)
    // The sampled height includes the terminal. Set the crown below
    // it, preserving enough clear masonry above the high-side apron.
    const pots=kind==='twin'||!kind&&seed<.293?2:1
    const clay=Math.min(.213+(salt%17)*.01,rise*.251)
    const crown=measured?h-clay:h
    const shaft=crown-.177
    const casing=!measured?colour:brick?[0x814b3a,0x935a42,0x834f3c,0x774737][salt%4]:
      [0xa6a092,0xa9a294,0xbeb59e,0x978c7d][salt%4]
    shaftCase(b,shaft,casing,brick,salt)
    stackHead(b,crown,casing,brick,salt)
    for(let j=0;j<pots;j++)clayPot(b,.352*(j-(pots-1)*.5),crown,clay,salt+j)
    if(!kind&&seed<.17&&b.level===0){
      for(const dy of [.391,.629])b.box(.467,crown-dy,.016,.106,.043,.077,0x5a5c58)
      b.pipe([.503,crown-.714,.016],[.503,h+1.92,.016],.018,0x838b8b,'metal',.014,5,false)
      b.box(.503,h+1.81,0,.029,.037,1.817,0x767c7c)
      for(let k=0;k<7;k++)b.box(.503,h+1.833,k*.269-.824,.74-k*.051,.025,.021,0x8b9192)
    }
  })
}

// Explicit gable readings and mapped surfaces win over period. In an
// inferred brick scheme, distinguish a light framed end from a modern
// continuous brick veneer. Neither choice changes a roof or opening.
export function gableFinish(p,low,observed=false){
  let {material,body}=p
  let apron
  // A mapped concrete or stone wall does not establish the material
  // of its framed end. Retain the rendered panel in the wall colour.
  if(!observed&&(material==='archBlock'||material==='rock'))material='plaster'
  else if(!observed&&!p.mappedWall&&p.wallCourse==null&&
      (p.shed||material==='archBrick'||material==='plaster'&&p.modern)){
    const measured=appearanceFor(p.id)
    if(!measured?.finish&&measured?.wall==null){
      if(p.shed){material='plaster';body=offwhite}
      else if(material==='archBrick'&&!p.modern&&p.eraStyle!=='recent'){
        material=p.old||p.eraStyle==='colonial'||p.eraStyle==='country'?'siding':'batten'
        body=infillPaint(p)
        apron=p.trim
      }else if(material==='plaster'&&p.modern){
        material='batten'
        body=p.accent
      }
    }
  }
  const course=material==='archBrick'?{veneer:p,low}:
    material==='batten'?{width:battenWidth(p),apron}:material==='siding'?gableCourse(p):null
  return {material,body,course}
}

const accentCourse={width:1}

function wall(b,e,p,l,r,bottom,high,street,accent,cuts,raked=false){
  const w=r-l,h=high-bottom
  const material=accent?'batten':p.material
  const colour=accent?p.accent:p.body
  let boarded=false
  if(p.claddingBands||p.jointHeight!=null||cuts?.length||b.level===0&&material==='siding'&&street)
    boarded=cutWall(b,e,p,l,r,bottom,high,street&&!b.level,accent,cuts||[],!!b.level)
  else if(material==='archBrick'){
    const head=raked?.733:.92
    b.face('homeBrick',colour,[l,bottom,0],[r,bottom,0],[r,high,0],[l,high,0],
      veneerUV(p,l,r,bottom,high),[.701,.701,head,head])
  }else{
    const tile=material==='batten'||material==='archBlock'?1:2.1
    const first=material==='siding'?sidingOrigin(p):0
    const end=material==='siding'?first+sidingSpan(p,h):0
    const offset=material==='batten'?boardOffset(e):0
    const width=material==='batten'?battenWidth(p):tile
    const s=offset/width,t=(w+offset)/width
    const uv=material==='siding'?[first,0,first,w/2.4,end,w/2.4,end,0]:[s,0,t,0,t,h/tile,s,h/tile]
    b.face(material,colour,[l,bottom,0],[r,bottom,0],[r,high,0],[l,high,0],uv,[.701,.701,.92,.92])
  }
  // Photographs show uninterrupted brick through these corners and
  // above the windows, with only the metal flashing over the parapet.
  if(b.level===2||w<.48||p.brick&&p.observedWindows?.panel)return
  const trim=material==='archBrick'?0x9b8270:p.trim
  if(!p.joinLeft&&(!p.brick||p.modern))bead(b,l-.017,l+.085,bottom,high,0,.0875,trim,.721,p.shed?null:'stile')
  // Physical weatherboards stand 27–34 mm proud. The next wall's
  // corner trim extends just 17 mm onto this face and may start higher
  // on a slope. Cap the exposed sawn ends with the other boxing board.
  // Step behind the next trim where two units share a straight run.
  if(boarded&&!p.joinRight)bead(b,r-.085,r+.017,bottom,high,0,.081,trim,.721,p.shed?null:'stile')
  if(p.baseTrims)baseTrim(b,p,l,r,bottom,material,trim,cuts)
  if(b.level===0&&!raked){
    trimBetween(cuts,l,r,high-.255,high,.116,(a,c)=>{
      if(material==='siding')frieze(b,a,c,high,colour,p.trim)
      else bead(b,a,c,high-.242,high-.086,0,.08,shade(colour,.761),.861)
    })
  }
}
// The centre of a 60 m street block sets its detail level. The first
// house can be much closer than the centre, especially on a corner.
// Preserve a real return where there is an open view from the footway.
// Test both the front room and the centre of the return so a narrow
// side passage, a party wall or a small recess keeps the cheap shell.
function visibleReturn(b,e,p,layout){
  const road=layout?.near?.road,f=layout?.front
  if(!road||!f||p.shed||e.w<2.16||e.w>27.5)return false
  const along=e.nz*f.nx-e.nx*f.nz
  if(Math.abs(along)<.737)return false
  const t=Math.sign(along)*Math.max(0,e.w*.5-1.34)
  const x=e.cx+e.nz*t,z=e.cz-e.nx*t
  const setback=Math.abs((x-road.ax)*road.tz-(z-road.az)*road.tx)-road.half
  if(setback>17.38||Math.abs((x-f.cx)*f.nx+(z-f.cz)*f.nz)>9.78)return false
  const clear=(x,z,d)=>!wallBlocked(b.region,e,x+e.nx*d,z+e.nz*d,.128)
  return clear(x,z,.39)&&clear(x,z,2.65)&&clear(x,z,6.82)&&clear(e.cx,e.cz,.38)&&
    (e.w>16||clear(e.cx,e.cz,3.45))
}

// Plan the openings once, before cutting the cladding. Preserve the actual
// street entry and level landing on a crossfall. Side rooms fall in small
// groups, leaving unglazed service and party-wall sections between groups.
function openingPlan(b,e,p,layout,grade,bottom,high,rows,main,street,steps,party=null,exposed=false,eaves=null){
  const detail=!b.level,form=p.shellForm??p
  let storey=p.ledges?p.ledges[0]-bottom:(high-bottom)/rows
  const door=main?layout.door:null,wing=layout?.wing
  const garage=main?layout.garage||layout.service:
    wing&&e.x===wing.front.x&&e.z===wing.front.z?wing.garage:null
  const cuts=[],windows=[],decks=[]
  const base=garage?garage.y??grade(garage.t,.083)+.144:0
  const result={cuts,windows,decks,base,garage,door,steps}
  // A drive on the uphill side can enter almost a storey above the
  // front walk. Keep that opening at its own sill and reserve the
  // lintel across the new row if a normal roller would be squeezed.
  const under=bottom+storey-.036
  const splitGarage=garage&&p.lowEaves&&rows>1&&under-base-.147<1.95
  if(garage){
    const cut=garageOpening(garage,base,rows>1&&!splitGarage?under:high)
    if(cut){
      cut.h=fitLeaf(eaves,garage.t,garage.w,base,cut.h,1.53)
      cut.c=base+cut.h+.017
      cuts.push(cut)
      result.roller=cut
    }
  }
  if(door&&steps){
    const room=rows>1?Math.min(storey-.035,steps.room):steps.room
    // A daylight survey may count two levels where the eaves are low.
    // Cap the porch at the first floor, clear of an upper balustrade.
    result.steps={...steps,room,canopy:steps.canopy&&room>(p.cottage?2.31:2.404)}
    if(p.old&&form.old&&result.steps.canopy){
      const villa=p.period==='villa',width=steps.r-steps.l
      const wide=width>9.82
      const upstairs=rows>=2&&width>4.193&&room>2.813
      const double=villa?(wide?p.salt%5===1:p.salt%5<3):p.salt%9<3
      if(upstairs&&double)result.steps.gallery=storey
      else if(villa&&width>2.539&&room>2.788&&(rows>1||room<3.17||p.salt%4===2))
        result.steps.lean=true
    }
  }
  if(p.shed||e.w<1.235||storey<1.53)return fitDoor(result,p,high,eaves,detail)
  const old=p.old
  let bay=false
  const reference=patternEdge(e)
  const service=noise(reference.cx,reference.cz,p.id+197)
  const front=layout?.front
  const toward=front?e.nz*front.nx-e.nx*front.nz:0
  // Keep stacked bathrooms together and limit the small, high-sill
  // openings to one bay in a run of rooms.
  const plumbing=street?-1:Math.floor(5*noise(reference.cx,reference.cz,p.id+219))
  // A room can face a narrow return of the same house or a neighbouring
  // unit. Only project a balcony or bay where there is real clearance.
  const vacant=(t,w,d)=>{
    const n=Math.max(2,Math.ceil(w/.812))
    for(let i=0;i<=n;i++){
      const x=t+w*(i/n-.5)
      if(wallBlocked(b.region,e,e.cx+e.nz*x+e.nx*d,e.cz-e.nx*x+e.nz*d,.175))return false
    }
    return true
  }
  let occupied=p.neighbours&&coveredSills(p.neighbours,e)
  if(splitGarage&&result.roller){
    const {l,r,c}=result.roller
    const lintel={l:l-.15,r:r+.15,top:c+.33}
    occupied=occupied?[...occupied,lintel].sort((a,b)=>a.l-b.l):[lintel]
  }
  let openings,partial
  const seen=p.observedWindows
  const clearWall=seen&&party==null&&!occupied&&!result.steps?.gallery
  if(clearWall&&seen.interval){
    const run=intervalWindows(p,e,bottom,high,grade,detail,rows)
    if(run&&(run.upperOnly||!door&&!garage)){
      partial=run
      for(const win of run.windows){
        windows.push(win)
        cuts.push(win.fold??win)
      }
    }
  }
  if(clearWall&&seen.panel&&rows===2&&!garage)
    partial=cornerOpenings(result,p,e,bottom,high,grade,detail)
  // A confirmed interval down the return of the house can have a
  // stair light spanning floors and no lower window underneath it.
  // Keep the rest of the side rooms on their ordinary runs.
  if(clearWall&&seen.visible&&rows===2&&!door&&!garage){
    const upper=measuredWindows(p,e,bottom+storey,high,grade,detail)
    const lower=seen.visible.repeat?measuredWindows(p,e,bottom,bottom+storey,grade,detail,true):[]
    if(upper&&lower){
      const {extent:[l,r],cap}=seen.visible
      partial={l:l*.01-e.w*.5,r:r*.01-e.w*.5}
      for(const win of [...upper,...lower]){
        windows.push(win)
        cuts.push(win.fold??win)
      }
      if(detail&&cap)result.cap=[cap[0]*.01-e.w*.5,cap[1]*.01]
    }
  }
  for(let j=0;j<rows;j++){
    const y=p.ledges&&j?p.ledges[j-1]:bottom+j*storey
    if(p.ledges)storey=(p.ledges[j]??high)-y
    if(party!=null&&y+.376<party)continue
    if(clearWall&&!seen.visible&&!seen.panel&&!seen.interval){
      const {ground,entry}=p.observedWindows
      const lower=j===0&&(entry?.repeat||entry?.shaded?entry===door?.observed:ground)
      const conflict=lower&&((door&&windowBlocksEntry([p.observedWindows],e,door.t,Math.max(door.w,1.628)))||
        (garage&&windowBlocksEntry([p.observedWindows],e,garage.t,garage.w)))
      // A sloping roof can carry the end wall above the occupied rooms.
      // Use the archived eave if the matched entrance canopy clears the
      // lower room. Leave every aperture and ground clearance guard on.
      const split=entry?.canopy&&entry===door?.observed&&(bottom+door.head)*.5
      const level=j===1&&rows===2&&split&&split<y&&split>=entry.canopy[4]*.01
      const row=(j===1&&rows===2||lower&&!conflict)&&
        measuredWindows(p,e,level?split:y,level?door.head:y+storey,grade,detail,j===0,door?.observed)
      if(row){
        for(const win of row){
          windows.push(win)
          cuts.push(win.fold??win)
        }
        continue
      }
    }
    if(!openings||j===1&&(door||garage))openings=windowRuns(p.id,p.period,e,j?null:door,j?null:garage,street,p.cottage,p.pavilion)
    for(const {l,r,windows:centres} of openings){
      const width=r-l,x=(l+r)*.5
      const spanDeck=Math.min(width,8.117)
      // Allow for the deck joists below the first floor and a full
      // door head with casing underneath. Avoid inventing a sliding
      // balcony door on a short upper wall.
      const projection=!partial&&street&&j===1&&width>3.657&&!old&&!form.old&&!splitGarage&&(!p.lowEaves||storey>2.55)&&
        (p.rowDeck??noise(reference.cx,reference.cz,p.id+78))<(form.modern?.69:.22)&&
        Math.max(grade(x-spanDeck*.5,1.083),grade(x+spanDeck*.5,1.083))<y-.467&&
        vacant(x,spanDeck,1.103)&&vacant(x,spanDeck,.433)
      // Reserve the same clear entrance below the span. Suppressing a
      // balcony over bare ground must not generate a new porch and posts.
      if(projection&&result.steps)result.steps.covered=true
      const outdoor=projection&&!door?.observed?.canopy&&!p.clearApron&&!lowReturns(b,p.clearSpans,x,y,spanDeck)
      if(outdoor)decks.push({x,y,width:spanDeck})
      for(const [k,q] of centres.entries()){
        let {t:u,w:span,seed}=q
        const corner=!street&&(k===0&&toward<-.61||k===centres.length-1&&toward>.61)
        const short=!corner&&k%5===plumbing&&(!j||noise(u,j,p.id+223)<.737)
        if(street&&j>0&&p.period==='villa'&&!result.steps?.gallery)
          span=Math.min(span,1.138+.173*seed)
        const sliding=outdoor&&Math.abs(u-x)+.5*span<spanDeck*.5||
          j===1&&result.steps?.gallery&&Math.abs(u-result.steps.x)<1.327
        if(!street){
          // On a long, exposed timber return, carry the front pair
          // of rooms together instead of leaving a double-width blank.
          const pair=old&&exposed&&centres.length>=4&&
            (toward<0?k===1:k===centres.length-2)&&vacant(u,span,1.18)
          if(!corner&&!pair&&centres.length>2&&(!k&&service<.261||k===centres.length-1&&service>.83||
              noise(reference.cx+k,reference.cz,p.id+478)<.126))continue
          // Return the sitting-room bay around the public corner. Farther
          // back use narrower paired or single lights for smaller rooms.
          const width=short?(p.period==='villa'?.76:.826+.478*seed):
            p.period==='villa'?.937+.259*seed:corner&&(!j||layout?.garage&&j===1)?span:
            p.bungalow?1.586+.922*seed:1.213+1.096*seed
          span=Math.min(span,width)
          u+=(seed-.5)*Math.min(.776,Math.max(0,q.step-span-.453)*.413)
        }
        // Keep a single larger living-room return toward the street.
        // A three-storey house often puts that room over the entrance.
        // Bedroom, privacy and kitchen lights retain their own widths.
        const picture=exposed&&corner&&!old&&!short&&j===(rows>2?1:0)&&q.step>2.25
        if(picture){
          u=q.t
          span=Math.min(3.49,q.step-.596,q.step*(.648+.102*seed))
        }
        if(partial&&(!partial.upperOnly||j>0)&&u+span*.5>partial.l-.14&&u-span*.5<partial.r+.14)continue
        // Keep the lower sash on its sill. Use a little of a tall
        // single-storey wall for the upper sash, never a guessed floor.
        const lift=old&&exposed&&rows===1&&!short&&storey>3.496?
          Math.min(.469,(storey-3.496)*.514):0
        const pitch=old?.557:p.modern?.576:.499
        const opening=sliding?Math.min(2.341,storey-.292):short?.571+.278*seed:
          picture?clamp(storey-.941,.961,2.066):clamp(storey*pitch,.931,old?1.851+lift:p.modern?1.837:1.631)
        // Allow for the architrave, head flashing and soffit bearer at
        // the eave. A split-level wall can stop below the main ceiling.
        const crown=!street&&j===rows-1?clamp(storey-1.853,.341,old?.544:.477):.313
        const top=y+(sliding?opening+.071:Math.min(storey-crown,old?2.579+lift:p.modern?2.409:2.335))
        const d=span*.5+.176
        const ground=Math.max(grade(u-d,.148),grade(u,.127),grade(u+d,.148))
        const height=Math.min(opening,top-ground-(street&&ground>y-.311?.669:.402))
        if(height<.55)continue
        let narrowed=false
        if(occupied){
          const clear=clearOpening(occupied,u,span,top-height-.041,sliding)
          if(!clear)continue
          narrowed=clear.w<span
          u=clear.x;span=clear.w
        }
        // Keep the upper transom level with the adjacent door head.
        // Tall mid-century living rooms extend above it in a clear light.
        const highLight=p.eraStyle==='ranch'&&(q.lead||picture)&&storey>3.453
        const clear=(p.pavilion||highLight)&&!short&&!sliding&&storey>3.086&&span>1.113?
          Math.min(highLight?.654:1.137,height*.737,Math.max(0,y+storey-.576-top)):0
        const transom=clear>.222?height/(height+clear):null
        const roomHeight=transom?height+clear:height
        const cy=top-height+roomHeight*.5
        const wing=.5*Math.min(3.217,q.step,span+.841)
        const covered=main&&result.steps?.lean&&steps.depth>1.33&&storey>2.893&&
          Math.abs(u-steps.x)>wing+.886&&u-wing>steps.l&&u+wing<steps.r
        const projected=j===0&&!bay&&q.bay&&!narrowed&&rows<3&&storey>2.487&&
          (!partial||u+wing<partial.l-.14||u-wing>partial.r+.14)&&
          (covered||!main||!steps||u+wing<steps.l+.032||u-wing>steps.r-.032)&&
          Math.max(grade(u-wing,.569),grade(u+wing,.569))<y+.137&&
          vacant(u,wing*2,.524)
        if(projected)bay=true
        const inset=!projected
        const fullSash=(p.period==='villa'||p.cottage)&&seed<.352&&e.w>2.52
        const compact=!detail||!street&&!fullSash&&(j>0||seed>=.437||e.w<=2.82)
        const win={...q,x:u,y:cy,w:span,h:roomHeight,l:u-span*.5-.046,r:u+span*.5+.046,
          a:cy-roomHeight*.5-.041,c:cy+roomHeight*.5+.043,transom,sliding,short,obscure:short,inset,compact,projected,covered,storey,base:y}
        if(picture){
          win.lead=true
          win.cap=span>1.61&&win.c+.19<y+storey&&win.l>.236-e.w*.5&&
            win.r<e.w*.5-.236&&vacant(u,span+.263,.323)
        }
        windows.push(win)
        if(inset){
          // Include the visible width of timber architraves in the
          // folded reveal. Coplanar paint strips would flicker at 80 m.
          if(!detail&&(p.old||p.cottage||p.material==='siding'))
            win.fold={l:win.l-.076,r:win.r+.076,a:win.a,c:win.c+.065}
          cuts.push(win.fold??win)
        }
      }
    }
  }
  if(eaves&&seen?.windows)fitUpperLights(eaves,windows,seen.windows)
  return fitDoor(result,p,high,eaves,detail)
}

// Fit after the upper windows. A balcony over the landing replaces
// the entrance canopy and leaves the whole storey available.
function fitDoor(plan,p,high,eaves,detail){
  const s=plan.steps
  if(!plan.door||!s)return plan
  const clear=s.observed?.head!=null?s.observed.head*.01-s.y-.059:2.183
  const wanted=clamp(Math.min(s.room-.166,clear),1.803,2.183)
  s.leaf=fitLeaf(eaves,s.x,.948,s.y,wanted,1.803,s,p.eraStyle)
  if(s.observed?.sheet&&eaves?.points)s.soffit=eaves
  // Keep a traced entrance recessed at both walking levels.
  if(detail||s.observed){
    const hole=doorOpening(p,s)
    if(hole.c<=high-.017){
      plan.entry=hole
      plan.cuts.push(hole)
    }
  }
  return plan
}
// A powder-coated eyebrow sheds rain clear of a wider living-room
// return. Fold the top and soffit back into the casing. The outward
// lip ends inside the same unobstructed strip as the opening.
function returnCap(b,p,q){
  const l=q.l-.092,r=q.r+.092,c=q.c+.116
  const d=p.modern?.309:.246
  const edge=p.brick||p.modern?p.frame:p.trim
  const a=[l,c,.006],k=[r,c,.006],u=[l,c-.048,d],v=[r,c-.048,d]
  const A=[l,c-.049,.006],K=[r,c-.049,.006],U=[l,c-.097,d],V=[r,c-.097,d]
  b.face('paint',edge,a,u,v,k,null,[.722,.976,.976,.722])
  b.face('paint',edge,U,V,v,u,null,[.647,.647,.98,.98])
  b.face('paint',edge,A,K,V,U,null,[.363,.363,.712,.712])
  b.face('paint',edge,A,U,u,a,null,[.541,.767,.935,.731])
  b.face('paint',edge,K,k,v,V,null,[.541,.731,.935,.767])
  recess(b,p.receiver,q.x,c-.099,r-l,.043,d*.766,.419)
}

// The near fascia, its return and the shadowed underside project
// above a registered sash. Use its own paint sample and measured span.
function boxHood(b,p,l,r,d,a,c,tint){
  const x=(l+r)*.5,cap=shade(tint,.742)
  b.face('metal',cap,[l,c,d],[r,c,d],[r,c+.018,0],[l,c+.018,0])
  b.face('paint',tint,[l,a,d],[r,a,d],[r,c,d],[l,c,d])
  b.face('paint',tint,[l,a,0],[l,a,d],[l,c,d],[l,c+.018,0])
  b.face('paint',tint,[r,a,d],[r,a,0],[r,c+.018,0],[r,c,d])
  b.face('paint',tint,[l,a,0],[r,a,0],[r,a,d],[l,a,d],null,[.511,.511,.816,.816])
  if(!b.level){
    b.box(x,c-.009,d+.006,r-l+.016,.036,.018,cap,'metal')
    b.box(x,a+.002,d-.018,r-l-.018,.016,.016,cap,'metal')
  }
  recess(b,p.receiver,x,a-.046,r-l,.078,d*.882,.461)
}

function openings(b,e,p,layout,plan,grade,high,street){
  const {base,garage,door,steps,decks,windows}=plan
  if(plan.cap)cappedFitting(b,p,...plan.cap,plan.cuts)
  // Adding a shutter to a previously blank wall must not consume
  // the random draw that selected the existing front door colour.
  if(garage?.padFinish&&!garage.padFinish.opening)
    withSeed(hash(garage.x,garage.z,p.id),()=>roller(b,p,garage,base,high,grade,plan.roller))
  else if(garage)roller(b,p,garage,base,high,grade,plan.roller)
  if(door)entrance(b,p,layout,steps,grade,plan.entry,plan.cuts)
  for(const {x,y,width} of decks)deck(b,p,x,y,width,plan)
  for(const win of windows){
    const {x,y,w,h}=win
    const from=b.batches.get('housePane')?.u.length??0
    withSeed(hash(x,win.seedY??y,p.id),()=>{
      if(win.projected&&projectingBay(b,p,x,win.base,Math.min(win.step,w+.841),
        Math.min(win.covered?2.977:3.438,win.storey),win.covered))return
      if(street&&p.bungalow)eyebrow(b,p,win,plan)
      if(street&&p.pavilion)sunBaffles(b,p,win,steps)
      if(win.boxHood)boxHood(b,p,...win.boxHood)
      else if(win.cap)returnCap(b,p,win)
      if(win.inset)recessedWindow(b,p,win)
      else windowFrame(b,p,x,y,w,h,!b.level&&(street||e.w>2.52&&win.seed<.352),street?win:null)
    })
    roomCoordinates(b,from,p,win)
    if(win.screen){
      const {right,width,mm,tone}=win.screen
      ventScreen(b,win,right,width,shade(tone,.54),h-.062,mm,shade(tone,.83))
    }
  }
  if(plan.panel)cornerDetails(b,p,e,plan)
}

// Separate entrances, landing levels and living bays follow actual
// address rows under one surveyed roof. Keep the colours, cornice,
// roof edges and storey count coordinated across adjoining homes.
function rowElevation(b,p,layout,grade,under,low,high,rows,skin,eaves){
  const rowDeck=noise(layout.front.cx,layout.front.cz,p.id+78)
  for(let i=0;i<layout.units.length;i++){
    const {local:f,localSteps:s,mid}=layout.units[i]
    const e=f.front,w=e.w,l=-.5*w,r=.5*w
    const field=(u,v)=>grade(u+mid,v)
    const band=terrainBand(field,w,under,b.level)
    const level=Math.min(s.y,high-1.916)
    const bottom=Math.min(level-.209,high-.546)
    const salt=(p.salt+(i%2)*93+Math.floor(i/2)*8)&1023
    const q={...p,receiver:null,salt,roomSalt:(i+1)*2741,rowDeck,rowSalt:p.salt}
    // The signed court rows have continuous street walls beneath a
    // single roof. Postal points locate homes but do not establish
    // architectural returns at their estimated boundaries.
    if(layout.courtCount===layout.units.length){
      q.joinLeft=i>0
      q.joinRight=i+1<layout.units.length
    }
    b.at(mid,0,0,0,()=>withSeed(hash(e.cx,e.cz,p.id),()=>{
      if(eaves)eaves.offset=mid
      const plan=openingPlan(b,e,q,f,field,level,high,rows,true,true,s,null,false,eaves)
      foundation(b,q,band,l,r,bottom,field,plan,under==null?high:null)
      wall(b,e,q,l,r,bottom,high,true,false,plan.cuts)
      shadeEave(b,q,e,band.foot,bottom,high,q.material==='siding',field)
      composition(b,e,q,plan,level,high,rows,true)
      periodWindows(b,q,e,plan,level,high)
      cornice(b,q,e,skin,low,high,plan)
      openings(b,e,q,f,plan,field,high,true)
      if(i&&q.modern&&!q.joinLeft){
        const h=high-bottom
        b.box(l,bottom+h*.5,.078,.151,h,.186,q.frame,'paint',.637)
        if(!b.level)b.box(l+.003,bottom+h*.5,.173,.031,h,.017,shade(q.frame,.434))
      }
    }))
  }
}

// Reserve the original ten bits for the colour and room seed. Encode
// course count above them for the single-quad side elevation. Its integer
// UV endpoints stay exactly representable in a Float32 vertex attribute.
function reducedWall(b,p,l,r,bottom,high,rows,accent){
  const form=p.period==='villa'?11:p.brick?15:p.bungalow?13:12
  const count=!accent&&p.material==='siding'?Math.min(126,boardCount(p,high-bottom)):0
  const baysWide=bays(r-l,form,p.salt)
  elevation(b,l,bottom,r,high,0,form,p.salt+1024*count,accent?p.accent:p.shellTone??p.body,rows,baysWide)
}

// A low garage can have the same plan boundary as the house. Its eave
// may be clear, yet the roof rises into the underside of a projecting
// soffit. Check the fitted surface at the lip and partway back toward
// the wall. The openings below still use the shared wall height.
export function eaveContact(world,id,e,skin,over,base){
  const pitched=!!skin.style
  const reveal=pitched?.198:.147
  const {cx,cz,w}=e
  const steps=Math.max(4,Math.min(32,Math.ceil(w/.51)))
  for(const h of world.houses(cx,cz,.5*w+over,true)){
    const r=h.r
    if(h.id===id||!r[12]?.length||r[11]?.length||r[6]===11||r[6]===13||
        (r[2]+r[4])*.1<base-.146-reveal-.08)continue
    let roof
    for(let i=0;i<steps;i++){
      const edge=rimPoint(e,skin,over,(i+.5)/steps,pitched)
      for(const t of [1,.5]){
        const x=edge.x+(edge.u-edge.x)*t,z=edge.z+(edge.v-edge.z)*t
        if(x<h.a||x>h.c||z<h.b||z>h.d||!within(r[1],x-h.s.x,z-h.s.z,.1))continue
        roof??=openingHeight(h,edges(corners(r[1],h.s)))
        const soffit=edge.y+(edge.outer-edge.y)*t-reveal
        if(r[2]*.1+roof(x,z)>=soffit-.08)return true
      }
    }
  }
  return false
}

// Where a wall meets a neighbour we shorten the overhang. The two
// fascia ends then share a wall corner but their outer edges can be
// half a metre apart. Close the exposed end of the longer soffit on
// the same mitre, with the same pitch and folded top as fascia().
function eaveStops(b,sides,roofline,party,projection,p){
  for(const j of party){
    const e=sides[j],skin=e.tier??roofline
    const depth=p.pavilion?.576:skin.style?projection:.088
    for(const first of [true,false]){
      const k=(j+(first?-1:1)+sides.length)%sides.length
      if(party.has(k)||sides[k].tier!==e.tier)continue
      const x=first?e.x:e.u,z=first?e.z:e.v
      const n=first?e.left:e.right
      const u=n[0]*depth,v=n[1]*depth
      const y=skin(x,z),flat=!skin.style
      const out=flat?y:y+clamp(2*(y-skin(x-u*.5,z-v*.5)),-.146,.08)
      const cap=flat?.131:0,drop=flat?.147:.198
      const A=[x,y-drop,z],B=[x+u,out-drop,z+v]
      const C=[x+u,out+cap,z+v],D=[x,y+cap+.007,z]
      if(first)b.face('paint',p.trim,A,D,C,B,null,[.34,.69,.92,.58])
      else b.face('paint',p.trim,A,B,C,D,null,[.34,.58,.92,.69])
    }
  }
}

// Small open light wells are genuine holes in the roof survey. Return
// the cladding to grade, keeping the well open and the outer plan intact.
function courtyard(b,ring,p,low,skin){
  const inner=edges(ring.slice().reverse())
  if(inner.length<3)return
  eaveCorners(inner)
  for(const e of inner){
    const {cx,cz,nx,nz,w}=e
    const grade=t=>b.ground(cx+nz*t,cz-nx*t)-low
    const foot=terrainBand(grade,w,null,b.level).foot
    const high=edgeLevel(e,skin)
    if(b.level>=2)
      b.face('far',p.body,[e.x,low+foot,e.z],[e.u,low+foot,e.v],[e.u,high,e.v],[e.x,high,e.z],null,[.701,.701,.92,.92])
    else b.at(cx,low,cz,e.yaw,()=>wall(b,e,p,-w*.5,w*.5,foot,high-low,false,false,null))
    fascia(b,e,high,skin,p.body,p.trim,true,!skin.style,p.material==='siding'?'siding':'plaster',.082)
  }
}

// Continue the same wall cladding into an exposed roof junction. The
// ends of a raking step have different heights above the lower sheet.
function steppedReturn(b,p,low,returns,a,d,left,right,width,trim,index,offset){
  const course=p.material==='siding'?gableCourse(p):null
  const uv=([,y],u)=>{
    const h=y-low
    if(course)return [course.first+h/course.span,u/2.4]
    if(p.material==='archBrick')return veneerUV(p,u,u,h,h).slice(0,2)
    return [u,h]
  }
  const finish=p.material==='archBrick'?'homeBrick':p.material
  const observed=returns?.[index]
  if(observed)observedReturn(b,p,observed,low,a,d,left,right,width,offset)
  else b.face(finish,p.body,a,d,right,left,[...uv(a,0),...uv(d,width),...uv(right,width),...uv(left,0)],
    [.59,.59,.91,.91])
  if(b.level>=2||width<.12)return
  // Back flashing turns up the wall and laps the sloping lower sheet.
  const x=(d[0]-a[0])/width,z=(d[2]-a[2])/width
  const at=([a,y,d],u,v)=>[a-z*u,y+.08+v,d+x*u]
  const material=shade(trim,.844)
  b.face('paint',material,at(a,.104,.015),at(d,.104,.015),at(d,.014,.046),at(a,.014,.046))
  b.face('paint',material,at(a,.014,.036),at(d,.014,.036),at(d,.014,.132),at(a,.014,.132))
}

// Retain each registered wall as a single ground-floor run. The upper
// floor can end above a garage or doorway partway along that same wall.
function surveyedResidence(b,m,group,layout,p,lines,low){
  const full=b.level<2,front=layout?.front,survey=group.sections.elevation
  if(survey)p={...p,...survey.finish,skin:group.sections.material,roomSalt:m.id}
  const capture=group.sections.capture
  const entry=(full||survey||capture)&&layout?stepPlan(b.region,m,layout):null
  const skin=group.sections.material??(p.skin==='roof'?'archIron':p.skin)
  const roof=wingRoof(b,group,lines,p.roof,skin,group.stepped&&full?entry:null)
  if(!group.stepped)roof.join(b,p.body,(...args)=>steppedReturn(b,p,low,survey?.returns,...args))
  else if(m.r[13]?.length){
    // The shaft and its rise were measured. Seat the original flashing
    // on the local roof plane, preserving the registered orientation.
    roof.style=2
    roof.basis=ridge(lines.map(e=>[e.x,e.z]),lines,m.r[8])
    chimney(b,m,lines,roof,p)
  }
  rooftopSolar(b,m,roof)
  // The measured drip can already shelter the landing. Preserve the
  // shared walking plan and omit only a conflicting inferred hood.
  const steps=roof.sheltered?{...entry,covered:true,canopy:false}:entry
  const g=front?b.ground(front.cx,front.cz)-low:0
  const floor=steps?.y??clamp(.327,g+.199,g+.782)
  // The upper returns between adjoining homes and the low links are
  // party walls. Do not infer street windows in them.
  if(group.stepped)steppedWalls(b,p,low,roof,group.sections.storeys?null:front,floor,layout?.near?.road)
  const house=p,observed=(group.stepped||group.surface?.length)&&measuredSides(m),samples=sampledTones(m)
  const course=full&&p.material==='siding'?gableCourse(p):null
  const gradeAt=e=>(x,z)=>b.ground(e.cx+e.nz*x+e.nx*z,e.cz-e.nx*x+e.nz*z)-low
  for(let index=0;index<lines.length;index++){
    const e=lines[index]
    const ledges=group.sections.ledges?.[index]
    const p=ledges?{...house,ledges}:observed&&sideFinish(observed,e,house)?.wall||house
    const coat=samples?panelPaint(samples,e,p):p
    const {w,cx,cz,nx,nz,pieces}=e
    const clear=group.sections.clearAprons?.includes(index)
    const heights=pieces.map(d=>edgeLevel(d,d.tier)-low)
    const eave=Math.min(...heights)
    const main=e.x===front?.x&&e.z===front?.z
    const street=main||front&&nx*front.nx+nz*front.nz>.677
    const grade=gradeAt(e),band=terrainBand(grade,w,null,b.level)
    // On a staggered terrace the ground follows each unit down the
    // slope. Keep the actual entrance at its own measured landing.
    const datum=group.sections.grade?.[group.edge[index]]
    const local=main||datum==null?floor:datum+.327
    const level=Math.min(eave-1.916,Math.max(band.storeyFoot+.12,local))
    // A long unbroken wall can shelter multiple two-storey sections.
    // Keep the existing lower floor and openings continuous. Lay out
    // the upstairs rooms independently under each measured eave.
    const steppedRow=group.sections.splits&&!group.sections.storeys
    const high=steppedRow?Math.min(eave-1.62,(level+m.r[3]*.1)*.5):eave
    const bottom=Math.min(level-.209,high-.546)
    const rows=ledges?ledges.length+1:!steppedRow&&group.sections.levels===2&&high-level>4.5?2:1
    const party=main?null:partyLevel(e,p.neighbours)
    const face=capture?.index===index?capture:capture?.returns?.[index]??survey?.faces[index]
    let fitted
    b.at(cx,low,cz,e.yaw,()=>withSeed(hash(cx,cz,p.id),()=>{
      if(face&&party==null){
        const trace=group.trace?.find(([k])=>k===index)?.[1][0]
        fitted=observedWall(b,coat,e,face,layout,main,main?steps:null,band,grade,bottom,high,low,roof,trace)
        if(fitted)return
      }
      const run=main&&layout.door&&!steps?{...layout,door:null}:layout
      const layoutWall=clear?{...p,clearApron:true}:p
      const plan=full?openingPlan(b,e,layoutWall,run,grade,level,high,rows,main,street,main?steps:null,party,true):null
      foundation(b,p,band,-w*.5,w*.5,bottom,grade,plan,party==null?high:null)
      wall(b,e,coat,-w*.5,w*.5,bottom,high,street,false,plan?.cuts)
      if(!plan)return
      composition(b,e,p,plan,level,high,rows,street)
      openings(b,e,p,run,plan,grade,high,street)
      if(party==null)domesticFittings(b,e,p,run,plan,grade,high,street)
      const pipes=group.sections.pipes
      if(pipes&&party==null)downpipes(b,p,pipes,index,w,t=>roof(cx+nz*t,cz-nx*t)-low,grade)
    }))
    if(fitted)continue
    for(const [k,d] of pieces.entries()){
      const top=heights[k]
      if(top-high>.001)b.at(d.cx,low,d.cz,d.yaw,()=>withSeed(hash(d.cx,d.cz,p.id),()=>{
        const a=d.w*.5
        if(top-high<.41){
          if(group.stepped)cutWall(b,d,p,-a,a,high,top,!b.level,false,[],!!b.level)
          else b.face(coat.material,coat.body,[-a,high,0],[a,high,0],[a,top,0],[-a,top,0])
          return
        }
        const grade=gradeAt(d)
        // A garage can meet the wall above the upper floor. Keep the
        // room visible where a short recessed light, casing and sill
        // fit between the projecting trim and the measured top eave.
        const room=group.stepped&&street&&party==null&&p===house&&d.w>=2&&top-level>4.5
        const upstairs=steppedRow?Math.max(high,(top+group.sections.grade[d.tier.index]+.327)*.5):high
        const plan=full&&top-upstairs>(room||steppedRow?1.61:2)&&d.w>=1.35?
          openingPlan(b,d,p,null,grade,upstairs,top,1,false,street,null,party,true):null
        wall(b,d,coat,-a,a,high,top,street,false,plan?.cuts)
        if(plan){
          openings(b,d,p,null,plan,grade,top,street)
          if(room&&p.modern&&!p.mappedWall&&(!p.eraStyle||p.eraStyle==='recent'))
            for(const win of plan.windows)if(win.lead&&win.inset)
              surround(b,p,[win],1,-a,top,win.seed)
        }
      }))
      fascia(b,d,low+top,d.tier,coat.body,p.trim,false,false,p.material,null,street?coat:null,null,course)
    }
  }
}

// Use the same inferred sheet finish as on low setback roofs, including
// over the eaves and the laps at a ridge. A pitch is not a material
// observation. Preserve recorded finishes and every mixed-pitch roof.
export function pitchCover(r,skin){
  const q=r[12]
  if(skin!=='panTiles'||!r[8]||!q||q.length<6||r[11]?.length||r[4]-r[3]<2)return skin
  if(q[0]===facetTag){
    if(!shallowFacets(q))return skin
  }else for(let k=1;k<q.length;k+=5)if(Math.abs(q[k])>=17)return skin
  return nativeRoofs[r[0]]||appearanceFor(r[0],0)?.cover?skin:'roof'
}

export function residence(b,m,outline,lines,low,under,roofColour){
  const baseTrims=b.level<2?[]:null
  const result=drawResidence(b,m,outline,lines,low,under,roofColour,baseTrims)
  finishBaseTrims(b,baseTrims)
  return result
}

function drawResidence(b,m,outline,lines,low,under,roofColour,baseTrims){
  const parking=parkingBay(m)
  if(parking){
    bayRoof(b,parking)
    if(!parking.core)return
  }
  const s=m.s,r=surveyedEaves(s,recoverRoof(m.r))
  const full=b.level<2
  let layout=full?frontage(b,m,lines):null
  const period=layout?.period||housePeriod(b.region,m)
  const baseFinish=finishes(m,period,roofColour)
  const source=facadeModel(m)
  const p=datedDetails(source,baseFinish,m)
  if(full){
    p.clearSpans=clearSpans(m)
    if(!p.shed)p.baseTrims=baseTrims
  }
  const origin=placement(m.r)
  if(origin)for(const e of lines)e.seedEdge=placementEdge(origin,e)
  p.neighbours=layout?.neighbours
  joineryPalette(p)
  const bands=under==null&&bandSurvey(m.r)
  if(bands?.volumes)return surveyedResidence(b,m,bands,layout||frontage(b,m,lines),p,lines,low)
  if(bands)return bandResidence(b,m,bands,layout||frontage(b,m,lines),p,outline,lines,low)
  const tiers=under==null&&tierRecord(m,outline)
  const cap=under==null&&!tiers?setbackRecord(m,outline):null
  const folded=under==null&&!cap&&!tiers&&measuredRow(m)
  const wallLevel=folded?folded.wall-low:cap?.low.wall??houseWall(r,outline,lines),rise=housePeak(r,outline,lines)
  const voids=tiers?null:(r[11]||[]).map(q=>corners(q,s))
  const drop=tiers||cap||folded?0:eaveDrop(r)
  const insetWalls=!parking&&under==null&&!tiers&&!cap&&!folded&&r===m.r&&wallReturn(m,b.region,lines,layout)
  // Clip the surveyed pitches to the enclosed rooms. Preserve the
  // original ridge reference and full entry wall on the occupied side.
  const rimPlan=parking?.core??insetWalls?.outline??outline
  const wallLines=parking?edges(rimPlan):insetWalls?.sides??lines
  const site=insetWalls&&{id:m.id,path:insetWalls.path}
  if(site)for(let i=0;i<wallLines.length;i++){
    const e=wallLines[i],prior=lines[i]
    if(e.x===prior.x&&e.z===prior.z&&e.u===prior.u&&e.v===prior.v)wallLines[i]=prior
    else{e.surveyEdge=prior;e.wallSite=site}
  }
  const roofline=folded?drawFold(b,m,outline,lines,folded,p.roof):
    cap?setbackRoof(b,cap,outline,lines,low,r[8],p.roof,p.skin):
    tiers?tierRoof(b,tiers,outline,low,r[8],p.roof,p.skin):
    roof(b,rimPlan,voids,wallLines,low+wallLevel,low+rise,r[8],p.roof,full,pitchCover(r,p.skin),r[12],
      outline,drop,nativeRoofs[m.id],insetWalls||parking?lines:null)
  if(roofline.eaveCover&&!tiers&&!cap&&!folded){
    roofline.eaveCover.owner=m.id
    roofline.eaveCover.outline=rimPlan
  }
  rooftopSolar(b,m,roofline)
  const form=p.shellForm??p
  const dormers=raisedEnds(b,m,form,roofline)
  if(!tiers&&!cap&&under==null&&classroomWing(b,m,lines,low,roofline))return upperReturn(b,m,p,layout?.front,low,wallLevel)
  let steps=full&&layout?stepPlan(b.region,m,layout):null
  const sides=roofline.sides??wallLines
  let joined
  if(tiers&&layout)({layout,steps,joined}=tierApproach(layout,steps,sides))
  const front=layout?.front
  const entry=tiers&&front?joined?.lower??sides.find(e=>e.x===front.x&&e.z===front.z):null
  const principal=front?edgeLevel(front,entry?.tier??roofline)-low:wallLevel
  const g=front?b.ground(front.cx,front.cz)-low:0
  const desired=steps?.y??clamp(.327,g+.199,g+.782)
  const floor=p.shed?Math.min(g+.04,.119):Math.min(principal-1.916,desired)
  const stack=houseStoreys(form,r,wallLevel,principal,floor,drop,source===m?r:source.r)
  const {rows:groundFloors,room}=stack
  p.lowEaves=stack.recovered||stack.raised!==Infinity
  // A gable end can carry the full entry above its lower eaves. Keep
  // a projecting vestibule there so the sloping upper boards continue
  // behind the jambs instead of covering a recessed fanlight.
  const gableEntry=steps&&groundFloors===1&&principal-steps.y<2.326&&steps.room>principal-steps.y+.142
  const groundSteps=steps?{...steps,room:gableEntry?steps.room:Math.min(room,Math.max(steps.room,principal-steps.y))}:null
  const surveyedRim=surveyedProjection(r)
  const projection=surveyedRim??(form.modern?.209:form.shed?.14:form.craft?.508:form.cottage?.453:form.old?.366:.392)
  if(insetWalls&&roofline.style)joinReturns(wallLines,p.pavilion?.576:projection)
  if(tiers)closeTier(b,roofline,low,p,roofline.style?projection:.088)
  const finish=gableFinish(p,low)
  const overhang=tiers||cap||folded||parking?null:layout&&shelter(m,b.region,lines,layout)
  if(overhang)soffit(b,p,overhang,roofline.wall)
  let shortEaves
  const water=spoutPlan(p,b.level,r,layout,roofline)
  const house=p,observed=measuredSides(m),samples=!p.mappedWall&&sampledTones(m)
  const profiles=!tiers&&!cap&&!folded&&!insetWalls&&cornerRows(m)
  for(let j=0;j<sides.length;j++){
    const rim=sides[j],skin=rim.tier??roofline
    const local=observed&&sideFinish(observed,rim,house)||
      samples&&panelFinish(samples,rim,house,r[2])
    const corner=profiles?cornerFace(profiles,rim,local?.wall??house):null
    const p=corner??local?.wall??house
    // A colour observation applies only to the outer wall skin. Keep
    // the original trim, details, openings and inferred cladding type.
    const coat=samples?panelPaint(samples,rim,p):p
    const over=rim.coverDepth??(p.pavilion?.576:!skin.style?.088:projection)
    const inset=overhang?.parts.has(j)
    const combined=rim===joined?.lower,upper=rim===joined?.upper
    const e=combined?front:inset?overhang.adjusted[j]:rim
    const {w,cx,cz,nx,nz}=e
    const main=!upper&&e.x===front?.x&&e.z===front?.z
    const street=main||front&&nx*front.nx+nz*front.nz>.677
    const party=main?null:partyLevel(e,p.neighbours)
    const height=inset?wallLevel:main?principal:edgeLevel(e,skin)-low
    const grade=(x,z)=>b.ground(cx+nz*x+nx*z,cz-nx*x+nz*z)-low
    const band=terrainBand(grade,w,under,b.level)
    const {foot}=band
    const {rows,level}=main?stack:wingStoreys(stack,height,band)
    const facade=full&&(b.level===0||street||!!corner)
    // A registered level coping also encloses a shallow measured
    // fall. That roof drains inside the parapet, without eave trim.
    const parapet=profiles?.coping
    const extended=parapet&&corner?.brick&&facade
    if(local?.display&&!inset&&!combined&&!upper&&(!full||main&&steps?.flights)){
      b.at(e.x,low,e.z,e.yaw,()=>displayWall(b,e,p,local.display,steps?.flights,grade,foot,height))
      continue
    }
    let service,visible=!!street
    const header=main&&!inset&&skin.style&&gableEntry&&layout.door&&steps.room<2.461?
      {x:layout.door.t,top:low+steps.y+Math.min(2.211,steps.room-.017),
        half:layout.door.w*.5+.067}:null
    const crowded=party!=null&&(party>=height-.226||
      over>.046&&eaveContact(b.region,m.id,rim,skin,over,low+height))
    const depth=crowded?.046:over
    const wing=layout?.wing?.front
    const wingFace=wing&&wing.x===e.x&&wing.z===e.z
    const bands=full&&p.claddingBands&&tiers?.fronts?.some(k=>{
      const f=lines[k]
      return f.x===e.x&&f.z===e.z&&f.u===e.u&&f.v===e.v
    })&&p.claddingBands.every(q=>!q.upper&&(q.paint.brick||q.paint.material==='siding'))
    const eaves=full&&!inset&&!combined&&(main||wingFace||p.observedWindows?.windows)?
      {e:rim,skin,over:depth,low,high:height,water,header,cuts:pitchStations(rim,skin,header),offset:0}:null
    const reference=patternEdge(e)
    const accent=!corner&&!local?.wall&&!p.mappedWall&&p.modern&&!main&&w>=1.14&&noise(reference.cx,reference.cz,p.id+403)<.413
    b.at(cx,low,cz,e.yaw,()=>withSeed(hash(reference.cx,reference.cz,p.id),()=>{
      const l=-w*.5,r=w*.5,bottom=Math.min(level-.209,height-.546)
      if(bayWall(parking,rim)){
        // The return is behind the low roof. No evidence for an
        // additional door, window or shutter on the new wall.
        foundation(b,p,band,l,r,bottom,grade,null)
        wall(b,e,coat,l,r,bottom,height,false,false)
        return
      }
      if(upper){
        const n=Math.max(1,Math.round((height-principal)/room))
        const plan=openingPlan(b,e,p,layout,grade,principal,height,n,false,true,null)
        wall(b,e,p,l,r,principal,height,true,false,plan.cuts)
        openings(b,e,p,layout,plan,grade,height,true)
        return
      }
      if(layout?.shutters){
        // One concrete lintel and plain piers, all flush with the
        // perimeter parapet. The surveyed deck remains at its own level.
        const gates=main?layout.shutters:[]
        const sill=layout.garage.y
        const holes=gates.map(g=>garageOpening(g,sill,height))
        const base=main?Math.min(bottom,sill-.045):bottom
        const lip=clamp(.442-Math.max(.13,height-sill-2.354),.098,.312)
        const top=height+lip
        foundation(b,p,band,l,r,base,grade,main?layout:null)
        cutWall(b,e,p,l,r,base,top,true,false,holes,!!b.level)
        b.box(0,height+lip*.5,-.119,w-.008,lip,.23,p.body,'plaster')
        b.box(0,top+.009,-.114,w+.037,.021,.265,p.trim)
        if(!main)return
        for(let k=0;k<gates.length;k++)roller(b,p,gates[k],sill,height,grade,holes[k])
        garageApron(b,0,sill,w-.179,-.359,grade,true)
        return
      }
      if(main&&layout.units){
        rowElevation(b,p,layout,grade,under,low,height,rows,skin,eaves)
        if(!inset){
          barge(b,e,skin,low,p,height)
          if(!(eaves?.highest>height-.441))pavilionEdge(b,e,p,skin,low,height,over)
          service=null
          rafters(b,e,p,skin,low,height,over,true,eaves?.heads)
        }
        return
      }
      if((!facade&&!p.shed)&&w>1.384){
        // Keep the opening and the walkable sill at the mapped end of
        // a driveway even when it approaches a return from behind.
        const drive=wingFace&&layout.wing.driveway
        if(!drive&&bottom>foot)b.face('far',shade(p.body,.506),[l,foot,0],[r,foot,0],[r,bottom,0],[l,bottom,0])
        // Preserve the measured courses on an exposed return, including
        // short side walls that the road-facing heuristic can miss.
        if(b.level===1&&(drive||local?.wall||w<=17.6&&visibleReturn(b,e,p,layout))){
          const end=openingPlan(b,e,p,layout,grade,level,height,rows,false,false,null,party,true,eaves)
          visible=true
          service=end
          if(drive)foundation(b,p,band,l,r,bottom,grade,end)
          cutWall(b,e,coat,l,r,bottom,height,false,accent,end.cuts,true)
          openings(b,e,p,layout,end,grade,height,false)
        }else reducedWall(b,coat,l,r,bottom,height,rows,accent)
        return
      }
      const exposed=facade&&!street&&party==null&&!inset&&visibleReturn(b,e,p,layout)
      const plan=facade?openingPlan(b,e,p,layout,grade,level,height,rows,main,street,main?groundSteps:null,party,exposed,eaves):null
      if(plan?.decks.length&&stack.prior){
        // Move the balcony with the first floor. Preserve the railing
        // and screen picked at the original floor height.
        const prior=main?stack.prior:wingStoreys(stack.prior,stack.plate,band)
        plan.originalDeckY=prior.level+(stack.plate-prior.level)/prior.rows
      }
      foundation(b,p,band,l,r,bottom,grade,plan,party==null&&under==null?height:null)
      // A brick gable has no level soffit here. Omit the deep horizontal
      // frieze, leaving room for a narrow drip at a change of material.
      const raked=bands||!b.level&&p.brick&&!accent&&!p.shed&&!local&&!inset&&!combined&&skin.style&&
        (eaves?.cuts??pitchStations(rim,skin,header)).some(t=>
          skin(rim.x+t*(rim.u-rim.x),rim.z+t*(rim.v-rim.z))>low+height+.246)
      // Continuous brickwork reaches the coping. Leave the actual
      // roof and openings on their original independently fitted levels.
      const head=extended?profiles.coping-copingDepth:height
      wall(b,e,coat,l,r,bottom,head,street,accent,plan?.cuts,raked)
      if(!combined)shadeEave(b,p,e,foot,bottom,head,p.material==='siding'&&street&&!accent,grade,
        bands||raked&&finish.material==='archBrick')
      if(!facade){
        // Blank sides of a one-bay garage lose their cladding detail
        // here. Keep the outlet at its walking-scale corner.
        if(water?.utilityRoof&&!main)service=null
        return
      }
      if(!corner&&!local?.wall)composition(b,e,p,plan,level,height,rows,street)
      if(street)periodWindows(b,p,e,plan,level,height)
      if(street&&!combined)cornice(b,p,e,skin,low,height,plan)
      openings(b,e,corner?coat:p,layout,plan,grade,height,street)
      if(combined)return
      if(street&&!inset&&(!main||!steps||height-steps.y>2.624))barge(b,e,skin,low,p,height)
      if(exposed&&p.old)barge(b,e,skin,low,p,height,true)
      if(!inset&&party==null){
        if(street&&!(eaves?.highest>height-.441))pavilionEdge(b,e,p,skin,low,height,over)
        domesticFittings(b,e,p,layout,plan,grade,height,street)
        if(exposed&&w<=17.6)visible=true
        service=plan
        rafters(b,e,p,skin,low,height,over,street,eaves?.heads)
      }
    }))
    if(layout?.shutters)continue
    if(parapet){
      cornerCoping(b,sides,j,coat,low,height,profiles.coping,extended)
      continue
    }
    // A full-height survey shares the visible brick batch. Preserve a
    // separately observed gable even if the wall below has been measured.
    const gable=corner?.brick&&(!local||local.wall)?coat:local?.gable??p
    const face=local||corner?.brick?gableFinish(gable,low,true):finish
    const panel=accent&&!local&&face.material!=='siding'
    const lining=panel?'batten':face.material
    const tone=panel?p.accent:face.body
    const laps=bands?{bands:p.claddingBands,low,soffit:p.body}:panel?accentCourse:face.course
    if(depth<over)(shortEaves??=new Set()).add(j)
    const first=water?.runs.length
    fascia(b,rim,low+height,skin,tone,p.trim,full||!p.shed||surveyedRim!=null,!skin.style,lining,depth,street?gable:null,header,laps,water,eaves)
    if(water&&service!==undefined&&!inset&&party==null)
      outlet(b,e,p,grade,low,water,first,service,visible)
  }
  finishSpouting(b,water)
  if(shortEaves)eaveStops(b,sides,roofline,shortEaves,projection,p)
  if(voids?.length)for(const ring of voids)courtyard(b,ring,p,low,roofline)
  // A newly built home need not inherit the older street’s conjectural
  // masonry stack. Retain every surveyed fitting and its original shape.
  const inferredStack=r===m.r&&source.r[8]&&!(p.shellForm&&p.modern)
  if(!folded&&(inferredStack||r[13]?.length))chimney(b,m,lines,roofline.setback?.top??roofline,baseFinish,dormers)
  upperReturn(b,m,p,front,low,wallLevel,roofline)
}

// A surveyed upper level may be set back behind the low garage, side
// roof and rear extension at once. Reuse the small upper-storey openings
// but keep the ridges, fascia and roof clearances of each wall segment.
function upperReturn(b,m,p,front,low,nominal,lower=null){
  const cap=lower?.setback
  if(!cap&&!m.r[10]?.length)return
  const observed=cap&&measuredSides(m)
  const levels=cap?[{walls:cap.walls,rows:1}]:upperFloors(m.s,{residential:true},nominal,m.r[10])
  for(const level of levels){
    const {ring,walls,rows}=level
    if(walls.length<3)continue
    const skin=cap?.upper??roof(b,ring,[],walls,low+level.h,low+level.h,0,p.roof,b.level<2)
    for(const e of walls){
      const {h,start,foot}=cap?setbackWall(lower,e,low):level
      const quiet=()=>start-.201
      const {w,cx,cz}=e
      const street=front&&e.nx*front.nx+e.nz*front.nz>.62
      const face=observed&&setbackFinish(observed,e,p)
      const accent=!face&&!p.mappedWall&&p.modern&&noise(cx,cz,p.id+391)<.453
      const q={...(face??p),receiver:null}
      const l=-w*.5,r=w*.5,a=foot??start-.039
      b.at(cx,low,cz,e.yaw,()=>withSeed(hash(cx,cz,p.id),()=>{
        if(b.level===2||w<1.212||h-start<1.611){
          if(h-start>=1.817&&w>1.212){
            if(cap&&a<start-.04)b.face('far',p.body,[l,a,0],[r,a,0],[r,start-.04,0],[l,start-.04,0])
            reducedWall(b,q,l,r,cap?start-.04:a,h,rows,accent)
          }else b.face('paint',p.body,[l,a,0],[r,a,0],[r,h,0],[l,h,0])
          return
        }
        const windows=face&&measuredWindows(q,e,start,h,quiet,!b.level)
        const plan=windows?{windows,cuts:windows.map(win=>win.fold??win),decks:[]}:
          openingPlan(b,e,q,null,quiet,start,h,rows,false,street,null)
        wall(b,e,q,l,r,a,h,street,accent,plan.cuts)
        q.receiver={left:l,right:r,base:a,head:h,z:q.material==='siding'&&street?.037:.006}
        recess(b,q.receiver,0,h-.051,w,.132,.426,.443)
        openings(b,e,q,null,plan,quiet,h,street)
      }))
      if(cap){
        const lining=q.material==='siding'?'siding':'plaster'
        const over=Math.min(.394,.152+.062*w)
        fascia(b,e,low+h,skin,q.body,q.trim,true,!skin.style,lining,over,q,null,
          lining==='siding'?gableCourse(q):null)
      }else fascia(b,e,low+h,skin,p.body,p.trim,b.level<2,true)
    }
  }
}
