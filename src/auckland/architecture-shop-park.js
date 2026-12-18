// The central ridge sits above a second, lower hipped veranda roof at
// Cornwall Park Cafe. The public southwest elevation is a glazed return,
// painted weatherboards and a low stone bed, rather than a fascia board.
import {shade} from '../mesh.js'
import {noise} from './world.js'
import {cutWall} from './architecture-panelling.js'
import {flatEntryGlass} from './architecture-portal.js'
import {cafeScreen,diningBay,picnicSetting} from './architecture-shop-veranda.js'
import {lamp} from './architecture-canopies.js'
import {pull,louvre} from './architecture-shop-tools.js'
import {elevation} from './architecture-elevation.js'
import {parkEntrance} from './architecture-shop-plan.js'

const trim=0xeee9df,body=0xd6d3c9,steel=0x535650,roof=0x626664
const black=0x363836,blue=0x385167,dark=0x393d3e
const half=12.1294,depth=12.5892,wall=2.594
const w=8.274,main=3.46,peak=4.927,ridge=-6.295,offset=2.971
const p={body,salt:3985002,material:'siding',old:false}
const walls={x:0,z:0,nx:0,nz:1}

function sheet(b,a,c,d,f,s){
  const uv=[a,c,d,f].flatMap(([x,y,z])=>[(s?z:x)/.615,(s?x:z)/.615])
  b.face('archIron',roof,a,c,d,f,uv)
  if(b.level<2)b.face('paint',0xb2ab9d,f,d,c,a)
}

function parkRoof(b){
  // Lower roof and continuous painted edge beams.
  const x=half+.354,z=.385,end=-depth-.374
  const y=wall+.027
  const outer=[[-x,y,z],[x,y,z],[x,y,end],[-x,y,end]]
  const inner=[[-w,main,ridge+offset],[w,main,ridge+offset],
    [w,main,ridge-offset],[-w,main,ridge-offset]]
  for(let i=0;i<4;i++){
    const k=(i+1)%4,a=outer[i],d=outer[k]
    sheet(b,a,d,inner[k],inner[i],i%2)
    b.line(a[0],a[1]-.049,a[2],d[0],d[1]-.049,d[2],.157,.092,steel)
    if(b.level<2){
      b.pipe(a,d,.063,steel,'paint',.063,6,false)
      b.pipe(a,inner[i],.047,roof,'paint',.047,6)
    }
  }
  const x0=[-w,peak,ridge],x1=[w,peak,ridge]
  sheet(b,inner[0],inner[1],x1,x0,false)
  sheet(b,x0,x1,inner[2],inner[3],false)
  b.face('paint',steel,inner[1],inner[2],x1)
  b.face('paint',steel,inner[3],inner[0],x0)
  b.pipe(x0,x1,.079,steel,'paint',.079,8)
  for(const s of [-1,1])b.box(0,main-.017,ridge+s*offset,2*w,.158,.125,steel)
  if(b.level>1)return
  for(const x of [-5.212,.311]){
    const dz=1.317
    const slope=Math.atan((peak-main)/offset)
    b.at(x,peak-dz*(peak-main)/offset,ridge+dz,0,()=>{
      b.box(0,.044,0,1.29,.087,1.129,0x424442)
      b.box(0,.101,0,1.159,.049,.971,0x74918a,'metal')
      b.box(0,.136,0,1.143,.036,.961,0xbed7d2,'balustrade')
      for(const s of [-1,1])b.box(s*.623,.085,0,.103,.135,1.216,steel)
      b.box(0,.137,.513,1.331,.124,.079,black)
    },slope)
  }
}

function garden(b){
  const l=4.419,r=11.324
  b.hit((l+r)*.5,.283,r-l,.551)
  if(b.level>1)return
  b.box((l+r)*.5,.051,.292,r-l,.331,.507,0x726555,'plaster')
  b.box((l+r)*.5,.238,.216,r-l-.07,.054,.361,0x4d3e2e,'plaster')
  const d=(r-l)/23
  for(let i=0;i<23;i++){
    const k=noise(i,6,p.salt)
    const x=l+d*(i+.5)
    b.box(x,.113,.479,d-.01,.344+.018*k,.149,shade(0x8f887c,.655+.441*k),'rock',.689)
    if(i%2===0||b.level)continue
    const a=b.local(x,.166,.269)
    const key=(p.salt+i*71)>>>0
    const tall=i===13||i===15
    const form=tall?'hebe':i%3?'salvia':'dragon'
    const h=tall?1.521-k*.347:.469+k*.258
    const radius=tall?.586:.254
    b.crowns.push({x:a.x,y:a.y,z:a.z,form,h,rx:radius,rz:radius,dx:0,dz:0,key,
      light:8+key%4,deck:true,balcony:true})
  }
}

function crest(b,name){
  const x=5.562,y=1.971
  b.box(x,y,.056,.855,.613,.076,blue)
  b.box(x,y-.347,.056,.848,.107,.076,trim)
  b.face('paint',trim,[x-.424,y-.396,.094],[x,y-.683,.094],[x+.424,y-.396,.094])
  b.label(name,x,y,.103,.779,.538,trim,null,'shopfront')
}

function screens(b,door,base){
  const marks=[-half,-8.939,-5.723,-2.315,.328,2.859,4.318]
  const l=marks[0],r=marks.at(-1)
  const centre=(l+r)*.5,head=wall-.224
  const room=2.275
  b.box(centre,base-.161,-room*.5,r-l,.321,room+.069,0x807265,'plaster')
  b.box(centre,wall-.052,-room*.5,r-l,.102,room+.064,0xb3ab97)
  flatEntryGlass(b,l,r,5,8,base,wall,-room,2,13,dark)
  if(b.level>1)return
  const d=door.x
  const a=d-door.w*.5,c=d+door.w*.5
  for(const x of marks)b.box(x,(wall+base)*.5,.027,.137,wall-base,.136,trim,'paint',.738)
  for(let i=1;i<marks.length;i++){
    const x=marks[i-1],u=marks[i]
    const entry=x<d&&u>d
    cafeScreen(b,x+.071,u-.071,base,head,trim,!entry)
    if(entry){
      cafeScreen(b,x+.068,a-.02,base,head-.012,trim)
      cafeScreen(b,c+.02,u-.068,base,head-.012,trim)
      for(const post of [a,c])b.box(post,(base+head)*.5,.025,.064,head-base,.09,trim)
      b.box(d,(base+head)*.5,.014,door.w-.071,head-base-.054,.018,0x869387,'balustrade')
      b.box(d,base+.066,.051,door.w-.029,.074,.094,trim)
      if(!b.level)pull(b,c-.069,base+1.055,.065,.542)
    }else if(u-x>1.591)diningBay(b,(x+u)*.5,base,-1.109,i)
  }
  b.box(centre,wall-.111,.064,r-l,.191,.152,trim)
  if(!b.level){
    for(const x of [-9.141,-4.856,.976])lamp(b,x,wall-.106,-.89,base,true)
    for(const x of [-8.911,-5.776,-2.238,.437,2.975])
      b.box(x,wall-.116,.16,.074,.081,.072,0x51514c)
  }
}

function otherWalls(b,base){
  // The enclosed kitchen takes the eastern wing. The garden enclosures
  // end before the service doors, which open onto the paved north side.
  b.at(half,0,0,Math.PI*.5,()=>{
    cutWall(b,walls,p,0,depth,-.513,wall,b.level<2,false,[])
    if(b.level>1)return
    for(let j=0;j<=4;j++)b.box(depth*j/4,1.227,.044,.081,2.797,.057,trim)
    for(const x of [2.037,5.234,8.581]){
      louvre(b,x-.602,x+.602,1.7,2.196,.064,steel,.086)
    }
  })
  b.at(-half,0,0,-Math.PI*.5,()=>{
    cutWall(b,walls,p,-depth,-2.263,-.374,wall,b.level<2,false,[])
    if(b.level>1)return
    cafeScreen(b,-2.261,-.077,base,wall-.143,trim)
    for(const x of [-2.285,-5.633,-9.255])b.box(x,1.244,.039,.107,2.744,.081,trim)
    for(const x of [-3.939,-7.441,-10.746]){
      elevation(b,x-1.344,.423,x+1.344,2.309,.046,18,8,dark,1,2)
      for(const d of [-1,0,1])b.box(x+d*1.344,1.342,.083,.061,1.953,.098,trim)
      for(const y of [.423,1.958,2.319])b.box(x,y,.072,2.73,.066,.091,trim)
    }
  })
  b.at(0,0,-depth,Math.PI,()=>{
    cutWall(b,walls,p,-half,half,-.5,wall,b.level<2,false,[])
    for(let i=0;i<5;i++){
      const l=-9+i*4.133,u=l+4.023,mid=(l+u)*.5
      const lo=i<2?.852:base
      if(i===2)flatEntryGlass(b,l,u,1,3,lo,2.373,.052,2,11,dark)
      else elevation(b,l,lo,u,2.371,.052,18,11,dark,1,3)
      if(b.level>1)continue
      for(const h of [lo+.023,2.348])b.box(mid,h,.076,u-l+.118,.077,.127,trim)
      for(let j=0;j<=3;j++){
        const x=l+(u-l)*j/3
        b.box(x,(lo+2.371)*.5,.071,j%3?.071:.117,2.37-lo,.125,trim)
      }
      if(i===2&&!b.level)pull(b,mid+.592,1.05,.136)
    }
  })
}

export function parkCafe(b,m,lines,low,data){
  const f=parkEntrance(b,m,lines,low,data)
  const e=f.e,door=f.units[0].door
  const base=door.grade-low+.137
  b.at(e.cx,low,e.cz,e.yaw,()=>{
    parkRoof(b)
    cutWall(b,e,p,4.318,half,-.438,wall,b.level<2,false,[])
    screens(b,{x:door.t,w:door.width},base)
    otherWalls(b,base)
    garden(b)
    if(b.level<2){
      crest(b,data[1])
      for(const x of [4.369,6.787,9.599,half-.036])
        b.box(x,1.275,.039,.082,2.643,.06,trim)
      b.pipe([11.791,2.14,.029],[11.791,2.14,.131],.079,0x9e3024,'paint',.079,10)
    }
    // Umbrellas over the level dining court, based on the crowns in
    // the one-metre surface model and the exterior seating photographs.
    const layout=[[-9.767,-14.848,1.716],[-5.59,-15.652,1.921],
      [-1.61,-16.027,1.961],[2.66,-16.143,2.03],[7.455,-16.381,2.131]]
    for(let i=0;i<layout.length;i++){
      const [x,z,r]=layout[i]
      picnicSetting(b,x,z,i%2?.068:-.036,r,i)
    }
  })
  return {wall,faces:[f]}
}
