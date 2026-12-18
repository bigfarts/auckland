import {planks,edgeFence,boardLevel,railPoint} from './stokes-levels.js'
import {bridgePoint} from './crossing.js'
import {shade} from '../mesh.js'
import {jitterSeed} from './world.js'

// Te Ōnewa Pā. Inferred intermediate board positions and aluminium
// sections, following photographs of the Boffa Miskell restoration.
// https://www.boffamiskell.co.nz/projects/te-onewa-pa-stokes-point
const rail=0xc4c5be,light=0xd4d5c8,frame=0xb5b7b3,bar=0x626967,wood=0xc39f73
function fence(b,a,c,closed=true){
  const u=c.x-a.x,v=c.z-a.z,len=Math.hypot(u,v)
  const nx=-v/len,nz=u/len
  const pos=(t,h=0,w=0)=>[a.x+u*t+w*nx,a.h+(c.h-a.h)*t+h,a.z+v*t+w*nz]
  function linear(h,w,width,depth,col,id='paint'){
    b.line(...pos(0,h,w),...pos(1,h,w),width,depth,col,id)
  }
  linear(.054,0,.125,.063,closed?rail:wood)
  if(!closed)return
  linear(.142,0,.032,.065,frame)
  linear(1.07,0,.042,.03,frame)
  const close=b.level<2
  const num=Math.max(1,Math.ceil(len/(close?.127:.189)))
  for(let i=0;i<num;i++){
    const [x,y,z]=pos((i+.5)/num)
    b.at(x,y,z,Math.atan2(-v,u),()=>{
      if(b.level){
        b.face('lookoutRail',rail,[-.016,.019,0],[-.016,1.219,0],[.017,1.219,0],[.016,.019,0])
        b.face('lookoutRail',rail,[0,.019,-.046],[0,1.24,-.046],[0,1.18,.046],[0,.019,.046])
        return
      }
      b.box(0,.577,0,.02,1.181,.091,rail,'lookoutRail',.719)
      b.face('lookoutRail',light,[-.01,1.165,-.0455],[-.01,1.256,-.0455],[-.01,1.18,.0455],[-.01,1.165,.0455])
      b.face('lookoutRail',frame,[.01,1.165,.0455],[.01,1.18,.0455],[.01,1.256,-.0455],[.01,1.165,-.0455])
      b.face('lookoutRail',light,[-.01,1.256,-.0455],[.01,1.256,-.0455],[.01,1.18,.0455],[-.01,1.18,.0455])
      b.face('lookoutRail',rail,[-.01,1.165,-.0455],[.01,1.165,-.0455],[.01,1.256,-.0455],[-.01,1.256,-.0455])
    })
  }
  const count=Math.ceil(len/1.943)
  b.pipe(pos(0,.967,-.083),pos(1,.967,-.083),.022,0xdad9d2,'metal',.022,close?8:4)
  for(let i=0;i<count;i++){
    const t=(i+.002)/count
    b.line(...pos(t,-.243),...pos(t,1.15),.056,.094,frame)
    b.line(...pos(t,.968),...pos(t,.968,-.091),.027,.027,bar,'metal')
    b.line(...pos(t,-.187,-.067),...pos(t,.18,-.067),.084,.04,rail)
    if(!b.level)for(const y of [-.127,.11]){
      b.pipe(pos(t,y,-.085),pos(t,y,-.102),.019,bar,'metal',.019,6)
    }
  }
}
function walkway(b,segment){
  const {a,b:c,number,len}=segment
  const point=(p,h=0)=>[p.x,p.h+h,p.z]
  const outer=[a.left,c.left,c.right,a.right]
  const corners=outer.map(p=>point(p))
  const uv=[a.u,-a.w,c.u,-c.w,c.u,c.w,a.u,a.w]
  const col=number>10?0xb4a995:0xe0c7a7
  b.face('lookoutDeck',col,...corners,uv,[.945,.973,.934,.932])
  b.face('paint',0x615745,...outer.map(p=>point(p,-.167)).reverse())
  for(let j=0;j<4;j++){
    const u=outer[j],v=outer[(j+1)%4]
    if(j===1&&number<planks.length-1||j===3&&number)continue
    b.face('paint',0x9f8a6c,point(u,-.167),point(v,-.167),point(v),point(u),null,[.382,.359,.838,.844])
    b.line(...point(u,-.092),...point(v,-.092),.086,.038,number>4?frame:wood)
    if(number>=4||j!==0){
      b.line(...point(u,-.253),...point(v,-.253),.241,.092,frame)
      b.line(...point(u,-.359),...point(v,-.359),.034,.142,bar)
    }
  }
  fence(b,a.left,c.left,number>=4)
  fence(b,c.right,a.right)
  if(!number)fence(b,a.right,a.left)
  for(let j=0;j<Math.ceil(len/3.11);j++){
    const t=(j+.362)/Math.ceil(len/3.11)
    const left=railPoint(segment,'left',t),right=railPoint(segment,'right',t)
    b.line(...point(left,-.28),...point(right,-.28),.14,.073,bar)
    for(const w of [.156,.844]){
      const x=left.x+(right.x-left.x)*w,z=left.z+(right.z-left.z)*w
      const y=b.ground(x,z)
      if(y>left.h-.441)continue
      b.pipe([x,y-.684,z],[x,left.h-.254,z],.084,0x665e51,'metal',.084,7)
      b.pipe([x,y-.209,z],[x,y+.126,z],.126,0x9d998f,'plaster',.126,8)
    }
  }
  if(number>=4&&number<=10&&b.level!==2){
    for(let d=.076;d<len-.065;d+=.143){
      const p=railPoint(segment,'left',d/len),q=railPoint(segment,'right',d/len)
      b.line(...point(p,.004),...point(q,.004),.005,.036,0x484742)
    }
  }
}

// A simplified silhouette of the carved pou on its stone plinth at the
// mapped artwork position. No lettering or invented inscriptions.
function marker(b){
  const x=-113.05,z=-3272.2
  if(!b.covers(x,z))return
  const h=boardLevel(x,z),red=0xca1920,middle=0x941014
  b.at(x,h,z,-.171,()=>{
    const rng=jitterSeed(6170024248)
    b.box(0,.164,0,.693,.348,.664,0x665e56,'plaster')
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
      const y=rng(.331,.371)
      b.box(i*.247,y*.5,j*.242,.24,y,.237,shade(0x71675e,rng(.81,1.114)),'aggregate')
    }
    b.box(.093,1.333,0,.263,1.975,.24,0x33181c,'paint')
    b.box(.061,1.352,.129,.153,1.931,.042,middle)
    b.box(.061,1.352,-.129,.153,1.931,.042,middle)
    const detail=!b.level
    function oval(x,y,rx,ry,width,col){
      const count=detail?26:12
      let prev
      for(let j=0;j<=count;j++){
        const t=j/count*Math.PI*2
        const p=[x+Math.cos(t)*rx,y+Math.sin(t)*ry,0]
        if(prev){
          const dy=p[1]-prev[1],dx=p[0]-prev[0],angle=Math.atan2(dy,dx)
          b.at((p[0]+prev[0])*.5,(p[1]+prev[1])*.5,0,0,()=>{
            b.box(0,0,0,Math.hypot(dx,dy)+.014,width,.265,col)
            if(detail)for(const s of [-1,1]){
              b.box(0,0,.136*s,Math.hypot(dx,dy)+.017,width*.29,.012,0x821017)
            }
          },0,angle)
        }
        prev=p
      }
    }
    for(let k=0;k<3;k++){
      const y=.641+k*.649
      oval(-.116,y,.105,.211,.072,red)
      oval(-.116,y+.318,.09,.089,.058,red)
      for(const face of [-1,1]){
        const u=.153*face
        let prev
        for(let j=0;j<=16;j++){
          const t=j/16
          const point=[.087+.064*Math.sin(t*Math.PI*2),y-.234+t*.624,u]
          if(prev)b.pipe(prev,point,.021,red,'paint',.022,5,false)
          prev=point
        }
      }
    }
  })
}
function plaque(b){
  const x=-118.25,z=-3294.6
  if(!b.covers(x,z))return
  b.at(x,b.ground(x,z)+.132,z,1.273,()=>{
    b.box(0,.079,0,.861,.169,.852,0x817d71,'plaster')
    b.box(0,.475,0,.454,.681,.348,0x2f302e,'metal')
    b.at(0,.861,0,0,()=>{
      b.box(0,0,0,.578,.071,.48,0x232627)
      b.box(0,.037,0,.524,.018,.421,0x737269,'metal')
    },.174)
  })
}
export function stokesWalk(b){
  if(Math.abs(b.cx+106)>b.size*.5+67||Math.abs(b.cz+3298)>b.size*.5+64)return
  for(const segment of planks){
    const {a,b:c}=segment
    if(b.covers(.5*(a.x+c.x),.5*(a.z+c.z)))walkway(b,segment)
  }
  for(let j=1;j<edgeFence.length;j++){
    const a=edgeFence[j-1],c=edgeFence[j]
    if(!b.covers((a.x+c.x)*.5,(a.z+c.z)*.5))continue
    const n=Math.ceil(Math.hypot(c.x-a.x,c.z-a.z)/1.864)
    const point=t=>{
      const x=a.x+(c.x-a.x)*t,z=a.z+(c.z-a.z)*t
      return {x,z,h:b.ground(x,z)+.102}
    }
    for(let i=0;i<n;i++)fence(b,point(i/n),point((i+1)/n))
  }
  marker(b);plaque(b)
}
