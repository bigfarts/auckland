// Port of Auckland, Fergusson terminal. Narrow measured "building"
// outlines crossing the yard are elevated reefer power and access racks.
// The surveyed generator bank, substation and Konecranes service containers
// remain distinct from the mobile freight. LINZ BA32_1000_3507 / 3607.
// https://www.poal.co.nz/sites/default/files/2024-08/Port%20Information%20Handbook%20Nov%2023.docx.pdf
import {corners,edges} from './roofs.js'
import {frame,word} from './architecture-frame.js'

const chalk=0xd2d1c8,light=0xe2e0d7,aluminium=0x9aa2a3,metal=0x747e7e,slate=0x555d60
const black=0x2f3536,door=0x798183,brass=0xdaa439,grey=0xbabbb6

export function reefer(id){
  return id>=-952188659&&id<=-952188656||id>=-1050249814&&id<=-1050249812
}

function projected(b,m,y){
  const sides=edges(corners(m.r[1],m.s))
  const e=sides.reduce((a,q)=>q.w>a.w?q:a)
  const w=e.w,d=sides.reduce((n,q)=>Math.min(n,q.w),Infinity)
  const f=frame(b,[m.x,m.z,-e.yaw],y)
  return {f,w,d,e}
}
function serviceRack(b,m){
  const {id}=m
  const {f,w,d,e}=projected(b,m,3.29)
  const south=id===-952188658
  const high=id>=-952188659&&id<=-952188656&&!south
  const levels=high?[2.806,5.648,8.437,11.314]:south?[3.244]:[2.644,5.372]
  const top=levels.at(-1),length=w-.261
  const n=Math.max(3,Math.round(w/8.767))
  const span=length/n
  const detail=b.level<2
  for(const y of levels){
    f.box(0,y-.177,0,w,.229,d,metal,aluminium,!f.far)
    if(f.far)continue
    for(const t of [-1,1]){
      const z=t*(d*.5-.084)
      f.line([-length*.5,y+1.004,z],[length*.5,y+1.004,z],.068,grey)
      if(detail)f.line([-length*.5,y+.591,z],[length*.5,y+.591,z],.039,aluminium)
      if(!detail)continue
      for(let i=0;i<n;i++){
        const x=span*(i+.5)-length*.5
        f.line([x,y,z],[x,y+1.029,z],.052,metal)
        for(const u of [-1,1]){
          f.box(x+u*1.238,y+.071,z,.399,.471,.207,slate,aluminium)
          f.box(x+u*1.238,y+.197,z+.094*t,.256,.276,.033,0x626b76)
        }
      }
    }
  }
  for(let i=0;i<=n;i++){
    const x=span*i-length*.5
    for(const t of [-1,1]){
      const z=t*(d*.5-.104)
      if(f.far){
        f.strip([x,-.258,z],[x,top+.059,z],.254,metal,[0,0,t])
      }else{
        f.line([x,-.452,z],[x,top+1.016,z],.173,aluminium)
        f.line([x,-.261,z],[x,1.178,z],.227,brass)
        if(detail)f.line([x,.571,z],[x,.792,z],.239,black)
      }
      if(!i||i%4)continue
      for(const y of levels){
        if(f.far)f.strip([x-span,y-2.727,z],[x,y,z],.163,slate,[0,0,t])
        else f.line([x-span,y-2.727,z],[x,y,z],.097,metal)
      }
    }
    if(!f.far){
      b.at(m.x,3.29,m.z,e.yaw,()=>{
        for(const t of [-1,1])b.hit(x,(d*.5-.104)*t,.218,.218)
      })
    }
  }
}
function prefab(b,m){
  const {id}=m,gen=id>=-1153134791&&id<=-1153134789
  const {f,w,d}=projected(b,m,m.r[2]*.1)
  const height=gen?2.681:2.64
  const stacked=id===-1153134792||id===-1153134793
  const paint=gen?0xd0a653:id===-1153134795?0x4b6372:id===-1153134794?metal:chalk
  for(let i=0;i<(stacked?2:1);i++){
    const y=i*height
    f.box(0,y-(i?.035:.494),0,w,height+(i?.013:.468),d,paint,grey)
    if(f.far)continue
    for(const t of [-1,1]){
      const z=d*t*.5,x=w*t*.5
      f.box(0,y+height-.104,z,w,.143,.09,slate)
      f.box(0,y+.034,z,w,.141,.097,slate)
      for(const side of [-1,1])f.box(x,y,side*z,.143,height,.129,aluminium)
      if(b.level<2)for(let k=0;k<w-.337;k+=.268){
        const a=k-w*.5+.191
        f.strip([a,y+.186,z+.018*t],[a,y+height-.278,z+.018*t],.121,gen?0xb1934b:0x959a97,[0,0,t])
      }
      if(gen){
        f.box(x,y+.354,0,.077,1.811,d*.842,black)
        for(let j=0;j<9;j++)f.box(x+t*.047,y+.471+j*.19,0,.134,.058,d*.866,metal)
        f.box(0,y+height-.061,0,.376,.584,.397,slate)
      }else{
        f.box(x,y+.193,0,.096,2.198,d-.274,grey)
        for(const side of [-1,1])f.box(x+t*.069,y+.151,d*side*.274,.071,2.286,.059,slate)
      }
      if(stacked&&i){
        const width=w*.466
        f.box(0,y+.91,z,width,1.072,.159,slate)
        f.glass(0x3d575c,0,4,1,[-t*width*.496,y+.949,z+t*.096],[t*width*.496,y+.949,z+t*.096],
          [t*width*.496,y+1.941,z+t*.096],[-t*width*.496,y+1.941,z+t*.096])
      }
      if(id===-1153134792&&!i)word(f,'KONECRANES',[0,1.042,z+.097*t],.493,5.483,black,[t,0])
    }
  }
}
function substation(b){
  const f=frame(b,[2977.34,-1208.54,.3387],3.274)
  f.box(18.055,-.432,10.326,36.101,3.839,8.634,0xc0bbae,0xb6b5b0)
  f.box(35.612,-.421,6.833,6.794,3.108,13.537,grey,metal)
  f.box(17.994,3.364,10.338,36.569,.117,9.008,metal,grey)
  for(const u of [2.651,6.392,13.533,22.037,33.899]){
    f.box(u,3.434,9.867,.492,.367,.427,aluminium)
    if(f.far)continue
    f.box(u,-.072,14.661,2.817,2.694,.158,slate)
    for(let j=0;j<11;j++)f.box(u,.308+j*.189,14.738,2.561,.084,.079,door)
  }
}
function office(b){
  // 1 Sunderland Street. The heights resolve a deep, lower entrance
  // wing, repeated rooflights and the service tower on the northern side.
  const f=frame(b,[3148.66,-1093.95,.3279],3.174)
  const L=10.293,R=73.174,A=6.508,C=38.105
  const eave=10.598,ridge=11.971
  f.box(42.068,-.668,21.111,80.557,4.369,33.569,grey,0xb5b5ac)
  f.box(85.846,-.474,10.605,18.663,3.918,18.112,aluminium,grey)
  f.box(76.844,3.644,22.417,7.601,3.789,30.891,chalk,grey)
  f.box(36.738,-.596,3.928,31.525,15.273,8.161,grey,0xc7c9c3)
  f.box(36.723,14.539,3.793,32.302,.286,8.813,aluminium,0xd1d0c8)
  f.box(40.803,3.496,21.769,58.896,7.129,27.712,slate)
  function wall(x,z,u,v,n){
    f.glass(0x42535a,1,n,2,[x,3.638,z],[u,3.638,v],[u,eave,v],[x,eave,z])
    for(const y of [3.771,7.197,eave]){
      f.line([x,y,z],[u,y,v],.693,grey,.418)
    }
    const post=Math.ceil(n/4)
    for(let i=0;i<=post;i++){
      if(f.far&&i%2)continue
      const a=x+(u-x)*i/post,c=z+(v-z)*i/post
      f.line([a,3.378,c],[a,eave,c],.262,chalk)
    }
  }
  wall(R,A,L,A,37)
  wall(L,C,R,C,37)
  wall(L,A,L,C,17)
  wall(R,C,R,A,17)
  const n=5
  for(let i=0;i<n;i++){
    const a=A+(C-A)*i/n,v=A+(C-A)*(i+1)/n
    f.face(i%2?0xc9cac7:0xbbbebb,[R,eave,a],[L,eave,a],[L,ridge,v],[R,ridge,v])
    f.glass(0x586269,0,32,1,[L,eave,v],[R,eave,v],[R,ridge,v],[L,ridge,v])
    f.face(chalk,[L,eave,a],[L,eave,v],[L,ridge,v])
    f.face(grey,[R,eave,v],[R,eave,a],[R,ridge,v])
    if(!f.far){
      f.line([L,ridge,v],[R,ridge,v],.117,aluminium)
      for(let j=0;j<7;j++){
        const u=L+j*8.971
        f.line([u,eave,a],[u,ridge,v],.087,grey)
      }
    }
  }
  for(const x of [15.933,28.618,60.087,69.543]){
    f.box(x,11.052,31.406,1.34,1.477,.94,aluminium)
  }
  if(!f.far){
    f.box(42.04,3.118,38.909,63.852,.221,2.831,metal,grey,true)
    for(let j=0;j<12;j++){
      const x=L+1.471+5.44*j
      f.glass(0x425353,0,3,1,[x,.476,37.987],[x+3.178,.476,37.987],[x+3.178,3.139,37.987],[x,3.139,37.987])
      f.line([x,-.617,39.798],[x,3.185,39.798],.122,slate)
    }
    f.box(42.057,6.733,38.394,18.909,1.248,.194,0x294153)
    word(f,'PORT OF AUCKLAND',[42.057,6.972,38.541],.728,14.078,light,[1,0])
  }
}
export function portService(b,m){
  const {id}=m
  if(id===3947388)office(b)
  else if(id===3947377)substation(b)
  else if(reefer(id))serviceRack(b,m)
  else if(id>=-1153134796&&id<=-1153134789||id===-1323824098||id===-1153134863||
    id===-1323824089||id===-1323824090||id===-1153134822)prefab(b,m)
  else return false
  return true
}
