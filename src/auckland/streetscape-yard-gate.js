// Pedestrian gates are fitted between the two fence posts.
// The opening and joinery are estimates from
// the parcel, footpath, building style and adjoining fence. Proportions
// follow Auckland Fences' timber gates, Genia 70 mm pickets and the
// 90 x 16 mm slat range at Intelligent Gate.
// https://aucklandfences.co.nz/wooden-gates-auckland-driveway-sliding-and-swing/gates-pedestrian-timber/
// https://www.genia.co.nz/pickets
// https://www.intelligentgate.co.nz/products/slat-gates-fences/
import {shade} from '../mesh.js'
import {clamp,noise} from './world.js'
import {gardenTerrain} from './streetscape-garden.js'
import {groundAt} from './streetscape-height.js'
import {picketBoard} from './streetscape-pickets.js'

const black=0x292f2f,galv=0x9b9d96,bronze=0x956844,white=0xf1ecde
const margins={basalt:.1465,brick:.141,block:.139,wall:.1365,picket:.061,steel:.0345,timber:.056,slat:.056}
const dark=[0x343b39,0x262a29,0x303938,0x3c4446]
const tones=[0x51675a,0x3a5452,0x384350,0x743e36,0x406063,0x6c706d]
const metalStyle=(s)=>s.kind==='steel'||s.rail||s.kind==='block'||s.kind==='basalt'
function styleOf(s){
  if(s.kind==='picket'||s.kind==='timber'||s.kind==='slat')return s.kind
  if(s.legacy&&!s.rail&&s.key%3===1)return 'picket'
  if(!metalStyle(s)&&!s.legacy&&s.key%3)return 'slat'
  return 'steel'
}
function finish(s,kind){
  const tint=dark[(s.key>>>5)%dark.length]
  if(kind==='picket')return s.key%13===1?tones[(s.key>>>2)%tones.length]:
    s.kind==='picket'?s.col:white
  if(kind===s.kind)return s.col
  return tint
}

// Signed distances from the centre of the aperture. The two patches
// of masonry coping, as well as the latch and hinge pin, consume part
// of the nominal opening. A steeply raked gate needs no floating post.
export function fitWalkGate(b,q,e,t,left,right,s){
  const jamb=s.panel?.jamb??margins[s.kind]
  if(!jamb)return
  const L=Math.max(left[1]+jamb+.048,t-.604)
  const R=Math.min(right[0]-jamb-.048,t+.604)
  const half=(R-L)*.5-.015
  if(half<.459)return
  const at=.5*(L+R),x=e.x+e.tx*at,z=e.z+e.tz*at
  const profile=gardenTerrain(b)
  const ground=(u,v=0)=>groundAt(profile,x+u*e.tx-v*e.tz,z+u*e.tz+v*e.tx)+.132
  const panel=s.panel??q.yard?.swing?.[2]
  const kind=panel?'timber':styleOf(s),colour=panel?.col??finish(s,kind)
  const gradeA=ground(-half),gradeB=ground(half)
  const deviation=gradeB-gradeA
  if(Math.abs(deviation)>.225)return
  const slope=(Math.abs(deviation)>.071||kind==='picket'||kind==='timber')?
    deviation/(2*half):0
  let sill=-Infinity
  for(const u of [-half,-half*.5,0,half*.5,half]){
    const h=ground(u)-slope*u
    sill=Math.max(sill,h)
  }
  const cut=panel?.edge?(panel.clearance??.052)+.012:kind==='steel'?.056:.041
  const height=clamp(s.h-cut,.774,kind==='steel'?1.358:1.927)
  const hinge=panel?.hinge??(s.key%2?-1:1)
  return {at,x,z,half,slope,sill:sill+(panel?.clearance??.052),colour,height,kind,hinge,panel,
    l:left[1]+jamb-at,r:right[0]-jamb-at,ground}
}

function screw(b,x,y,z,r,col=galv){
  const p=(u,v)=>[x+r*u,y+r*v,z]
  const a=p(-.48,-.84),c=p(.48,-.84),d=p(.48,.84),e=p(-.48,.84)
  b.face('metal',col,a,c,d,e)
  b.face('metal',col,c,p(1,0),d)
  b.face('metal',col,e,p(-1,0),a)
}

function panels(b,p,s,tie){
  const {kind,height:h,half:a,slope:k,colour:col,hinge}=p
  const wood=kind==='timber',slat=kind==='slat',metal=kind==='steel',picket=kind==='picket'
  const finish=metal?'metal':'paint'
  const post=metal?.039:.044
  const bar=(left,right,low,high,y,z,colour=col,id=finish)=>{
    b.beam(left,y+low,right,y+high,z,id==='metal'?.041:.068,.049,colour,id)
  }
  const a0=a-post*.5
  for(const x of [-a0,a0])b.box(x,h*.5+k*x,-.036,post,h,.05,col,metal?'metal':'paint',.724)
  if(slat){
    const n=Math.max(5,Math.round((h-.028)/.108))
    const step=(h-.028)/n
    for(let i=0;i<n;i++)tie(b,0,.014+(i+.5)*step,.002,step-.016,
      2*a*Math.hypot(1,k),.018,Math.atan(k)-Math.PI*.5,
      shade(col,.841+.244*noise(i,751,s.key)),s.key+i*19,false,true)
    for(const y of [.019,h-.019])bar(-a0,a0,-k*a0,k*a0,y,-.037,col,'metal')
    return
  }
  if(metal){
    const spear=s.legacy||s.rail&&(s.key&8)
    const n=Math.max(4,Math.round((2*a-2*post)/.114))
    for(const y of [.081,spear?h-.132:h-.019])bar(-a0,a0,-k*a0,k*a0,y,-.035)
    if(spear)b.beam(-a0,h-.212-k*a0,a0,h-.212+k*a0,-.033,.021,.041,col,'metal')
    for(let i=0;i<n;i++){
      const x=(a-post)*(2*(i+.5)/n-1)
      const high=h+k*x-(spear?.076:.016)
      const low=.081+k*x,w=.009
      b.box(x,(high+low)*.5,-.036,w*2,high-low,.02,shade(col,.891),'metal',.672)
      if(spear){
        const y=high+.023
        for(const side of [-1,1]){
          const a=x-.021*side,d=x+.021*side,z=-.036+.012*side
          b.face('metal',col,[x-.009*side,high-.004,z],[x+.009*side,high-.004,z],[d,y,z],[a,y,z])
          b.face('metal',col,[a,y,z],[d,y,z],[x,y+.051,-.036])
          b.face('metal',col,[d,y,z],[d,y,-.036-.012*side],[x,y+.051,-.036])
        }
      }
    }
    return
  }
  // Open head above a solid lower panel. The signed arch follows the
  // photographed centre rise or dip. Keep every rail in the moving leaf.
  const panel=p.panel,open=panel?.rails
  const low=.142,high=h-(panel?.sill??.149)
  for(const y of [low,high])bar(-a0,a0,-k*a0,k*a0,y,-.036,shade(col,.92))
  const reach=(a-.06)*hinge
  bar(reach,-reach,low+.031+k*reach,high-.031-k*reach,0,-.035,shade(col,.952))
  const n=Math.max(5,Math.round(2*a/(wood?.145:.114)))
  const step=2*a/n,blade=wood?step-.006:Math.min(step*.786,.07)
  for(let i=0;i<n;i++){
    const x=step*(i+.5)-a
    const rise=(picket&&s.key%4!==2?.089*Math.cos(Math.PI*x/(2*a)):0)
    const height=open?high-.014:h+rise,base=k*x
    const colour=shade(col,.936+.117*noise(i,885,s.key))
    if(wood)tie(b,x,base+height*.5,0,blade,height,.023,0,colour,s.key+i*113,false,!!panel)
    else picketBoard(b,x,base,base+height,blade,colour,s.key,i)
    for(const y of [low,high])screw(b,x,y+base,.0124,.00489,picket?shade(col,.37):galv)
  }
  if(panel?.edge){
    for(const x of [-a0,a0])b.box(x,h*.5+k*x,.017,post,h,.044,panel.edge,'metal')
    for(const y of [.024,h-.024])bar(-a0,a0,-k*a0,k*a0,y,.019,panel.edge,'metal')
  }else if(open){
    const at=x=>h-.043+k*x+panel.curve*Math.cos(Math.PI*x/(2*a0))
    bar(-a0,a0,k*-a0,k*a0,high,0,col)
    for(let j=0;j<=open;j++){
      const x=a0*(2*j/(open+1)-1),v=a0*(2*(j+1)/(open+1)-1)
      b.beam(x,at(x),v,at(v),0,.082,.059,col,'paint')
      if(!j)continue
      const bottom=high+k*x
      b.box(x,(at(x)+bottom)*.5,0,.047,at(x)-bottom,.036,col,'paint')
    }
  }else if(wood)tie(b,0,h+.008,0,.028,2*a*Math.hypot(1,k)+.003,.064,
    Math.atan(k)-Math.PI*.5,col,s.key+717,false,!!panel)
}

// A higher road on the uphill side of a fence can put the first
// flight right against the gate. Keep the opening bare at short
// landings, rails, stairs and slopes that no inward swing can clear.
const treePositions=new WeakMap()
function stemNear(b,x,z,tx,tz,half){
  let list=treePositions.get(b)
  if(!list){
    list=Array.from(b.region.trees(b.cx,b.cz,b.size*.5+15))
    treePositions.set(b,list)
  }
  for(const p of list){
    const u=p.x-x,v=p.z-z
    if(Math.abs(u)>3||Math.abs(v)>3)continue
    const d=clamp(.029*p.h,.087,.531)
    const across=v*tx-u*tz
    if(across>d+.08||across< -d-2*half-.16)continue
    if(Math.abs(u*tx+v*tz)<half+d+.065)return true
  }
}
function approach(b,q,e,g){
  const {x,z,half}=g
  const width=2*half+.009
  if((q.entry?.depth??q.depth)-q.rim<width+.323)return
  if(b.gardenSteps)for(const row of b.gardenSteps)
    if(Math.hypot(row.x-x,row.z-z)<width+.823)return
  if(stemNear(b,x,z,e.tx,e.tz,half))return
  const a=sweepRoom(b,e,g,g.hinge)
  if(g.panel?.hinge||a&&a.rise<.044)return a
  const c=sweepRoom(b,e,g,-g.hinge)
  return !c||a&&a.rise<c.rise+.014?a:c
}

// Walk gates use the same fixed-pin construction as a swing gate.
// A stagger between the two pins lets the free corner rise on an
// incline. Rotate about the line through the pins, preserving the
// angles between rails, uprights, latch and brace as the gate opens.
// https://edgesmith.co.nz/products/rising-gate-hinge
const arc=[.391,.786,1.184,1.558].map(v=>[Math.cos(v),Math.sin(v)])
const radii=[.269,.49,.772,1]
export function sweepRoom(b,e,g,hinge){
  const {x,z,sill,ground,half,slope,height}=g
  const width=2*half+.009,px=hinge*(half+.009)
  const X=x+e.tx*px+e.tz*(width+.09),Z=z+e.tz*px-e.tx*(width+.09)
  if(b.region.blocked(X,Z,.194)||b.region.blocked((x+X)*.5,(z+Z)*.5,.417))return
  // First try plumb hinges. Only raise the leaf by the amount needed
  // at the highest point of the ground, including the low edging.
  let rise=0,extra=0
  for(const [c,s] of arc)for(const r of radii){
    const d=width*r
    const u=px-hinge*(d*c+.046*s)
    const v=.046*c+pintle-d*s
    const bottom=sill+slope*(px-hinge*d)
    const loss=ground(u,v)+.027+(Math.abs(u)>.43?.032:0)-bottom
    if(loss>0){
      rise=Math.max(rise,(loss-.021)/(d*s))
      extra=Math.max(extra,loss)
    }
  }
  rise=Math.max(0,rise)
  if(rise>.15||rise*height>.188)return
  if(rise<.012)return {rise:0,extra:extra+.003,hinge}
  const ny=1/Math.hypot(1,rise),nz=ny*rise
  const pivotY=height-.149+slope*px
  extra=0
  for(const [c,s] of arc)for(const r of radii){
    const a=-hinge*width*r,h=slope*(px+a)-pivotY,d=.032-pintle
    const turn=-hinge*s
    const along=(ny*h+nz*d)*(1-c)
    const u=px+a*c+(ny*d-nz*h)*turn
    const v=pintle+d*c-ny*a*turn+nz*along
    const low=sill+pivotY+h*c+nz*a*turn+ny*along
    extra=Math.max(extra,ground(u,v)+.028+(Math.abs(u)>.43?.032:0)-low)
    if(extra>.047)return
  }
  return {rise,extra:extra+.003,hinge}
}

const pintle=-.079
function straps(b,g){
  const {hinge:s,half:a,height:h,slope:k,kind}=g
  const metal=kind==='steel'||kind==='slat'
  const x=s*(a+.009)
  for(const y of [.142,h-.149]){
    // The long half of the tee stays with the leaf. The two short
    // knuckles, packing plate and fixed pin belong to the jamb.
    const z=pintle+g.rise*(y-h+.149)
    const reach=metal?.041:.222
    b.beam(x,y+x*k,x-s*reach,y+(x-s*reach)*k,(z+pintle)*.5+.013,.042,.012+pintle-z,black,'metal')
    b.pipe([x,y+x*k-.022,z-.022*g.rise],[x,y+x*k+.022,z+.022*g.rise],.012,black,'metal',.012,7)
    if(!metal)for(const d of [.061,.172]){
      const u=x-d*s
      b.pipe([u,y+u*k,z+.008],[u,y+u*k,z+.002],.007,galv,'metal',.006,5)
    }
  }
  const y=Math.min(h-.214,.963)-x*k
  const lock=-s*(a-.023)
  const z=kind==='steel'?-.008:.016
  const tint=g.kind==='picket'&&g.colour===white?bronze:black
  b.box(lock,y,z-.018,.049,.144,.061,tint,'metal')
  if(metal){
    // Squared lever, held clear of the stile on a projecting spindle.
    b.pipe([lock,y,z-.003],[lock,y,z+.057],.013,tint,'metal',.011,7)
    b.box(lock+s*.05,y,z+.054,.125,.017,.021,shade(tint,1.41),'metal')
    screw(b,lock,y-.039,z+.0134,.009,galv)
  }else{
    // Thumbpiece and keeper at the front, lifting bar at the back.
    b.box(lock+s*.032,y,z+.023,.092,.024,.029,tint,'metal')
    b.box(lock+s*.082,y-.038,z+.025,.019,.097,.024,tint,'metal')
    b.box(lock+s*.049,y-.085,z+.023,.078,.018,.029,tint,'metal')
    b.beam(-x+s*.011,y+.001,lock+s*.118,y-.01,-.074,.019,.017,galv,'metal')
    for(const d of [-.052,.052])screw(b,lock,y+d,z+.0134,.0061,galv)
  }
}

function jambs(b,g,s){
  const {half:a,height:h,slope:k,hinge,ground,sill}=g
  for(const sign of [-1,1]){
    const x=sign*(a+.015),edge=sign>0?g.r:g.l
    const w=Math.abs(edge-x)+.008
    const centre=x+sign*w*.5
    const low=ground(centre)-sill-.108,top=h+k*x-.031
    const metal=s.kind==='steel'||margins[s.kind]>.12
    const colour=metal?black:shade(s.col,.837)
    b.box(centre,(top+low)*.5,-.018,w,top-low,.078,colour,metal?'metal':'paint',.608)
    b.box(centre,top+.007,-.018,w+.008,.014,.084,shade(colour,1.164),'metal')
    if(sign===hinge){
      const u=sign*(a+.009)
      for(const h0 of [.142,h-.149]){
        const y=h0+k*u,z=pintle+g.rise*(h0-h+.149)
        b.box(x+sign*.021,y,(z+pintle)*.5+.018,.052,.143,.023+pintle-z,black,'metal')
        for(const n of [-1,1]){
          const o=y+.039*n
          b.pipe([u,o-.014,z+g.rise*(o-.014-y)],[u,o+.014,z+g.rise*(o+.014-y)],.014,galv,'metal',.014,6)
        }
      }
    }else{
      const y=Math.min(h-.214,.963)+x*k
      b.box(x+sign*.021,y,-.036,.043,.104,.091,black,'metal')
      b.box(x+sign*.012,y-.019,-.089,.052,.027,.036,black,'metal')
    }
  }
}

export function yardGate(b,q,e,t,left,right,s,tie){
  const g=fitWalkGate(b,q,e,t,left,right,s)
  if(!g)return
  const fit=approach(b,q,e,g)
  if(!fit)return
  const {rise,extra,hinge}=fit
  g.sill+=extra
  g.hinge=hinge
  g.rise=rise
  const pin=hinge*(g.half+.009),pivotY=g.height-.149+g.slope*pin
  b.at(g.at,g.sill,0,0,()=>{
    jambs(b,g,s)
    const start=new Map()
    for(const id of ['paint','paling','metal'])start.set(id,b.batches.get(id)?.p.length||0)
    panels(b,g,s,tie)
    straps(b,g)
    const ranges=[]
    for(const [id,first] of start){
      const end=b.batches.get(id)?.p.length||0
      if(end>first)ranges.push([id,first,end])
    }
    b.decor.push({kind:'gardenGate',x:g.x,z:g.z,y:g.sill+pivotY,
      tx:e.tx,tz:e.tz,pin,pintle,hinge,rise,ranges,offset:b.parts.length})
  })
}
