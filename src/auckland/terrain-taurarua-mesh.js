// Point Resolution / Taurarua. Surveyed landings, six curved ribs and
// four forked piers. The etched concrete and glass use simple ripples,
// not a tracing of Henriata Nicholas's original Pungarungaru artwork.
import {tauraPoint as pt,tauraPaths,tauraLevel as level,tauraPiers as piers,bathStair} from './terrain-taurarua.js'

const white=0xe8e8e5,silver=0xb7c2c3,steel=0xdadeda,concrete=0xcacbc4,dark=0x5d6666
const mix=(a,b,t)=>a+t*(b-a)
function point(p,t,v,h=0){
  const {a,b}=p
  return [mix(a.x+v*a.nx,b.x+v*b.nx,t),mix(a.h,b.h,t)+h,mix(a.z+v*a.nz,b.z+v*b.nz,t)]
}
function strip(b,p,v,y,w,h,col,id='pierFace',l=0,r=1){
  const a=point(p,l,v,y),c=point(p,r,v,y),e=point(p,r,w,h),f=point(p,l,w,h)
  const u=mix(p.a.len,p.b.len,l)/2.8,t=mix(p.a.len,p.b.len,r)/2.8
  const j=(v+y)/2.8,k=(w+h)/2.8
  b.face(id,col,a,c,e,f,[u,j,t,j,t,k,u,k])
}
function rail(b,p,v,y,w,d,col,id='metal',l=0,r=1){
  b.line(...point(p,l,v,y),...point(p,r,v,y),w,d,col,id)
}
function glass(b,p){
  const n=Math.max(1,Math.round(p.d/1.474))
  for(const s of [-1,1]){
    if(s>0&&p.open)continue
    const at=(t,y)=>point(p,t,s*(1.286+.206*y),y)
    if(b.level===3){
      rail(b,p,s*1.426,.957,.091,.092,silver)
      continue
    }
    for(let j=0;j<n;j++){
      const l=(j+.002)/n,r=(j+.998)/n
      b.face('balustrade',0x9fd1cf,at(l,.132),at(r,.132),at(r,1.37),at(l,1.37))
      if(b.level<2){
        b.line(...at(l,.132),...at(l,1.373),.012,.015,dark,'metal')
        b.line(...at(l,.927),...point(p,l,s*1.183,1.043),.028,.035,silver,'metal')
        if(!b.level){
          // Shallow bands of ceramic frit, interleaved with clear glazing.
          for(let k=0;k<4;k++){
            const start=l+(r-l)*k*.25,end=l+(r-l)*(k+1)*.25
            const dot=(q,h)=>{
              const y=h+.057*Math.cos(3.14*(p.a.len+q*p.d))
              return point(p,q,s*(1.287+.206*y),y)
            }
            for(const h of [.325,.382,.642])
              b.face('balustrade',0xe2ebe6,dot(start,h),dot(end,h),dot(end,h+.018),dot(start,h+.018))
          }
        }
      }
    }
    rail(b,p,s*1.565,1.371,.025,.037,silver)
    rail(b,p,s*1.21,1.045,.051,.061,0xdfe2de)
    if(b.level<2)rail(b,p,s*1.319,.162,.043,.035,dark)
  }
  if(p.end){
    const a=p.half
    b.line(...point(p,1,-a,.059),...point(p,1,a,.059),.146,.071,white,'pierFace')
    b.face('pierFace',concrete,point(p,1,-a,-.028),point(p,1,-.25,-.676),point(p,1,.25,-.676),point(p,1,a,-.028))
    if(b.level<3)b.face('balustrade',0x9fd1cf,point(p,1,-1.313,.12),point(p,1,1.313,.12),
      point(p,1,1.565,1.371),point(p,1,-1.565,1.371))
    b.line(...point(p,1,-1.565,1.372),...point(p,1,1.565,1.372),.025,.037,silver,'metal')
    b.line(...point(p,1,-1.212,1.045),...point(p,1,1.212,1.045),.052,.062,silver,'metal')
  }
}

function hull(b,p){
  strip(b,p,-p.half,0,p.half,0,0xbebdb2,'path')
  // Round the folded underside in several facets. Keep the soffit over
  // the live wires clear, also in the low-detail silhouette.
  const shape=b.level>=2?[[1.342,0],[1.388,-.182],[.81,-.56],[0,-.679]]:
    [[1.342,0],[1.37,-.118],[1.366,-.24],[1.32,-.318],[1.121,-.463],[.81,-.589],[.374,-.659],[0,-.679]]
  for(const side of [-1,1]){
    for(let i=1;i<shape.length;i++){
      const [v,y]=shape[side>0?i-1:i],[w,h]=shape[side>0?i:i-1]
      strip(b,p,v*side,y,w*side,h,i===1?white:concrete)
    }
    if(side>0&&p.open)continue
    rail(b,p,side*1.304,.063,.138,.108,0xdedfd9,'pierFace')
    if(b.level<2){
      rail(b,p,side*1.197,.008,.018,.041,0x92938d,'kerb')
      rail(b,p,side*1.376,-.134,.039,.018,0xb8bdb8,'metal')
    }
  }
  if(!b.level){
    b.line(...point(p,0,-1.184,.003),...point(p,0,1.184,.003),.007,.016,0x686962,'kerb')
    // Relief grooves along the underside, with the outer grooves
    // recessed into the chamfer. The centre carries discrete bearings.
    for(const side of [-1,1])for(const [v,h] of [[.195,-.675],[.313,-.669],[.529,-.641],[.713,-.611],[.923,-.55]]){
      rail(b,p,side*v,h,.019,.023,0x8e9189,'pierFace',.007,.993)
    }
  }
  glass(b,p)
}

// Ribbons are eased in both plan and elevation. The centre is lower
// than a tangent parabola over the rail on either side of the crown.
const arches=[
  [2.213,10.57,19.593,1.684],
  [21.348,30.284,39.658,1.691],
  [44.632,53.59,62.87,1.637]
]
function crest(l,m,r,h,u){
  const t=(u-m)/(u<m?m-l:r-m)
  const a=Math.abs(t)
  const y=h-.59*h*Math.sqrt(t*t+.045)-.394*h*t*t+.193
  return [1.703+.464*t*t+.028*a,y]
}
function rise(b,l,m,r,h,side){
  const n=b.level===3?12:b.level===2?20:b.level?32:54
  let prev
  for(let i=0;i<=n;i++){
    const u=mix(l,r,i/n)
    const [v,y]=crest(l,m,r,h,u)
    const tilt=(crest(l,m,r,h,u+.02)[1]-crest(l,m,r,h,u-.02)[1])/.04
    const k=.138/Math.hypot(1,tilt)
    const row=[[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,w])=>
      pt(u-a*tilt*k,side*v+w*.089,level(u)+y-.111+a*k))
    if(prev)for(let j=0;j<4;j++){
      const next=(j+1)%4
      b.face('metal',j===0?white:steel,prev[j],row[j],row[next],prev[next])
    }
    prev=row
  }
}
function support(b,u,i){
  const y=level(u),[x,,z]=pt(u,0,y)
  const foot=b.level===3?[-.3,-.4,2.8,1.38][i]:b.ground(x,z)-.3
  const top=y-2.111
  const shape=[[.303,0],[0,.295],[-.303,0],[0,-.295]]
  const column=(j,h)=>pt(u+shape[j][0],shape[j][1],h)
  if(foot<top){
    for(let j=0;j<4;j++){
      const m=(j+1)%4
      b.face('metal',steel,column(j,foot),column(m,foot),column(m,top),column(j,top))
    }
    if(b.level<3){
      // The stem is diamond shaped in plan. Align the collision faces
      // to the steel so the footway beside the outer pier stays open.
      const edge=pt(u+.303,.295,0)
      b.hit(x,z,.429,.429,Math.atan2(z-edge[2],edge[0]-x))
    }
  }
  for(const sign of [1,-1]){
    const start=pt(u,0,top-.114)
    const near=pt(u,sign*.562,y-1.123)
    const last=pt(u,sign*2.192,y-.418)
    b.line(...start,...near,.408,.403,steel,'metal')
    b.line(...near,...last,.356,.391,white,'metal')
    if(b.level<2){
      const pin=(d,v,h)=>pt(u+d,sign*v,y+h)
      b.line(...pin(0,.514,-1.19),...pin(0,.514,-.579),.28,.34,0x798182,'metal')
      b.pipe(pin(-.206,.514,-.818),pin(.206,.514,-.818),.069,0x434d51,'metal',.069,8)
      b.line(...pin(0,.514,-.69),...pin(0,.514,-.578),.44,.394,silver,'metal')
    }
    for(const end of [arches[i-1]?.[2],arches[i]?.[0]]){
      if(end==null)continue
      const other=pt(end,sign*2.192,level(end)+.077)
      if(Math.abs(end-u)>1.31){
        // The inner stair throat occupies the gap between the second
        // and third arch. Divert this arm below its first landing.
        const low=pt(u,sign*1.594,y-.992),corner=pt(end,sign*1.76,level(end)-.737)
        b.line(...near,...low,.344,.396,white,'metal')
        b.line(...low,...corner,.274,.278,white,'metal')
        b.line(...corner,...other,.289,.246,white,'metal')
      }else b.line(...last,...other,.281,.268,white,'metal')
    }
  }
}
function superstructure(b,p){
  for(let i=0;i<piers.length;i++){
    const u=piers[i]
    if(u>=p.u&&u<p.w)support(b,u,i)
    const arc=arches[i]
    if(arc&&arc[1]>=p.u&&arc[1]<p.w)for(const sign of [-1,1])rise(b,...arc,sign)
  }
}

// The stairs to the two footpaths have intermediate landings, raked
// stringers and a continuous wheel channel beside the flight.
function treads(b,p,l,r){
  const n=p.count
  const at=(i,v,j=i)=>point(p,i/n,v,(p.b.h-p.a.h)*(j-i)/n)
  const ascending=p.b.h>p.a.h
  for(let i=0;i<n;i++){
    const j=i+1,top=ascending?j:i
    const a=at(i,l,top),c=at(j,l,top),e=at(j,r,top),f=at(i,r,top)
    b.face('path',0xd6d6cf,a,c,e,f)
    if(ascending)b.face('kerb',0x929994,at(i,l),a,f,at(i,r))
    else b.face('kerb',0x929994,c,at(j,l),at(j,r),e)
    if(!b.level){
      const start=ascending?i:j,end=ascending?i+.145:j-.145
      const nose=(t,v)=>{
        const q=at(t,v,top)
        q[1]+=.004
        return q
      }
      const x=Math.min(start,end),z=Math.max(start,end)
      b.face('paint',0x6b706d,nose(x,l+.06),nose(z,l+.06),nose(z,r-.06),nose(x,r-.06))
    }
  }
  if(p.kind!=='red'){
    // Keep a tyre along this channel without meeting a riser.
    strip(b,p,r,.01,p.half,.01,silver,'metal')
    rail(b,p,r,.037,.087,.03,white)
  }
}
function handrail(b,p,v){
  const sign=Math.sign(v)
  const gallery=p.kind==='gallery'||p.kind==='red'
  const rise=p.b.h-p.a.h
  const c=p.kind==='board'?0x96a4aa:white
  const depth=gallery?.047:.038
  const h=p.kind==='board'?1.204:1.098
  rail(b,p,v,h,.063,.064,c)
  if(b.level>1)return
  rail(b,p,v,.176,.053,depth,c)
  const a=point(p,0,v),z=point(p,1,v)
  const d=Math.hypot(z[0]-a[0],z[2]-a[2])
  const n=Math.max(1,Math.round(d/(b.level?.313:.121)))
  for(let i=0;i<=n;i++){
    if(i===n&&!p.end)continue
    const t=i/n
    const post=!i||i===n||!(i%11)
    const w=post?.039:b.level?.027:.015
    const mid=point(p,t,v)
    b.line(mid[0],mid[1]+(post?.026:.167),mid[2],mid[0],mid[1]+h,mid[2],w,w,c,'metal')
  }
  if(gallery||p.kind==='board'||d<.106)return
  const side=v-sign*.118
  rail(b,p,side,.964,.047,.048,0xe5e6df)
  const m=Math.max(1,Math.ceil(d/1.63))
  for(let i=0;i<m;i++){
    const t=i/m
    b.line(...point(p,t,v,.863),...point(p,t,side,.941),.025,.034,silver,'metal')
  }
  const slope=rise/d
  const low=.932-.02*Math.abs(slope)
  if(!b.level)rail(b,p,side,low,.009,.016,0x888474,'stationLight',.016,.984)
  const [x,y,q]=point(p,.5,side,low)
  ;(b.canopyLights??=[]).push([x,q,y,d,Math.atan2(sign*(a[2]-z[2]),sign*(z[0]-a[0])),-sign*slope,10])
}
function lowerPiers(b,p){
  if(!p.i||p.count||p.kind==='gallery'||p.kind==='ramp'||p.kind==='apron')return
  const board=p.kind==='board'
  if(!board&&(p.end&&p.kind!=='bath'||p.kind==='head'&&p.i===2))return
  for(const s of [-1,1]){
    const [x,y,z]=point(p,board?0:.5,s*p.half*.662,-.144)
    const foot=b.level===3?(board?1:2.72):b.ground(x,z)-.227
    if(foot>=y-.16)continue
    const w=board?.221:.134
    b.line(x,foot,z,x,y,z,w,w,board?0x919da1:steel,'metal')
    if(b.level<2)b.hit(x,z,w,w)
  }
}
function access(b,p){
  const w=p.half,r=p.slot?-.393:w
  const depth=p.wing?.155:p.kind==='board'?.211:.252
  // Close the two final bays at the bank. The surveyed lower path
  // continues at grade, while the coarse field cuts below this ramp.
  const skirt=p.kind==='ramp'&&p.i>=20?.816:depth
  const cap=p.kind==='red'?0xb05241:p.kind==='board'?silver:white
  if(p.count&&b.level<2)treads(b,p,-w,p.kind==='red'?r:r-.192)
  else {
    // A turn on a slope is a twisted surface. Keep the two triangles
    // on each slice close to the walker's interpolated plane.
    const turn=Math.hypot(p.b.nx-p.a.nx,p.b.nz-p.a.nz)
    const n=Math.max(1,Math.ceil(turn*Math.abs(p.b.h-p.a.h)*w/(.034*p.d)))
    for(let i=0;i<n;i++)strip(b,p,-w,0,r,0,p.kind==='board'?0xb0a895:concrete,'path',i/n,(i+1)/n)
  }
  strip(b,p,r,-depth,-w,-depth,0xa2a4a0)
  strip(b,p,-w,-skirt,-w,.014,cap)
  strip(b,p,r,.014,r,-skirt,cap)
  if(skirt>depth&&p.end)b.face('pierFace',cap,point(p,1,-w),point(p,1,w),
    point(p,1,w,-skirt),point(p,1,-w,-skirt))
  if(p.count&&b.level<2){
    for(const s of [-1,1]){
      rail(b,p,s*(w-.014),-.022,.422,.059,cap,'pierFace')
      rail(b,p,s*(w-.108),-depth-.037,.136,.135,0xc2c6c3,'metal')
    }
  }
  handrail(b,p,-w+.032)
  if(!p.wing)handrail(b,p,r-.032)
  if(p.slot)access(b,bathStair)
  if(b.level<2){
    if(p.kind==='board'){
      // Wet timber looks brighter along its sawn edges.
      const n=Math.max(1,Math.round(p.d/.146))
      for(let i=0;i<n;i++)strip(b,p,-w+.077,.004,w-.077,.004,0x726e61,'kerb',i/n,(i+.046)/n)
    }
    if(!p.count&&p.kind!=='gallery'&&p.kind!=='ramp'){
      for(const s of [-1,1])rail(b,p,s*(w-.014),.034,.083,.057,cap)
    }
  }
  lowerPiers(b,p)
}
export function tauraruaMesh(b,p){
  if(p.kind==='deck'){hull(b,p);superstructure(b,p)}
  else access(b,p)
}

// Register the same owner as the precise 60 m worker so either version
// can take over across a page seam. Keep the arch silhouette on approach.
export function pointResolutionOutlook(b,i,j){
  if(i!==3||j!==-1)return
  for(const {pieces} of tauraPaths.values())for(const p of pieces){
    b.cell((p.a.x+p.b.x)*.5,(p.a.z+p.b.z)*.5)
    tauraruaMesh(b,p)
  }
}
