// Formation walls, tied spans and the independently roofed road decks.
// Coordinates inside the station transform are local east, up, south.
import {trenchSection,windows,hallCut,lynnPoint,lynnTop} from './streetscape-lynn.js'
import {upperStair,platform} from './streetscape-lynn-levels.js'
import {stationStrip} from './night-lamps-strips.js'

const graphite=0x3b4042,steel=0x73797a,concrete=0xc8c4b7
export const own=(b,u,v)=>b.covers(...lynnPoint(u,v))

function tunnel(b,l,r){
  const count=Math.ceil((r-l)/6.7)
  const key=[l,...Array.from({length:count-1},(_,i)=>l+(r-l)*(i+1)/count),r]
  if(l<hallCut[0]&&r>hallCut[1])key.push(hallCut[0],hallCut[1])
  key.sort((a,c)=>a-c)
  for(let i=1;i<key.length;i++){
    const a=key[i-1],c=key[i],u=(a+c)*.5,p=trenchSection(a),q=trenchSection(c)
    if(!own(b,u,(p.n+p.s)*.5))continue
    const low=(h,k,v)=>[h,k.rail-.065,-v]
    const high=(h,k,v)=>[h,lynnTop(k,v)-.681,-v]
    const panel=(x,y,z,t,tint,w,h,light,mat='pierFace')=>{
      b.face(mat,tint,x,y,z,t,[0,0,w,0,w,h,0,h],light)
    }
    const lit=Math.max(.241,1-Math.min(u-l,r-u)*.075)
    const w=(c-a)/3,span=(p.n-p.s)/3
    panel(low(a,p,p.s),low(c,q,q.s),low(c,q,q.n),low(a,p,p.n),
      0x575350,w,span,[.42*lit,.42*lit,.45*lit,.45*lit],'aggregate')
    for(const f of ['n','s']){
      panel(low(a,p,p[f]),low(c,q,q[f]),high(c,q,q[f]),high(a,p,p[f]),
        concrete,w,1.89,[.357*lit,.357*lit,.638*lit,.638*lit])
    }
    const roof=(a0,c0,a1,c1)=>{
      panel(high(a,p,a0),high(c,q,c0),high(c,q,c1),high(a,p,a1),
        0xa6a399,w,span,[.42,.41,.41,.42])
    }
    const opening=u>hallCut[0]&&u<hallCut[1]
    if(opening){
      roof(p.n,q.n,hallCut[2],hallCut[2])
      roof(hallCut[3],hallCut[3],p.s,q.s)
    }else roof(p.n,q.n,p.s,q.s)
    if(b.level===2)continue
    for(const side of ['n','s']){
      const v=side==='n'?p.n-1.43:p.s+1.43
      const t=side==='n'?q.n-1.43:q.s+1.43
      b.line(a,lynnTop(p,v)-.754,-v,c,lynnTop(q,t)-.754,-t,.17,.202,0x817e76,'pierFace')
    }
    if(l< -215&&r> -161){
      // Carry the line of fittings around both sides of the stairwell.
      // Mount only on intact soffit so nothing crosses the opening.
      const lanes=opening?[hallCut[2]+1.32,hallCut[3]-1.32]:[(p.n+p.s)*.5]
      for(const v of lanes){
        const y=lynnTop(p,v)-.799
        b.box(u,y,-v,c-a,.176,.351,steel,'metal')
        stationStrip(b,u,y-.094,-v,(c-a)*(opening?.521:.743),.036,.193,0xdfdec9,platform(u).y,true)
      }
    }
  }
}

function crosshead(b,u){
  const p=trenchSection(u),v=(p.n+p.s)*.5
  if(!own(b,u,v))return
  const hall=u>=windows[2][0]&&u<=windows[2][1]
  const h0=p.north+.187,h1=p.south+.187
  b.line(u,h0-.311,-p.n-.13,u,h1-.311,-p.s+.13,.622,.961,concrete,'pierFace')
  if(b.level===2)return
  b.line(u,h0+.003,-p.n-.13,u,h1+.003,-p.s+.13,.038,.896,0xd9d7ce,'kerb')
  for(const side of [-1,1]){
    b.line(u+.433*side,h0-.03,-p.n-.14,u+.433*side,h1-.03,-p.s+.14,.059,.112,0xb5b09f,'pierFace')
    const edge=side>0?p.n:p.s,high=side>0?h0:h1
    b.box(u,high-.68,-edge+side*.14,1.116,.177,.377,0x928d80,'pierFace')
    if(!b.level){
      for(const d of [-1,1])b.box(u+d*.283,high+.022,-edge+side*.526,.102,.051,.102,0x807966,'metal')
      if(hall){
        const lane=side>0?p.n-3.21:p.s+2.14
        const top=lynnTop(p,lane)-.433
        b.box(u,top-.092,-lane,.389,.201,.52,0x676964,'metal')
      }
    }
  }
}

// ARTA's February 2010 construction description records glass screens
// and a vehicle barrier on the northern edge. Other spans have open
// steel palings and pedestrian rails with a continuous kick strip.
function safetySpan(b,a,c,glass,parapet){
  const len=Math.hypot(c.u-a.u,c.v-a.v)
  const count=Math.max(1,Math.ceil(len/(glass?2.31:2.018)))
  const point=(t,h)=>[a.u+t*(c.u-a.u),a.y+t*(c.y-a.y)+h,t*(a.v-c.v)-a.v]
  if(!own(b,(a.u+c.u)*.5,(a.v+c.v)*.5))return
  const foot=parapet?.714:.293,top=glass?1.957:1.372
  if(parapet)b.line(...point(0,.412),...point(1,.412),.566,.213,concrete,'pierFace')
  if(b.level===2){
    b.line(...point(0,top),...point(1,top),.106,.091,steel,'metal')
    return
  }
  const strip=(h,w,d,col)=>b.line(...point(0,h),...point(1,h),w,d,col,'metal')
  strip(top,.068,.085,steel)
  strip(foot,.054,.083,graphite)
  if(glass){
    b.face('screenGlass',0xb7d0cf,point(0,foot),point(1,foot),point(1,top),point(0,top))
    strip(1.493,.033,.026,0xc0c6c3)
  }
  const yaw=Math.atan2(c.v-a.v,c.u-a.u)
  for(let j=0;j<count;j++){
    const [x,y,z]=point(j/count,(top+.192)*.5)
    b.at(x,y,z,yaw,()=>{
      b.box(0,0,0,.071,top-.154,.087,steel,'metal')
      if(b.level)return
      b.box(0,-(top-.302)*.5,0,.146,.091,.151,graphite,'metal')
      if(glass){
        for(const y of [-.24,.53])b.box(0,y,0,.161,.074,.082,0x535856,'metal')
      }else{
        const n=Math.ceil(len/count/.156)
        for(let i=1;i<n;i++){
          const p=i*len/count/n,t=(top+foot)*.5
          const y=t-(top+.192)*.5+p*(c.y-a.y)/len
          b.face('lookoutRail',0x4f5656,[p-.015,y-(top-foot)*.5,0],[p+.015,y-(top-foot)*.5,0],
            [p+.015,y+(top-foot)*.5,0],[p-.015,y+(top-foot)*.5,0])
        }
      }
    })
  }
}

function guard(b,u,v,x,z,glass=false,parapet=false){
  const n=Math.ceil(Math.hypot(x-u,z-v)/3.942)
  let previous
  for(let i=0;i<=n;i++){
    const a=u+(x-u)*i/n,d=v+(z-v)*i/n
    const p={u:a,v:d,y:lynnTop(trenchSection(a),d)}
    if(i)safetySpan(b,previous,p,glass,parapet)
    previous=p
  }
}
function fence(b,l,r,i){
  for(const side of [1,-1]){
    const n=Math.ceil((r-l)/8.76)
    let previous
    for(let k=0;k<=n;k++){
      const u=l+(r-l)*k/n,p=trenchSection(u)
      const v=side>0?p.n+.089:p.s-.089
      if(k&&u<393&&u> -477)guard(b,previous.u,previous.v,u,v,i===2&&side>0,i===2&&side>0)
      previous={u,v}
    }
  }
  for(const u of [l,r]){
    if(u< -480||u>400)continue
    const p=trenchSection(u),x=u+(u===l?-.123:.123)
    if(i===2&&u===r){
      guard(b,x,p.n,x,upperStair.v+upperStair.half,true)
      guard(b,x,upperStair.v-upperStair.half,x,p.s,true)
    }else guard(b,x,p.n,x,p.s,i===2)
  }
}
export function civilWorks(b){
  for(let i=0;i<windows.length;i++){
    const [l,r]=windows[i]
    if(i)tunnel(b,windows[i-1][1],l)
    fence(b,l,r,i)
    // Visible cast ties measured in the 2024/25 75 mm orthophoto.
    if(i===2){
      for(let k=0;k<15;k++)crosshead(b,-131.22+k*9.594)
    }else if(i===3){
      for(let k=0;k<15;k++)crosshead(b,66.24+k*9.54)
    }else if(i===1)crosshead(b,-248.78)
  }
}
