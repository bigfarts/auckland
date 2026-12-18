// Measured envelopes and roof sections on the reclaimed western shore.
// https://www.audo.co.nz/news/silo-6-accessible-for-all/
// https://www.architectureworkshop.co.nz/projects/silo-7-anthony-mccall-design
// https://www.aucklandconventions.co.nz/news/venue-spotlight-viaduct-events-centre
// https://aucklandconventionbureau.com/meet/plan-your-event/venue/viaduct-events-centre
// https://www.wynyard-quarter.co.nz/news/north-wharf-site-on-the-market/
import {frame,word} from './architecture-frame.js'
const tau=2*Math.PI
const white=0xe9e8df,steel=0xbfc2bf,roof=0xb7b9b8,gun=0x414746
const safety=0xf6aa09,ochre=0xd5911b,slate=0x364143,green=0x42606b
function panel(f,start,end,y,h,tint,rows=1,w=1.73,form=0){
  const [x,z]=start,[u,v]=end
  const cols=Math.max(1,Math.round(Math.hypot(u-x,v-z)/w))
  f.glass(tint,form,cols,rows,[x,y,z],[u,y,v],[u,h,v],[x,h,z])
}
function layer(f,x,z,u,v,l,h,colour,rows){
  panel(f,[u,z],[x,z],l,h,colour,rows)
  panel(f,[x,z],[x,v],l,h,colour,rows)
  panel(f,[x,v],[u,v],l,h,colour,rows)
  panel(f,[u,v],[u,z],l,h,colour,rows)
}

function silo(f,x,z,r,h,n,colour){
  const at=(k,y,d=0)=>[x+(r+d)*Math.cos(tau*k/n),y,z-(r+d)*Math.sin(tau*k/n)]
  const ring=(y,d)=>Array.from({length:n},(_,k)=>at(k,y,d))
  f.shell(ring(-.87),ring(h),colour,0x787d79,22)
  f.shell(ring(h-.29,.087),ring(h+.08,.087),0x85847d,0x81817b)
  const bands=f.far?[1.11]:[.08,.56,1.11]
  for(let i=0;i<n;i++){
    for(const v of bands){
      const a=at(i,h+v,-.11),b=at(i+1,h+v,-.11)
      if(f.far)f.strip(a,b,.137,gun,[Math.cos((i+.5)*tau/n),0,-Math.sin((i+.5)*tau/n)])
      else f.line(a,b,.044,gun)
    }
    if(!f.far||i%2===0)f.line(at(i,h,-.11),at(i,h+1.12,-.11),.056,gun)
  }
}

export function siloSix(b,datum){
  const f=frame(b,[402.76,-1861.32,.3406],datum)
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    const x=4.04+8.01*i,z=4.03+7.92*j
    silo(f,x,z,4.054,31.92,f.far?12:22,(i+j)%2?0x96928a:0xa7a197)
    if(j){
      f.box(x,0,z+4.014,2.37,3.96,.28,0x383735)
      f.box(x,3.98,z+4.101,2.8,.125,.94,steel)
    }
  }
  f.box(12.13,1.3,7.97,16.06,31.4,8.19,0x77746d)
  f.box(12.04,32.59,7.91,15.93,1.44,3.43,0x9d9a93,0x7f8588)
  // Galvanised zig-zag fire escape between the two southern barrels.
  for(const x of [6.87,9.41])for(const z of [14.96,17.06]){
    f.line([x,0,z],[x,32.51,z],.106,steel)
  }
  for(let k=0;k<11;k++){
    const y=k*2.936,z=k%2?15.41:16.61
    const a=k%2?6.84:9.4,c=k%2?9.4:6.84
    f.line([a,y,z],[c,y+2.936,z],.131,0x747b7d,.891)
    f.line([a,y+.893,z+.446],[c,y+3.829,z+.446],.064,steel)
    f.box(c,y+2.89,16.05,.92,.131,2.21,steel)
    if(!f.far)for(let j=0;j<12;j++){
      f.box(a+(c-a)*(j+.5)/12,y+2.936*j/12+.148,z,.247,.053,.87,steel)
    }
  }
}

export function siloSeven(b,datum){
  const f=frame(b,[435.88,-1893.68,.36],datum)
  const r=6.48,h=33.25
  silo(f,0,0,r,h,f.far?20:36,0x99968d)
  f.box(0,h,.46,4.69,2.51,3.47,0x8b918e,0xa4a8a4)
  f.line([1,35.01,1],[5.67,35.01,2.43],.49,steel)
  f.line([5.67,35.01,2.43],[6.76,32.41,3.07],.41,steel)
  const stair=(i,dy=0,dr=0)=>{
    const a=1.01+.191*i
    return [Math.cos(a)*(7.08+dr),.67+(h-.7)*i/24+dy,Math.sin(a)*(7.08+dr)]
  }
  for(let i=0;i<24;i++){
    f.line(stair(i),stair(i+1),.18,0x80878a,1.03)
    f.line(stair(i,.93,.47),stair(i+1,.93,.47),.077,steel)
    f.line(stair(i,0,.47),stair(i,1.01,.47),.082,steel)
  }
  const side=(k,y)=>[Math.sin(k)*6.57,y,Math.cos(k)*6.57]
  for(let i=-3;i<3;i++){
    const a=.217*i,c=.217*(i+1)
    f.face(0xcb9927,side(a,22.29),side(c,22.29),side(c,30.54),side(a,30.54))
  }
  word(f,'GOLDEN',[0,26.13,6.68],1.07,5.82,0x292c2c,[1,0])
  word(f,'BAY',[0,24.94,6.68],.98,3.02,0x292c2c,[1,0])
}

export function viaductEvents(b,datum){
  const f=frame(b,[857.3,-1830.75,.3383],datum)
  const bays=14,d=103.41/bays,n=f.far?6:10
  // The rolled barrel vaults follow the measured stagger of the wharf.
  // The middle bays sit lower than the two open ends.
  for(let i=0;i<bays;i++){
    const x=41.98*(1-i/(bays-1)),r=x+41.63,z=i*d
    const eave=10.89+1.59*Math.cos(tau*(i+.5)/bays)
    const at=(u,k)=>[u,eave+2.17*Math.sin(Math.PI*k/n),z+d*k/n]
    for(let j=0;j<n;j++){
      f.face(roof,at(r,j+1),at(r,j),at(x,j),at(x,j+1))
      for(const a of [x,r]){
        f.strip(at(a,j),at(a,j+1),.392,white,[a===x?-1:1,0,0])
        if(!f.far)f.strip(at(a,j),at(a,j+1),.132,steel,[0,1,0])
      }
      if(i>=8&&j>=1&&j<n*.5){
        const p=(u,k)=>{
          const [a,h,c]=at(u,k)
          return [a,h+.13,c]
        }
        for(const u of [x+4.18,x+21.38])f.face(0x354757,p(u+15.61,j+1),p(u+15.61,j),p(u,j),p(u,j+1))
      }
    }
    const awning=i===0||i===13,outer=i<3||i>10
    if(!awning){
      const left=x+(outer?5.73:2.11),right=r-(outer?5.73:2.11)
      layer(f,left,z+.03,right,z+d-.03,.12,eave,green,3)
      if(i===6||i===7){
        f.box(left-.29,.16,z+d*.51,.91,eave+.08,d-.03,0x9f7348)
        f.box(right+.29,.16,z+d*.51,.91,eave+.08,d-.03,0x9c744c)
      }
      f.box((left+right)*.5,eave-.07,z+d*.5,right-left,.154,d,gun,roof)
      for(const y of [4.16,7.78])f.box((left+right)*.5,y,z+d*.5,right-left+.24,.179,d+.066,white,white,true)
    }
    for(const a of [x,r]){
      for(const v of [z,z+d]){
        f.line([a,-.36,v],[a,eave,v],.267,white)
        f.line([a,3.93,v],[a+(a===x?2.7:-2.7),eave,v],.163,white)
      }
      f.line([a,4.31,z],[a,4.31,z+d],.162,white)
    }
  }
}

export {asb} from './architecture-asb.js'
export {northShops} from './architecture-north.js'
