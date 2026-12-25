import {accessDetail,subwayJunction,accessBridge} from './station-access-detail.js'
import {castStep,centreGrip,pourFloor,entranceInlay} from './station-footing.js'
import {homai,albertEdges} from './station-railings.js'
import {approachWarning} from './station-warning.js'
import {nearConnections,tread} from './station-routes.js'
import {exitSign} from './station-entrance-details.js'
import {chambers,stationInterior} from './station-chambers.js'
import {undergroundRooms} from './station-city-access.js'
import {groundPoint} from './station-index.js'
import {railGuide} from './night-lamps-station.js'

const steel=0x6e747a,silver=0xb7bdbe,dark=0x292b30,black=0x1b1d22
const passageHeight=3.534,wallOffset=.104
const stripe=0xf2cf2e,tile=0xc2c1b8
export function guard(b,a,c,y,h,z,glass=true,escalator=0,post=true){
  const length=Math.hypot(c-a,h-y)
  const offset=escalator?.914:1.09
  if(glass){
    b.face('screenGlass',0xe5eff1,[a,y+.054,z],[c,h+.054,z],[c,h+offset,z],[a,y+offset,z])
  }
  const beam=(height,w,d,col,id='metal')=>b.line(a,y+height,z,c,h+height,z,w,d,col,id)
  beam(.096,.178,escalator?.186:.1,escalator?steel:dark)
  beam(offset,escalator?.107:.072,escalator?.119:.077,escalator?black:silver)
  if(escalator){
    beam(.208,.061,.162,0x8e959a)
    if(!b.level)beam(.179,.019,.185,0xeed57d,'stationLight')
  }
  if(!glass){
    beam(.536,.052,.052,silver)
    if(!b.level){
      const n=Math.ceil((c-a)/.123)
      for(let i=1;i<n;i++){
        const t=i/n,d=(h-y)*t
        b.box(a+(c-a)*t,y+.608+d,z,.026,.917,.026,silver,'metal')
      }
    }
  }
  if(post&&!escalator){
    const n=Math.max(1,Math.ceil(length/(b.level?2.41:1.675)))
    for(let j=0;j<=n;j++){
      const t=j/n,x=a+t*(c-a),top=y+t*(h-y)
      b.box(x,top+offset*.5,z,.054,offset,.067,steel,'metal',.582)
      if(!b.level&&glass){
        b.box(x,top+.243,z,.15,.039,.086,silver,'metal')
        b.box(x,top+.851,z,.15,.039,.086,silver,'metal')
      }
    }
  }
}
function curvedSegment(b,q,l,r){
  const y=q.y+q.rise*l,h=q.y+q.rise*r
  const a=q.span*l,c=q.span*r,u=l===0?q.miter[0]:0,v=r===1?q.miter[1]:0
  const tilt=(z,t=l)=>(q.crossGrade||0)*z+(q.fall?q.fall(z)*t:0)
  const p=(k,z,d=0)=>k?[c+v*z,h+d+tilt(z,r),z]:[a+u*z,y+d+tilt(z),z]
  const edge=(z,d,t,k)=>b.face(k,0x999f9e,p(0,z,d),p(1,z,d),p(1,z,t),p(0,z,t))
  const face=(d,w,col)=>b.face('pierFace',col,p(0,-w,d),p(0,w,d),p(1,w,d),p(1,-w,d))
  const w=q.half
  if(q.count&&b.level<2){
    // At Manukau the short, broad stair running between two angled
    // plans has a skewed first and last riser at the same pitch.
    const unit=q.span/q.count,dy=q.rise/q.count
    const point=(i,z,y)=>{
      const m=q.miter[0]+(q.miter[1]-q.miter[0])*i/q.count
      return [i*unit+m*z,y,z]
    }
    const first=Math.round(l*q.count),end=Math.round(r*q.count)
    for(let j=first;j<end;j++){
      const y=q.y+dy*j,h=y+dy,t=Math.max(y,h)
      if(!q.indoor&&!q.wood&&!q.escalator){
        castStep(b,q,unit*(j+.5),t,unit,Math.abs(dy))
        continue
      }
      const k=dy<0?j+1:j
      b.face('paint',0xb2ada0,point(j,-w,t),point(j,w,t),point(j+1,w,t),point(j+1,-w,t))
      b.face('paint',0x756f68,point(k,-w,y),point(k,w,y),point(k,w,h),point(k,-w,h))
      b.line(...point(k,-w,t+.007),...point(k,w,t+.007),.015,.043,stripe)
    }
  }else if(q.fall&&b.level<2){
    // Split a twisting concrete return in both directions. Its walk
    // surface is bilinear. One diagonal over the full grade change
    // would leave a visible gap below each shoe at the centre.
    const at=(t,z)=>[a+t*(c-a)+(u+t*(v-u))*z,y+t*(h-y)+tilt(z,l+t*(r-l)),z]
    for(let i=0;i<6;i++)pourFloor(b,q,a+(c-a)*i/6,a+(c-a)*(i+1)/6,(k,z)=>at((i+k)/6,z))
  }else if(!q.indoor&&!q.wood&&b.level<2)pourFloor(b,q,a,c,p)
  else face(0,w,0xc5c1b7)
  face(-.276,w,0x77756e)
  if(q.albert)albertEdges(b,q,a,c)
  for(const z of [-w,w]){
    edge(z,-.276,0,'pierFace')
    if(!q.albert&&(z<0?q.rails&1:q.rails&2)){
      guard(b,a+u*z,c+v*z,y+tilt(z),h+tilt(z),z,q.glass)
      if(!b.level){
        const n=Math.ceil((c+v*z-a-u*z)/.142)
        for(let j=1;j<n;j++){
          const t=j/n,x=(a+u*z)*(1-t)+(c+v*z)*t
          b.box(x,y+tilt(z)+(h-y)*t+.581,z,.023,.968,.023,silver,'metal')
        }
      }
    }
    b.line(...p(0,z,-.184),...p(1,z,-.184),.249,.114,steel,'metal')
    if(q.covered){
      b.box(a+u*z,y+1.246,z,.084,2.608,.085,steel,'metal')
      b.line(...p(0,z,2.48),...p(1,z,2.48),.194,.108,steel,'metal')
      if(z>0)b.line(...p(0,w-.22,2.443),...p(1,w-.22,2.443),.046,.082,0xffefd0,'stationLight')
    }
  }
  if(q.covered){
    face(2.571,w+.181,0xa3a49f)
    face(2.516,w+.181,0xcccabe)
  }
  if(q.pier){
    const ground=b.ground(q.x,q.z)
    if(y>ground+.39)b.box(0,(ground+y)*.5-.145,0,.332,y-ground,.49,0xbebbb3,'pierFace')
  }
}

// One stone grid in the station frame across the landing and all
// lateral exits. Offset by 40 complete rows to stay clear of the
// boarding strip in stationDeck. Exit segments turn through ±90°.
function landingTiles(b,l,r,a,v,y,q){
  const dir=q?Math.sign(q.to[1]-q.from[1]):0
  const uv=(x,z)=>dir?[q.from[0]-z*dir,24.52+q.from[1]+x*dir]:[x,24.52+z]
  const h=q?y+(r-l)*q.rise/q.span:y
  b.face('stationDeck',tile,[l,y,a],[l,y,v],[r,h,v],[r,h,a],
    [...uv(l,a),...uv(l,v),...uv(r,v),...uv(r,a)])
}

function accessSegment(b,q,l,r){
  if(q.inlay)return entranceInlay(b,q,q.span*l,q.span*r)
  if(q.miter)return curvedSegment(b,q,l,r)
  const a=q.span*l,c=q.span*r,y=q.y+q.rise*l,h=q.y+q.rise*r
  const w=q.width,half=w*.5
  const escalator=q.escalator||0
  const slope=q.rise/q.span,solid=q.count?.264:.274
  const top=q.count?.148:0
  // Plate below the steps. On an escalator the two inset steel sides
  // sit above the plate and carry the continuous rubber handrail.
  b.line(a,y-solid*.5-top,0,c,h-solid*.5-top,0,solid,w+.045,
    q.indoor?0xa49e96:0x777d7c,'pierFace')
  if(q.count&&b.level<2){
    const start=Math.round(q.count*l),end=Math.round(q.count*r)
    const unit=q.span/q.count,dy=Math.abs(q.rise/q.count)
    for(let j=start;j<end;j++){
      const x=unit*(j+.5),level=tread(q,x)
      if(!q.indoor&&!q.wood&&!escalator){
        castStep(b,q,x,level,unit,dy)
        continue
      }
      const front=x-Math.sign(q.rise)*unit*.5
      b.box(x,level-dy*.5-.011,0,unit,dy+.022,w,escalator?0x6a7171:0xaba99f,
        escalator?'metal':'pierFace',.481)
      b.box(front+Math.sign(q.rise)*.035,level+.005,0,.061,.011,w-.039,stripe)
      if(!b.level&&escalator){
        b.box(x+.031,level+.007,0,.011,.013,w-.12,steel,'metal')
      }
    }
    if(escalator&&!b.level&&l===0)for(const d of [-1,1]){
      b.box(a,y+.437,d*(half-.058),.386,.761,.109,steel,'metal',.513)
      b.box(a-.199,y+.54,d*(half-.058),.023,.138,.107,0x259e64,'stationLight')
    }
  }else if(q.balconyExit){
    const start=Math.max(a,q.overlap)
    landingTiles(b,start,c,-half,half,y+.005+(start-a)*slope,q)
  }else{
    const uv=[a/2.4,0,a/2.4,w/2.4,c/2.4,w/2.4,c/2.4,0]
    const blue=q.s.name==='Glen Innes'&&q.subway
    const basalt=q.paved||q.landing&&q.s.name==='Panmure'&&q.y>26.63&&q.y<26.7
    if(basalt){
      const [x,z]=q.from
      uv.splice(0,8,a+x,z-half,a+x,z+half,c+x,z+half,c+x,z-half)
    }
    const material=q.paved?'stationBrick':basalt?'stationBasalt':q.wood?'stationTimber':q.indoor?'paint':'pierFace'
    const shade=q.paved?0xce8d66:basalt?0x777379:q.wood?0x967e62:blue?0x29789b:q.indoor?0x8e8680:tile
    const cast=!q.wood&&!q.indoor&&!basalt&&b.level<2
    if(cast)pourFloor(b,q,a,c,(k,z)=>k?[c,h+.005,z]:[a,y+.005,z])
    else b.face(material,shade,[a,y+.005,-half],[a,y+.005,half],
      [c,h+.005,half],[c,h+.005,-half],uv)
    if(!cast&&!b.level&&!q.count&&!basalt){
      for(let j=Math.ceil(a/1.234);j*1.234<c;j++){
        const d=j*1.234
        b.box(d,q.y+d*slope+.008,0,.009,.011,w,0x7c7e7d)
      }
    }
  }
  // A recessed ramp starts in a subway junction. Keep the handrail
  // out of the crossing passage where the shell is already trimmed.
  const start=q.recess&&q.join&1?Math.max(a,q.trim??q.half):a
  const base=y+(start-a)*slope
  if(q.albert)albertEdges(b,q,a,c)
  else if(q.homai)homai(b,q,a,c)
  else if(q.accessBridge)accessBridge(b,q,a,c,y,h)
  else{
    if(c>start&&q.rails&1)guard(b,start,c,base,h,-half,q.glass,escalator)
    if(c>start&&q.rails&2)guard(b,start,c,base,h,half,q.glass,escalator)
  }
  if(q.centreRail)centreGrip(b,q,a,c,y,h)
  if(escalator===2){
    // Centre divider returns below the landing at each end. Match
    // connectionAt so a walker can cross the width of the approach.
    const l=Math.max(a,.169),r=Math.min(c,q.span-.169)
    if(r>l)guard(b,l,r,q.y+l*slope,q.y+r*slope,0,true,escalator)
  }
  if(!q.albert&&(q.wood||q.panel))accessDetail(b,q,a,c,y,h)
  if(q.covered)coveredSpan(b,q,a,c,y,h)
  if(q.shell)passageFinish(b,q,a,c,y,h)
}
function passageFinish(b,q,a,c,y,h){
  if(q.join){
    const l=q.join&1?Math.max(a,q.trim??q.half-.062):a
    const r=q.join&2?Math.min(c,q.span-q.half+.062):c
    if(r<=l)return
    a=l;c=r;y=q.y+a*q.rise/q.span;h=q.y+c*q.rise/q.span
  }
  const top=q.subway?2.731:q.terminal?4.261:passageHeight
  const cut=(q.surface?q.cut:1)*q.span
  const cover=Math.min(c,cut)
  const H=y+(cover-a)*q.rise/q.span
  const k=q.half+wallOffset
  if(cover>a){
    b.line(a,y+top,0,cover,H+top,0,.179,k*2+.38,0xa9a599)
    for(const side of [-1,1]){
      const v=(k-.438)*side
      b.line(a,y+top-.143,v,cover,H+top-.143,v,.156,.344,dark,'metal')
      b.line(a,y+top-.228,v,cover,H+top-.228,v,.023,.094,0xffecd6,'stationLight')
    }
  }
  for(const side of [-1,1]){
    const v=side*k
    if(q.balconyExit||q.threshold){
      // The lining lies beyond the slab edge. Seat its base on a
      // raised skirting, continuing round the small change of width.
      b.line(a,y,v-side*.046,c,h,v-side*.046,q.count?.46:.223,.167,steel,'metal')
      if(q.flight&&c===q.span){
        const delta=q.flight.half-q.half
        b.box(c,h+top*.5-.1,v+side*delta*.5,.193,top+.25,Math.abs(delta)+.104,steel,'metal')
      }
    }
    const end=q.turn?.side===side?Math.min(q.turn.after,cover):cover
    const level=y+(end-a)*q.rise/q.span
    if(end>a){
      b.face('pierFace',0xd2cbbf,[a,y-.221,v],[end,level-.221,v],[end,level+top,v],[a,y+top,v])
      b.line(a,y+1.838,v,end,level+1.838,v,.411,.099,0x254254)
      if(!b.level){
        const n=Math.max(1,Math.round((end-a)/1.175))
        for(let j=0;j<n;j++){
          const x=a+(end-a)*j/n,height=y+(level-y)*j/n
          b.box(x,height+top*.5,v,.032,top,.046,steel,'metal')
        }
      }
    }
    if(q.surface&&c>cut){
      const low=Math.max(a,cut),f=y+(low-a)*q.rise/q.span
      const cap=q.y+q.rise+.46
      b.face('pierFace',0xc9c4b8,[low,f-.288,v],[c,h-.288,v],[c,cap,v],[low,cap,v])
      b.box((low+c)*.5,cap,v,c-low,.126,.662,0xa4a29a,'pierFace')
      if(cover>a)b.box(cover,cap-1.052,v,.376,2.109,.378,steel,'metal')
    }
  }
}
function coveredSpan(b,q,a,c,y,h){
  const mid=(a+c)*.5,top=3.532
  const half=q.half+.233
  b.line(a,y+top,0,c,h+top,0,.219,half*2+.28,0x989d9e,'metal')
  b.line(a,y+top-.134,0,c,h+top-.134,0,.061,half*2,0xe1e0d8)
  for(const d of [-1,1]){
    const v=d*half
    b.face('screenGlass',0x91b4be,[a,y+.08,v],[c,h+.08,v],[c,h+top-.177,v],[a,y+top-.177,v])
    b.line(a,y+.119,v,c,h+.119,v,.362,.163,steel,'metal')
    b.line(a,y+2.527,v,c,h+2.527,v,.074,.12,steel,'metal')
    for(let x of [a,mid]){
      const height=y+(x-a)*(h-y)/(c-a)
      b.box(x,height+1.643,v,.211,3.376,.216,dark,'metal',.524)
      if(d>0)b.box(x,height+top-.234,0,.196,.223,half*2,dark,'metal')
    }
  }
  b.line(a+.702,y+top-.193,0,c-.702,h+top-.193,0,.08,.138,0xffeed0,'stationLight')
}

// A balcony overlooks the tracks only within the chamber. Outside it
// the same slab becomes the landing between the street entries.
function landingWall(b,l,r,v,dir,h,q){
  const panel=(a,c)=>{
    if(c<=a)return
    const x=(a+c)*.5,w=c-a
    b.box(x,h*.5-.032,v+dir*.072,w,h+.095,.162,0xd2cbbf,'pierFace',.671)
    b.box(x,1.838,v,w,.411,.099,0x254254)
    b.box(x,.113,v,w,.235,.074,steel,'metal')
    b.box(x,h-.191,v-dir*.077,w,.21,.232,dark,'metal')
    b.box(x,h-.303,v-dir*.122,w,.018,.091,0xffecd6,'stationLight')
    if(!b.level){
      const n=Math.round(w/1.175)
      for(let j=1;j<n;j++)b.box(a+w*j/n,h*.5,v,.032,h,.046,steel,'metal')
    }
  }
  if(!q)return panel(l,r)
  const x=q.from[0],k=q.half+wallOffset
  panel(l,x-k)
  panel(x+k,r)
  // Landing and passage ceilings have different heights. Return the
  // wall above the opening and into the reveals on both sides.
  const low=Math.min(h,passageHeight)-.236,high=Math.max(h,passageHeight)+.09
  b.box(x,(low+high)*.5,v,2*k+.122,high-low,.215,dark,'metal')
  for(const u of [x-k,x+k])b.box(u,low*.5,v,.118,low+.058,.235,steel,'metal')
}

function balcony(b,o){
  const {s,l,r,a,b:v,h,balcony:stair,exits}=o
  const c=chambers.find(c=>c.s===s)
  const dir=l<c.l?-1:1
  const [inner,outer]=dir<0?[r,l]:[l,r]
  landingTiles(b,l,r,a,v,.005)
  for(const side of [a,v])guard(b,Math.max(l,c.l),Math.min(r,c.r),0,0,side)
  b.at(inner,0,0,-Math.PI/2,()=>{
    guard(b,a,stair.to[1]-stair.half-.04,0,0,0)
    guard(b,stair.to[1]+stair.half+.04,v,0,0,0)
  })
  const [start,end]=dir<0?[l,c.l]:[c.r,r]
  landingWall(b,start,end,a,-1,h,exits.a)
  landingWall(b,start,end,v,1,h,exits.b)
  b.at(outer,0,0,-dir*Math.PI/2,()=>{
    landingWall(b,dir<0?-v-.148:a-.148,dir<0?-a+.148:v+.148,0,-1,h)
    for(const axis of ['a','b']){
      const q=exits[axis]
      if(!q)continue
      const turn=axis==='a'?-dir:dir
      const x=dir*(a+v)*.5+(exits.b?turn*1.47:0)
      exitSign(b,q.balconyExit,x,1.838,.099,0,turn,2.742)
    }
  })
}

function roomMesh(b,o){
  const {s,l,r,a,b:v,y,h}=o
  const x=(l+r)*.5,z=(a+v)*.5,w=r-l,d=v-a
  if(o.skip||!b.covers(...groundPoint(s,x,z)))return
  const hall=stationInterior(b)
  hall.at(s.x,y,s.z,s.yaw,()=>{
    hall.box(x,-.157,z,w,.314,d,o.open?0xcac6bc:tile,'paint')
    if(o.balcony)balcony(hall,o)
    if(o.open&&!o.balcony)return
    hall.box(x,h,z,w+.153,.192,d+.196,0x9f9b8d,'paint')
    hall.box(x,h-.113,z,w,.033,.237,0xf3eadc,'stationLight')
    const panel=(axis,lo,hi,fixed)=>{
      let at=lo
      for(const [i,j] of [...(o.doors?.[axis]||[]),[hi,hi]]){
        const along=axis==='a'||axis==='b'
        if(i>at)hall.box(along?(i+at)*.5:fixed,h*.5,along?fixed:(i+at)*.5,
          along?i-at:.12,h,along?.12:i-at,0xbcb6ac,'pierFace',.631)
        at=j
      }
    }
    if(!o.open){
      panel('l',a,v,l);panel('r',a,v,r)
      panel('a',l,r,a);panel('b',l,r,v)
    }
  })
}

export function stationPassages(b){
  for(const o of undergroundRooms)roomMesh(b,o)
  for(const q of nearConnections(b.cx,b.cz)){
    if(q.hidden)continue
    approachWarning(b,q)
    const path=q.indoor?stationInterior(b):b
    if(q.enclosed)subwayJunction(path,q)
    if(q.guards&&!q.enclosed&&!q.closed){
      for(const [l,a,r,c] of q.guards){
        const u=(l+r)*.5,v=(a+c)*.5
        if(!b.covers(q.x+q.tx*u-q.tz*v,q.z+q.tz*u+q.tx*v))continue
        path.at(q.x,0,q.z,q.yaw,()=>{
          const y=q.y+a*(q.crossGrade||0),h=q.y+c*(q.crossGrade||0)
          if(c===a)guard(path,l,r,y,h,a,q.glass)
          else path.at(l,0,0,-Math.PI*.5,()=>guard(path,a,c,y,h,0,q.glass))
        })
      }
    }
    const n=Math.max(1,Math.ceil(q.span/7.547))
    const step=j=>q.count?Math.round(j*q.count/n)/q.count:j/n
    for(let j=0;j<n;j++){
      const l=step(j),r=step(j+1),mid=q.span*(l+r)*.5
      if(r<=l||!b.covers(q.x+q.tx*mid,q.z+q.tz*mid))continue
      path.at(q.x,0,q.z,q.yaw,()=>{
        accessSegment(path,q,l,r)
        railGuide(path,q,l,r)
      })
    }
  }
}
