// The close model and persistent skyline share the same four ground
// entries, two wings, top setback, central rooflight and plant enclosures.
import {frame} from './architecture-frame.js'
import {axes,daldyPlan,coordinate,centre,halfGap,width,depth,wings,
  screens,lobbyTop,ledge,attic,crown,setback} from './architecture-daldy-plan.js'

const brick=0x995947,joint=0x563f39,copper=0xc47a58,patina=0x996249
const bronze=0x353b40,glass=0x40606e,slab=0x8b9294
const pitch=(ledge-lobbyTop)/6

function pane(f,l,r,a,b,d,n,m,colour=glass,seed=15){
  f.glass(colour,0,n,m,[l,a,d],[r,a,d],[r,b,d],[l,b,d],seed)
}
function brickwork(f,l,r,a,h,d){
  f.face(brick,[l,a,d],[r,a,d],[r,h,d],[l,h,d],24)
  for(const [u,v] of [[l,0],[r,d]])f.face(brick,[u,a,v],[u,a,d-v],[u,h,d-v],[u,h,v],24)
  f.face(joint,[l,h,d],[r,h,d],[r,h,0],[l,h,0])
}

function entrance(f,x,y){
  const l=x-2.92,r=x+2.92,h=y+4.55
  brickwork(f,l-.48,l,y-1,h,.74)
  brickwork(f,r,r+.48,y-1,h,.74)
  brickwork(f,l,r,h-.51,h,.74)
  f.face(joint,[l,h-.51,0],[r,h-.51,0],[r,h-.51,.74],[l,h-.51,.74])
  pane(f,l,r,y,h-.51,0,4,1,0x44575b)
  f.face(bronze,[l,y-1,0],[r,y-1,0],[r,y,0],[l,y,0])
  if(f.far)return
  for(const t of [l,x-1.22,x+1.22,r])f.box(t,y,.033,.084,4.04,.089,bronze)
  f.box(x,y+2.56,.037,5.84,.109,.125,bronze)
  f.box(x,y,.04,.067,2.57,.081,bronze)
  f.box(x,y-.033,.153,5.84,.071,.359,0x85837c)
  if(f.coarse)return
  for(const sign of [-1,1]){
    const u=x+sign*.144
    f.box(u,y+.831,.131,.037,.763,.043,0xb1acad)
    for(const h of [.875,1.55])f.box(u,y+h,.093,.032,.043,.078,0x646768)
    f.box(x+sign*2.89,y+2.516,.401,.158,.624,.29,bronze)
    f.face(0xf4e8ca,[x+sign*2.89-.064,y+2.552,.55],[x+sign*2.89+.064,y+2.552,.55],
      [x+sign*2.89+.064,y+3.103,.55],[x+sign*2.89-.064,y+3.103,.55],20)
  }
}

function base(f,l,r,seed){
  if(r-l<.1)return
  const bays=Math.max(1,Math.round((r-l)/6.27)),w=(r-l)/bays
  f.face(joint,[l,1,0],[r,1,0],[r,3.13,0],[l,3.13,0])
  pane(f,l,r,3.13,lobbyTop,0,bays*4,1,0x425357,seed)
  for(let k=0;k<bays;k++){
    const a=l+k*w
    if(!f.far){
      brickwork(f,a,a+.41,2.4,lobbyTop,.157)
      if(!f.coarse){
        for(let j=1;j<4;j++)f.box(a+j*w*.25,2.94,.011,.053,4.98,.063,bronze)
        f.box(a+w/2,5.94,.035,w,.073,.086,bronze)
      }
    }
  }
  f.box((l+r)/2,6.94,.685,r-l,.152,1.37,bronze,0x696d73,true)
  if(!f.coarse)for(let x=l+.36;x<r-.2;x+=w*.5){
    f.box(x,6.85,.696,.071,.095,1.39,bronze)
    f.line([x,7.063,1.28],[x,7.984,.085],.024,0x696b73)
  }
}

function podium(b,f,line,w,x,dock){
  // Adapt just the sill to each footpath, without flattening the lane.
  const [a,z,yaw]=line
  const y=f.far?3.2:b.ground(a+x*Math.cos(yaw),z+x*Math.sin(yaw))
  entrance(f,x,y)
  pane(f,x-3.4,x+3.4,y+4.55,lobbyTop,0,4,1)
  base(f,0,x-3.4,27)
  if(!dock)return base(f,x+3.4,w,84)
  base(f,x+3.4,dock-3.1,65)
  base(f,dock+3.1,w,62)
  const l=dock-3.1,r=dock+3.1
  f.face(0x42474a,[l,1,0],[r,1,0],[r,lobbyTop,0],[l,lobbyTop,0])
  brickwork(f,l,r,7.01,lobbyTop,.13)
  if(!f.coarse)for(let h=3.2;h<7;h+=.19)f.box(dock,h,.019,6.2,.033,.041,bronze)
}

// A stair of copper-coloured cladding crosses the curtain wall. Offset
// every folded pair below its lintel, away from the glass behind it.
function screen(f,l,r,descending,seed){
  const outside=r-l>42
  const steps=outside?[0,.226,.39,.554,.718,1]:[0,.272,.512,.752,1]
  const n=steps.length-1
  const tracks=Array.from({length:n},(_,k)=>l+(r-l)*steps[k])
  for(let i=0;i<n;i++){
    const a=tracks[i],b=tracks[i+1]??r,w=b-a
    const last=descending?i:n-1-i,h=ledge-pitch*(last+(outside?0:1))
    f.box((a+b)/2,h-.384,.246,w+.026,.433,.528,copper,patina,true)
    if(i)f.box(a,h+(descending?-.32:-pitch-.32),.238,.372,pitch,.53,copper,patina)
    if(f.coarse)continue
    const panels=Math.max(2,Math.round(w/1.63))
    const span=w/panels
    for(let j=0;j<panels;j++){
      const x=a+(j+.5)*span
      if(outside){
        f.box(x,h-.062,.149,.05,ledge-h+.03,.288,bronze)
        continue
      }
      const left=x-.45*span,right=x+.45*span
      for(let row=0;row<4-last;row++){
        const top=h-.48-row*pitch,bottom=top-pitch+.31
        const c=[x,(top+bottom)/2,.562]
        const shade=(j+row+seed)%2?0xa7816b:0xbfa792
        f.face(shade,[left,bottom,.048],[right,bottom,.048],c,null,25)
        f.face(0x8c7462,[right,top,.048],[left,top,.048],c,null,25)
      }
    }
  }
}

function facade(b,line,street,facing){
  const f=frame(b,line,0)
  const cross=street===0||street===2
  const span=cross?width:depth,x=cross?(street===0?centre:width-centre):depth*.5
  podium(b,f,line,span,x,street===0?62.12:0)
  const ranges=cross?[[0,x-halfGap],[x+halfGap,width]]:[[0,depth]]
  for(const [k,[l,r]] of ranges.entries()){
    const n=Math.round((r-l)/1.65)
    pane(f,l,r,lobbyTop,ledge,0,n,6,glass,33*street+17*k)
    f.box((l+r)/2,ledge-.145,.049,r-l,.147,.14,bronze)
    if(!f.coarse)for(let i=0;i<n;i++){
      const x=l+(i+.17)*(r-l)/n
      f.box(x,lobbyTop,.069,.051,ledge-lobbyTop,.147,0x4b5459)
    }
    if(facing)screen(f,l,r,!cross,street)
  }
  if(cross){
    pane(f,x-halfGap,x+halfGap,lobbyTop,attic,0,4,7,0x324b57,street+119)
    if(!f.far)for(let k=-2;k<=2;k++)f.box(x+k*halfGap/2,lobbyTop,.064,.084,attic-lobbyTop,.131,bronze)
  }
}

function roof(f){
  const l=centre-halfGap,r=centre+halfGap
  const a=setback,b=depth-setback
  // The glazing runs the full length of the atrium. Short return
  // walls at either entrance meet the inset top floor.
  for(const [x,right] of [[l,false],[r,true]]){
    for(const [u,v] of [[0,a],[b,depth]]){
      const m=right?u:v,n=right?v:u
      f.glass(glass,0,2,1,[x,ledge,m],[x,ledge,n],[x,attic,n],[x,attic,m])
    }
  }
  f.face(0x8dabb5,[l,attic,depth],[r,attic,depth],[r,attic,0],[l,attic,0],27)
  if(!f.far)for(let z=.11;z<depth;z+=1.79)f.box(centre,attic,z,r-l,.071,.092,bronze)
  for(const [k,[u,v]] of wings.entries()){
    const x=u+(k?0:a),y=v-(k?a:0)
    f.face(slab,[u,ledge,depth],[v,ledge,depth],[v,ledge,0],[u,ledge,0],27)
    pane(f,x,y,ledge,attic,b,20,1)
    pane(f,y,x,ledge,attic,a,20,1)
    const p=k?y:x
    const start=k?b:a,finish=k?a:b
    f.glass(glass,0,27,1,[p,ledge,start],[p,ledge,finish],[p,attic,finish],[p,attic,start])
    f.face(slab,[x,attic,b],[y,attic,b],[y,attic,a],[x,attic,a],27)
  }
  for(const [x,z,u,v] of screens){
    const h=crown-attic
    f.box((x+u)/2,attic,(z+v)/2,u-x,h,v-z,0x3f484d,0x666969)
    if(!f.coarse)for(let j=1;j<9;j++){
      for(const d of [z-.036,v+.036])f.box((x+u)/2,attic+j*.333,d,u-x,.076,.078,bronze)
    }
  }
}

export function daldyOffice(b,r){
  if(!daldyPlan(r))return false
  facade(b,[...coordinate(0,depth),axes[2]],0,false)
  facade(b,[...coordinate(width,depth),axes[2]-Math.PI/2],1,true)
  facade(b,[...coordinate(width,0),axes[2]+Math.PI],2,true)
  facade(b,[...coordinate(0,0),axes[2]+Math.PI/2],3,false)
  roof(frame(b,axes,0))
  return true
}
