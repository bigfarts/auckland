// 5–7 Byron Avenue. The roof flights resolve two low steps, a taut
// shade over the middle step and an open terrace beneath the top step.
// The thirteen office levels are separate from the retail podium.
import {frame} from './architecture-frame.js'
import {towerWall} from './architecture-tower-wall.js'
import {byron,byronOffice,run,origin} from './architecture-byron-plan.js'
import {byronCanopy} from './architecture-byron-canopy.js'
import {byronLobby} from './architecture-byron-arcade.js'

const ivory=0xdbd9cf,panel=0xd3d0c5,anodised=0x2e3031,glass=0x203042
const {terrace,rise,roof,parapet,peak}=byron
const left=5.472,right=28.498,outer=36.047,deep=27.37,last=16.106,mid=7.567
const lower=33.209,upper=47.468,middle=40.228
const head=70.903
function elevation(b,f,x,z,tx,tz){
  const at=(t,y,d=0)=>[x+tx*t-tz*d,y,z+tz*t+tx*d]
  function fill(l,r,y,h,col=ivory,d=0){
    f.face(col,at(l,y,d),at(r,y,d),at(r,h,d),at(l,h,d))
  }
  function grid(l,r,y,h,rows,n,salt,rail=anodised){
    f.glass(glass,1,n,rows,at(l,y),at(r,y),at(r,h),at(l,h),-1-salt)
    if(f.coarse)return
    for(let k=0;k<=n;k++){
      const t=l+(r-l)*k/n
      fill(t-.025,t+.025,y,h,rail,.036)
    }
    for(let j=1;j<rows;j++){
      const v=y+(h-y)*j/rows
      fill(l,r,v-.023,v+.023,rail,.037)
    }
  }
  function corner(x,y,s,t){
    if(f.coarse)return
    const r=.868
    const atAngle=a=>at(x+s*r*(1-Math.cos(a)),y+t*r*(1-Math.sin(a)),.022)
    const a=at(x,y,.022)
    for(let k=0;k<6;k++){
      const p=atAngle(k*Math.PI/12),q=atAngle((k+1)*Math.PI/12)
      f.face(ivory,a,s*t>0?q:p,s*t>0?p:q)
    }
  }
  return {fill,grid,corner}
}

function office(b,f){
  // West core, paired return spines and east strips lie on the vertical
  // return bands of the opaque cladding. Pane counts are estimates.
  for(const south of [true,false]){
    const w=elevation(b,f,0,south?0:-deep,south?1:-1,0)
    const span=(l,r)=>south?[l,r]:[-r,-l]
    const l=8.411,r=11.962
    w.fill(...span(left,right),head,parapet)
    w.fill(...span(l,r),terrace,head)
    w.grid(...span(left,l),terrace,head,13,3,south?44:137)
    w.grid(...span(r,right),terrace,head,13,14,south?115:202)
    const limit=south?lower:upper
    const mark=south?2:6
    w.fill(...span(r,right),limit-1.274,limit+.704,ivory,.043)
    w.fill(...span(15.206,right),limit-rise-1.068,limit-rise+.221,ivory,.04)
    const t=south?r:-r
    w.corner(t,head,south?1:-1,-1)
    w.corner(t,limit+.704,south?1:-1,1)
    w.corner(t,limit-1.274,south?1:-1,-1)
    if(!f.coarse)for(let i=1;i<mark;i++){
      const y=terrace+rise*i
      w.fill(...span(left,l),y-.035,y+.032,anodised,.048)
    }
  }
  const e=elevation(b,f,right,0,0,-1)
  e.fill(0,deep,head,parapet)
  for(const [l,r,base,rows,n] of [[0,mid,lower,11,6],[mid,8.784,middle,9,1],
    [9.905,last,middle,9,5],[last,17.424,upper,7,1],[18.526,deep,upper,7,7]]){
    e.grid(l,r,base,head,rows,n,61+Math.floor(l),0x7c8486)
  }
  e.fill(8.784,9.905,middle,head)
  e.fill(17.424,18.526,upper,head)
  e.fill(8.784,9.905,head,parapet,panel,.005)
  e.fill(17.424,18.526,head,parapet,panel,.005)

  const w=elevation(b,f,left,0,0,1)
  w.fill(-deep,0,head,parapet)
  w.fill(-18.51,-8.8,terrace,head)
  w.grid(-deep,-18.51,terrace,head,13,8,77)
  w.grid(-8.8,0,terrace,head,13,7,241)
}

function steps(b,f){
  const w=outer-right
  const e=elevation(b,f,outer,0,0,-1)
  const south=elevation(b,f,0,0,1,0)
  const back=elevation(b,f,0,-deep,-1,0)
  // Each return is divided where its neighbour steps away.
  south.grid(right,outer,terrace,lower,2,6,349)
  back.grid(-outer,-right,terrace,upper,6,6,351)
  const a=elevation(b,f,0,-mid,1,0),d=elevation(b,f,0,-last,1,0)
  a.grid(right,outer,lower,middle,2,6,261)
  d.grid(right,outer,middle,upper,2,6,233)
  for(const [l,r,h,rows] of [[0,mid,lower,2],[mid,last,middle,4],[last,deep,upper,6]]){
    const x=right+w*.5,z=-(r+l)*.5
    e.grid(l,r,terrace,h,rows,l===last?9:7,270+rows)
    f.box(x,h-.113,z,w,.113,r-l,panel,0xa7a7a1)
    f.box(outer-.11,h,z,.22,.694,r-l,ivory,panel)
    const offset=l===mid?-.26:0,lo=h-1.274+offset
    e.fill(l,r,lo,h+.001,ivory,.064)
    if(l>0)f.box(x,h,-l-.109,w,.694,.218,ivory,panel)
    const face=l===0?south:l===mid?a:d
    face.fill(right,outer,lo,h+.694,ivory,.071)
    if(l===last){
      back.fill(-outer,-right,lo,h+.694,ivory,.042)
      const y=h-rise
      face.fill(right,outer,y-1.117,y+.466,ivory,.075)
      e.fill(l,r,y-1.117,y+.466,ivory,.063)
      back.fill(-outer,-right,y-1.117,y+.466,ivory,.043)
    }
  }
  // A light fabric canopy over the middle terrace. Preserve the low
  // centre between the four elevated corners.
  const mast=0x999c94
  const X=outer-.268,Z=mid+.761,T=last-.393
  const centre=[(right+X)*.5,42.868,-(Z+T)*.5]
  const p=[[right,43.285,-Z],[X,43.313,-Z],[X,43.374,-T],[right,43.36,-T]]
  for(const [i,q]of p.entries()){
    const d=p[(i+1)%4]
    f.face(0xe1dcca,q,d,centre)
    if(!f.far){
      f.face(0xc1b69a,d,q,centre)
      f.line(q,d,.067,mast)
      f.line([q[0],middle,q[2]],q,.082,mast)
    }
  }
}

function rooftop(f){
  const w=right-left
  f.face(0xa2a098,[left,roof,0],[right,roof,0],[right,roof,-deep],[left,roof,-deep])
  for(const x of [left+.182,right-.182])f.box(x,roof,-deep*.5,.341,parapet-roof,deep-.017,panel)
  for(const z of [-.18,.18-deep])f.box((left+right)*.5,roof,z,w-.704,parapet-roof,.344,panel)
  // L-shaped service deck around the western riser.
  f.box(18.955,roof,-21.293,12.789,2.68,6.132,panel,0xcdc9ba)
  f.box(23.715,roof,-13.648,3.269,2.68,9.158,panel,0xc5c1b7)
  f.box(15.18,roof,-13.691,13.781,78.593-roof,9.183,ivory,0xb6b5b2)
  for(const x of [8.415,21.945])f.box(x,78.593,-13.691,.251,peak-78.593,9.18,ivory)
  for(const z of [-18.15,-9.23])f.box(15.18,78.593,z,13.279,peak-78.593,.258,ivory)
  if(f.far)return
  for(const z of [-16.79,-12.287]){
    f.box(20.094,78.593,z,2.374,.162,3.642,0x787b75,0x555c59)
    if(!f.coarse)for(let j=0;j<11;j++)
      f.box(20.094,78.755,z-1.58+j*.315,2.211,.054,.059,0x8f938c)
  }
}

function podium(b,f){
  const left=-.705,right=40.653,hi=25.914
  const front=towerWall(b,byron,[left,0],[right,0],panel,anodised)
  const pillar=.567
  for(let k=0;k<4;k++){
    const a=origin+k*run-left,r=a+run,door=k===2
    if(k===1){
      byronLobby(front,a,r,hi)
      continue
    }
    const w=pillar
    front.fill(a,a+w,15.1,hi)
    front.fill(r-w,r,15.1,hi)
    front.window(a+w,r-w,15.1,22.433,{top:hi,sill:19.428,depth:door?.41:.177,
      door,lights:door?4:6,seed:107+k*17})
    if(k>=2)front.fill(a+w,r-w,23.608,25.356,.02,0x384047)
  }
  front.fill(0,origin-left,15.1,hi)
  front.fill(origin+4*run-left,right-left,15.1,hi)
  const p=[[right,0],[40.566,-34.225],[.95,-34.523],[left,0]]
  for(let i=0;i<3;i++){
    const a=p[i],q=p[i+1]
    const e=towerWall(b,byron,a,q,ivory,anodised),w=e.e.w
    if(i===0)e.fill(0,w,14.39,hi)
    else{
      e.fill(0,w,14.39,22.33)
      e.fill(0,w,22.33,23.876,.002,0x303639)
      e.fill(0,w,23.876,hi)
      if(!f.coarse){
        const count=Math.round(w/3.423)
        for(let j=0;j<count;j++)e.fill(w*j/count,w*j/count+.212,18.382,hi,.028,panel)
      }
    }
    f.face(0xaeafa6,[a[0],hi,a[1]],[q[0],hi,q[1]],[18,hi,-11])
  }
  f.face(0xaeafa6,[left,hi,0],[right,hi,0],[18,hi,-11])
  f.box(20.684,hi,-14.244,37.92,terrace-hi,28.488,ivory)
}

export function byronHouse(b,r){
  if(!byronOffice(r))return false
  const f=frame(b,byron.axis,0)
  podium(b,f)
  byronCanopy(b,f)
  office(b,f)
  steps(b,f)
  rooftop(f)
  return true
}
