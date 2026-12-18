// The Capitol and the canopy of bulbs over Dominion Road. Spacing and
// sag are estimates from the street photographs published by Deco Light.
// https://archipro.co.nz/project/capitol-cinema-dominion-road-deco-light
import {capitol as p,festoonSpan} from './architecture-public-capitol-plan.js'

const iron=0x39373a,black=0x1c2021
const spectrum=[0xff395a,0xff4374,0xff4ca3,0xe451d8,0xaa68ff,0x6565ff,0x3a8dff,0x4aabff,0x816aff,0xb343ff]
function lamp(b,x,y,z,r,c){
  // At a distance the emitting core turns into a single quad.
  if(b.level){
    const h=r*1.054
    b.face('archBeacon',c,[x-h,y-h,z-h],[x+h,y-h,z-h],[x+h,y+h,z+h],[x-h,y+h,z+h])
    return
  }
  const n=8
  const point=i=>[x+r*Math.sin(i*Math.PI*2/n),y,z+r*Math.cos(i*Math.PI*2/n)]
  for(let i=0;i<n;i++){
    const a=point(i),d=point(i+1)
    b.face('archBeacon',c,a,d,[x,y+r,z])
    b.face('archBeacon',c,d,a,[x,y-r,z])
  }
}
function festoon(b,x,y,z,w,n,phase){
  if(b.level>1)return
  b.box(x,y,z,w,.027,.033,black)
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5),k=Math.abs(2*(i+.5)/n-1)
    const c=spectrum[Math.round((1-k)*8+phase)]
    lamp(b,u,y+.063,z,.059,c)
    if(!b.level)b.box(u,y+.022,z,.057,.059,.041,iron,'metal')
  }
}
export function cinemaLamps(b){
  if(b.level>1)return
  const {left,right,front,centre,canopy}=p
  festoon(b,(left+right)/2,64.132,front+.646,right-left,39,1)
  for(const k of [-1,1]){
    const hi=k<0?centre-canopy:right,lo=k<0?left:centre+canopy
    festoon(b,(lo+hi)/2,53.366,k<0?1.899:2.006,hi-lo,13,0)
  }
  // Parallel tracks on the underside of the gabled marquee.
  const tracks=21
  for(let i=0;i<tracks;i++){
    const x=centre+(i-10)*.327
    b.box(x,53.846,.586,.076,.071,3.241,black)
    for(let j=0;j<10;j++){
      const z=-.897+j*.332
      lamp(b,x,53.763,z,.052,spectrum[Math.floor(9.9*i/tracks)])
    }
  }
  // The long wires span shopfront to shopfront immediately north of
  // the cinema, clear of the heads of vehicles and suspended awnings.
  const {start,step,v,span,count}=festoonSpan
  for(let i=0;i<count;i++){
    const x=start+i*step
    function cable(t){
      const z=v+t*span
      const y=57.82-2.424*t*(1-t)
      return [x,y,z]
    }
    const n=b.level?4:10
    for(let k=0;k<n;k++)b.pipe(cable(k/n),cable((k+1)/n),.014,iron,'metal',.014,4,false)
    for(let j=0;j<18;j++){
      const [,y,z]=cable(.083+.835*j/17)
      const c=spectrum[Math.round(8.6*i/(count-1))]
      lamp(b,x,y-.052,z,.069,c)
    }
  }
}
