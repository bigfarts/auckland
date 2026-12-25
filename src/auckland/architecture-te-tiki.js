// Te Tiki Road. Steel portal buildings with separate eaves, rooflight
// strips, office ends and side-loading clearances.
import {frame} from './architecture-frame.js'
import {facade} from './architecture-survey-wall.js'
import {groundAt} from './streetscape-height.js'
import {axis,point,western,landingPlan} from './architecture-te-tiki-plan.js'

const silver=0xcaccce,roof=0xe1e2df,clear=0x9faeb3,soffit=0x989b98
const steel=0x777c7f,trim=0x4b5357,dark=0x363e42,cast=0xb8b9b2
function wall(b,l,t,r,d,body=silver){
  const [x,z]=point(l,t),[u,v]=point(r,d),w=Math.hypot(u-x,v-z)
  return facade(b,{x,z,w,nx:(z-v)/w,nz:(u-x)/w},{
    kind:6,frame:dark,trim,base:8,body,material:'batten',salt:146
  })
}

// Split the roof at the visible translucent strips. Both surfaces share
// exact edges so the lights do not shimmer against the steel.
export function sheet(f,[l,t,r,d],plane,strips=[],width=.842,under=false,opaque=0){
  const p=(x,z)=>[x,plane(x,z),z]
  const face=(a,b,col)=>{
    if(a<b)f.face(col,p(a,t),p(a,d),p(b,d),p(b,t),27)
  }
  let a=l
  for(const [k,x] of strips.entries()){
    const u=x-width*.5,v=x+width*.5
    if(u<=a||v>=r)continue
    face(a,u,roof)
    face(u,v,k<opaque?roof:clear)
    a=v
  }
  face(a,r,roof)
  if(!under)return
  const q=(x,z)=>[x,plane(x,z)-.138,z]
  f.face(soffit,q(l,t),q(r,t),q(r,d),q(l,d))
  const corners=[[l,t],[l,d],[r,d],[r,t]]
  for(let k=0;k<4;k++){
    const a=corners[k],b=corners[(k+1)%4]
    f.face(trim,q(...a),q(...b),p(...b),p(...a))
  }
}
const run=(n,x,w)=>Array.from({length:n},(_,k)=>x+w*k)
const largeLights=run(14,5.89,7.343)
const smallLights=run(10,147.11,5.292)
const eastDock=Array.from({length:9},(_,k)=>147.57+5.287*k-.492*(k%2))

function end(w,a,z,h,ridge,base,office=false){
  const span=w.e.w,low=base-2.7,seam=base+4.04
  w.fill(0,span,low,seam,0,cast,'plaster',[.62,.62,1,1])
  w.poly([[0,seam],[ridge,seam],[ridge,h],[0,a]])
  w.poly([[ridge,seam],[span,seam],[span,z],[ridge,h]])
  w.band(0,span,seam-.043,seam+.083,.041,-.052,trim,false)
  if(w.far)return
  for(const [l,r,b,t] of [[0,ridge,a,h],[ridge,span,h,z]]){
    w.poly([[l,b-.204],[r,t-.204],[r,t],[l,b]],trim,.034,'paint')
  }
  const n=Math.round(span/4.26)
  for(let k=1;k<n;k++){
    const x=k*span/n,top=x<ridge?a+(h-a)*x/ridge:h-(h-z)*(x-ridge)/(span-ridge)
    w.fill(x-.017,x+.017,low,seam,.009,steel,'paint')
    if(k%2===0)w.band(x-.048,x+.048,seam,top-.173,.044,-.01,silver,false)
  }
  for(const x of [.164,span-.164])w.band(x-.087,x+.087,low,a,.137,-.024,trim)
  if(!w.close)return
  // Keep the vents clear of the lower projection on the western return.
  for(let i=0;i<n;i+=5){
    const x=(i+.54)*span/n
    if(office&&x>ridge-.8)continue
    w.fill(x-.698,x+.698,a-1.82,a-.87,.009,dark,'paint')
    for(let j=0;j<8;j++)w.band(x-.688,x+.688,a-1.798+j*.114,
      a-1.74+j*.114,.056,.011,steel,false)
  }
}

function wallRun(w,eave,low,visible,start=0){
  const span=w.e.w
  if(start)w.fill(0,start,17.48,eave)
  w.fill(start,span,low-2.8,low+4.08,0,cast,'plaster',[.59,.59,1,1])
  w.fill(start,span,low+4.08,eave)
  if(!visible)return
  w.band(0,span,eave-.216,eave,.163,-.024,trim)
  if(w.far)return
  const n=Math.round(span/5.32)
  for(let i=1;i<n;i++){
    const t=i*span/n
    if(t<start)continue
    w.fill(t-.017,t+.017,low-2.8,low+4.08,.008,steel,'paint')
  }
}

// The image resolves the covers and entrance shades but the ground
// behind them is shaded. The number and positions of doors are estimates.
function shutter(w,x,y,width){
  const l=x-width*.5,r=x+width*.5,head=y+4.67
  w.fill(l,r,y-.21,head,.036,0x828d92,'paint')
  for(const t of [l,r])w.band(t-.104,t+.105,y-.22,head+.15,.199,.023,dark)
  w.band(l-.12,r+.12,head-.129,head+.195,.31,.017,trim)
  if(w.b.level>1)return
  for(let h=y+.165;h<head-.16;h+=.184)w.fill(l,r,h,h+.025,.057,trim,'paint')
  w.fill(l,r,y+.018,y+.134,.074,dark,'paint')
}

function dock(b,f,q,w,large){
  const [l,t,r,d]=q.dock
  const lines=large?largeLights.slice(4,13):eastDock
  sheet(f,q.dock,q.cover,lines,large?.818:1.04,true)
  const n=large?6:5,pitch=(r-l)/n
  const start=large?t:d,wall=large?d:t
  for(let i=0;i<=n;i++){
    const x=l+.116+(r-l-.232)*i/n
    const at=z=>q.cover(x,z)-.283
    if(!f.far){
      f.line([x,at(t),t],[x,at(d),d],.224,steel,.241)
      if(large){
        // Leave the truck approach at the east end unobstructed.
        const z=t+.81
        if(i<n){
          f.box(x,8.9,z,.218,at(z)-8.9,.231,steel)
          f.line([x,at(z)-1.51,z],[x,at(z+2.48),z+2.48],.169,steel)
          b.at(axis[0],0,axis[1],-axis[2],()=>b.hit(x,z,.218,.231))
        }
        f.line([x,at(d)-1.39,d],[x,at(d-4.8),d-4.8],.203,steel)
      }else f.line([x,18.29,t],[x,q.cover(x,t+3.7),t+3.7],.061,steel)
    }
    if(i===n)break
    const u=l+pitch*(i+.5)
    const y=f.far?q.low:groundAt(b,...point(u,wall))
    shutter(w,large?q.r-u:u-q.l,y,large?5.1:4.32)
    if(!f.coarse){
      for(let j=1;j<5;j++){
        const z=wall+(start-wall)*j/5
        f.line([x,q.cover(x,z)-.195,z],[x+pitch,q.cover(x+pitch,z)-.195,z],.086,silver,.115)
      }
    }
  }
}

function offices(w,low,top,count,door=-1){
  const width=w.e.w/count,middle=top-3.81
  w.fill(0,w.e.w,7,low)
  for(let i=0;i<count;i++){
    const l=i*width,r=l+width,gate=i===door
    const x=l+.171,u=r-.171
    w.fill(l,x,low,top)
    w.fill(u,r,low,top)
    w.window(x,u,low,middle-.158,{sill:low+(gate?0:.52),door:gate,top:middle+.311,
      lights:gate?2:3,seed:81+i,depth:.146,room:true})
    w.window(x,u,middle+.311,top-.67,{sill:middle+.531,top,depth:.172,
      lights:3,seed:155+i,room:true})
    if(gate)w.band(x-.06,u+.06,low-.19,low,.164,-.211,steel)
  }
  w.band(0,w.e.w,middle-.085,middle+.139,.13,-.026,trim)
  w.band(0,w.e.w,top-.328,top,.138,-.068,dark)
}

function officeEnd(b,f,q,large){
  const [l,t,r,d]=q.office,top=large?20.83:17.48
  const low=large?13.97:9.81
  sheet(f,q.office,q.porch)
  const rim=[[l,t],[l,d],[r,d],[r,t]]
  for(let i=0;i<4;i++){
    const [a,b]=rim[i],[c,e]=rim[(i+1)%4]
    f.face(trim,[c,q.porch(c,e),e],[a,q.porch(a,b),b],[a,top,b],[c,top,e])
  }
  offices(wall(b,l,t,l,d,dark),low,top,large?3:4)
  if(large){
    offices(wall(b,r,t,l,t,dark),low,top,7,3)
    wall(b,r,d,r,t,trim).fill(0,d-t,8.21,top)
    wall(b,l,d,q.l,d,trim).fill(0,q.l-l,8.21,top)
    f.box(7.82,16.93,t-.53,4.02,.154,1.16,trim,silver,true)
    for(let j=0;j<4;j++)f.box(3.99+j*1.26,20.24,-61.83,.89,.71,1.133,steel,silver)
  }else{
    offices(wall(b,l,d,145.02,d,dark),low,top,3,2)
    wall(b,r,t,l,t,trim).fill(0,r-l,7,top)
    f.box(143.04,12.84,d+.807,3.73,.164,1.78,trim,silver,true)
    for(const x of [141.42,144.57])f.line([x,14.33,d],[x,12.98,d+1.57],.047,steel)
  }
}

// Dark, open security panels follow the banks. The rail and post lines
// are visible in the aerial. Pitch, finish and height are approximate.
function boundary(b,path){
  const ink=0x373a3d
  for(let k=1;k<path.length;k++){
    const [x,z]=point(...path[k-1]),[u,v]=point(...path[k])
    const length=Math.hypot(u-x,v-z),n=Math.round(length/2.396)
    b.at(x,0,z,Math.atan2(z-v,u-x),()=>{
      b.hit(length*.5,0,length,.09)
      let a=0,base
      for(let i=0;i<=n;i++){
        const d=length*i/n,h=groundAt(b,x+(u-x)*i/n,z+(v-z)*i/n)
        if(i||k===1){
          const w=i===0||i===n?.107:.068
          b.box(d,h+.853,0,w,1.99,w,ink,'metal')
        }
        if(i){
          for(const y of [.186,1.605])b.line(a,base+y,0,d,h+y,0,.043,.039,ink,'metal')
          // Use just the vertical threads of the area-filtered material.
          // Keep V between threads 23 and 24, with an integer number of
          // uprights per panel. Avoid a thousand thin boxes and shimmer.
          const span=.043*Math.round((d-a)/.134)
          b.face('twine',ink,[a,base+.082,0],[d,h+.082,0],[d,h+1.795,0],[a,base+1.795,0],
            [0,1.003,span,1.003,span,1.017,0,1.017])
        }
        a=d
        base=h
      }
    })
  }
}

export function landingWarehouse(b,r){
  const q=landingPlan(r)
  if(!q)return false
  const {l,t,d,h,low,ridge,pitch}=q
  const f=frame(b,axis,0),large=q===western
  const height=(x,z)=>h-pitch*Math.abs(z-ridge)
  const lights=large?largeLights:smallLights
  // The first seven strips on the south-west roof are opaque. Split
  // them at the same U positions either side of the ridge so that
  // rounding to 1/32 m in the packed view cannot open hairline gaps.
  sheet(f,[l,t,q.r,ridge],height,lights,large?.846:1.063)
  sheet(f,[l,ridge,q.r,d],height,lights,large?.846:1.063,false,large?7:0)
  f.box((l+q.r)/2,h-.056,ridge,q.r-l,.125,.328,trim,silver)
  const a=height(l,t),z=height(l,d)
  end(wall(b,l,t,l,d),a,z,h,ridge-t,low,!large)
  end(wall(b,q.r,d,q.r,t),z,a,h,d-ridge,low)
  const north=wall(b,q.r,t,l,t),south=wall(b,l,d,q.r,d)
  wallRun(north,a,low,large)
  wallRun(south,z,low,!large,large?0:145.02-l)
  dock(b,f,q,large?north:south,large)
  officeEnd(b,f,q,large)
  if(!f.far)for(const path of q.fences)boundary(b,path)
  return true
}
