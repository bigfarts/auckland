// Hiwa Recreation Centre, 310. The folded silver bands, projecting
// first floor, sloping sports cage and athletics loop follow the 2024
// laser envelope and Warren and Mahoney / MJMA photographs and plans.
// https://www.thermosash.co.nz/project-gallery/education/university-of-auckland-recreation-and-wellness-centre-hiwa/
// https://cdn.architecturenow.co.nz/articles/student-body-building/
import {word} from './architecture-frame.js'
import {bleachers} from './university-science-hiwa.js'
import {weightRoom} from './university-science-gym.js'
import {west,east,north,south,gym,northGym,southGym,openings} from './university-science-hiwa-plan.js'
import {world,walls,elevation,rectangle,roof,duct,slate,silver,steel,black,ivory} from './university-science-parts.js'

const a=-146.521,b=-69.806,left=-48.907,right=1.584,middle=(left+right)/2
const joint=-104.163,first=50.221,court=67.681,track=72.792,header=76.561
const frame=0x47565b,sky=0x3c6072,smoke=0x30393e,cap=0x9c9e9a,steelLight=0xc5ced1
const university=0x152f56

function sheet(f,e,p,q,base,t,d,h,col){
  const A=e.at(p,base,d),B=e.at(q,base,h),C=e.at(q,t,h),D=e.at(p,t,d)
  if(f.coarse)f.face(col,A,B,C,D,25)
  else{
    const pt=([u,y,v])=>{const [x,z]=world(u,v);return [x,y,z]}
    f.b.face('hiwaSteel',col,pt(A),pt(B),pt(C),pt(D),[p,base,q,base,q,t,p,t])
  }
}

// Fold pitch in the two directions differs by 4%. Near windows have
// both a side and a short return. Most of the opaque area is a single
// series of alternating facets with a darker standing seam.
function wrap(f,e,l,r,y,t,n,closed,reverse=false){
  const w=(r-l)/n
  const pattern=[0,1,2,3,4,3,2,1,0,1,0,2,3,4,2,0]
  const palette=[0xbcc2c3,0x9fa8ad,0xbdc2c1,0xa7aba9,0xcbd0ce]
  const protrude=[.043,.184,.098,.229,.122]
  if(f.far){
    if(closed)e.panel(l,r,y,t,.07,cap,25)
    else for(let i=0;i<n;i+=2)e.panel(l+i*w,l+i*w+.367,y,t,.09,steel)
    return
  }
  for(let i=0;i<n;i++){
    const x=l+i*w,code=pattern[i%pattern.length],next=pattern[(i+1)%pattern.length]
    const c=palette[code],d=protrude[code]
    if(closed){
      sheet(f,e,x,x+w,y,t,d,protrude[next],c)
      if(!f.coarse&&i%4===1)e.panel(x,x+.017,y,t,d+.01,0x797d7c)
    }else{
      const deep=.314+d,slope=reverse?-1:1
      const p=x+w*.5
      const shift=slope*(.089+.014*(i%3))
      sheet(f,e,p,p+shift,y,t,-.363,deep,c)
      sheet(f,e,p+shift,p+shift+.13,y,t,deep,deep,steelLight)
      if(!f.coarse)sheet(f,e,p+shift+.13,p+.144,y,t,deep,-.363,0x8c969e)
    }
  }
}
function title(f,side){
  if(f.coarse)return
  const x=side===1?right+.404:left-.404
  const dir=[0,-side]
  const z=-137.476
  const lines=[['UNIVERSITY OF',70.932,.984],['AUCKLAND',68.946,1.473],['WAIPAPA TAUMATA RAU',67.472,.712]]
  for(const [words,y,h] of lines)word(f,words,[x,y,z],h,13.867,university,dir)
}
function flank(f,side){
  const east=side>0,x=east?right:left
  const face=(u,v)=>east?elevation(f,[x,v],[x,u]):elevation(f,[x,u],[x,v])
  const wall=face(a,b)
  const wing=face(a,joint),hall=face(joint,b)
  const gap=face(-115.316,-101.477)
  wall.pane(0,wall.w,first,66.449,-.371,sky,62,4,0,45)
  wing.pane(0,wing.w,66.432,73.287,-.371,0x3c5359,33,2,1,47)
  hall.panel(0,hall.w,66.377,court+.357,-.181,frame,25)
  for(const y of [first,57.39,66.37])wall.panel(0,wall.w,y-.066,y+.091,-.036,smoke)
  const opaque=(u,v,y,t,n)=>{const e=face(u,v);wrap(f,e,0,e.w,y,t,n,true)}
  const fins=(u,v,y,t,n)=>{const e=face(u,v);wrap(f,e,0,e.w,y,t,n,false,!east)}
  opaque(a,-115.316,66.418,73.287,31)
  opaque(-139.317,-125.656,57.36,66.467,15)
  fins(a,-139.317,57.36,66.47,7)
  fins(-125.657,-115.316,57.36,66.47,11)
  fins(-101.477,b,57.358,66.432,32)
  opaque(a,-123.203,54.018,57.391,24)
  fins(-123.203,-115.316,51.722,57.391,8)
  fins(-101.477,-94.03,51.722,57.391,8)
  opaque(-94.03,b,51.722,57.391,24)
  wrap(f,gap,0,gap.w,51.701,73.271,13,false,!east)
  gap.pane(0,gap.w,66.381,73.104,-.376,0x304e5d,11,2,1,84)
  if(!f.coarse){
    for(const y of [53.405,58.458,63.256,68.157])gap.bar(0,y,gap.w,y,-.207,.333,steel,.247)
    for(let j=0;j<4;j++){
      const y=53.612+4.631*j
      f.strip(gap.at(j%2===0?1.59:11.573,y,-.119),gap.at(j%2===0?11.573:1.59,y+4.273,-.119),.132,steelLight,gap.n,25)
    }
  }
  const foot=face(a,-123.203)
  // Sloping edge above the V braces.
  const at=(p,y)=>foot.at(east?foot.w-p:p,y,0)
  const pts=[at(0,54.018),at(foot.w,51.721),at(foot.w,54.019),at(0,54.065)]
  if(east)pts.reverse()
  f.face(steel,...pts,25)
  wall.panel(0,wall.w,first-.059,first+.072,.058,0x8f9393,25)
  title(f,side)
}
function ends(f,north){
  const x=north?a:b
  const e=north?elevation(f,[right,x],[left,x]):elevation(f,[left,x],[right,x])
  const top=north?73.22:66.38
  e.pane(0,e.w,51.751,top,-.391,sky,42,north?5:4,0,68)
  if(north){
    wrap(f,e,0,e.w,66.361,top,51,true)
    wrap(f,e,6.846,e.w-6.046,54.089,66.377,39,true)
    for(const [p,q] of [[0,6.846],[e.w-6.046,e.w]])wrap(f,e,p,q,54.089,66.373,6,false)
    e.panel(0,e.w,51.837,54.084,-.015,frame)
  }else{
    wrap(f,e,0,e.w,51.742,57.333,49,true)
    wrap(f,e,0,e.w,57.385,61.784,49,false)
    // The upper truss leans back to make room between 301 and Hiwa.
    f.face(0x8e9592,[left,61.704,b],[right,61.704,b],[right,court,-72.182],[left,court,-72.182],25)
    if(!f.far)for(let j=0;j<20;j++){
      const x=left+j*(right-left)/20
      f.strip([x,61.779,b+.019],[x,court,-72.156],.081,steel,e.n,25)
    }
  }
}
function braces(f){
  for(const [u,dx,ground] of [[-1.324,1,42.32],[-45.538,-1,45.259]]){
    for(let i=0;i<openings.length;i++){
      const z=openings[i],y=ground+(z+141.63)*(dx===1?.028:.008)
      const topZ=i===0?5.227:5.96
      const height=z< -123?53.096:51.715
      f.box(u,y-.131,z,.87,.378,.937,steel)
      for(const sign of [-1,1]){
        const a=[u,y+.129,z],c=[u+dx*1.126,height,z+sign*topZ]
        f.line(a,c,.805,0xd8d9d4,.714)
        if(!f.coarse)f.line([u+dx*.412,y+.122,z],[u+dx*1.568,height,z+sign*topZ],.057,0xdedfda)
      }
    }
  }
}
function podium(f){
  bleachers(f)
  weightRoom(f)
  const canopy=rectangle(left,a,right,b)
  const rim=rectangle(left+.083,a+.048,right-.083,b-.048)
  roof(f,canopy,first,0x999e9e,true)
  for(const edge of walls(f,rim))edge.panel(0,edge.w,first,51.773,0,0x566369,25)
  // Recessed north return, studios and utility rooms.
  const bays=[
    [[east,north],[west,north]],
    [[west,south],[-45.167,south]],
    [[-45.167,south],[-45.167,-71.451]],
    [[-45.167,-71.451],[gym,-71.451]],
    [[gym,-71.451],[gym,southGym]]
  ]
  for(const [a,b] of bays){
    const e=elevation(f,a,b)
    e.panel(0,e.w,37.832,42.693,-.061,frame,22)
    e.pane(0,e.w,42.686,50.235,-.074,0x314c55,Math.max(2,Math.round(e.w/1.932)),2,1,32)
    if(!f.coarse)e.posts(0,e.w,43.081,50.143,Math.ceil(e.w/3.784),.052,.092,black)
  }
  if(f.coarse){
    const edge=elevation(f,[east,northGym],[east,south])
    edge.pane(0,edge.w,42.033,50.169,.021,sky,5,2,1)
  }
  braces(f)
  if(!f.coarse){
    // Backlit edge above the recessed street and plaza entrances.
    for(const x of [right-.341,left+.341]){
      const e=elevation(f,[x,-145.752],[x,-114.213])
      f.strip(e.at(0,first-.023),e.at(e.w,first-.023),.089,0xfff4da,[0,-1,0],21)
    }
    for(let j=0;j<5;j++){
      const z=-116.869-j*6.621
      f.light(-1.957,first-.08,z,.125,2.514,42.857)
      f.light(-45.759,first-.08,z,.127,2.519,45.236)
    }
  }
}

function oval(f,y,d){
  const r=7.872-d,x=middle,z=(a+joint)*.5
  const l=16.847,b=12.357
  const points=[]
  for(let j=0;j<4;j++)for(let k=0;k<=7;k++){
    const t=(j+k/7)*Math.PI*.5
    const u=(j===0||j===3?1:-1)*l,v=(j===0||j===1?1:-1)*b
    points.push([x+u+r*Math.cos(t),y,z+v+r*Math.sin(t)])
  }
  for(let k=0;k<points.length;k++)f.strip(points[(k+1)%points.length],points[k],.071,ivory,[0,1,0])
}
function courtCage(f){
  const rail=0xd0d3d0,top=-76.088
  const corners=rectangle(-48.13,-145.12,.372,-72.967)
  const e=walls(f,corners)
  f.box(middle,67.214,(joint-72.19)*.5,right-left,court-67.214,-72.19-joint,frame,0x82904f)
  f.box(middle,71.849,(a+joint)*.5,right-left,track-71.849,joint-a,frame,0x66866b)
  for(const [i,side] of e.entries()){
    const y=i===2?track:court
    const n=i%2?16:11
    side.bar(0,header,side.w,header,0,.171,rail)
    side.bar(0,72.903,side.w,72.903,0,.183,rail)
    if(f.far)continue
    for(let k=0;k<=n;k++){
      const u=k*side.w/n
      if(i===0){
        f.line(side.at(u,y),side.at(u,header,top+72.967),.232,rail)
      }else{
        const [,,z]=side.at(u,y)
        const bottom=z<joint-.027?track:y
        side.bar(u,bottom,u,header,0,.156,rail)
        if(!f.coarse&&k>0){
          f.strip(side.at(u,header),side.at((k-1)*side.w/n,bottom),.032,steel,side.n)
        }
      }
    }
    if(!f.coarse)side.bar(0,74.684,side.w,74.684,0,.074,rail)
  }
  if(f.far)return
  for(let i=0;i<=6;i++){
    const x=-48.109+i*8.071
    f.line([x,header-.095,joint-1.28],[x,header-.095,top],.39,rail,.183)
  }
  for(let j=0;j<=8;j++){
    const z=joint+j*(top-joint)/8
    f.box(middle,header-.055,z,48.602,.109,.157,silver)
  }
  const white=0xd9dfd4,y=court+.013
  for(const x of [-38.457,-23.773,-9.089]){
    const z=-88.628
    const ring=rectangle(x-5.245,z-12.779,x+5.245,z+12.779)
    for(const side of walls(f,ring))f.strip(side.at(0,y),side.at(side.w,y),.069,white,[0,1,0])
    for(const d of [-6.388,6.388])f.strip([x-5.268,y,z+d],[x+5.268,y,z+d],.078,white,[0,1,0])
    f.strip([x,y,z-6.388],[x,y,z+6.388],.078,white,[0,1,0])
    if(!f.coarse){
      const side=elevation(f,[x-5.517,z],[x+5.517,z])
      side.panel(0,side.w,y+.198,y+.923,.034,0x293534,26)
      side.bar(0,y+.938,side.w,y+.938,.027,.036,black)
      side.posts(0,side.w,y,y+.995,1,.048,.074,slate)
    }
  }
  for(let j=0;j<3;j++)oval(f,track+.023,.184+j*.915)
}
function penthouse(f){
  const blackGrey=0x424949
  f.box(middle,72.69,-122.097,22.352,3.758,30.633,0x535a5c,blackGrey)
  f.box(middle,76.315,-114.664,22.376,1.084,15.411,0x555b5b,blackGrey)
  if(f.far)return
  for(const x of [-30.106,-24.814,-18.064])duct(f,x,-130.051,76.417,2.68,8.876,1.791,silver)
  f.box(middle,77.411,-113.341,12.76,1.185,4.115,0x66584a,0x6d6859)
  if(f.coarse)return
  for(const [u,v] of [[-5.13,-117.77],[-5.13,-123.39],[-5.13,-128.12],[-39.74,-121.55],[-39.74,-126.377]]){
    f.box(u,track+.028,v,1.617,.582,1.863,0x834e35,0xa8613a)
  }
}
export function hiwa(f){
  podium(f)
  flank(f,1)
  flank(f,-1)
  ends(f,true)
  ends(f,false)
  courtCage(f)
  penthouse(f)
}
