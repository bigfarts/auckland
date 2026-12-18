import {Vector3} from '../../vendor/three/three.module.js'
import {airportPoint,origin} from './airport-plan.js'

// Unbranded civilian silhouettes. The stands and orientations follow
// parked aircraft in the colour orthophoto. Heights at each end of the
// landing gear follow the sloping apron, also in the distant model.
const stands=[
  [-644,-69,1,0,0x244353,6.951,6.622],
  [-466,-55,0,3,0x375581,6.805,6.48],
  [-261.4,330,43,4,0x3a5347,5.313,5.143],
  [-180,228.8,47,4,0x173248,5.415,5.249],
  [-331.26,365.4,-56.5,0,0x36445b,5.688,5.632],
  [-651,199,180,0,0x60727d,4.636,4.955],
  [-653,392,3,0,0x165368,4.651,4.51],
  [430,526,2,1,0x1d323d,4.592,4.519],
  [472,534,0,1,0x394856,4.543,4.469],
  [551,519,19,1,0x294152,4.941,4.906],
  [609,523,0,2,0x426073,5.198,5.147],
  [743,426,180,2,0x677f80,5.777,5.856],
  [741,495,-30,2,0x1d3445,5.933,5.938],
  [739,566,164,2,0x266873,5.695,5.843],
  [704,543,41,2,0x384542,5.585,5.577],
  [-735.2,199,180,0,0x546d7a,4.093,4.588],
  [-743,391,0,0,0x354c5c,4.57,4.262],
  [-379,475,37,1,0xa23b32,4.969,4.859],
  [36,547,-88,1,0x4a5e8b,4.844,4.784],
  [-149,546,89,4,0x656759,4.552,4.563],
  [731,376,182,2,0x1e566e,6.035,6.063],
  [1204,392,72,2,0x1d6176,6.003,5.875],
  [1204,460,89,2,0x1a5157,5.99,5.892]
]
// Length, span, fuselage radius, centreline and fin tip above pavement.
// Public size references: airbus.com A320neo, boeing.com Commercial 777,
// atr-aircraft.com ATR 72-600 and their respective family variants.
const bodies=[
  [73.9,64.8,3.1,5.42,18.5],[37.57,35.8,1.976,3.57,11.76],
  [27.17,27.05,1.402,2.12,7.65],[72.7,79.75,3.564,6.37,24.09],
  [56.72,60.12,2.917,5.17,16.93]
]
const tau=Math.PI*2
const white=0xc4c9c8,pearl=0xbcbec1,alloy=0x9b9e9f,steel=0x585f60
const window=0x26373b,rubber=0x1d1f21,hub=0x80786c

export const aircraft=stands.map(([u,v,angle,type,tail,y,h])=>{
  const [length,span,radius,axis,tip]=bodies[type]
  const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
  const point=(x,z)=>[u+c*x+s*z,v-s*x+c*z]
  const pt=(x,h,z)=>{
    const [a,b]=point(x,z)
    return [a,h,b]
  }
  const pitch=(h-y)/(.46*length)
  const ground=z=>y+.132+pitch*(z-.1*length)
  const [x,z]=airportPoint(...point(0,length*.45))
  return {u,v,type,tail,length,span,radius,axis,tip,c,s,point,pt,ground,x,z}
})

export function civilianAircraft(f,a){
  const {type,tail,axis,tip,length:L,span,radius:R,pt,ground}=a
  const prop=type===2,quad=type===3
  const full=!f.coarse
  const fine=!f.far&&f.b.level===0
  const yaw=origin[2]-Math.atan2(a.s,a.c),cs=Math.cos(yaw),sn=Math.sin(yaw)
  const pos=(x,y,z)=>pt(x,y+ground(z),z)
  const face=(col,...p)=>f.face(col,...p.map(q=>pos(...q)))
  const beam=(a,b,w,col,d=w)=>f.line(pos(...a),pos(...b),w,col,d)
  const two=(col,...q)=>{
    face(col,...q)
    face(col,...q.reverse())
  }
  // Longitudinal sections, with the lower half pulled upward towards
  // the aft pressure bulkhead. Rings are joined in 3D, including nacelles.
  function body(x,y,z,r,ratio,list,n,colour){
    const p=([u,h,w],t)=>[x+r*w*Math.cos(t),y+r*(h+w*Math.sin(t)*ratio),z+u]
    const normals=full?list.map((_,i)=>{
      const p=list[Math.max(0,i-1)],q=list[Math.min(list.length-1,i+1)]
      const h=(q[1]-p[1])*r/(q[0]-p[0])
      const d=(q[2]-p[2])*r/(q[0]-p[0])
      const row=[]
      for(let j=0;j<=n;j++){
        const x=Math.cos(j*tau/n),y=Math.sin(j*tau/n)/ratio
        const z=-d-(h+ground(1)-ground(0))*y
        row.push(new Vector3(cs*x-sn*z,y,sn*x+cs*z).normalize())
      }
      return row
    }):null
    for(let k=0;k<list.length-1;k++)for(let j=0;j<n;j++){
      const t=j*tau/n,m=(j+1)*tau/n
      const shade=typeof colour==='function'?colour(k,Math.sin((t+m)*.5)):colour
      const ring=[p(list[k],t),p(list[k],m),p(list[k+1],m),p(list[k+1],t)]
      if(full){
        const u=normals[k],v=normals[k+1]
        f.b.face('airportAlloy',shade,...ring.map(pt=>f.top(...pos(...pt))),null,null,
          [u[j],u[j+1],v[j+1],v[j]])
      }else face(shade,...ring)
    }
  }
  const nose=prop?2.26:quad?8.741:type===1?4.915:6.617
  const z0=.761*L
  const sections=[
    [0,-.214,.054],[nose*.1,-.176,.329],[nose*.32,-.103,.617],
    [nose*.55,-.073,.783],[nose*.764,-.019,.933],[nose,0,1.],
    [z0,0,1.],[.858*L,.104,.853],[.934*L,.292,.511],[L,.397,.107]
  ]
  const sides=fine?28:full?18:10
  const proportion=quad?1.137:1.
  body(0,axis,0,R,proportion,full?sections:sections.filter((_,i)=>i!==1&&i!==3&&i!==4),sides,
    (_,sin)=>sin<-.514?0x94999b:white)
  for(const [z,h,r] of [sections[0],sections.at(-1)]){
    const rim=t=>[R*r*Math.cos(t),axis+R*(h+proportion*r*Math.sin(t)),z]
    const centre=[0,axis+R*h,z]
    for(let j=0;j<sides;j++){
      const a=rim(j*tau/sides),b=rim((j+1)*tau/sides)
      face(z?steel:white,centre,...(z?[a,b]:[b,a]))
    }
  }
  for(const side of [-1,1]){
    const p=(x,y,z)=>[side*x,y,z]
    // Subdivide windscreen panes on the actual ogive. Vertical flat
    // planes sink below the curved skin towards the centreline.
    const cockpit=(rad,t)=>{
      const z=nose*(.153+.47*(rad/1.244)**1.48+t*.142)
      const i=sections.findIndex(p=>p[0]>z)
      const a=sections[i-1],b=sections[i],u=(z-a[0])/(b[0]-a[0])
      const r=R*(a[2]+(b[2]-a[2])*u)+.033
      const y=axis+R*(a[1]+(b[1]-a[1])*u)
      return p(r*Math.sin(rad),y+proportion*r*Math.cos(rad),z)
    }
    for(const [l,r] of [[.047,.451],[.483,.978],[1.014,1.268]]){
      const n=full?4:1
      for(let k=0;k<n;k++){
        const s=l+(r-l)*k/n,e=l+(r-l)*(k+1)/n
        two(window,cockpit(s,0),cockpit(e,0),cockpit(e,1),cockpit(s,1))
      }
    }
    const sweep=prop?.016:type===1?.342:.389
    const base=prop?axis+R*.838:axis-.422*R
    const start=prop?.373*L:.326*L
    const chord=prop?.141*L:quad?.238*L:.218*L
    const knee=span*(prop?.18:.214)
    const lift=prop?.017:.089
    const leading=x=>start+sweep*span*(x/(span*.5))*.757
    const trailing=x=>start+chord+(prop?-.019:x>knee?.176:.118)*x
    const wing=(x,where)=>p(x,base+x*lift+(where?.04:-.025),
      where?trailing(x):leading(x))
    const root=R*.782,end=span*.5
    // A tapered airfoil and the thicker inboard flap section.
    const endLead=leading(end),endTrail=endLead+(prop?1.31:type===1?1.388:2.704)
    const L0=wing(root,0),L1=wing(knee,0),L2=p(end,base+end*lift,endLead)
    const T0=wing(root,1),T1=wing(knee,1),T2=p(end,base+end*lift,endTrail)
    two(0xa4a8a9,L0,L1,T1,T0)
    two(0xacb2b4,L1,L2,T2,T1)
    if(full){
      const split=(a,b,t,d=.042)=>a.map((x,j)=>x+t*(b[j]-x)+(j===1?d:0))
      for(const [l,r,t,u] of [[L0,L1,T1,T0],[L1,L2,T2,T1]]){
        const y0=prop?.283:.714
        const bottom=q=>q.map((x,j)=>j===1?x-y0*(1.01-.903*Math.abs(q[0])/end):x)
        two(0x848988,bottom(l),bottom(r),bottom(t),bottom(u))
        two(0x9fa5a6,l,r,bottom(r),bottom(l))
        two(0x797e81,u,t,bottom(t),bottom(u))
        for(const at of [.14,.764,.826]){
          beam(split(l,u,at),split(r,t,at),.041,alloy,.036)
        }
        for(let j=1;j<5;j++){
          const p=split(l,r,j*.2),q=split(u,t,j*.2)
          beam(split(p,q,.77,.011),q,.043,steel)
        }
      }
      beam(L0,L1,.343,alloy,.537)
      beam(L1,L2,.194,alloy,.134)
      beam(T1,T2,.096,steel,.113)
      for(const amount of [.34,.48,.62,.76]){
        const x=amount*end,t=(x-knee)/(end-knee)
        const z=T1[2]+t*(T2[2]-T1[2])
        const y=base+lift*x-.24
        beam(p(x,y,z-1.17),p(x,y,z+.633),.272,pearl,.289)
      }
    }
    if(type===1||type===4){
      const h=type===1?2.061:1.498
      two(tail,L2,T2,p(end+.428,base+end*lift+h,endTrail+.49),p(end+.428,base+end*lift+h,endLead+.956))
    }
    const tailPlane=prop?tip-.288:axis+R*.43
    const width=span*(prop?.17:.156)
    two(0xc8cacc,p(.071,tailPlane,.794*L),p(width,tailPlane+width*.082,.922*L),
      p(width,tailPlane+width*.082,.951*L),p(.029,tailPlane,.94*L))
    // Vertical tail plane, swept leading edge and narrow rudder.
    const foot=axis+.697*R
    const fin=[p(.152,foot,.743*L),p(.092,tip,.917*L),p(.074,tip,.982*L),p(.059,foot,.955*L)]
    face(tail,...(side>0?fin:fin.reverse()))
    if(full){
      beam(p(.113,foot+.476,.929*L),p(.083,tip-.146,.969*L),.044,steel)
      const skin=(x,y)=>p(.154,foot+(tip-foot)*y,L*(.749+.168*y+x*(.193-.129*y)))
      two(0x9fabaf,skin(.056,.212),skin(.89,.744),skin(.918,.813),skin(.04,.322))
      two(0xc9d0ce,skin(.046,.14),skin(.852,.681),skin(.868,.705),skin(.043,.19))
    }
    // An unlit cabin has dark oval windows in a recessed metal belt.
    const rows=quad?[.159,.987]:[.112]
    for(const row of rows){
      const x=R*Math.sqrt(1.-(row/(quad?1.137:1.))**2)+.024
      const y=axis+row*R
      if(full){
        const n=Math.floor((.763*L-nose)/.804)
        for(let j=0;j<n;j++){
          const z=nose+j*.804
          if(j===0||j===n-2||j===Math.floor(n*.53)){
            const w=R*.327,m=axis-.551*R
            const amt=prop?.014:.034
            if(row<.2)for(const dz of [-1,1])beam(p(R,m,z+w*dz),p(R,y+.43,z+w*dz),amt,alloy)
            continue
          }
          const w=prop?.194:.143,h=prop?.21:.163
          two(window,p(x,y-h,z-w),p(x,y-h,z+w),p(x,y+h,z+w),p(x,y+h,z-w))
        }
      }else beam(p(x,y,nose),p(x,y,z0),.129,steel,.117)
    }
    const engines=quad?[.137,.281]:[prop?.151:.161]
    for(const fraction of engines){
      const x=fraction*span,z=leading(x)
      const r=prop?.512:quad?1.827:R*.591
      const y=prop?base-.623:Math.max(r+.663,base+x*lift-r*.844)
      const u=z-r*1.432
      const profile=[[-1.241,0,.85],[-.91,0,1.],[.89,0,.973],[1.64,0,.811],[2.38,0,.424]]
      const coat=full?profile:profile.filter((_,j)=>j!==1&&j!==3)
      const n=fine?24:full?14:8
      body(x*side,y,u,r,1,coat.map(([a,b,c])=>[a*r,b,c]),n,pearl)
      const front=u-r*1.241
      for(let j=0;j<n;j++){
        const lip=t=>p(x+r*.85*Math.cos(t),y+r*.85*Math.sin(t),front)
        two(0x2f3636,p(x,y,front+.054),lip(j*tau/n),lip((j+1)*tau/n))
      }
      if(full){
        for(let j=0;j<n;j++){
          const t=j*tau/n
          beam(p(x+r*.81*Math.cos(t),y+r*.81*Math.sin(t),front),
            p(x+r*.81*Math.cos(t+tau/n),y+r*.81*Math.sin(t+tau/n),front),r*.078,alloy)
          if(fine)beam(p(x+r*.184*Math.cos(t+.35),y+r*.184*Math.sin(t+.35),front-.071),
            p(x+r*.757*Math.cos(t),y+r*.757*Math.sin(t),front-.028),.036,steel)
        }
      }
      if(prop)for(let j=0;j<6;j++){
        const angle=.27+j*tau/6
        beam(p(x,y,front-.094),p(x+1.837*Math.cos(angle),y+1.837*Math.sin(angle),front-.094),.218,0x272928,.124)
      }
      beam(p(x,y,z),p(x,base+x*lift,z+.773),.724,alloy)
    }
    // Nose and main bogies carry the airframe on the inclined pavement.
    const wheels=[[.207,.1*L,.362],[prop?1.124:R*1.558,.56*L,prop?.362:R*.233]]
    for(const [x,z,r] of wheels){
      beam(p(x,r,z),p(x,prop?axis-.407:base,z),.21,steel)
      for(const dz of z>.35*L?[-r*1.102,r*1.102]:[0]){
        const n=fine?18:full?10:6
        const circle=(t,a)=>p(x+a,r*(1.+Math.cos(t))-.021,z+dz+r*Math.sin(t))
        for(let j=0;j<n;j++){
          const A=j*tau/n,B=(j+1)*tau/n
          const v=r*.297
          face(rubber,circle(A,-v),circle(A,v),circle(B,v),circle(B,-v))
          face(rubber,...(side>0?[circle(B,v),circle(A,v),p(x+v,r,z+dz)]:[circle(A,v),circle(B,v),p(x+v,r,z+dz)]))
        }
        if(full)beam(p(x-r*.391,r,z+dz),p(x+r*.391,r,z+dz),.617*r,hub)
      }
    }
  }
}
