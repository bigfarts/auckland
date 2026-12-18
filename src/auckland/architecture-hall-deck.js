// The Warehouse at WestCity stands over two decks. Its sign faces and the
// two open vehicle floors can be seen from Edsel St and Railside Ave.
// https://commons.wikimedia.org/wiki/File:Westfield_WestCity_20231221_112508.jpg
import {parkingOpening} from './architecture-decks.js'
import {field,line} from './architecture-shop-parts.js'
import {finishedFace,ribbed} from './architecture-joinery-finish.js'

const steel=0x777977,white=0xe9e9e2,ink=0x1b222d
const first=17.864,second=20.992
function oval(b,x,y){
  const ring=[]
  for(let j=0;j<36;j++){
    const a=Math.PI*j/18
    ring.push([x+3.07*Math.cos(a),y+1.488*Math.sin(a),.412])
  }
  for(let j=0;j<36;j++){
    const a=ring[j],c=ring[(j+1)%36]
    b.face('paint',ink,[x,y,.412],a,c)
    b.face('paint',0x14191e,a,[a[0],a[1],.117],[c[0],c[1],.117],c)
  }
  b.label('WestCity',x,y+.147,.432,5.211,1.521,white,null,'shopfront')
  b.label('WAITAKERE',x,y-.716,.433,2.57,.277,0xc7c1b5,ink,'vinyl')
}
function warehouse(b,x,y){
  b.box(x,y,.176,12.81,1.976,.245,0xaa2230)
  b.label('The Warehouse',x,y,.311,11.381,1.754,white,null,'shopfront')
}
function barrier(b,l,r,level){
  const x=(l+r)*.5
  b.box(x,level+.059,-.02,r-l,.119,.19,0x9c9d9b)
  b.box(x,level+1.05,.033,r-l,.058,.086,steel)
  const count=Math.ceil((r-l)/.129)
  if(b.level){
    field(b,l,r,level+.098,level+1.039,.029,0x525859,'balustrade')
    return
  }
  for(let j=0;j<count;j++)line(b,l+(r-l)*j/count,level+.561,.034,.029,.936,steel)
}

export function hallDeck(b,p,i,e,wall,top){
  const cut=i===2,w=e.w
  const a=-w*.5,c=w*.5
  const n=Math.max(1,Math.round(w/7.674)),dx=w/n
  const salt={salt:p.salt,mesh:false}
  const l=-wall.w*.5,r=wall.w*.5
  b.at(wall.cx,0,wall.cz,wall.yaw,()=>{
    field(b,l,r,12.417,14.547,.016,0x2e3231)
    parkingOpening(b,l,r,14.547,first,1,salt)
    parkingOpening(b,l,r,first,second,1,salt)
  })
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    const colour=cut?0x61676d:0xb1b3b2
    for(let k=0;k<n;k++){
      const l=a+dx*k,r=l+dx
      if(!b.level){
        const mid=(l+r)*.5,y=(second+top)*.5
        finishedFace(b,l,r,second,y,.031,colour,ribbed,p.salt,mid,second)
        finishedFace(b,l,r,y,top,.032,colour,ribbed,p.salt,mid,y)
      }else field(b,l,r,second,top,.031,colour)
      const bottom=Math.min(14,b.ground(e.cx+l*e.nz,e.cz-l*e.nx)-.46)
      const centre=(bottom+second)*.5
      b.box(l+.183,centre,-.234,.397,second-bottom,.476,0xaaa9a4)
      b.box(l+.179,centre,-.128,.358,second-bottom,.226,0xc1bfb3)
      if(b.level!==2){
        b.hit(l+.183,-.221,.438,.51)
        b.box(l+.184,bottom+.932,.023,.342,1.411,.066,0xb79238)
        b.box(l+.184,bottom+1.319,.059,.343,.151,.022,0x493f27)
        b.box(l+.183,first-.177,-2.381,.341,.429,4.88,0x585c5b)
        barrier(b,l+.345,r,first)
      }
      line(b,l+.031,(second+top)*.5,.049,.032,top-second,0x727675)
    }
    b.box(0,first-.137,-.049,w,.186,.234,0x676e70)
    b.box(0,second-.113,-.072,w,.223,.185,0x626868)
    b.box(0,top+.016,.043,w+.048,.104,.26,0x848584)
    if(cut){
      for(let j=0;j<2;j++){
        const y=second+2.31+j*4.04
        b.box(0,y,.178,w-.989,3.28,.284,0x37393a)
        field(b,a+.624,c-.624,y-1.51,y+1.485,.327,j?0xc6bcab:0x3c4644)
        if(b.level!==2)b.label(j?'The Warehouse':'WestCity',0,y,.354,w-1.721,.703,j?ink:white,null,'shopfront')
      }
    }else if(b.level!==2){
      const x=i===1
      oval(b,x?5.412:-15.217,second+4.759)
      warehouse(b,x?30.74:13.314,second+4.243)
    }
  })
  // Trim each floor slab to the two mitred walls to preserve corner views.
  for(const y of [first,second]){
    const a=[e.x,y,e.z],c=[e.u,y,e.v],d=[wall.u,y,wall.v],f=[wall.x,y,wall.z]
    b.face('paint',0x495052,a,c,d,f)
    const under=([x,y,z])=>[x,y-.187,z]
    b.face('paint',0x525451,under(a),under(f),under(d),under(c))
  }
}
