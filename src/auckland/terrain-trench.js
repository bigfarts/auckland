// The short open section on Maungawhau's eastern junction is bracketed
// by two covered ways. The LiDAR surface between its struts reads as a
// continuous roof. Use the same centreline for the cut, lining and rail.
export const junctionWay=1409449698
export const junctionPortal=e=>e.id===825530316&&e.a.x>978
export const nearJunctionCut=(x,z,r=0)=>x>967-r&&x<1035+r&&z>1279-r&&z<1309+r

// Retain the continuation past the eastern portal. Inside, the two
// surveyed retaining lines are already modelled by the junction walls.
// Reapplying the kilometre-sheet terrain shelves here would bury a rail.
export function junctionBanks(lines){
  for(const [kind,,,p] of lines){
    if(kind!==6)continue
    if(p.length===14&&p[0]===10357&&p[1]===1074&&p[12]===9732&&p[13]===966)p.splice(4)
    if(p.length===16&&p[0]===9763&&p[1]===896&&p[14]===10596&&p[15]===984)p.splice(0,10)
  }
}

export function junctionGrade(sections,x,z){
  let best=2.08**2,level
  for(const e of sections){
    const u=x-e.a.x,v=z-e.a.z
    if(junctionPortal(e)){
      const {nx,nz,y}=e.a,d=u*nx+v*nz,along=u*nz-v*nx
      if(along>0&&along<5.07&&d> -3.539&&d<3.105)return y-.173+along*.022
    }
    if(e.id!==junctionWay)continue
    const t=Math.max(0,Math.min(1,(u*e.dx+v*e.dz)*e.scale))
    const d=(u-e.dx*t)**2+(v-e.dz*t)**2
    if(d<best){
      best=d
      level=e.a.y+(e.b.y-e.a.y)*t-.193
    }
  }
  return level
}

const vertex=(p,d,h,u=0)=>[p.x+d*p.nx-u*p.nz,h,p.z+d*p.nz+u*p.nx]
const point=(p,d,h)=>vertex(p,d,p.y+h)
const first=p=>p.x<975,last=p=>p.x>1029
const rim=67.28
const inset=p=>first(p)||last(p)?3.38:3.035

export function junctionPaving(g,index){
  if(!index)return
  // Clip the complete contour with one path. Rasterising individual
  // quads leaves a line of partly opaque pixels over every joint.
  const rows=index.sections.filter(e=>e.id===junctionWay).sort((e,f)=>e.a.x-f.a.x)
  if(!rows.length)return
  const nodes=[rows[0].a,...rows.map(e=>e.b)]
  g.save()
  g.globalCompositeOperation='destination-out'
  g.fillStyle='#000'
  g.beginPath()
  for(const side of [-1,1]){
    for(const p of nodes){
      const [x,,z]=vertex(p,side*(inset(p)+.355),0,first(p)?-2.91:last(p)?2.91:0)
      g.lineTo(x,z)
    }
    nodes.reverse()
  }
  g.closePath()
  g.fill()
  // The upper Western Line enters a second tunnel, directly beneath
  // the Mount Eden Road footpath. Its mouth must stay open below the
  // street. The formed concrete front supports the lip of both boxes.
  const upper=index.sections.find(junctionPortal)?.a
  if(upper){
    g.beginPath()
    for(const [u,d] of [[-3.43,-3.633],[4.275,-3.633],[4.275,13.09],[.354,13.09],
        [.354,3.649],[-3.43,3.649]]){
      const [x,,z]=vertex(upper,d,0,u)
      g.lineTo(x,z)
    }
    g.closePath()
    g.fill()
  }
  g.restore()
}

// Eight transverse props, on the irregular centres measured in the
// Auckland ortho. The coping stays level at 67.28 m even as the railway
// climbs 1.33 m below it. Keep the rigid conductor clear at both portals.
const props=[978.5,985.25,990.125,1000.375,1005.5,1012.25,1019.125,1026]
const cement=0xc2bdae,cap=0xd4cebc,steel=0x686967

export function junctionFront(b,e){
  const p=e.a
  if(!b.covers(p.x,p.z))return
  b.at(p.x,p.y,p.z,Math.atan2(-p.nz,p.nx),()=>{
    // The elevated footpath drops southwards from 74.53 to 73.67 m.
    // Keep the capping parallel to it. Continue the same 45 degree
    // haunches as the cut-and-cover lining behind the headwall.
    const top=d=>8.493-.052*d
    const front=(l,r,h,k=h,col=cement)=>{
      const lo=top(l),hi=top(r)
      b.face('stationStone',col,[l,h,0],[r,k,0],[r,hi,0],[l,lo,0],
        [l*.52,h*.52,r*.52,k*.52,r*.52,hi*.52,l*.52,lo*.52],[.55,.55,1,1])
    }
    const l=-4.318,r=13.43
    front(l,-3.38,-.37)
    front(-3.38,-2.313,5.36,6.47)
    front(-2.313,2.313,6.47)
    front(2.313,3.38,6.47,5.36)
    front(3.38,r,-.37)
    b.face('pierFace',cap,[l,top(l),0],[l,top(l),4.711],[r,top(r),4.711],[r,top(r),0])
    b.line(l,top(l)-.119,0,r,top(r)-.119,0,.264,.425,cap,'pierFace')
    // Concrete invert and maintenance shelf extend out to the end of
    // the wingwall. Continue under the cut mask at both levels of detail.
    b.box(0,-.316,-2.357,7.878,.259,4.776,0x826f5a,'stationStone')
    b.box(-3.799,3.466,-1.891,.861,8.016,3.819,cement,'pierFace',.583)
    b.box(-3.799,7.466,-1.891,.946,.213,3.869,cap,'pierFace')
    for(const [d,outer] of [[-3.38,l],[3.38,r]]){
      const s=Math.sign(d)
      b.box(d+s*.283,2.548,1.361,.554,5.846,2.722,cement,'pierFace',.576)
      b.box(outer-s*.094,(top(outer)-1)*.5,2.318,.196,top(outer)+1,4.711,cement,'pierFace',.617)
      b.box(s*3.046,-.116,-2.148,1.766,.684,4.332,0xa39886,'stationStone')
      b.box(s*3.046,-.264,-4.327,1.766,.977,.139,0xa39886,'stationStone')
      if(!b.level){
        b.box(s*2.216,.235,-2.148,.107,.014,4.332,0xc9a236)
        const u=s*2.829
        for(const z of [-3.68,-1.98,-.187])b.box(u,.674,z,.069,.902,.077,steel,'metal')
        for(const h of [.571,1.114])b.box(u,h,-1.858,.067,.063,3.779,steel,'metal')
        b.line(d,.241,-.07,d,5.358,-.07,.121,.146,0xaba798,'pierFace')
        b.line(d,5.358,-.07,s*2.313,6.47,-.07,.121,.146,0xaba798,'pierFace')
      }
    }
    if(b.level)return
    b.line(-2.313,6.47,-.07,2.313,6.47,-.07,.121,.146,0xaba798,'pierFace')
    for(let d=3.857;d<r;d+=1.631)b.line(d,-.3,-.017,d,top(d)-.21,-.017,.024,.029,0x817e76,'metal')
  })
}

export function junctionStructure(b,e,sample){
  const {a,b:c}=e
  if(!b.covers((a.x+c.x)*.5,(a.z+c.z)*.5))return
  const face=(p,q,r,s,col,dark=.8,light=1)=>{
    const u=a.u*.548,v=c.u*.548,h=Math.hypot(s[0]-p[0],s[1]-p[1],s[2]-p[2])*.548
    b.face('stationStone',col,p,q,r,s,[u,0,v,0,v,h,u,h],[dark,dark,light,light])
  }
  face(point(a,-3.38,-.193),point(c,-3.38,-.193),point(c,3.38,-.193),point(a,3.38,-.193),0x796f61,.52,.52)
  for(const sign of [-1,1]){
    const l=inset(a)*sign,r=inset(c)*sign
    const outer=sign*4.016
    face(point(a,l,-.196),point(c,r,-.196),vertex(c,r,rim),vertex(a,l,rim),cement,.39,.958)
    face(point(a,outer,-.297),point(c,outer,-.297),vertex(c,outer,rim),vertex(a,outer,rim),0xa59d8d,.55,.928)
    face(vertex(a,l,rim),vertex(c,r,rim),vertex(c,outer,rim),vertex(a,outer,rim),cap)
    const d=sign*2.163
    face(point(a,d,-.191),point(c,d,-.191),point(c,d,.229),point(a,d,.229),0xbab4a1,.51,.74)
    face(point(a,d,.229),point(c,d,.229),point(c,r,.229),point(a,l,.229),0xb5ad99,.76,.59)
    if(b.level===2)continue
    const rail=sign*2.621
    b.line(...point(a,d,.236),...point(c,d,.236),.014,.103,0xd0a52a)
    b.line(...point(a,rail,1.114),...point(c,rail,1.114),.059,.061,steel,'metal')
    b.line(...point(a,rail,.571),...point(c,rail,.571),.122,.106,steel,'metal')
    b.line(...vertex(a,l,rim-.117),...vertex(c,r,rim-.117),.157,.109,0xbeb7a8,'pierFace')
    const guard=sign*3.67
    for(const y of [.317,.808,1.335]){
      b.line(...vertex(a,guard,rim+y),...vertex(c,guard,rim+y),.061,.055,0x717475,'metal')
    }
    if(sign<0){
      for(let i=0;i<(b.level?1:3);i++){
        const h=2.942+i*.232
        b.line(...point(a,l+.218,h),...point(c,r+.218,h),.111,.267,0x4d4b45,'metal')
        if(!b.level)b.line(...point(a,l+.22,h-.067),...point(c,r+.22,h-.067),.031,.298,0x898988,'metal')
      }
    }
    for(let u=Math.ceil(a.u/2.717)*2.717;u<c.u;u+=2.717){
      const t=(u-a.u)/e.len,p=sample(e,t),w=l+(r-l)*t
      b.line(...vertex(p,guard,rim),...vertex(p,guard,rim+1.359),.069,.065,steel,'metal')
      if(b.level)continue
      b.line(...point(p,rail,.223),...point(p,rail,1.127),.077,.065,steel,'metal')
      b.line(...point(p,w-sign*.013,.255),...vertex(p,w-sign*.013,rim-.202),.019,.024,0x8c8476,'metal')
    }
  }
  for(const x of props){
    if(x<a.x||x>=c.x)continue
    const p=sample(e,(x-a.x)/e.dx)
    b.at(p.x,rim,p.z,Math.atan2(-p.nz,p.nx),()=>{
      b.box(0,-.503,0,7.53,1.011,1.012,cap,'pierFace',.671)
      if(b.level===2)return
      b.box(0,-.704,0,6.43,.217,1.046,cement,'pierFace')
      const bottom=p.y-rim+5.635
      b.box(0,(bottom-.982)*.5,0,.059,-.982-bottom,.065,0x424447,'metal')
      if(!b.level){
        b.box(0,-1.032,0,.414,.139,.306,0x85837d,'metal')
        b.box(0,bottom+.131,0,.229,.103,.221,0xd8c9b8,'metal')
      }
      for(const side of [-1,1]){
        b.box(side*3.064,-.567,0,.429,1.162,1.082,cement,'pierFace',.61)
        if(!b.level){
          b.box(side*3.085,p.y-rim+2.674,0,.594,.194,.773,steel,'metal')
          b.box(side*2.77,p.y-rim+2.674,0,.11,.137,.682,0xecd8c9,'stationLight')
        }
      }
    })
  }
  for(const p of [a,c]){
    if(!first(p)&&!last(p))continue
    const sign=first(p)?-1:1,h=rim-p.y-6.47
    b.at(p.x,rim,p.z,Math.atan2(-p.nz,p.nx),()=>{
      b.box(0,-h*.5,1.584*sign,8.028,h,3.254,cement,'pierFace',.632)
      b.box(0,-.132,0,8.135,.275,.24,cap,'pierFace',.85)
      for(const k of [-1,1])b.box(k*3.698,-4.03,1.51*sign,.641,8.21,3.057,cement,'pierFace',.426)
      if(b.level===2)return
      for(const k of [-3.67,-1.218,1.218,3.67])b.box(k,.664,0,.067,1.385,.067,steel,'metal')
      for(const y of [.317,.808,1.335])b.box(0,y,0,7.358,.061,.055,0x717475,'metal')
    })
  }
}
