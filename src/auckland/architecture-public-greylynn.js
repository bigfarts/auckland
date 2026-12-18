// Grey Lynn station faces Williamson Avenue. Three roof levels are
// clearly separated in the surface-height survey. The apron is aligned
// to the shorter, lower pair of public-facing sectional doors.
// https://markhamglobal.com/projects/grey-lynn-fire-station/
import {field,sill,lobby} from './architecture-public-foyer.js'
import {applianceFront} from './architecture-public-station.js'
import {elevation} from './architecture-elevation.js'
import {fireSteps,fireCourt} from './architecture-public-walk.js'
const white=0xdad8cc,zinc=0x53575a,ash=0x999b99,brown=0x79472b
const graphite=0x373b3d,glass=0x3a4a53,rail=0x858c8f
const high=7.071,door=5.483,wing=3.291

function hip(b,l,r,a,c,eaves,h){
  const t=.231,m=(l+r)*.5,n=(a+c)*.5
  const dx=Math.max(0,(r-l-c+a)*.5),dz=Math.max(0,(c-a-r+l)*.5)
  const p=[[l-t,eaves,c+t],[r+t,eaves,c+t],[r+t,eaves,a-t],[l-t,eaves,a-t]]
  const q=[[m-dx,h,n+dz],[m+dx,h,n+dz],[m+dx,h,n-dz],[m-dx,h,n-dz]]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const [x,y,z]=p[i],[u,v,w]=p[j]
    const width=Math.hypot(u-x,w-z)
    const depth=Math.min(r-l,c-a)*.5+t
    const uv=[0,0,width/.615,0,(width-depth)/.615,depth/.615,depth/.615,depth/.615]
    const end=q[j][0]===q[i][0]&&q[j][2]===q[i][2]?null:q[i]
    b.face('roof',0x999ea0,p[i],p[j],q[j],end,uv)
    if(b.level<2){
      b.line(x,y,z,u,v,w,.151,.14,zinc)
      b.line(...p[i],...q[i],.067,.043,ash)
    }
  }
  b.box(m,eaves-.096,n,r-l+t*2,.136,c-a+t*2,white,'paint',.657)
}

function band(b,l,r,y,h,n,ink=white){
  const w=r-l
  field(b,l-.083,r+.083,y-.083,y+h+.083,.057,graphite)
  elevation(b,l,y,r,y+h,.093,16,321,glass,1,n,.714)
  for(let i=0;i<=n;i++)sill(b,l+i*w/n,y+h*.5,.054,h+.053,.091,ink,.106)
  for(const v of [y,y+h])sill(b,(l+r)*.5,v,w+.12,.057,.126,ink,.116)
}

function stair(b,low){
  const a=fireSteps,x=a.u,w=a.width*2,y=a.deck-low
  b.box(x,y-.55,a.front*.5,w,1.1,a.front,ash,'plaster',.656)
  for(let i=1;i<=a.stairs;i++){
    const top=y-i*a.rise,z=a.front+i*a.going
    b.box(x,top-.18,z-a.going*.5,w,.36,a.going,0xbcbcb6,'plaster',.709)
    b.box(x,top-.014,z-.032,w,.027,.06,0x9f9f98)
  }
  for(const side of [-1,1]){
    const u=x+side*(a.width+.111)
    b.box(u,y-.317,1.477,.231,1.371,3.025,0x8a8a83,'archBlock')
    b.box(u,y+.394,1.473,.247,.061,3.056,ash)
    if(b.level)continue
    const p=x+side*(a.width-.039)
    for(const j of [0,3,5]){
      const z=a.front+j*a.going-.025,h=y-j*a.rise
      b.pipe([p,h,z],[p,h+.881,z],.018,rail,'metal',.018,7,false)
    }
    b.pipe([p,y+.88,a.front],[p,y+.88-a.stairs*a.rise,a.front+a.going*a.stairs],.022,rail,'metal',.022,7,true)
  }
}

function entrance(b,m,e,p,l,r,foot,low){
  const a=fireSteps,base=a.deck-low
  const x=a.u,w=1.091,head=base+2.253
  const wall=(u,v,y,h)=>field(b,u,v,y,h,.009,white,'batten',[.865,.887,.973,.997])
  wall(l,x-w,foot,high)
  wall(x+w,r,foot,high)
  wall(x-w,x+w,foot,base)
  wall(x-w,x+w,head,high)
  field(b,l,x-w-.047,foot,3.322,.045,0x975933,'siding')
  field(b,.315,r,3.591,high-.097,.048,brown,'siding')
  lobby(b,m,e,p,x-w,x+w,base,head,true)
  band(b,4.021,7.293,4.026,2.517,2)
  band(b,1.108,6.458,1.791,.948,4)
  band(b,-1.216,.174,4.032,2.517,1)
  sill(b,-.521,5.358,1.418,.04,.102,white,.122)
  band(b,-6.953,-5.952,1.148,1.683,1)
  sill(b,-6.457,1.987,1.136,.049,.137,white,.128)
  sill(b,4.089,3.546,7.613,.106,.332,zinc,.141)
  sill(b,x,head+.094,3.178,.148,.627,zinc,.262)
  if(!b.level){
    b.label('GREY LYNN FIRE STATION',x,3.862,.092,6.104,.321,0x686662,white,'vinyl')
    for(const sign of [-1,1]){
      const z=x+sign*1.356
      b.box(z,1.716,.134,.112,.194,.136,graphite)
      b.box(z,1.766,.203,.096,.083,.021,0xe8d6bb,'archLantern')
    }
    b.box(x,head-.069,.313,.613,.047,.122,0xecdcc7,'archLantern')
  }
  stair(b,low)
}

function side(b,m,e,p,i,low){
  const l=-e.w*.5,r=-l
  const grade=t=>b.ground(e.cx+e.nz*t+.218*e.nx,e.cz-e.nx*t+.218*e.nz)-low+.139
  const foot=Math.min(grade(l),grade(r),grade(0))-.365
  const h=i>=3&&i<=5?wing:i>=9?door:high
  const bounds={left:l,right:r,base:foot,head:h,z:.012}
  if(i===7)return entrance(b,m,e,p,l,r,foot,low)
  if(i===9)return applianceFront(b,e,p,l,r,foot,h,bounds,grade)
  field(b,l,r,foot,h,.001,i===8?brown:white,i===8?'siding':'batten',[.613,.651,.867,.891])
  field(b,l,r,foot,.179,.018,ash,'plaster')
  if(i===4||i===5||i===10){
    for(let j=0,n=Math.round(e.w/4.587);j<n;j++){
      const c=e.w*((j+.5)/n-.5)
      band(b,c-1.177,c+1.177,h-1.542,.91,2)
    }
  }
}
export function greyLynnStation(b,m,p,lines,low){
  for(const [i,e] of lines.entries())b.at(e.cx,low,e.cz,e.yaw,()=>side(b,m,e,p,i,low))
  b.at(fireCourt.x,low,fireCourt.z,lines[9].yaw,()=>{
    hip(b,-5.71,5.737,-15.876,.044,door,6.264)
    hip(b,-21.861,-5.662,-19.084,2.869,high,8.121)
    hip(b,-29.611,-21.521,-16.139,1.466,wing,3.974)
    field(b,-5.726,5.749,door-.032,door,.022,zinc)
    b.box(-5.691,(door+high)*.5,-8.03,.112,high-door,15.919,white,'batten')
    b.box(-21.731,(wing+high)*.5,-7.361,.173,high-wing,17.543,white,'batten')
  })
  return true
}
