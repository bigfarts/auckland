// Wynyard marine yard. OSM 966971553 / 4 share the surveyed finger
// centreline bearing and the 2.75 m concrete pier elevation in marina.js.
// The 820C is shown idle with four sets of loose slings. Dimensions of
// the bogies, winches and reeving are estimates from the public views.
// https://oramsmarine.co.nz/superyacht/superyacht-services/facilities/820-tonne-travel-lift
// https://oramsmarine.co.nz/new-zealand/marine-services
// https://www.stratagroup.net.nz/commercial-engineering-projects-nz/orams-marine-auckland
// https://championdoor.com/en/news-media/videos/
import {frame,word} from './architecture-frame.js'

const axes=[355.17,-1836,.337],ox=axes[0],oz=axes[1],c=Math.cos(axes[2]),s=Math.sin(axes[2])
const rails=[102.27,119.675],pivots=[-38.98,-14.77],slings=[-42.713,-32.751,-22.924,-18.927]
const aqua=0x007999,teal=0x005979,powder=0x0987a2,iron=0x4b5358,black=0x252729
const alloy=0xa5acac,cable=0x595b58,white=0xf0f0e8,orange=0xd0711a
const normal=[0,1,0],along=[0,0,1]

// Old temporary site structures still occur in the footprint layer.
// The more recent 1m DSM has the four-bay hall over the old site sheds
// and open concrete in front. Remove the matching collision surfaces.
export function yardClearance(id){
  return id===3955056||id===3955093||id===3954616||id===3955055||
    id===3955050||id===3955051||id===3955052||id===3955053||id===3955074||id===3955075
}
export function liftWheels(x,z,r){
  const u=(x-ox)*c+(z-oz)*s
  if(u< -55-r||u> -.28+r)return false
  const v=(z-oz)*c-(x-ox)*s
  for(const lane of rails){
    const offset=lane===rails[0]?lane-v:v-lane
    if(Math.abs(offset-1.717)<r+.064)return true
    if(Math.abs(offset)>1.188+r)continue
    if(u> -30.585-r&&u< -24.938+r)return true
    for(const x of pivots)if(Math.abs(Math.abs(x-u)-2.487)<1.655+r)return true
  }
  return false
}
function centre(f,x,y,z,w,h,d,col){
  f.box(x,y-h*.5,z,w,h,d,col,col,true)
}
function cylinder(f,x,y,z,r,d,n,col,cap=col){
  const at=(j,t)=>[x+r*Math.sin(2*Math.PI*j/n),y-r*Math.cos(2*Math.PI*j/n),t]
  const ring=t=>Array.from({length:n},(_,i)=>at(i,t))
  const a=ring(z-d*.5),p=ring(z+d*.5)
  f.shell(a,p,col,cap)
  for(let i=2;i<n;i++)f.face(cap,a[0],a[i],a[i-1])
}
function bogie(f,x,z,detail){
  centre(f,x,4.679,z,7.222,1.245,2.346,aqua)
  centre(f,x,5.498,z,3.471,.628,2.222,teal)
  for(const d of [-1,1]){
    const u=x+2.487*d
    if(!detail)cylinder(f,u,1.635,z,1.572,2.216,f.far?8:12,black)
    else for(const t of [-1,1]){
      const v=z+t*.588
      cylinder(f,u,1.635,v,1.572,1.033,20,black,0x303233)
      cylinder(f,u,1.635,v+t*.533,.917,.111,14,iron)
      cylinder(f,u,1.635,v+t*.61,.754,.113,14,teal)
      cylinder(f,u,1.635,v+t*.701,.338,.139,10,aqua)
    }
    centre(f,u,3.647,z,1.072,.96,1.442,teal)
    centre(f,u,2.649,z,1.141,2.378,detail?.255:.661,aqua)
    if(!detail)continue
    for(const t of [-1,1]){
      const v=z+t*1.283
      f.line([u,1.594,v],[u,4.468,v],.364,aqua,.138)
      f.line([u-1.095*d,4.249,v],[u+.694*d,4.537,v],.569,powder,.168)
      cylinder(f,u,1.642,v,.301,.214,10,powder)
      const a=[u+1.55*d,4.081,v],p=[u+.521*d,5.242,v]
      f.line(a,p,.247,powder,.186)
    }
  }
}
function hoist(f,x,z,sign,detail){
  const v=z-sign*.912
  centre(f,x,20.238,v,2.189,.778,.72,teal)
  centre(f,x,15.247,v,1.156,.578,.762,aqua)
  centre(f,x,14.689,v,.371,.701,.42,iron)
  centre(f,x,14.309,v,1.342,.163,.588,orange)
  for(const t of [-1,1]){
    const a=[x+t*.793,20.363,v],p=[x+t*.419,15.473,v]
    if(detail){
      for(const delta of [-.14,.062,.246]){
        f.line([a[0],a[1],v+delta],[p[0],p[1],v+delta],.029,cable)
      }
      cylinder(f,p[0],15.272,v,.25,.761,8,powder)
      cylinder(f,a[0],20.328,v,.395,.824,10,iron,teal)
    }else f.strip(a,p,.088,cable,along)
  }
  if(f.far)return
  const foot=Math.max(-39.31,x)
  for(const t of [-1,1]){
    const a=[foot+t*.681,6.091,z],p=[foot+t*.681,21.365,z]
    f.line(a,p,.041,iron)
  }
  centre(f,foot,7.593,z,2.657,1.46,1.232,teal)
  cylinder(f,foot,7.967,z,.801,1.689,12,aqua,powder)
  cylinder(f,foot,21.161,z,.505,1.371,10,powder)
}
function sling(f,x,i,detail){
  const segments=detail?19:9
  const rise=10.422+.273*(i%3)
  const point=(j,offset)=>{
    // Heavy fabric strops hang nearly vertically below each shackle.
    const a=Math.PI*j/segments
    return [x+offset,14.314-rise*Math.sin(a),110.9725-7.7905*Math.cos(a)]
  }
  for(const dx of detail?[-.391,0,.391]:[0]){
    const w=detail?.159:.521
    for(let j=0;j<segments;j++){
      const a=point(j,dx-w),p=point(j+1,dx-w),q=point(j+1,dx+w),r=point(j,dx+w)
      const col=j===0||j===segments-1?0xb96523:j%3===0?0x414040:0x373837
      f.face(col,a,p,q,r)
      if(!f.far)f.face(col,r,q,p,a)
    }
  }
}
function guide(f,z,sign,detail){
  for(const t of [-1,1]){
    const v=z+1.496*t
    f.line([-54.871,.069,v],[-.33,.069,v],.159,0xc99d29,.15)
    f.strip([-54.787,.038,z+t*.597],[-.327,.038,z+t*.597],.951,0x787a75,normal)
    if(detail)f.line([-54.819,.149,v],[-.33,.149,v],.026,alloy,.102)
  }
  const v=z+1.717*sign
  if(!f.far){
    for(const h of [.626,1.109])f.line([-54.838,h,v],[-.396,h,v],.059,white)
    for(let j=0;j<=20;j++)f.line([-.396-j*2.722,0,v],[-.396-j*2.722,1.11,v],.059,white)
  }else f.strip([-54.838,1.109,v],[-.396,1.109,v],.151,white,along)
}
function travelLift(f,detail){
  for(const z of rails){
    const d=z===rails[0]?-1:1
    guide(f,z,d,detail)
    for(const x of pivots){
      bogie(f,x,z,detail)
      centre(f,x,13.296,z,1.813,14.467,1.672,aqua)
    }
    centre(f,-26.875,6.32,z,26.969,1.41,1.986,aqua)
    centre(f,-26.875,5.673,z,26.979,.213,2.187,teal)
    centre(f,-26.875,20.52,z,34.473,2.157,1.361,aqua)
    centre(f,-26.875,19.491,z,34.572,.146,1.476,teal)
    centre(f,-26.875,21.549,z,34.572,.124,1.476,powder)
    centre(f,-27.76,2.732,z,5.681,3.55,2.031,teal)
    centre(f,-27.76,4.987,z,3.536,1.619,1.786,iron)
    const outer=z+d*1.028
    f.glass(0x394957,0,4,1,[-27.75-2.471*d,2.906,outer],[-27.75+2.471*d,2.906,outer],
      [-27.75+2.471*d,4.18,outer],[-27.75-2.471*d,4.18,outer])
    for(const u of slings)hoist(f,u,z,d,detail)
    word(f,'ORAMS MARINE',[-26.963,19.934,z+d*.71],1.156,16.753,white,[d,0])
    if(f.far)continue
    for(const x of [-16.06,-15.221]){
      f.line([x,7.086,outer],[x,21.913,outer],.078,alloy)
    }
    for(let i=0;i<37;i++){
      const h=7.253+i*.403
      f.line([-16.051,h,outer],[-15.221,h,outer],.044,alloy)
    }
    for(let i=0;i<6;i++){
      const h=5.871+i*.114
      f.line([-37.878,h,outer],[-14.854,h,outer],.087,alloy)
    }
    for(const x of [-37.759,-34.893,-31.621,-27.871,-24.113,-20.538,-17.328,-15.49]){
      f.line([x,5.79,outer+d*.065],[x,6.578,outer+d*.065],.106,iron,.059)
    }
  }
  for(const [j,x] of slings.entries())sling(f,x,j,detail)
  centre(f,-14.789,20.337,110.977,1.776,2.336,17.568,0xd4d7d6)
  centre(f,-14.789,19.221,110.977,1.923,.161,17.596,alloy)
  for(const z of rails){
    const v=z+(z===rails[0]?2.894:-2.894)
    f.line([-14.789,16.622,z],[-14.789,19.53,v],.752,teal,1.45)
  }
}

function workshop(f,detail){
  const face=0xb3b7b8,seam=0x7e8587,panel=0xbfc3c5,screen=0x373e45
  const L=59.125,R=116.576,A=56.176,C=100.302,m=(A+C)*.5,w=(C-A)/4
  const roof=22.945,peak=24.951,h=20.424
  f.face(face,[R,-.828,A],[L,-.828,A],[L,roof,A],[R,roof,A],22)
  f.face(face,[L,-.828,C],[R,-.828,C],[R,roof,C],[L,roof,C],22)
  f.face(face,[R,-.828,C],[R,-.828,A],[R,roof,A],[R,roof,C],22)
  f.face(face,[L,h,A],[L,h,C],[L,roof,C],[L,roof,A])
  for(let i=0;i<4;i++){
    const a=A+w*i,b=a+w*.5,z=a+w
    f.face(panel,[L,roof,a],[L,roof,z],[L,peak,b])
    f.face(face,[R,roof,z],[R,roof,a],[R,peak,b],null,22)
    f.face(0xc9cdd0,[R,roof,a],[L,roof,a],[L,peak,b],[R,peak,b])
    f.face(0xb3b7bc,[L,roof,z],[R,roof,z],[R,peak,b],[L,peak,b])
    for(const x of [L,R]){
      f.line([x,roof,a],[x,peak,b],.194,panel)
      f.line([x,roof,z],[x,peak,b],.194,panel)
    }
    f.face(screen,[L-.04,22.513,b-.665],[L-.04,22.513,b+.665],[L-.04,23.881,b+.665],[L-.04,23.881,b-.665])
    if(detail)for(let j=1;j<10;j++){
      const y=22.543+j*.135
      f.line([L-.054,y,b-.65],[L-.054,y,b+.65],.044,seam)
    }
    f.box(R+.017,-.693,a+.136,.169,23.553,.288,iron)
    if(f.far)continue
    for(let j=1;j<8;j++){
      const y=j*3.17
      f.strip([R+.036,y,a],[R+.036,y,z],.051,seam,[1,0,0])
    }
    for(let j=0;j<10;j++){
      const y=1.091+j*2.157,v=a+1.36+7.533*((i*97+j*53)%11)/11,r=j%3===0?.19:.091
      f.face(j%4===2?white:seam,[R+.043,y,v+r],[R+.043,y,v-r],[R+.043,y+r*2,v-r],[R+.043,y+r*2,v+r])
    }
  }
  for(const a of [A,m,C]){
    f.box(L+.31,-.701,a,1.343,h+.703,.864,face)
    f.box(L-.423,-.283,a,.158,20.768,.384,panel)
    if(a===C)continue
    const u=a+.436,v=a+2*w-.436
    const plane=(x,y,t,col)=>f.face(col,[x,y,u],[x,y,v],[x,t,v],[x,t,u])
    plane(L+.671,-.63,h,0x22262b)
    plane(L+.547,.144,h-.659,panel)
    f.line([L,h-.21,u],[L,h-.21,v],.495,screen,1.124)
    if(!f.far){
      for(let j=1;j<23;j++){
        const y=j*.861
        f.strip([L+.522,y,u],[L+.522,y,v],.066,0x9d9fa3,[-1,0,0])
        if(detail)f.strip([L+.521,y+.061,u],[L+.521,y+.061,v],.042,0xd2d3d3,[-1,0,0])
      }
      for(const z of [u+.148,v-.148]){
        f.line([L-.372,.131,z],[L-.372,2.009,z],.096,0xe9941e)
      }
      f.line([L+.454,.181,u],[L+.454,.181,v],.128,screen)
    }
  }
  for(const s of [-1,1]){
    const z=s===1?C:A,v=z+s*.077
    f.line([L,roof,z],[R,roof,z],.168,seam,.341)
    f.line([L,.743,z],[R,.743,z],1.117,seam,.095)
    for(let j=1;j<12;j++){
      const x=L+j*(R-L)/12
      if(j%4===0)f.box(x,-.466,v,.245,23.488,.257,seam)
      else if(!f.far)f.strip([x,.74,v],[x,roof,v],.04,seam,[0,0,s])
    }
    if(!f.far){
      const x=s===1?L+5.55:R-5.55
      f.box(x,.047,v,1.286,2.381,.196,screen)
      f.box(x,2.188,v,.668,.421,.201,panel)
      f.box(x,2.748,z+s*.575,2.497,.174,1.372,seam,panel,true)
      for(let j=0;j<31;j++){
        const t=L+1.336+j*1.829
        f.strip([t,.697,v],[t,roof,v],.071,0xa5a7aa,[0,0,s])
      }
    }
  }
}
export function orams(b){
  travelLift(frame(b,axes,2.75),b.level<2)
  workshop(frame(b,axes,3.009),b.level<2)
}
