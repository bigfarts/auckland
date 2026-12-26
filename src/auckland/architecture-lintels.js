// The eave is sampled at the wall and its projecting lip. Both points
// use survey elevations. The front door and the landing are measured
// from the house datum, which can sit well below the top of a gable.
import {clamp} from './world.js'
import {catchment} from './architecture-spouting.js'

export function rimPoint(e,h,depth,t,pitched){
  const {x,z,u,v,nx,nz}=e
  const l=e.left||[nx,nz],r=e.right||[nx,nz]
  const ax=x+(u-x)*t,az=z+(v-z)*t
  const dx=depth*(l[0]+t*(r[0]-l[0]))
  const dz=depth*(l[1]+t*(r[1]-l[1]))
  const y=h(ax,az)
  const slope=pitched?clamp(2*(y-h(ax-dx*.5,az-dz*.5)),-.146,.08):0
  // A mitred corner can move sideways across the ridge. Extending the
  // inner half-step through that crease would turn the edge upwards.
  // A mono-pitch has no opposing plane, so its high edge can continue.
  const rise=slope>0&&(h.style===1||h.style===2)&&Number.isFinite(h.peak)
    ?Math.min(slope,Math.max(0,h.peak-y)):slope
  return {x:ax,z:az,y,u:ax+dx,v:az+dz,outer:y+rise}
}

// A mitred fascia is generally longer than its wall. Project a span
// onto both depth planes, then inspect just the affected corner, jamb
// and pitch-break samples. A return can turn back across the lintel.
function span(c,l,r,trough=false){
  const {e}=c
  const a=clamp(Math.min(.5+l/e.w,(l-c.start)/c.width),0,1)
  const d=clamp(Math.max(.5+r/e.w,(r-c.start)/c.width),0,1)
  let lowest=Infinity,drip=Infinity
  for(let i=1;i<c.cuts.length;i++){
    const s=c.cuts[i-1],t=c.cuts[i]
    if(t<=a||s>=d||t<=s)continue
    const p=c.points[i-1],q=c.points[i]
    const gutter=trough&&c.skin.style&&(c.water?catchment(p,q,c.header,c.water,e):Math.abs(p.y-q.y)<.126)
    for(const f of [(Math.max(s,a)-s)/(t-s),(Math.min(t,d)-s)/(t-s)]){
      const out=p.outer+(q.outer-p.outer)*f
      lowest=Math.min(lowest,p.y+(q.y-p.y)*f,out)
      if(gutter)drip=Math.min(drip,out)
    }
  }
  return {a,d,lowest,drip}
}

function sampleRim(c){
  const {e,skin,over}=c
  if(!c.points){
    c.points=c.cuts.map(t=>rimPoint(e,skin,over,t,skin.style))
    const along=p=>(p.u-e.cx)*e.nz-(p.v-e.cz)*e.nx
    c.start=along(c.points[0])
    c.width=along(c.points.at(-1))-c.start
  }
}

// A low corner on an otherwise rising wall can trim a surveyed head
// across the whole elevation. Fit only accepted upper lights, keeping
// the entire weather cap behind both the rake and the lip of the eave.
export function fitUpperLights(c,windows,slots){
  if(c.offset||!c.skin.style||c.skin.sideAt||c.header||!slots)return
  for(const win of windows){
    if(!win.panes||win.boxHood||win.screen||win.overRoof||win.cap)continue
    const left=win.x+(c.e.w-win.w)*.5,base=win.y-win.h*.5,top=base+win.h
    if(Math.abs(top+.181-c.high)>.0001)continue
    const row=slots.find(([l,r,a])=>Math.abs(l*.01-left)<.001&&
      Math.abs((r-l)*.01-win.w)<.001&&Math.abs(a*.01-base)<.001)
    if(!row||row[3]*.01-top<.018)continue
    sampleRim(c)
    if(c.width<=.251)continue
    const {lowest}=span(c,win.l-.121,win.r+.121)
    // 198 mm soffit, 85 mm casing and cap, 22 mm separation.
    // Keep the cut below the plate and a positive folded head return.
    const end=Math.min(row[3]*.01,c.high-.057,lowest-c.low-.305)
    if(!(end>top+.017))continue
    win.seedY=win.y
    win.y=(base+end)*.5
    win.h=end-base
    win.c=end+.043
    if(win.fold)win.fold.c=Math.min(win.c+.065,c.high-.005)
  }
}

// Keep door centres, thresholds and the roof fixed. Leave a stop under
// the actual trough, and account for the depth of the canopy either side.
// No porch allowance is needed where an upper balcony already covers it.
export function fitLeaf(c,x,w,y,height,minimum,s=null,suburban=false){
  let occupied
  if(c&&(y+height>=c.high-.716||s&&(s.lean||s.room<3.077))){
    const {low}=c
    sampleRim(c)
    if(c.width>.251){
      const edge=x+c.offset
      occupied=span(c,edge-w*.5,edge+w*.5,true)
      // A shallower trough saves another 42 mm under a low drip edge.
      const channel=occupied.drip-low-y
      const shallow=c.water&&channel<Math.max(minimum,s?1.94:1.85)+.159
      if(shallow)c.water.shallow=true
      const limit=Math.min(occupied.lowest-low-y-.089,channel-(shallow?.117:.159))
      height=Math.min(height,Math.max(minimum,limit))
      if(s&&!s.covered&&!s.flush&&s.room<3.345&&!s.gallery){
        // A broad verandah may wrap a gable. The section over the
        // entrance determines clearance for the door and its casing.
        const opening=span(c,edge-.711,edge+.711)
        s.shelter=Math.min(s.room,opening.lowest-low-y)
        if(s.shelter<2.296)s.canopy=false
        if(s.shelter<2.744)s.lean=false
        if(!s.canopy&&suburban&&!s.turn&&s.shelter>=2.23){
          // Include the folding at each end of the shallow steel cover.
          const fold=span(c,c.offset+s.l-.204,c.offset+s.r+.204)
          s.capLimit=fold.lowest-low
        }
      }
    }
  }
  if(s&&!s.flush&&!s.covered){
    const room=s.shelter??s.room
    if(s.canopy||room>=(suburban&&!s.turn?2.23:2.296))
      height=Math.min(height,Math.max(minimum,room-.297))
  }
  if(occupied){
    const {a,d,lowest}=occupied
    const top=c.low+y+height+.034
    // Allow for exposed rafter tails on the pitched support.
    if(lowest-top<(c.skin.style?.311:.147)){
      const pad=.086/c.e.w,taper=.313/c.e.w
      const begin=Math.max(0,a-pad),end=Math.min(1,d+pad)
      c.heads??=[]
      c.heads.push({a:begin,d:end,l:Math.max(0,begin-taper),r:Math.min(1,end+taper),top})
    }
    c.highest=Math.max(c.highest??-Infinity,y+height)
  }
  return height
}

// Taper only the underside and the return board over a low door. Split
// those two planes by interpolation so the crest, sheet UVs and water
// channel keep exactly the same samples as before.
export function lintelReturn(b,trim,p,q,from,to,heads,H){
  const marks=[from,to]
  const min=Math.min(p.y-p.bottom,p.outer-p.bottom,q.y-q.bottom,q.outer-q.bottom)
  let change=false
  for(const h of heads){
    if(h.l>=to||h.r<=from||h.top<=min)continue
    change=true
    for(const t of [h.l,h.a,h.d,h.r])if(t>from&&t<to)marks.push(t)
  }
  if(!change)return false
  marks.sort((a,b)=>a-b)
  let a
  for(const t of marks){
    if(a&&t-a.t<1e-7)continue
    const f=(t-from)/(to-from),mix=(l,r)=>l+f*(r-l)
    const x=mix(p.x,q.x),z=mix(p.z,q.z),u=mix(p.u,q.u),v=mix(p.v,q.v)
    const y=mix(p.y,q.y),out=mix(p.outer,q.outer)
    const original=mix(p.bottom,q.bottom)
    let depth=original
    for(const h of heads){
      if(t<h.l||t>h.r)continue
      const blend=t<h.a?(t-h.l)/(h.a-h.l):t>h.d?(h.r-t)/(h.r-h.d):1
      const thin=Math.max(.044,Math.min(y,out)-h.top)
      depth=Math.min(depth,original+blend*(thin-original))
    }
    const c={t,wall:[x,y-depth,z],lip:[u,out-depth,v],rail:[u,out+H,v]}
    if(a){
      b.face('paint',trim,a.wall,c.wall,c.lip,a.lip,null,[.226,.226,.672,.672])
      b.face('paint',trim,a.lip,c.lip,c.rail,a.rail,null,[.48,.48,.739,.739])
    }
    a=c
  }
  return true
}
