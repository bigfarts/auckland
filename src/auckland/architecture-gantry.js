import {frame} from './architecture-frame.js'

// The Silo Park gantry follows the surveyed centreline. Its steel frame
// runs above the service lanes alongside the boat sheds. The three
// stair towers need distinct heights for their overlapping flights.
const start=[468.5,-1901.35,.7387653291]
const length=106.17,bay=length/30,deck=11.911
const run=5.379,landing=2.006,inner=2.593,outer=4.346,steps=17
const flights=[
  {u:bay*2,v:1,d:1,base:2.881},
  {u:bay*16,v:-1,d:1,base:2.971},
  {u:bay*29,v:1,d:-1,base:2.929}
]
const steel=0x434b4e,galv=0x8d999b,shadow=0x434849,edge=0xc6c8c4
const rise=a=>(deck-a.base)/3
export function gantryLevel(x,z,prior){
  if(prior==null)return null
  const c=Math.cos(start[2]),s=Math.sin(start[2])
  const u=(x-start[0])*c+(z-start[1])*s,v=(z-start[1])*c-(x-start[0])*s
  if(u<-.27||u>length+.27||Math.abs(v)>5.39)return null
  if(Math.abs(v)<.832&&u>2.91&&u<length-.4&&prior>deck-1.07)return deck
  for(const a of flights){
    const along=(u-a.u)*a.d,off=v*a.v
    if(along< -landing+.193||along>run+landing-.193||off<.485||off>outer+.616)continue
    if(off<inner-.631){
      if(along>=run+.138&&prior>deck-.76)return deck
      continue
    }
    const lift=rise(a)
    if(along>=run){
      if(prior>deck-.794&&off<inner+.663)return deck
      if(Math.abs(prior-a.base-lift)<.906)return a.base+lift
      continue
    }
    if(along<=0){
      if(Math.abs(prior-a.base-2*lift)<.906)return a.base+2*lift
      continue
    }
    const side=Math.abs(off-inner)<.648,turn=Math.abs(off-outer)<.648
    const t=Math.ceil(along/run*steps)/steps
    if(turn)return Math.abs(prior-a.base-(2-t)*lift)<1.043?a.base+(2-t)*lift:null
    if(side&&Math.abs(prior-a.base-(2+t)*lift)<1.063)return a.base+(2+t)*lift
    if(side&&Math.abs(prior-a.base-t*lift)<1.063)return a.base+t*lift
    // Close the low underside. Continue to allow pedestrians to pass
    // beneath the top of the first flight and the upper platforms.
    if(Math.abs(off-inner)<1.016&&lift*t<2.22&&prior<a.base+.937)return a.base+2.541
  }
  return null
}
function stairTower(b,f,a){
  const h=rise(a),point=(u,y,v)=>[a.u+u*a.d,y,v*a.v]
  const beam=(u,y,v,p,w,z,size,col,d)=>f.line(point(u,y,v),point(p,w,z),size,col,d)
  const slab=(u,y,v,w,t,d,col,top=col)=>f.box(a.u+u*a.d,y-t,v*a.v,w,t,d,col,top,true)
  const far=f.far,high=b.level<2
  const v0=inner-.819,v1=outer+.819
  const t=f.far?.146:.093
  for(let j=0;j<3;j++){
    const forward=j!==1,u=forward?0:run,k=forward?run:0
    const v=forward?inner:outer
    const floor=a.base+j*h,top=floor+h
    if(!far){
      for(let i=0;i<steps;i++){
        const x=u+(k-u)*(i+.5)/steps,y=floor+(i+1)*h/steps
        slab(x,y,v,run/steps+.002,.079,1.632,shadow,galv)
        if(high)slab(x+(forward?-.141:.141),y+.004,v,.035,.028,1.585,edge)
      }
    }else {
      beam(u,floor-.032,v,k,top-.032,v,.147,galv,1.672)
    }
    for(const side of [-1,1]){
      const z=v+.826*side
      beam(u,floor-.057,z,k,top-.057,z,.23,steel,.107)
      beam(u,floor+1.087,z,k,top+1.087,z,t,galv)
      if(!far){
        for(const l of high?[.473,.693,.917]:[.693])beam(u,floor+l,z,k,top+l,z,.041,galv)
        for(let n=0;n<=4;n++){
          const p=u+(k-u)*n*.25,y=floor+h*n*.25
          beam(p,y-.085,z,p,y+1.108,z,.064,galv)
        }
      }
    }
    const w=forward?1:-1
    const end=k+w*landing
    const lo=j<2?v0:.713,hi=j<2?v1:inner+.819
    slab(k+w*landing*.5,top,(lo+hi)*.5,landing,.193,hi-lo,shadow,galv)
    for(const y of far?[1.072]:high?[.226,.445,.673,.889,1.072]:[.445,1.072]){
      const size=y>1?t:.038
      beam(end,top+y,lo,end,top+y,hi,size,galv)
      beam(k,top+y,hi,end,top+y,hi,size,galv)
      if(j<2)beam(k,top+y,lo,end,top+y,lo,size,galv)
      else beam(k,top+y,lo,k,top+y,v0,size,galv)
    }
    if(!far)for(const z of [lo,(hi+lo)*.5,hi])beam(end,top,z,end,top+1.096,z,.063,galv)
  }
  for(const [u,top] of [[-landing,a.base+h*2],[run+landing,deck],[run,a.base+h],[0,a.base+2*h]]){
    for(const v of [v0,v1]){
      if(u===run+landing&&v===v1)beam(u,1.584,v,u,a.base+h,v,.191,steel)
      else beam(u,1.598,v,u,top,v,.191,steel)
      if(!far)b.at(start[0],0,start[1],-start[2],()=>b.hit(a.u+u*a.d,v*a.v,.203,.203))
    }
  }
}

export function gantry(b){
  const f=frame(b,start,0),far=f.far
  const beam=(a,p,w,d,c=steel)=>f.line(a,p,w,c,d)
  const floor=[2.91,5.917,8.916,deck,15.024]
  const side=1.739
  const supports=fn=>{if(!far)b.at(start[0],0,start[1],-start[2],fn)}
  for(const v of [-side,side]){
    for(let h=1;h<5;h++){
      const y=floor[h]
      beam([0,y,v],[length,y,v],.213,.158)
    }
    for(let j=0;j<=30;j++){
      const u=j*bay
      const lo=v<0&&u<30?9.13:1.769
      beam([u,lo,v],[u,15.124,v],far?.197:.142,.197)
      if(lo<3)supports(()=>b.hit(u,v,.226,.209))
      if(b.level===0){
        const z=v*1.009
        for(const x of [u-.083,u+.083])beam([x,lo,z],[x,15.119,z],.025,.205,0x545c5c)
      }
      if(j===30)continue
      if(j%4===1||j%4===2||j===0||j===29){
        for(let h=far?3:1;h<4;h++){
          const y=floor[h],t=floor[h+1]
          if(y<lo-.442)continue
          for(const dir of [-1,1]){
            const a=[u,dir>0?y:t,v],p=[u+bay,dir>0?t:y,v]
            if(far)f.strip(a,p,.101,steel,[0,0,1])
            else beam(a,p,.037,.039,galv)
          }
        }
      }
    }
  }
  for(let i=0;i<=30;i++){
    const x=bay*i
    for(let j=far?3:1;j<5;j++){
      const y=floor[j]
      beam([x,y,-side],[x,y,side],.173,.151)
    }
    if(far||i===30)continue
    for(const d of [-1,1])beam([x,15.025,d*side],[x+bay,15.025,-d*side],.036,.044,galv)
  }
  f.box(length*.5,deck-.192,0,length,.192,2.043,shadow,0x858e8f,true)
  for(const d of [-1,1]){
    const z=1.013*d
    const openings=flights.filter(a=>a.v===d).map(a=>[a.u+a.d*run,a.u+a.d*(run+landing)].sort((x,y)=>x-y))
    let x=0
    for(const [until,resume] of [...openings,[length,length]]){
      for(const y of far?[.217,1.137]:b.level===2?[.086,.612,1.137]:[.086,.238,.388,.531,.684,.847,.986,1.137]){
        beam([x,deck+y,z],[until,deck+y,z],y>1?.089:far?.26:y<.116?.136:.028,.069,galv)
      }
      if(!far){
        const count=Math.ceil((until-x)*.607)
        for(let k=0;k<=count;k++){
          const t=x+(until-x)*k/count
          beam([t,deck,z],[t,deck+1.173,z],.074,.068,galv)
        }
      }
      x=resume
    }
    const a=length
    if(d===1)for(const y of far?[1.137]:[.162,.389,.609,.866,1.137])beam([a,deck+y,-1],[a,deck+y,1],.074,.067,galv)
  }
  for(const a of flights)stairTower(b,f,a)
  // Lift shaft, service enclosure and canopy at the harbour end.
  const x=2.548,r=15.163
  f.box(x*.5,1.982,0,x,r-1.982,2.72,0x456169)
  f.box(x*.5,r,0,x+.317,.192,2.908,steel,0x83878b,true)
  for(const z of [-1.374,1.374]){
    const a=z<0?x:0,d=x-a
    f.glass(0x567579,0,2,4,[a,3,z],[d,3,z],[d,r,z],[a,r,z])
    for(const u of [0,x*.5,x])beam([u,2.4,z],[u,r,z],.094,.122)
  }
  f.glass(0x375458,0,2,4,[-.024,3,-1.37],[-.024,3,1.37],[-.024,r,1.37],[-.024,r,-1.37])
  f.box(1.432,1.908,2.142,2.77,3.659,1.62,0x4f6466)
  supports(()=>b.hit(1.432,.707,2.77,4.292))
}
