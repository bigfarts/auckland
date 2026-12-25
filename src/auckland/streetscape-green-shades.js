// Open shelters measured independently of the green and clubhouse.
// See scripts/auckland/bowling-shades.md for the source and limits.
import {shade} from '../mesh.js'
import {groundAt} from './streetscape-height.js'
import {courts,onCourt,greenAttachment} from './streetscape-courts.js'
import {greenRoofs} from './streetscape-green-roofs.js'

const pale=0xb3bfb9,frame=0x7e908c
const road=r=>!(r.flags&6)&&(r.k<=17||r.k===21)

function supportPlan(b,q,row){
  const [cx,cz,dx,dz,width,height,rise,form,bays,rgb]=row
  const x=cx*.01,z=cz*.01
  if(!b.covers(x,z))return
  const length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length
  const l=length*.005,w=width*.005,eave=height*.01
  const cross=Math.sign((z-q.z)*tx-(x-q.x)*tz)
  const surfaces=[...courts(b.region,x,z,l+1)]
  // Continue a long shared roof across a row of evenly spaced
  // supports. A short shelter still has just its two end frames.
  const n=l>4?Math.ceil(l*.5):l>3?2:1,reach=l-(l>3?.28:.24)
  const posts=Array.from({length:n+1},(_,k)=>reach*(2*k/n-1))
  // A narrow lean-to can overhang the bank. Keep each support
  // behind the playing edge, clear of roofed sites and public paths.
  for(const d of [0,.35,.61,.82]){
    const v=d*cross*w,feet=[]
    for(const u of posts){
      const a=x+u*tx-v*tz,c=z+u*tz+v*tx
      if(surfaces.some(p=>onCourt(p,a,c,.25))||b.region.roadAt(a,c,.19,road)||
        b.region.blocked(a,c,.19))break
      const y=groundAt(b,a,c)
      if(!(eave-y>1.85&&eave-y<3.1))break
      feet.push([u,y,v])
    }
    if(feet.length===posts.length)
      return {x,z,angle:Math.atan2(-tz,tx),l,w,eave,rise:rise*.01,form,bays,rgb,feet}
  }
}

export function* greenShades(b,q){
  const plans=greenAttachment(q,greenRoofs)
  if(!plans)return
  for(const plan of plans){
    const cover=supportPlan(b,q,plan)
    if(cover)yield {q,cover}
  }
}

export function shadeFrame(b,r,plateLift){
  const {x,z,angle,l,w,eave:y,rise,form,bays,rgb,feet}=r
  const hip=form===1,lean=form===2
  const crown=y+rise,ridge=l-(hip?w:0)
  const edge=v=>lean?y+rise*(1+v/w)*.5:y
  const sheet=shade(rgb,.69),underside=shade(rgb,.41),low=([u,h,v])=>[u,h-.045,v]
  function panel(...points){
    b.face('paint',sheet,...points)
    b.face('paint',underside,...points.reverse().map(low))
  }
  // Translate the whole frame onto the raised parcel. Both terrain
  // grades must reach the posts while the mesh and ground swap LODs.
  const transition=Object.assign(Object.create(b),{level:b.level?0:1})
  b.at(x,plateLift,z,angle,()=>{
    const a=[-l,y,-w],c=[-l,edge(w),w],d=[l,edge(w),w],e=[l,y,-w]
    const left=[-ridge,crown,0],right=[ridge,crown,0]
    if(rise&&!lean){
      panel(a,left,right,e)
      panel(c,d,right,left)
      if(hip){
        panel(a,c,left)
        panel(d,e,right)
      }
      b.line(...left,...right,.057,.062,pale)
    }else panel(a,c,d,e)

    for(const s of [-1,1]){
      b.box(0,edge(s*w)-.022,s*w,l*2+.034,.073,.046,pale)
      if(!rise||hip)b.box(s*l,y-.022,0,.046,.073,2*w,pale)
      if(lean)b.line(s*l,y-.017,-w,s*l,crown-.017,w,.065,.061,pale)
      else if(rise)for(const dir of [-1,1])
        b.line(s*l,y-.017,dir*w,s*ridge,crown-.017,0,.065,.061,pale)
    }
    for(let i=1;i<bays;i++){
      const u=ridge*(2*i/bays-1)
      for(const dir of [-1,1])
        b.line(u,y,dir*w,u,crown,0,.05,.055,pale)
    }
    for(const [u,grade,v] of feet){
      const a=b.worldPoint(u,0,v)
      const h=Math.min(grade,groundAt(transition,a.x,a.z))
      const top=edge(v)-.055
      b.box(u,(h+top)*.5-.022,v,.086,top-h+.066,.088,frame,'metal')
      if(lean)b.line(u,y-.055,-w,u,crown-.055,w,.084,.075,pale)
      else b.box(u,top,0,.084,.075,w*2-.045,pale)
      b.hit(u,v,.135,.135)
      if(b.level===0){
        b.box(u,h+.031,v,.163,.111,.163,frame,'metal')
        for(const dir of [-1,1]){
          const end=dir*w*.79
          if(Math.abs(end-v)>.24)b.line(u,top-.31,v,u,edge(end)-.055,end,.041,.046,frame,'metal')
        }
      }
    }
  })
}
