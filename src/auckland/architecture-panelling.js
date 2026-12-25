import {veneerUV} from './architecture-veneer.js'
import {shade} from '../mesh.js'
import {noise,clamp} from './world.js'

// Split only on visible front walls. A single horizontal weatherboard that
// crosses three windows keeps one grain offset and colour across all four
// pieces. Trims hide the sawn ends of the board and the masonry returns.
function sections(l,r,a,c,cuts,visit){
  const marks=[]
  for(const q of cuts){
    if(q.a>=c||q.c<=a||q.l>=r||q.r<=l)continue
    if(q.a>a)marks.push(q.a)
    if(q.c<c)marks.push(q.c)
  }
  const strip=(low,top)=>{
    if(top-low<.0001)return
    let left=l
    for(const q of cuts){
      if(q.r<=left||q.l>=r||q.c<=low||q.a>=top)continue
      if(q.l>left+.0001)visit(left,q.l,low,top)
      left=Math.max(left,q.r)
    }
    if(r-left>.0001)visit(left,r,low,top)
  }
  if(marks.length){
    marks.sort((a,b)=>a-b)
    for(const y of marks){strip(a,y);a=y}
  }
  strip(a,c)
}

// Exposed height, not stock width. Historic rusticated profiles use a
// shallow recessed cove on a flat face. Older plain laps and modern
// bevel-back boards lean out from the wall. Sizes follow BRANZ Renovate
// Villas, weatherboards, and the NZ horizontal timber weatherboard profiles.
function rusticated(p){
  return p.period==='villa'?p.salt%5!==1:p.bungalow&&p.salt%4===2
}
function boardCover(p){
  if(p.wallCourse&&p.material==='siding')return p.wallCourse
  const variant=(p.salt>>>4)%8
  let cover
  if(rusticated(p))cover=variant<2?.171:variant===5?.219:.185
  else if(p.old||p.cottage)cover=variant===4?.203:variant===1?.181:.1524
  else cover=p.modern&&variant<3?.111:variant===7?.136:variant===0?.184:.16
  return cover
}
export function boardCount(p,height){
  return Math.max(1,Math.round(height/boardCover(p)))
}

// The existing diffuse and normal maps cover 21 boards. Use the same
// courses on adjacent sides of a cut and on the reduced-detail wall.
export function sidingSpan(p,height){return boardCount(p,height)/21}

// The reduced surface shares the 21-board scan with the physical nosings.
// Negative integral repeats leave the wrapped texels in place and keep
// long, positively tiled walls from receiving a second lap by mistake.
export function sidingOrigin(p){
  return (rusticated(p)?-64:-96)+(p.salt&7)
}

// Gables terminate part way through a course, so retain the actual
// cover of the boards instead of stretching the last one to the ridge.
export function gableCourse(p){
  return {first:sidingOrigin(p),span:21*boardCover(p)}
}

export function boardOffset(e){
  const origin=e.x*e.nz-e.z*e.nx
  return origin-12*Math.floor(origin/12)
}

export function battenWidth(p){
  return p.material==='batten'&&p.wallCourse?p.wallCourse/.135:1
}

export function weatherSkin(b,p,l,r,bottom,high,colour,cuts,relief){
  const height=high-bottom
  const courses=boardCount(p,height)
  const pitch=height/courses
  const rust=rusticated(p)
  const face=p.old?.034:.027
  const lip=rust?.012:p.old?.018:.019
  const cove=rust&&b.quality&&pitch>.058?Math.min(.022,pitch*.125):0
  for(let j=0;j<courses;j++){
    const a=bottom+j*pitch,c=bottom+(j+1)*pitch
    const colourRoll=noise(j,17,p.salt)
    const t=shade(colour,.956+colourRoll*.079)
    const shadow=shade(colour,.477+.127*colourRoll)
    const seed=(j*.381966+p.salt*.141)%1
    sections(l,r,a,c,cuts,(x,u,y,v)=>{
      // Use the grain between the scanned grooves. The nosings are
      // geometric and should not be duplicated by a second dark stripe.
      const s=seed+(x-l)/2.4,d=seed+(u-l)/2.4
      const top=Math.min(v,c-cove)
      if(top>y){
        const h=(y-a)/pitch,g=(top-a)/pitch
        const z=face-(cove?0:h*lip),q=face-(cove?0:g*lip)
        const A=(j+.199+h*.721)/21,C=(j+.199+g*.721)/21
        const fade=relief(y),rise=relief(top)
        const ao=rise*(cove?.916:.806)
        b.face('siding',t,[x,y,z],[u,y,z],[u,top,q],[x,top,q],
          [A,s,A,d,C,d,C,s],[fade,fade,ao,ao])
      }
      if(cove&&v>c-cove){
        const base=Math.max(y,c-cove)
        const h=(base-c+cove)/cove,g=(v-c+cove)/cove
        const z=face-h*lip,q=face-g*lip
        const fade=relief(base)*(.891-.521*h),rise=relief(v)*(.891-.521*g)
        b.face('paint',t,[x,base,z],[u,base,z],[u,v,q],[x,v,q],
          null,[fade,fade,rise,rise])
      }
      if(y===a)b.face('paint',shadow,[x,y,face-lip],[u,y,face-lip],[u,y,face],[x,y,face])
    })
  }
}

// Shallow expressed joints on large flat panels. The pitch and datum
// are observed. The small bevel and depth below are an approximation.
function sheetJoints(b,p,l,r,bottom,high,cuts,relief){
  const pitch=p.wallCourse
  const span=(a,c,back=0,front=0,light=1)=>{
    if(c<=a)return
    const depth=y=>back+(front-back)*(y-a)/(c-a)
    sections(l,r,a,c,cuts,(x,u,y,t)=>{
      const s=x/2.1,d=u/2.1,v=y/2.1,g=t/2.1
      const low=relief(y)*light,top=relief(t)*light
      b.face('plaster',p.body,[x,y,depth(y)],[u,y,depth(y)],[u,t,depth(t)],[x,t,depth(t)],
        [s,v,d,v,d,g,s,g],[low,low,top,top])
    })
  }
  let at=bottom
  const first=p.jointHeight+pitch*Math.ceil((bottom+.012-p.jointHeight)/pitch)
  for(let y=first;y<high-.012;y+=pitch){
    if(b.level){
      span(at,y-.006)
      span(y-.006,y+.006,0,0,.805)
      at=y+.006
    }else{
      span(at,y-.008)
      span(y-.008,y-.003,0,-.004,.938)
      span(y-.003,y+.003,-.004,-.004,.706)
      span(y+.003,y+.008,-.004,0,.844)
      at=y+.008
    }
  }
  span(at,high)
}

// Tell the corner trim whether this face has projecting board ends.
export function cutWall(b,e,p,l,r,bottom,high,street,accent,cuts,folded=false){
  // A measured material change runs between the surviving parts of the
  // cladding. Use the complete aperture list in both materials. The narrow
  // transition strip closes the ends of the raised boards at the join.
  if(p.claddingBands){
    let first=l,boarded=false
    for(const {end,paint,upper} of p.claddingBands){
      const last=end===1?r:l+(r-l)*end
      const line=upper?clamp(upper.line,bottom,high):high
      let raised=line>bottom&&cutWall(b,e,paint,first,last,bottom,line,street,false,cuts,folded)
      if(line<high){
        raised=cutWall(b,e,upper.paint,first,last,line,high,street,false,cuts,folded)||raised
        // The flashing at a material change stops at the reveal, including
        // doors or windows that straddle the measured joint.
        if(line>bottom+.021&&line<high-.021)
          sections(first,last,line-.018,line+.018,cuts,(x,u,a,c)=>{
            if(u-x>.004)bead(b,x,u,a,c,0,.039,upper.paint.body,.69,'rail')
          })
      }
      if(raised||boarded){
        if(first>l)sections(first-.014,first+.014,bottom,high,cuts,(x,u,a,c)=>{
          if(u-x>.004)bead(b,x,u,a,c,0,.036,p.trim,.816)
        })
      }
      first=last
      boarded=raised
    }
    return boarded
  }
  const h=high-bottom
  const id=accent?'batten':p.material,col=accent?p.accent:p.body
  cuts.sort((a,b)=>a.l-b.l)
  const relief=y=>{
    const base=clamp((y-bottom)/1.043,0,1)
    const top=clamp((high-y)/.586,0,1)
    return (.78+.218*base)*(.733+.267*top)
  }
  if(id==='plaster'&&p.jointHeight!=null&&p.wallCourse>.26){
    sheetJoints(b,p,l,r,bottom,high,cuts,relief)
    return false
  }
  if(id==='siding'&&street&&r-l>.963&&h>.21){
    weatherSkin(b,p,l,r,bottom,high,col,cuts,relief)
    return true
  }
  // Stretcher courses and vertical sheets are tied to their datum. A
  // window aperture cannot reset the texture phase on the far jamb.
  const tile=id==='archBrick'||id==='archBlock'||id==='batten'||id==='siding'?1:2.1
  // The vertical board texture has a nominal 135 mm repeat in U.
  const width=id==='batten'?battenWidth(p):tile
  const spans=id==='siding'?sidingSpan(p,h)/h:0
  const first=id==='siding'?sidingOrigin(p):0
  const offset=boardOffset(e)
  const row=[bottom,high]
  // Aperture heads and sills already subdivide a folded street wall.
  if(h>1.54&&!folded)row.splice(1,0,bottom+.473,high-.492)
  for(let j=1;j<row.length;j++){
    sections(l,r,row[j-1],row[j],cuts,(x,u,a,c)=>{
      const s=(x-l+offset)/width,d=(u-l+offset)/width
      const A=(a-bottom)/tile,C=(c-bottom)/tile
      const uv=id==='siding'?[first+A*spans,s/2.4,first+A*spans,d/2.4,first+C*spans,d/2.4,first+C*spans,s/2.4]:[s,A,d,A,d,C,s,C]
      const low=relief(a),top=relief(c)
      const brick=id==='archBrick'
      b.face(brick?'homeBrick':id,col,[x,a,0],[u,a,0],[u,c,0],[x,c,0],
        brick?veneerUV(p,x,u,a,c):uv,[low,low,top,top])
    })
  }
  return false
}

// cutWall sorts the reveals from left to right. Carry that same
// order into the projecting trim, allowing room for the architraves.
export function trimBetween(cuts,l,r,a,c,allowance,piece){
  let begin=l
  if(cuts)for(const q of cuts){
    // Stop a course against the outside edge of its own casing.
    // The horizontal head flashing can project beyond that edge.
    const margin=c<q.c?(q.casing??allowance):allowance
    if(q.a>=c||q.c<=a||q.r+margin<=begin||q.l-margin>=r)continue
    const edge=q.l-margin
    if(edge>begin+.034)piece(begin,edge)
    begin=q.r+margin
  }
  if(r>begin+.034)piece(begin,r)
}

// The frieze immediately under the eave is one continuous moulding.
// Follow its bevels through both returns without overlapping solid boxes.
export function frieze(b,l,r,high,body,trim){
  const edge=x=>[
    [x,high-.242,0],[x,high-.242,.079],[x,high-.206,.131],
    [x,high-.135,.131],[x,high-.086,.079],[x,high-.086,0]
  ]
  const a=edge(l),c=edge(r)
  const shadeM=shade(body,.764)
  for(let i=0;i<5;i++){
    b.face('paint',i===2?trim:shadeM,a[i],c[i],c[i+1],a[i+1],
      null,i===2?[.807,.807,.984,.984]:null)
  }
  b.face('paint',shadeM,a[0],a[1],a[4],a[5])
  b.face('paint',trim,a[1],a[2],a[3],a[4])
  b.face('paint',shadeM,c[5],c[4],c[1],c[0])
  b.face('paint',trim,c[4],c[3],c[2],c[1])
}

// A second cladding material follows the structural bay, crossing a
// spandrel or wrapping around a doorway. Reuse the same cut list so
// its shadow line cannot cover a recessed window.
export function facingPanel(b,cuts,l,r,a,c,id,col,depth=.024,across=false,p=null){
  if(r-l<.07||c-a<.07)return
  const uv=(x,y)=>across?[y,x]:[x,y]
  sections(l,r,a,c,cuts,(x,u,y,v)=>{
    b.face(id,col,[x,y,depth],[u,y,depth],[u,v,depth],[x,v,depth],
      id==='homeBrick'?veneerUV(p,x,u,y,v):[...uv(x,y),...uv(u,y),...uv(u,v),...uv(x,v)],null)
  })
}

// A cut through a painted timber or brick wall has four differently lit
// returns. The back and front of the reveal are measured independently.
export function lining(b,l,r,a,c,back,front,col,id='paint',top=col,p=null,openBase=false){
  const shadow=[.351,.824,.743,.263]
  const brick=id==='homeBrick',d=front-back
  b.face(id,col,[l,a,front],[l,a,back],[l,c,back],[l,c,front],
    brick?veneerUV(p,l,l+d,a,c):null,[.824,.351,.263,.743])
  b.face(id,col,[r,a,back],[r,a,front],[r,c,front],[r,c,back],
    brick?veneerUV(p,r-d,r,a,c):null,shadow)
  b.face('paint',top,[l,c,back],[r,c,back],[r,c,front],[l,c,front],null,[.321,.321,.634,.634])
  if(!openBase)b.face(id,col,[l,a,front],[r,a,front],[r,a,back],[l,a,back],
    brick?veneerUV(p,l,r,a,a+d):null,[.824,.824,.579,.579])
}

// A shallow extrusion with only the visible lip, soffit and end caps.
// Faces against a wall or another trim never consume triangles.
// Omit just the concealed ends of a rail captured between jambs or
// a stile captured between rails. Keep exposed caps on free trim.
export function bead(b,l,r,a,c,z,d,col,bottom=.69,run=null){
  if(r<=l||c<=a)return
  const p=[l,a,d],q=[r,a,d],s=[r,c,d],t=[l,c,d]
  b.face('paint',col,p,q,s,t,null,[bottom,bottom,.973,.973])
  if(d<=z+.002)return
  if(run!=='stile'){
    b.face('paint',col,t,s,[r,c,z],[l,c,z],null,[1,1,.824,.824])
    b.face('paint',col,[l,a,z],[r,a,z],q,p,null,[.461,.461,.599,.599])
  }
  if(run!=='rail'){
    b.face('paint',col,[l,a,z],p,t,[l,c,z],null,[.437,.771,.882,.547])
    b.face('paint',col,q,[r,a,z],[r,c,z],s,null,[.771,.437,.547,.882])
  }
}
