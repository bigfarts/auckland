// Te Atatū Peninsula Library and Community Centre. The 2024 overflight
// resolves the two meeting-house volumes, glass reading room, high hall
// and the transverse dormers. Separate daylight screens from their glazing.
// https://mollerarchitects.com/project/te-atatu-peninsula-community-centre-library
// https://architecturenow.co.nz/articles/te-atatu-peninsula-library-and-community-centre/
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,sill,lobby} from './architecture-public-foyer.js'
import {readingBay} from './architecture-public-reading.js'
import {teAtatu as library} from './architecture-public-walk.js'

const white=0xe8e8df,grey=0xb5b9bb,steel=0x54595c,dark=0x334045
const coral=0xc24829,umber=0x9a361e,concrete=0xb7b2a5,roof=0x626664
const room=5.964,veranda=5.606,low=4.818,upper=7.947,ridge=10.48

function wall(b,l,r,y,h,c=concrete,z=.003){
  field(b,l,r,y,h,z,c,b.level>1?'far':'plaster',[.628,.628,.918,.918])
}

function curtain(b,l,r,y,h,seed=52){
  const n=Math.max(1,Math.round((r-l)/1.716))
  field(b,l,r,y,h,.026,dark)
  elevation(b,l+.031,y+.026,r-.031,h-.024,.047,1,seed,0x46555a,1,n,.452)
  if(b.level>1)return
  for(let i=0;i<=n;i++)sill(b,l+(r-l)*i/n,(y+h)*.5,.062,h-y,.127,steel,.088)
  for(const v of [y,h])sill(b,(l+r)*.5,v,r-l,.077,.107,steel,.097)
}

function canvas(b,l,r,y,h,z){
  if(b.level>1)return
  const colors=[0x819992,0xbab2a4,0xd3cdb0,0x668b8e,0xa4694f,0x3e555e,0x6c5147]
  const cols=Math.round((r-l)/.843),rows=6,w=(r-l)/cols,step=(h-y)/rows
  for(let i=0;i<cols;i++){
    const x=l+i*w
    const post=i%4===0
    if(post)sill(b,x,(y+h)*.5,.084,h-y,.191,steel,z-.11)
    for(let j=0;j<rows;j++){
      const a=y+j*step,t=Math.sin(i*.66+j*.764)
      const color=colors[(i+3*j+Math.round(3+3*t))%colors.length]
      const d=z+t*.116
      const A=[x,a,z],B=[x+w,a,d],C=[x+.765*w,a+step*.947,z+.018],D=[x+.163*w,a+step*.893,d+.05]
      if(b.level)b.face('paint',color,A,B,C,D)
      else{
        const P=[x+.413*w,a+step*.482,d+.093]
        b.face('paint',shade(color,.812),A,B,P)
        b.face('paint',color,B,C,P)
        b.face('paint',shade(color,.973),C,D,P)
        // Vary the perforation to keep some of the glazing visible.
        if((i+2*j)%3!==1)b.face('paint',shade(color,.693),D,A,P)
      }
    }
  }
  for(const v of [y,h])sill(b,(l+r)*.5,v,r-l,.075,.154,steel,z-.077)
}

function bookWing(b,m,e,p,l,r,foot){
  const y=.157,head=3.759
  wall(b,l,r,foot,y,steel)
  const left=l+2.256,right=r-.427
  wall(b,l,left,y,room,white)
  wall(b,right,r,y,room,dark)
  readingBay(b,m,e,p,left,right,y,head,steel,1)
  curtain(b,left,right,head,room-.054,137)
  if(b.level>1)return
  const count=7,step=(right-left)/count
  // Trusses are seen through the top-lit north wall. Keep their feet at
  // the wall, clear of the public path outside the reading room.
  for(let i=0;i<count;i++){
    const x=left+step*i
    b.line(x,y,.145,x+step*.5,head,.145,.148,.127,white)
    b.line(x+step*.5,head,.145,x+step,y,.145,.148,.127,white)
    b.box(x+step*.5,(y+room)*.5,.146,.062,room-y,.091,steel)
  }
  const width=r-l+1.996,c=(r+l)*.5+.775
  b.box(c,veranda+.196,.694,width,.417,1.526,white,'plaster')
  b.box(c,room+.148,1.444,width+.014,.416,.096,coral)
  b.box(c,room+.365,1.442,width+.011,.033,.111,umber)
  const pitch=.253,from=y+2.174
  for(let j=0;j<13;j++){
    const v=from+j*pitch,d=.282+j*.065
    if(b.level)field(b,left,right,v,v+.079,d,grey)
    else b.box((left+right)*.5,v,d,right-left,.072,.202,grey,'metal',.442)
  }
  const supports=21
  for(let i=0;i<=supports;i++){
    const x=left+(right-left)*i/supports
    b.line(x,from-.042,.27,x,veranda,1.116,.042,.055,steel)
    if(!b.level)b.line(x,3.082,.057,x,3.082,.47,.051,.049,steel)
  }
}

function entrance(b,m,e,p,l,r,foot){
  const y=-.075,top=3.413
  const glassEnd=-8.147,mark=-5.447,libraryEnd=2.03,centre=8.737
  wall(b,l,r,foot,y,steel)
  readingBay(b,m,e,p,l,glassEnd,y,top,steel,2)
  curtain(b,l,glassEnd,top,room)
  wall(b,glassEnd,libraryEnd,top,room,coral)
  wall(b,glassEnd,mark,y,top,coral)
  lobby(b,m,e,p,mark,-3.269,y,top,true)
  curtain(b,-3.269,libraryEnd,y,top)
  wall(b,libraryEnd,centre,top,room,white)
  lobby(b,m,e,p,libraryEnd,centre,y,top,true)
  curtain(b,libraryEnd+.087,centre-.106,top,veranda)
  wall(b,centre,r,y,room)
  if(b.level<2){
    const words=['TE ATATŪ','PENINSULA','TE PĀTAKA KŌRERO','LIBRARY']
    for(let j=0;j<words.length;j++){
      const w=j===2?.218:.366
      b.label(words[j],-6.793,3.104-j*.388,.074,Math.min(2.562,words[j].length*.226),w,white,coral,'vinyl')
    }
    const names=['TE ATATŪ','PENINSULA','COMMUNITY','CENTRE']
    for(let j=0;j<names.length;j++){
      b.label(names[j],9.814,3.128-j*.361,.077,2.061,.321,dark,concrete,'vinyl')
    }
  }
  if(b.level>1)return
  b.box(.003,veranda+.189,1.101,e.w+.287,.396,2.253,white,'plaster')
  b.box(-.006,veranda+.185,2.234,e.w+.34,.464,.092,white)
  b.box(-2.912,room+.171,2.233,16.701,.389,.101,coral)
  b.box(8.098,room+.171,2.232,5.331,.382,.108,grey)
  b.box(.004,room+.381,2.234,e.w+.346,.038,.134,grey)
  const posts=library.posts
  for(let i=0;i<posts.length;i++){
    const u=posts[i],v=library.column
    const y=b.ground(e.cx+e.nz*u+e.nx*v,e.cz-e.nx*u+e.nz*v)-19.694
    for(const sign of [-1,1]){
      const width=i===0&&sign<0?.441:1.093
      b.pipe([u,y,v],[u+width*sign,veranda,v],.049,white,'paint',.05,7,false)
    }
    b.box(u,y+.131,v,.171,.261,.159,grey)
  }
  for(let j=0;j<11;j++){
    const v=3.269+j*.201
    sill(b,5.38,v,6.921,.082,.164,grey,.27)
  }
  if(b.level)return
  for(let i=0;i<11;i++){
    const x=l+(i+.5)*e.w/11
    b.box(x,veranda-.014,1.146,.11,.019,.128,0xffedd2,'archLantern')
  }
}

function meetingWing(b,m,e,p,l,r,foot){
  const head=3.229
  wall(b,l,r,foot,.163,steel)
  const gaps=6,w=(r-l)/gaps
  for(let i=0;i<gaps;i++){
    const x=l+i*w
    if(i===0||i===3)wall(b,x,x+w,.163,head)
    else curtain(b,x,x+w,.163,head,97+i)
  }
  curtain(b,l,r,head,upper,128)
  canvas(b,l+.16,r-.139,head+.031,upper-.167,.359)
  if(b.level>1)return
  b.box(0,head+.113,.891,e.w+.108,.253,1.907,white,'plaster')
  b.box(0,head+.157,1.836,e.w+.199,.321,.108,steel)
  b.box(0,upper-.095,.184,e.w+.069,.214,.618,steel)
}

function highHall(b,m,e,p,l,r,foot,i){
  const high=i===2||i===3||i===4
  const h=high?ridge:low
  const y=.179
  const transition=l+11.904
  if(i===5){
    wall(b,l,-3.736,foot,h)
    wall(b,3.614,r,foot,h)
    wall(b,-3.736,3.614,foot,.172)
    wall(b,-3.736,3.614,3.363,h)
  }else if(i===2){
    wall(b,l,transition,foot,upper)
    wall(b,transition,r,foot,h)
  }else wall(b,l,r,foot,h)
  if(i===2){
    for(let j=0;j<6;j++){
      const x=l+14.986+j*6.094
      curtain(b,x,x+3.261,y,3.284,71+j)
      curtain(b,x,x+2.061,7.377,8.791,87+j)
    }
    curtain(b,l+.937,l+10.337,y,2.984)
    canvas(b,l+.151,l+11.975,3.217,upper-.29,.316)
  }
  if(i===3){
    for(let k=0;k<3;k++){
      const x=l+1.097+k*7.091
      curtain(b,x,x+6.227,y,3.476,18+k)
    }
    if(b.level<2){
      b.box(0,3.682,.672,e.w+.097,.261,1.491,steel)
      b.box(0,3.713,1.497,e.w+.143,.213,.119,umber)
    }
  }
  if(i===5){
    curtain(b,l+1.284,l+5.159,.17,3.241,35)
    lobby(b,m,e,p,-3.736,3.614,.172,3.363,true)
    curtain(b,r-4.216,r-1.073,.158,3.192,48)
  }
  if(i===7||i===9)curtain(b,l+.841,r-.891,y,3.192,114)
  if(b.level>1)return
  if(i===2){
    sill(b,(transition+r)*.5,h-.14,r-transition+.141,.263,.292,steel,.05)
    sill(b,(transition+l)*.5,upper-.14,transition-l+.141,.263,.292,steel,.05)
  }else sill(b,0,h-.14,e.w+.141,.263,.292,steel,.05)
  for(let x=l+.741;x<r;x+=3.828){
    if(i===5&&Math.abs(x)<3.76)continue
    field(b,x-.013,x+.014,y,(i===2&&x<transition?upper:h)-.116,.025,0x828078)
  }
}

// Seven broad roof bays and six raised cross-gables. Close each
// clerestory explicitly to avoid through-light at shallow viewing angles.
function dormers(b){
  const left=21.23,right=44.16,a=-57.66,c=-13.639
  const peak=12.256,mid=32.657
  for(const [x,flip] of [[left,false],[right,true]]){
    const A=[x,ridge,a],B=[x,ridge,c],C=[mid,peak,c],D=[mid,peak,a]
    if(!flip)b.face('roof',roof,A,B,C,D)
    else b.face('roof',roof,B,A,D,C)
  }
  for(const v of [a,c]){
    const a=[left,ridge,v],b1=[right,ridge,v],m=[mid,peak,v]
    if(v===c)b.face('plaster',concrete,a,b1,m)
    else b.face('plaster',concrete,b1,a,m)
  }
  for(let i=0;i<6;i++){
    const v=-17.435-i*6.988
    for(const [x,sign] of [[26.284,-1],[38.921,1]]){
      const edge=11.336,top=12.978
      const vin=v-.912,vout=v+.987
      const p=[x,edge,vin],q=[x,edge,vout],s=[mid,top,vout],t=[mid,top,vin]
      if(sign>0)b.face('roof',0x808283,q,p,t,s)
      else b.face('roof',0x808283,p,q,s,t)
      for(const z of [vin,vout]){
        const a=[x,edge-.198,z],c=[mid,top-.198,z],d=[mid,peak-.257,z],e=[x,edge-.471,z]
        if((z===vin)===(sign===-1))b.face('paint',dark,a,c,d,e)
        else b.face('paint',dark,c,a,e,d)
        b.line(x,edge-.094,z,mid,top-.094,z,.231,.083,steel)
        if(b.level)continue
        for(let j=0;j<4;j++){
          const u=(j+.5)/4
          const w=x+(mid-x)*u,h=edge+(top-edge)*u
          b.box(w,h-.28,z,.073,.57,.056,steel)
        }
      }
      b.box(x,edge-.178,v,.109,.384,1.947,steel)
    }
  }
}
function tops(b,e,datum){
  b.at(e.cx,datum,e.cz,e.yaw,()=>{
    // The retained ceiling is set behind the front glazing. A low
    // rectangular plant court separates the meeting rooms and assembly hall.
    b.box(11.273,low-.137,-47.923,19.862,.284,6.947,roof,'roof')
    b.box(16.265,low-.137,-29.031,12.738,.287,32.027,roof,'roof')
    b.box(.02,room-.089,-24.44,22.164,.204,49.217,roof,'roof')
    b.box(1.993,7.028,-23.107,17.744,2.169,41.184,concrete,'plaster')
    b.box(1.993,8.128,-23.107,17.906,.111,41.501,roof,'roof')
    b.box(27.527,upper-.167,-7.899,33.298,.341,12.072,roof,'roof')
    b.box(27.416,6.246,-13.714,33.269,3.029,.334,concrete,'plaster')
    b.box(10.916,6.781,-7.79,.206,2.237,11.794,concrete,'plaster')
    b.box(21.274,7.676,-35.54,.319,5.742,43.88,concrete,'plaster')
    b.box(32.694,9.146,-13.746,23.017,2.768,.311,concrete,'plaster')
    b.box(22.725,7.186,-2.078,23.363,1.512,.291,grey,'plaster')
    b.box(10.89,5.288,-30.353,.162,1.585,29.691,concrete,'plaster')
    b.box(.097,5.302,-45.167,21.692,1.298,.155,grey,'plaster')
    dormers(b)
    if(b.level)return
    for(let z=-43.3;z< -2.42;z+=.802)b.box(1.992,8.199,z,17.932,.033,.036,grey)
    for(let i=0;i<3;i++){
      const v=-22.773-i*3.928
      b.box(16.376,5.64,v,8.144,1.612,2.973,grey,'plaster')
      b.box(16.376,6.498,v,8.349,.131,3.072,steel)
      for(let j=0;j<5;j++)b.box(16.374,5.265+j*.209,v+1.49,7.821,.108,.092,dark)
    }
  })
}

export function peninsula(b,m,p,lines,datum){
  for(const [i,e] of lines.entries()){
    const r=e.w*.5,l=-r
    b.at(e.cx,datum,e.cz,e.yaw,()=>{
      const foot=-.912
      if(i===11)return entrance(b,m,e,p,l,r,foot)
      if(i===10)return bookWing(b,m,e,p,l,r,foot)
      if(i===1)return meetingWing(b,m,e,p,l,r,foot)
      if(i===0)return wall(b,l,r,foot,upper)
      highHall(b,m,e,p,l,r,foot,i)
    })
  }
  tops(b,lines[11],datum)
  return true
}
