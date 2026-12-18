import {aircraft} from './airport-aircraft.js'
import {white,silver,steel,ink} from './airport-frame.js'
import {pathSupport,pathSigns,pathLighting} from './airport-paths.js'

// Covered paths at ground level. The roof consists of a narrow glazed
// slot and two sloping red-brown wings on a common line of columns.
const copper=0x744430,cedar=0xa77a51,bronze=0x62422d,glass=0x5d747d
export function pathRoof(f,key){
  const [x,z,a,b,width,height]=key
  const distance=Math.hypot(x-a,z-b),cx=(a-x)/distance,cz=(b-z)/distance
  const at=(t,d,y)=>[x+cx*t-cz*d,y,z+cz*t+cx*d]
  const n=Math.ceil(distance/9.27),w=width*.5
  const lower=height-.435,edge=height+.149
  const gap=Math.min(.838,w*.263)
  for(const side of [-1,1]){
    const a=w*side,b=gap*side
    const left=side<0?distance:0,right=distance-left
    f.face(copper,at(left,a,edge),at(right,a,edge),at(right,b,height),at(left,b,height))
    f.face(bronze,at(left,b,height-.086),at(right,b,height-.086),at(right,a,edge-.086),at(left,a,edge-.086))
    f.line(at(0,a,edge-.164),at(distance,a,edge-.164),.334,bronze,.122)
    f.line(at(0,b,height-.188),at(distance,b,height-.188),.377,ink,.164)
    if(!f.far&&width>=4.1){
      const count=f.coarse?4:10
      for(let j=0;j<count;j++){
        const d=b+(a-b)*(j+.5)/count
        f.line(at(0,d,height-.118),at(distance,d,height-.118),.064,cedar,.128)
      }
    }
  }
  f.face(glass,at(0,gap,height),at(distance,gap,height),at(distance,-gap,height),at(0,-gap,height))
  f.face(0x758386,at(0,-gap,height-.014),at(distance,-gap,height-.014),at(distance,gap,height-.014),at(0,gap,height-.014))
  for(let j=0;j<=n;j++){
    const t=distance*(j+.14)/(n+.28)
    f.line(at(t,-w+.017,lower+.158),at(t,w-.017,lower+.158),.192,ink,.208)
    const posts=width>5.5?[-1,1]:[1]
    for(const dir of posts){
      const d=dir*(w-.28)
      const [u,,v]=at(t,d,0)
      if(!pathSupport(f,key,u,v))continue
      const floor=f.far?4.2:f.floor(u,v,-.092)
      f.post(u,v,floor,lower+.19,.197,ink)
      if(!f.far){
        f.line(at(t,d,lower-1.061),at(t,d*.43,lower+.131),.114,ink)
        f.box(u,floor+.116,v,.354,.485,.354,0x656666)
        if(!f.coarse)f.place(u,floor,v,0,()=>f.b.hit(0,0,.327,.327))
      }
    }
    if(f.far||j>=n)continue
    if(!f.coarse)pathLighting(f,key,t,gap,at,distance/(n+.28),lower,j)
    for(let s=1;s<=4;s++){
      const u=t+s*.2*distance/(n+.28)
      f.line(at(u,-gap,height-.038),at(u,gap,height-.038),.123,steel,.067)
    }
  }
  if(!f.coarse)pathSigns(f,key,at,distance,lower)
}

// Static passenger boarding bridges. Long enclosed boxes connect each
// gallery to the forward door; a short accordion terminates at the skin.
export const boardingBridges=[
  [-676.5,-75.61,0,-1],[-499,-48.12,1,-1],[-279.6,346.68,2,-1],
  [-197.2,249.5,3,-1],[-319,352,4,1],[405.14,494.7,7,-1],
  [450.81,495.17,8,-1],[516.95,503.71,9,-1]
]
export function passengerBridge(f,link){
  const [u,v,k,side]=link
  const plane=aircraft[k]
  const {point,pt,ground,radius:r,length:l}=plane
  const low=plane.type===1
  const door=low?4.497:6.738
  const height=ground(door)+plane.axis-.486
  const [a,b]=point(side*(r+3.881),door)
  const width=1.59,h=3.461
  const base=low?9.411:13.572
  const straight=low?14.71:16.632
  const exit=low?[u,v+straight]:k===4?[u-17,v]:k===3?[u+10,v+8]:k===2?[u+11,v]:[u,v+straight]
  function leg(x,z,y,q,s,t,shade=0xaab2b1){
    const d=Math.hypot(q-x,s-z)
    if(d<.09)return
    const at=(l,v,h=0)=>[x+(q-x)*l-(s-z)*v/d,y+l*(t-y)+h,z+(s-z)*l+(q-x)*v/d]
    f.face(silver,at(0,width,h),at(1,width,h),at(1,-width,h),at(0,-width,h))
    f.face(steel,at(0,-width),at(1,-width),at(1,width),at(0,width))
    for(const side of [-1,1]){
      const start=side>0?0:1,end=1-start,w=width*side
      const panel=(a,b,col)=>f.face(col,at(start,w,a),at(end,w,a),at(end,w,b),at(start,w,b))
      panel(0,1.11,shade)
      panel(1.11,2.49,0x456171)
      panel(2.49,h,shade)
      if(!f.far){
        const n=Math.ceil(d/1.941)
        for(let j=0;j<=n;j++)f.line(at(j/n,w,1.05),at(j/n,w,2.558),.069,white)
        f.line(at(0,w,.21),at(1,w,.21),.124,0x41606d)
      }
    }
  }
  leg(u,v,base,...exit,base)
  leg(...exit,base,a,b,height)
  for(const [x,z,y]of [[...exit,base],[a,b,height]]){
    f.box(x,y-.18,z,3.53,h+.417,3.534,0x949da0,white,true)
    f.box(x,y+1.271,z,3.61,.823,3.64,0x426073)
    f.post(x,z,f.far?4.33:f.floor(x,z,-.117),y,.841,steel)
  }
  f.line(pt(side*(r+3.678),height+1.361,door),pt(side*(r-.24),height+1.361,door),
    3.087,0x343638,2.17)
  if(!f.far)for(let j=0;j<9;j++){
    const t=side*(r-.116+j*.272)
    f.line(pt(t,height+2.949,door-1.205),pt(t,height+2.949,door+1.205),.142,steel)
  }
}

export function canopyParking(f){
  // Domestic covered parking. Open ground level connects to the
  // kerbside footpaths instead of a generic enclosed commercial slab.
  for(let i=0;i<6;i++){
    const u=551.82+18.312*i
    for(const s of [-1,1]){
      const x=s>0?u-8.99:u+8.99
      f.face(0xc6c9c6,[x,9.326,397],[u,10.668,397],[u,10.668,324],[x,9.326,324])
      f.face(0x8c908e,[x,9.293,324],[u,10.616,324],[u,10.616,397],[x,9.293,397])
    }
    for(let j=0;j<7;j++)f.post(u,325.74+j*11.62,3.76,10.63,.259,steel)
  }
}
