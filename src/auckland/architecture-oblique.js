// An independently observed street elevation on a surveyed roof. Keep
// apertures continuous over roof intervals. Only recorded faces replace
// the usual window layout. Coordinates run rightwards from the first
// wall vertex, with all sill heights relative to the site datum.
import {shade,withSeed} from '../mesh.js'
import {hash} from './world-math.js'
import {wallService} from './architecture-wing-fittings.js'
import {bandLight,rectangle,reveal} from './architecture-band-joinery.js'
import {elevation,landingBase,tracedLight} from './architecture-band-front.js'
import {foundation} from './architecture-foundation.js'
import {roomCoordinates} from './architecture-rooms.js'
import {garageOpening,roller} from './architecture-joinery.js'

function doorPanel(b,p,q,door){
  const {l,r,a,c}=q,x=(l+r)*.5,y=(a+c)*.5,h=c-a
  const {panel,paint}=door,z=-.145
  const centre=x+(door.offset??0),left=centre-panel*.5,right=centre+panel*.5
  reveal(b,p,l,r,a,c,c,z-.093)
  rectangle(b,l,r,a,c,z-.081,0x252627)
  rectangle(b,left+.009,right-.009,a+.023,c-.028,z,paint,'paint',[.72,.72,.84,.81])
  const start=b.batches.get('housePane')?.u.length||0
  for(const [k,u] of [[l,left],[right,r]]){
    if(u-k<.108)continue
    b.face('housePane',0x566069,[k,a+.055,z-.016],[u,a+.055,z-.016],[u,c-.028,z-.016],
      [k,c-.028,z-.016],[0,0,1,0,1,1,0,1])
  }
  roomCoordinates(b,start,p,{x,y,obscure:true})
  for(const k of [l+.032,left-.021,right+.021,r-.032])b.box(k,y,z,.064,h,.124,p.frame)
  b.box(x,c-.024,z,r-l,.052,.119,p.frame)
  b.box(x,a+.026,z+.016,r-l,.053,.177,shade(p.trim,.72),'metal')
  if(b.level===2)return
  for(const k of [l-.036,r+.036])b.box(k,y,.032,.082,h+.11,.1,p.trim)
  b.box(x,c+.036,.032,r-l,.082,.103,p.trim)
  if(b.level)return
  // Weather strip, drip edge and lightly profiled painted front panel.
  for(let k=1;k<5;k++)b.box(left+panel*k/5,y,z+.001,.005,h-.078,.006,shade(paint,.55))
  for(const k of [l+.074,left-.061,right+.061,r-.074])b.box(k,y,z-.014,.018,h-.056,.023,0x2e3433)
  b.box(x,c+.092,.057,r-l+.192,.026,.188,shade(p.trim,.8),'metal')
  b.box(centre,a+.051,z+.012,panel-.058,.046,.031,0x8d8d86,'metal')
  const k=right-.085
  b.box(k,a+1.05,z+.014,.052,.216,.026,0x6d706d,'metal')
  for(const t of [.813,1.156])b.box(k,a+t,z+.046,.025,.025,.09,0xb4b6b6,'metal')
  b.pipe([k,a+.792,z+.088],[k,a+1.179,z+.088],.017,0xb3b5b4,'metal',.017,9)
}

// The ridge and both pitches are physical, with rake and underside
// faces. A continuous floor and the post obstacles share the stair plan.
function gableHood(b,p,origin,steps,hood){
  const {centre,width,depth,rise,peak,posts:[left,right,d]}=hood
  const x=origin+centre,half=width*.5,eaves=peak-rise
  const tail=depth-.101,bottom=eaves-.139,topRoof=peak-.119
  const tint=shade(p.roof,1.034),rim=shade(p.roof,.786)
  const L=x-half,R=x+half,span=Math.hypot(half,rise)
  for(const k of [-1,1]){
    const u=x+half*k
    const near=[u,eaves,depth],far=[u,eaves,-.018],a=[x,peak,-.018],c=[x,peak,depth]
    // Convert actual distance along the slope into repeating tile UVs.
    const A=k<0?[near,c,a,far]:[c,near,far,a]
    b.face(p.skin,tint,...A,[0,0,span,0,span,depth,0,depth])
    const end=topRoof-rise
    b.line(x,peak-.063,depth,u,eaves-.063,depth,.11,.138,rim,'paint')
    b.line(x,topRoof-.032,depth+.024,u,end-.032,depth+.024,.087,.078,p.trim,'paint')
    b.box(u,eaves-.073,depth*.5,.092,.127,depth+.101,rim)
    if(!b.level){
      b.box(u+k*.049,eaves-.079,depth*.5,.101,.099,depth+.102,rim,'metal')
      b.line(x,peak-.015,depth+.054,u,eaves-.015,depth+.054,.049,.041,shade(tint,1.21),'metal')
    }
  }
  b.line(x,peak+.024,-.014,x,peak+.024,depth+.05,.111,.087,tint,'paint')
  b.face('plaster',p.body,[L,bottom,tail],[R,bottom,tail],[x,topRoof,tail],null,null,[.68,.68,.74])
  b.box(x,bottom-.02,tail*.5,width-.116,.051,tail,p.trim,'paint',.64)
  b.box(x,bottom-.053,d,width-.18,.105,.142,p.trim,'paint',.85)
  for(const k of [origin+left,origin+right]){
    const h=bottom-steps.y
    b.box(k,steps.y+h*.5,d,.127,h,.127,p.trim)
    b.hit(k,d,.134,.134)
    if(!b.level){
      b.box(k,bottom-.136,d,.158,.084,.159,p.trim)
      b.box(k,steps.y+.036,d,.142,.072,.143,0x969794,'metal')
    }
  }
  if(!b.level)b.box(x,bottom-.054,d*.51,.193,.033,.193,0xd1d2cb)
}

function lights(data,o){
  return data.map(([x,u,a,c,n,rail])=>{
    const l=x+o,r=u+o
    return {l,r,a,c,d:c,bar:Array.from({length:n-1},(_,j)=>l+(r-l)*(j+1)/n),rail}
  })
}

// The camera sees an upper wall above a lower garage. Frame the
// window once even if the lower roof pitch changes inside its width.
export function observedReturn(b,p,record,low,a,d,left,right,width,offset){
  const windows=lights(record.lights,-offset)
  const bottom=Math.min(a[1],d[1])-low
  const top=x=>left[1]-low+(right[1]-left[1])*x/width
  b.at(a[0],low,a[2],Math.atan2(a[2]-d[2],d[0]-a[0]),()=>{
    elevation(b,p,0,width,bottom,top,[],windows,p.body)
    for(const q of windows)if(q.l>=0&&q.l<width)withSeed(hash(q.l,q.a,p.id),()=>bandLight(b,p,q))
  })
}

// Close an upper corner over an open entry without filling the walkable
// recess at grade. The wall on the right already continues to the eave.
function upperCorner(b,p,e,o,suspended,low,roof){
  const [start,depth,h]=suspended,l=o+start,r=-o
  const cap=(x,z)=>roof(e.cx+e.nz*x+e.nx*z,e.cz-e.nx*x+e.nz*z)-low
  b.at(0,0,depth,0,()=>elevation(b,p,l,r,h,x=>cap(x,depth),[],[],p.body))
  b.at(l,0,0,-Math.PI/2,()=>elevation(b,p,0,depth,h,z=>cap(l,z),[],[],p.body))
  b.face('paint',p.trim,[l,h,0],[r,h,0],[r,h,depth],[l,h,depth])
  b.box((l+r)*.5,h-.024,depth,r-l+.068,.067,.098,p.trim)
  b.box(l,h-.024,depth*.5,.099,.067,depth,p.trim)
}

function support(b,p,o,steps,post){
  const [station,d,head,w]=post,x=o+station,h=head-steps.y
  b.box(x,steps.y+h*.5,d,w,h,w,p.trim)
  b.hit(x,d,w,w)
  if(!b.level)b.box(x,steps.y+.027,d,w+.013,.054,w+.013,shade(p.trim,.61),'metal')
}

// Vertical infill and trim connect the sashes on adjacent floors.
// The course pitch is zero for a single flat panel. The upper return
// of a recessed entry sits behind the public threshold and lintel.
function connections(b,p,face,o,windows){
  for(const [l,r,a,c,tone,pitch] of face.links||[]){
    const L=l+o,R=r+o
    rectangle(b,L,R,a,c,.019,tone)
    if(!b.level&&pitch)for(let y=a+pitch;y+pitch<=c+.01;y+=pitch){
      b.face('paint',tone,[L,y,.048],[R,y,.048],[R,y+pitch,.019],[L,y+pitch,.019])
      b.box((L+R)*.5,y,.034,R-L,.014,.031,shade(tone,.53))
    }
    if(b.level<2)for(const x of [L,R])b.box(x,(a+c)*.5,.046,.059,c-a+.09,.067,p.frame)
  }
  for(const [index,height] of face.bars||[]){
    const {l,r}=windows[index]
    b.box((l+r)*.5,height,b.level===2?.024:-.062,r-l,.058,.092,p.frame)
  }
  if(face.brow){
    const [a,c,depth]=face.brow,w=-2*o
    const {paint,body}=p.lower
    // Continue the dark lower veneer across the top of the opening,
    // under the weatherboards. The shallow return ends above the door.
    const panel=(l,r)=>elevation(b,paint,l,r,a,()=>c,[],[],body)
    b.at(0,0,depth,0,()=>panel(o,-o))
    b.at(o,0,0,-Math.PI/2,()=>panel(0,depth))
    b.at(-o,0,depth,Math.PI/2,()=>panel(0,depth))
    b.box(0,c,depth*.5,w+.036,.034,depth+.089,p.trim,'metal')
    b.box(0,a,depth*.5,w,.024,depth+.004,shade(body,.76))
  }
  if(face.hood){
    const [l,r,h,depth]=face.hood,x=o+(l+r)*.5,w=r-l
    const z=depth*.58
    // Two adjoining shallow slopes meet at the gutter.
    b.face('paint',p.frame,[o+l,h,.004],[o+r,h,.004],[o+r,h-.065,z],[o+l,h-.065,z])
    b.face('paint',p.frame,[o+l,h-.065,z],[o+r,h-.065,z],[o+r,h-.031,depth],[o+l,h-.031,depth])
    b.box(x,h-.049,depth,w+.031,.046,.032,p.frame)
    for(const t of [o+l+.044,o+r-.044])b.line(t,h-.216,.005,t,h-.07,z,.023,.05,p.frame)
  }
  if(face.recess){
    const [x,w,c,d]=face.recess,a=face.door.head,l=o+x-w*.5,r=l+w
    reveal(b,p,l,r,a,c,c,-d)
    b.at(0,0,-d,0,()=>elevation(b,p,l,r,a,()=>c,[],[],p.body))
    b.box((l+r)*.5,a-.012,.025,w+.063,.069,.13,p.trim)
  }
}

// Eaves can change abruptly over one span of wall. Intersect each
// aperture with all affected pieces, then fit a single continuous frame.
export function observedWall(b,p,e,face,layout,main,steps,band,grade,bottom,high,low,roof,trace){
  const o=-e.w*.5
  const windows=trace?trace.windows.concat(trace.secondary??[]).map((data,i)=>
    tracedLight(b,trace,trace.x*.01,trace.y*.01-low,i,data)):
    lights(face.estimated?face.lights.concat(face.estimated):face.lights,o)
  const paint={...p,...face.finish}
  if(face.estimated)paint.roomSalt=p.id
  const entrance=main&&steps&&face.door
  const wing=layout?.wing
  const bay=main?layout.garage:wing?.front.x===e.x&&wing.front.z===e.z?wing.garage:null
  if(!!face.door!==!!entrance||!!face.garage!==!!bay)return false
  const cuts=windows.slice()
  const garage=bay&&{...bay,...face.garage}
  const base=garage?.y??0
  const hole=garage&&garageOpening(garage,base,high)
  if(garage){
    if(!hole)return false
    hole.d=hole.c
    cuts.push(hole)
  }
  let leaf
  if(entrance){
    const {width,head}=face.door
    if(steps.y+.1>=head||steps.x-width*.5<o+.083||steps.x+width*.5>-o-.083)return false
    leaf={l:steps.x-width*.5,r:steps.x+width*.5,a:steps.y,c:head,d:head}
    cuts.push(leaf)
  }
  if(face.recess){
    const [x,w,c]=face.recess,l=o+x-w*.5,r=l+w
    if(!leaf||leaf.l<l||leaf.r>r)return false
    cuts.push({l,r,a:leaf.c,c,d:c})
  }
  const foot=hole?Math.min(bottom,hole.a):bottom
  foundation(b,paint,band,o,-o,foot,grade,{steps,windows,roller:hole,garage},high)
  const station=d=>(d.x-e.x)*e.nz-(d.z-e.z)*e.nx+o
  for(const d of e.pieces){
    const a=station(d),r=a+d.w
    const bends=d.tier.bends(d).map(t=>a+t*d.w)
    const top=u=>d.tier(d.x+(u-a)*d.nz,d.z-(u-a)*d.nx)-low
    const local=cuts.filter(q=>q.l<r&&q.r>a)
    elevation(b,paint,a,r,foot,top,bends,local,paint.body)
  }
  for(const x of [o+.041,-o-.041]){
    if(e.w<.46)continue
    const h=(x<0?e.pieces[0]:e.pieces.at(-1)).tier(e.cx+e.nz*x,e.cz-e.nx*x)-low-.1
    if(h>foot)b.box(x,(foot+h)*.5,.034,.084,h-foot,.059,paint.trim)
  }
  for(const q of windows)withSeed(hash(q.l,q.a,p.id),()=>bandLight(b,paint,q))
  if(face.service)wallService(b,paint,face.service,o,grade)
  if(face.links||face.recess||face.brow)connections(b,paint,face,o,windows)
  if(entrance){
    landingBase(b,paint,steps,grade)
    doorPanel(b,paint,leaf,face.door)
    if(face.porch)gableHood(b,paint,o,steps,face.porch)
    if(face.suspended)upperCorner(b,p,e,o,face.suspended,low,roof)
    if(face.soffit){
      const [l,r,depth,y]=face.soffit
      b.box(o+(l+r)*.5,y+.028,depth*.5,r-l,.056,depth,p.trim,'paint',.71)
    }
    if(face.post)support(b,p,o,steps,face.post)
  }
  if(garage)roller(b,paint,garage,base,high,grade,hole)
  return true
}
