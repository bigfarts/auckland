// Fitted roof steps, independent loading covers and glazed return
// offices at 18 Kawana Street. See scripts/auckland/kawana.md.
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {groundAt} from './streetscape-height.js'
import {sheet} from './architecture-te-tiki.js'
import {axis,kawana,west,east,point} from './architecture-kawana-plan.js'
import {kawanaBed} from './architecture-kawana-grounds.js'

const dark=0x35363c,edge=0x272b32,ink=0x1f2227,seal=0x3a3a3b
const white=0xececef,silver=0xa4a8a8,steel=0x5d6066,roof=0xe1e2df
const low=4.35,end=99.36

function side(b,[a,t],[c,d],tone=dark,material='batten'){
  const [x,z]=point(a,t),[u,v]=point(c,d),w=Math.hypot(u-x,v-z)
  return facade(b,{x,z,nx:(z-v)/w,nz:(u-x)/w,w},{
    kind:6,frame:ink,trim:edge,base:8,body:tone,material,salt:Math.round(126+a+t)
  })
}

function panels(w,start,stop,floor,h1,h2){
  w.poly([[start,floor],[stop,floor],[stop,h2],[start,h1]])
  if(w.far)return
  w.poly([[start,h1-.188],[stop,h2-.188],[stop,h2],[start,h1]],edge,.044,'paint')
  const n=Math.round((stop-start)/3.73)
  for(let k=1;k<n;k++){
    const x=start+k*(stop-start)/n,y=h1+(h2-h1)*k/n
    w.fill(x-.015,x+.015,floor,y-.183,.006,edge,'paint')
  }
}

const plane=([h,a,c])=>(u,v)=>h+a*u+c*v
function plates(f,b,unit){
  const {wall,outer,front,back,sign,slope,lights}=unit
  const east=sign<0
  const breaks=east?[front,52.6,75.17,end]:[front,30.2,52.6,75.17,end]
  const l=Math.min(wall,outer),r=Math.max(wall,outer)
  const south=east?[end,back]:[end,end]
  const surfaces=slope.map(plane)
  const bound=k=>k===slope.length?south:[breaks[k],breaks[k]]
  for(const [i,h] of surfaces.entries()){
    const [t]=bound(i),[a,d]=bound(i+1)
    const place=(u,v)=>[u,h(u,v),v]
    let start=t
    const row=(z,q,col)=>{
      f.face(col,place(l,start),place(l,z),place(r,q),place(r,start),27)
      start=z
    }
    for(const z of lights[i]){
      row(z-.502,z-.502,roof)
      row(z+.502,z+.502,0xaebcc1)
    }
    row(a,d,roof)
    const from=east?[r,d]:[l,t],to=east?[r,t]:[l,a]
    const rear=side(b,from,to)
    panels(rear,0,rear.e.w,low,h(...from),h(...to))
    const stop=breaks[i+1]
    const face=east?side(b,[wall,t],[wall,stop]):side(b,[wall,stop],[wall,t])
    const plan=unit.offices.find(([u,v])=>u>=t&&v<=stop)
    const y=z=>h(wall,east?t+z:stop-z)
    if(!plan)panels(face,0,stop-t,low,y(0),y(stop-t))
    else{
      const [a,c,floor,head]=plan
      const x=east?a-t:stop-c,z=east?c-t:stop-a
      if(x>.001)panels(face,0,x,low,y(0),y(x))
      panels(face,x,z,head,y(x),y(z))
      if(z<stop-t-.001)panels(face,z,stop-t,low,y(z),y(stop-t))
      const door=point(wall,east?a+.772:c-.772)
      glass(face,x,z,floor,f.far?floor-3.47:groundAt(b,...door)+.061)
      office(b,f,unit,plan)
    }
    if(i){
      const newer=surfaces[i],older=surfaces[i-1]
      const w=side(b,[r,t],[l,t])
      if(t===52.6){
        w.poly([[0,older(r,t)],[r-l,older(l,t)],[r-l,newer(l,t)],[0,newer(r,t)]])
      }
      const head=u=>[u,newer(u,t)+.188,t]
      if(!f.far)f.line(head(l),head(r),.423,dark,.24)
    }
  }
  const rear=side(b,[l,south[0]],[r,south[1]])
  const tail=surfaces.at(-1)
  panels(rear,0,rear.e.w,low,tail(l,south[0]),tail(r,south[1]))
  if(east){
    const w=side(b,[r,front],[l,front]),h=surfaces[0]
    panels(w,0,r-l,15.65,h(r,front),h(l,front))
  }else{
    // The high warehouse wraps around the back and western return of
    // the lower office roof.
    const split=7.69,t=.52,h=surfaces[0]
    f.face(roof,[l,h(l,t),t],[l,h(l,front),front],[split,h(split,front),front],
      [split,h(split,t),t],27)
    panels(side(b,[l,t],[l,front]),0,front-t,low,h(l,t),h(l,front))
    panels(side(b,[split,t],[l,t]),0,split-l,low,h(split,t),h(l,t))
    panels(side(b,[split,front],[split,t]),0,front-t,15.31,h(split,front),h(split,t))
    panels(side(b,[r,front],[split,front]),0,r-split,15.31,h(r,front),h(split,front))
  }
}

function loading(f,b,unit){
  const {sign,wall}=unit
  for(const [t,d,outer,...q] of unit.covers){
    // Seat the flashing inside the wall. Otherwise independent 1/32 m
    // skyline rounding leaves daylight between long edges and short roofs.
    const inside=wall-sign*.052
    const height=plane(q),l=Math.min(outer,inside),r=Math.max(outer,inside)
    sheet(f,[l,t,r,d],height,[],0,true)
    const w=sign>0?side(b,[wall,d],[wall,t]):side(b,[wall,t],[wall,d])
    const m=(t+d)/2,j=(d-t)*.5
    const floor=f.far?(t<52?8:9):groundAt(b,...point(wall,m))
    const head=height(wall,m)-1.13
    const a=j-2.518,c=j+2.518
    w.fill(a,c,floor-.225,head,.024,ink,'paint')
    for(const x of [a,c])w.band(x-.072,x+.072,floor-.176,head+.013,.097,.01,edge)
    w.band(a-.077,c+.077,head-.042,head+.107,.14,.019,edge)
    if(f.far)continue
    const after=t>75||t>30&&t<32
    const x=(sign>0)===after?-.439:d-t+.441
    w.fill(x-.49,x+.49,floor-.23,floor+2.19,.026,edge,'paint')
    w.band(x-.519,x+.519,floor+2.16,floor+2.232,.081,.018,ink)
    if(w.close){
      w.band(x+.26,x+.368,floor+.927,floor+.961,.12,.034,silver)
      for(let y=floor+.112;y<head-.05;y+=.152)w.fill(a,c,y,y+.021,.037,seal,'paint')
    }
    for(const z of [t+.14,m,d-.14]){
      f.line([wall,height(wall,z)-.251,z],[outer,height(outer,z)-.251,z],.217,steel,.144)
    }
    for(let k=1;k<4;k++){
      const x=wall+(outer-wall)*k/4,y=height(x,m)-.187
      f.line([x,y,t],[x,y,d],.082,silver,.106)
    }
    f.line([outer,height(outer,t)-.079,t],[outer,height(outer,d)-.079,d],.151,edge,.1)
  }
}

function glass(w,a,c,band,floor,entry=true){
  const left=entry?a+1.49:a+.059,right=c-.059
  w.fill(a,a+.059,low,band,0,ink,'paint')
  w.fill(c-.059,c,low,band,0,ink,'paint')
  if(entry)w.window(a+.059,left,low,band-.03,
    {sill:floor,top:band,door:true,lights:1,room:true,depth:.165})
  w.window(left,right,low,band-.03,{sill:floor+.087,top:band,
    lights:Math.round((right-left)/1.38),meeting:.987,room:true,depth:.154})
}

function office(b,f,unit,[t,d,floor,head]){
  const {wall,sign}=unit,u=wall+sign*2.034
  const l=Math.min(u,wall),r=Math.max(u,wall)
  const w=sign<0?side(b,[u,t],[u,d],white,'paint'):side(b,[u,d],[u,t],white,'paint')
  const span=d-t,depth=1.021
  w.fill(0,.493,floor,head)
  w.fill(span-.493,span,floor,head)
  w.window(.493,span-.493,floor,head-.392,{sill:floor+.292,top:head,lights:7,
    room:true,depth,meeting:.981,trim:white})
  for(const z of [t,d]){
    const wing=z===t?side(b,[r,z],[l,z],white,'paint'):side(b,[l,z],[r,z],white,'paint')
    wing.fill(0,r-l,floor,head)
  }
  f.face(steel,[l,head,t],[l,head,d],[r,head,d],[r,head,t])
  f.face(steel,[l,floor,t],[r,floor,t],[r,floor,d],[l,floor,d])
}


// The glazed corners stop short of a projecting upper rim. The return
// to the loading door has a separate, shallower strip of office windows.
function front(b,f,unit){
  const right=unit===east
  const [l,t,r,d,base,band,head]=right?[39.12,9.82,60.8,21.94,7.565,11.55,16.21]:
    [7.69,.018,20.11,8.05,7.957,11.61,16.24]
  const [a,z,c]=right?[39.93,11.54,r]:[l,1.39,18.91]
  const width=r-l
  if(right){
    sheet(f,[l,t,r,16.42],plane([16.62799,-.00185,-.07499]))
    sheet(f,[l,16.42,r,d],plane([14.2302,0,.06422]))
  }else sheet(f,[l-.052,t,r,d],plane([15.99197,-.00159,-.07202]))
  const outside=side(b,[r,t],[l,t],white,'paint')
  const bays=right?[[.44,9.03],[9.71,width-.47]]:[[.48,width-.53]]
  let prior=0
  for(const [x,q] of bays){
    outside.fill(prior,x,band,head)
    outside.window(x,q,band,head-.398,{sill:band+.342,top:head,
      depth:.813,room:true,lights:Math.round((q-x)/1.427),meeting:.64})
    prior=q
  }
  outside.fill(prior,width,band,head)
  const sideWall=right?side(b,[l,t],[l,d],white,'paint'):side(b,[r,d],[r,t],white,'paint')
  const slit=(s,e,y,h,depth,count)=>{
    const x=right?s:d-t-e,q=right?e:d-t-s
    sideWall.window(x,q,band,h,{sill:y,top:head,depth,room:true,lights:count,meeting:.983})
  }
  slit(.456,2.69,band+.348,head-.388,.435,2)
  slit(4.07,d-t-.77,band+1.481,head-1.297,.17,right?4:2)
  const blank=(u,v)=>sideWall.fill(right?u:d-t-v,right?v:d-t-u,band,head)
  for(const [u,v] of [[0,.456],[2.69,4.07],[d-t-.77,d-t]])blank(u,v)
  const rear=side(b,[l,d],[r,d],white,'paint')
  rear.fill(0,width,band,head,-.021)
  const outward=right?side(b,[r,d],[r,t],dark):side(b,[l,t],[l,d],white,'paint')
  outward.fill(0,d-t,band,head,-.014)
  f.face(0xa5a5a6,[l,band,t],[r,band,t],[r,band,d],[l,band,d])
  const store=side(b,[c,z],[a,z],edge,'paint')
  if(right){
    const divider=c-51.62
    glass(store,.317,divider-.16,band,8.037,false)
    store.fill(0,.317,low,band)
    store.fill(divider-.16,divider+.18,low,band)
    // Keep the door in the clear passage between the bed and steps.
    store.fill(divider+.18,divider+1.046,low,band)
    glass(store,divider+1.046,c-a,band,base)
    side(b,[c,d],[c,z]).fill(0,d-z,low,band)
    side(b,[59.96,d],[r,d]).fill(0,.84,low,band)
    side(b,[39.6,d],[a,d]).fill(0,a-39.6,low,band)
  }else{
    glass(store,0,c-a,band,base)
    side(b,[l,.52],[l,z]).fill(0,z-.52,low,band)
    side(b,[c,d],[19.31,d]).fill(0,19.31-c,low,band)
  }
  const lower=right?side(b,[a,z],[a,d],edge,'paint'):side(b,[c,d],[c,z],edge,'paint')
  glass(lower,0,d-z,band,right?base:base+.233,right)
  // Inner faces of parapets, which would otherwise show sky through
  // their backs. Stop below the surveyed cap and inside the roof.
  const tone=0xc9cacc
  for(const u of [l+.062,r-.062])f.box(u,head-.356,(t+d)/2,.117,.356,d-t-.023,tone,white)
  for(const v of [t+.059,d-.059])f.box((l+r)/2,head-.356,v,width-.12,.356,.102,tone,white)
}

function terrace(b,f){
  const t=6.31,d=11.54,l=51.72,r=60.09,w=r-l,h=8.112
  const cast=0xbcb5a8
  f.box((l+r)/2,5.42,(t+d)/2,w,h-5.42,d-t,cast,0xaca6a0)
  const top=plane([11.841,-.00205,-.03302])
  sheet(f,[l,t,r,d],top,[],0,true,0)
  for(const x of [l+.079,(l+r)/2,r-.079]){
    f.box(x,h,t+.077,.135,top(x,t)-h,.139,edge)
  }
  for(const x of [l+.06,r-.06]){
    f.line([x,top(x,t)-.171,t],[x,top(x,d)-.171,d],.147,edge,.175)
  }
  f.line([l,top(l,t)-.154,t],[r,top(r,t)-.154,t],.278,edge,.152)
  const walls=[[[r,t],[l+1.78,t]],[[r,d],[r,t]],[[l,t],[l,d-1.46]]]
  for(const [from,to] of walls){
    const w=side(b,from,to,cast,'archBlock')
    w.band(0,w.e.w,h-.04,h+.788,.039,-.192,cast)
    if(!f.far){
      w.fill(0,w.e.w,5.45,h+.786,.046)
      w.bar(0,h+1.061,w.e.w,h+1.061,-.021,.026,silver)
      for(const x of [0,w.e.w])w.bar(x,h+.781,x,h+1.064,-.024,.031,silver)
    }
  }
  if(f.far)return
  // The private raised deck is a structure, not public paving.
  b.at(axis[0],0,axis[1],-axis[2],()=>{
    b.hit((l+r)/2,(t+d)/2,w,d-t)
    b.hit(l-.548,d-.731,1.117,1.462)
    b.hit(l+.889,t-1.273,1.778,2.568)
  })
  for(let i=1;i<=4;i++){
    f.box(l-.31*(i-.5),6.87,d-.73,.311,h-6.87-i*.144,1.46,cast)
  }
  for(let i=1;i<=9;i++){
    f.box(l+.883,5.61,t-.29*(i-.5),1.769,h-5.61-i*.176,.291,cast)
  }
  for(const x of [l+.026,l+1.731]){
    f.line([x,h+.956,t],[x,h-.627,t-2.61],.036,silver)
    f.line([x,h-.63,t-2.61],[x,h-1.752,t-2.61],.034,silver)
  }
  if(f.coarse)return
  for(let z=t+.226;z<d;z+=.244){
    f.line([l,top(l,z)-.152,z],[r,top(r,z)-.152,z],.028,edge,.045)
  }
}

export function kawanaSheds(b,r){
  if(r[0]!==east.id&&r[0]!==west.id)return false
  const unit=kawana.unit(r)
  if(!unit)return false
  const f=frame(b,axis,0)
  plates(f,b,unit)
  front(b,f,unit)
  loading(f,b,unit)
  if(unit===east){
    terrace(b,f)
    kawanaBed(b,f)
  }
  return true
}
