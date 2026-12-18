// Auckland Central City Library forecourt. The granite treads meet
// the continuous survey surface at either end of the Lorne shared street.
// https://architectus.com.au/projects/lorne-street-shared-space/
// https://commons.wikimedia.org/wiki/File:Central_City_Library,_Auckland_PA02.jpg
import {shade} from '../mesh.js'
import {lorne as p,lorneTread as tread,lorneHeight as top} from './architecture-public-lorne.js'

const granite=0x767e82,lip=0x959da1,joint=0x434845,rail=0xb9b8af
const warning=0xc6a855,shadow=0x3e4041

function tile(b,x0,x1,y,v0,v1,c,id='paint'){
  b.face(id,c,[x0,y,v1],[x1,y,v1],[x1,y,v0],[x0,y,v0])
}
function band(b,x0,x1,y,v,width){
  tile(b,x0,x1,y,v-width*.5,v+width*.5,warning)
  if(b.level)return
  for(const z of [v-.079,v,v+.079]){
    for(let x=x0+.062;x<x1-.037;x+=.101){
      // Recesses in the tactile warning panels catch a dark edge.
      tile(b,x-.022,x+.023,y+.0014,z-.021,z+.022,0x766342)
      tile(b,x-.018,x+.017,y+.0034,z-.017,z+.014,0xd0b459)
    }
  }
}

function handrail(b,u){
  const first=p.front-.36,last=tread(7)+.021
  const knot=[first,p.front-.067,tread(7)-.102,last]
  const top0=p.deck+.909,top1=p.deck-7*p.rise+.953
  const line=(a,c,r)=>b.pipe(a,c,r,rail,'metal',r,8,true)
  line([u,top0,first-.051],[u,top0,knot[1]],.024)
  line([u,top0,knot[1]],[u,top1,knot[2]],.024)
  line([u,top1,knot[2]],[u,top1,last+.097],.024)
  for(const j of [0,3,7]){
    const v=tread(j)-.093,h=top(j)
    const y=top0+(top1-top0)*j/7
    line([u,h-.076,v],[u,y,v],.021)
    if(!b.level){
      line([u,h-.034,v],[u,h+.035,v],.058)
      b.box(u,h+.051,v,.075,.054,.063,shadow)
    }
  }
  for(const [v,h] of [[first-.051,top0],[last+.097,top1]])
    line([u,h,v],[u,h-.176,v],.023)
}

function seating(b,l,r,i){
  const v=tread(i),end=tread(i+2),y=top(i)+.043
  const mid=(l+r)*.5,z=(v+end)*.5
  b.box(mid,y-.273,z,r-l,.484,end-v,shadow,'plaster',.813)
  b.box(mid,y-.055,z,r-l+.018,.108,end-v+.018,granite,'plaster',.551)
  if(b.level)return
  tile(b,l,r,y+.001,v+.012,end-.012,0xabaeb0,'path')
  const n=Math.ceil((r-l)/1.47)
  for(let k=1;k<n;k++){
    const u=l+(r-l)*k/n
    b.box(u,y-.192,z,.014,.389,end-v+.024,joint)
  }
  b.box(mid,y-.115,end+.005,r-l,.009,.012,0x252727)
}

export function sharedTerrace(b){
  const {u0,u1,front,back,deck}=p
  b.box(0,deck-.17,back*.5,70.505,.34,-back,granite,'path',.821)
  for(let i=0;i<=p.count;i++){
    const v= i?tread(i-1):0,d=tread(i),y=top(i)
    const strength=i===0?.873:.822
    b.box((u0+u1)*.5,y-.139,(v+d)*.5,u1-u0,.278,d-v,0x889093,'path',strength)
    if(b.level>1)continue
    b.box((u0+u1)*.5,y-.027,d+.004,u1-u0,.046,.017,lip,'paint',.791)
    b.box((u0+u1)*.5,y-.064,d+.002,u1-u0,.014,.008,shadow)
    if(b.level)continue
    const n=i?55:75
    for(let k=1;k<n;k++){
      const u=u0+(u1-u0)*k/n
      tile(b,u-.005,u+.005,y+.002,v,d,joint)
      b.box(u,y-.087,d+.002,.009,.166,.009,shadow)
    }
    if(!i)continue
    for(let k=0;k<n;k++){
      const x0=u0+(u1-u0)*k/n,x1=u0+(u1-u0)*(k+1)/n
      const tint=shade(0x868d91,.803+.133*Math.sin(i*64.7+k*13.954))
      tile(b,x0+.008,x1-.008,y+.001,v+.027,d-.051,tint,'path')
    }
  }
  if(b.level>1)return
  for(const item of p.seats)seating(b,...item)
  for(const u of p.rails)handrail(b,u)
  for(const [l,r] of [[-19.52,-10.373],[11.244,23.03]])band(b,l,r,deck+.006,front-.244,.264)
  if(b.level)return
  // Cut stone sizes vary at the joints where the terrace meets the stairs.
  for(let i=-4;i<7;i++){
    const v=i*.478+.109
    tile(b,-35.201,35.201,deck+.005,v-.008,v+.008,joint)
  }
}
