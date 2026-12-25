import {lining} from './architecture-panelling.js'
import {measuredWindows} from './architecture-street-cladding.js'
import {veneerUV} from './architecture-veneer.js'
import {shade} from '../mesh.js'

// Keep every sash, screen and recess in a measured interval together.
// A surveyed ground-floor head need not coincide with the default
// room height. Preserve the earlier clearance checks at the actual sill.
export function cornerOpenings(plan,p,e,bottom,high,grade,detail){
  const q=p.observedWindows,half=e.w*.5
  if(q.entry&&plan.door?.observed!==q.entry)return
  const [left,right]=q.extent??[0,100*e.w]
  const reserve={l:left*.01-half,r:right*.01-half}
  const a=q.ground,c=q.windows
  if(!c.length)return
  const top=Math.max(...a.map(w=>w[3]),0)*.01
  const sill=Math.min(...c.map(w=>w[2]))*.01
  const head=Math.max(...c.map(w=>w[3]))*.01
  const split=Math.max(top+.21,Math.min(2.54,sill-.29))
  if(split>sill-.255||bottom>split-1.81||head>high-.18)return
  const upper=measuredWindows(p,e,split,Math.min(high,head+.49),grade,detail)
  const ground=measuredWindows(p,e,bottom,split,grade,detail,true)
  if(!upper||!ground)return
  const clear=({l,r,c})=>!plan.door||c<plan.door.y||l>plan.door.t+.687||r<plan.door.t-.687
  if(!ground.every(clear))return
  let pocket
  if(q.recess){
    const [x,u,y,v,depth]=q.recess
    const l=x*.01-half,r=u*.01-half,c=v*.01,a=y*.01
    if(l<.14-half||r>half-.14||a<bottom-.05||c>sill-.16||
       Math.max(grade(l,.14),grade(r,.14))+.1>a||!clear({l,r,c})||
       ground.some(w=>w.l<r+.12&&w.r>l-.12))return
    pocket={l,r,a,c,depth:depth*.01}
  }
  for(const win of [...upper,...ground]){
    plan.windows.push(win)
    plan.cuts.push(win)
  }
  if(pocket)plan.cuts.push(pocket)
  plan.panel={q,pocket,upper,ground}
  return reserve
}

export function cornerDetails(b,p,e,plan){
  const {q,pocket,upper,ground}=plan.panel
  const trim=q.trim
  if(pocket){
    // The reveal is visible but the back of the dark bay is hidden.
    // Close it with a shadowed surface. Do not infer a second door.
    const {l,r,a,c,depth}=pocket,d=-depth
    const wall=shade(p.body,.55)
    b.face('homeBrick',wall,[l,a,d],[r,a,d],[r,c,d],[l,c,d],
      veneerUV(p,l,r,a,c),[.731,.67,.43,.532])
    // Only the vertical seam and shaded panel at the back are seen.
    // The lower few centimetres are screened from the source cameras.
    if(q.rear){
      const s=l+(r-l)*q.rear*.01
      b.box(l+(s-l)*.5,(a+c)*.5,d+.019,s-l-.026,c-a-.043,.035,0x3c3936,'paint',.683)
      b.box(s,(a+c)*.5,d+.027,.048,c-a-.041,.067,trim,'metal')
      if(!b.level)b.box((s+l)*.5,c-.061,d+.038,s-l+.022,.049,.083,trim,'metal')
    }
    // The visible soffit faces down and darkens towards the back.
    // Keep the buried upper skin for the light-facing shadow pass.
    lining(b,l,r,a,c,d,0,p.body,'homeBrick',p.body,p,true)
    const lid=c+.032
    b.face('paint',wall,[l,lid,0],[r,lid,0],[r,lid,d],[l,lid,d])
    b.box((l+r)*.5,a-.026,d*.44,r-l+.056,.052,depth*1.14,0x999386,'paint',.81)
  }
  if(q.spandrel){
    const [l,r,a,c,col]=q.spandrel
    b.box((l+r)*.005-e.w*.5,(a+c)*.005,.038,(r-l)*.01,(c-a)*.01,.091,col)
  }
  for(const [index,right,width,vent] of q.shutters??[]){
    const win=(index?ground:upper)[0]
    ventScreen(b,win,right,width*.01,trim,vent*.01)
  }
}

// A shutter can cover one entire light, or just the head of an
// entrance screen. Seat the blades inside the two end stops.
export function ventScreen(b,win,right,w,back,vent,mm=80,blade=0x42403c){
  const x=win.x+(right?1:-1)*(win.w-w)*.5
  b.box(x,win.y,-.006,w,win.h,.064,back,'paint',.704)
  if(b.level||!vent)return
  const n=Math.max(1,Math.round(vent*1000/mm)),pitch=vent/n
  for(let i=0;i<n;i++){
    const y=win.y+win.h*.5-.031-pitch*(i+.5)
    b.at(x,y,.051,0,()=>b.box(0,0,0,w-.038,.016,.063,blade,'metal'),.51)
  }
}

// The raised coping mitres in plan. Both sides of a stepped corner
// share the same cut, including the narrow return under the cap.
export const copingDepth=.054
export function cornerCoping(b,sides,i,p,low,y,h,extended){
  const n=sides.length,e=sides[i]
  const offset=q=>(q.nx*e.nz-q.nz*e.nx)/(1+q.nx*e.nx+q.nz*e.nz)
  const left=offset(sides[(i+n-1)%n]),right=offset(sides[(i+1)%n])
  b.at(e.cx,low,e.cz,e.yaw,()=>{
    const l=-e.w*.5,r=-l,d=-.13,top=h-copingDepth
    const L=(a,t)=>[l+t*left,a,t],R=(a,t)=>[r+t*right,a,t]
    if(!extended)b.face(b.level===2?'far':p.brick?'homeBrick':p.material,p.body,
      L(y,0),R(y,0),R(top,0),L(top,0),p.brick?veneerUV(p,l,r,y,top):null)
    b.face('paint',0x5c5753,R(y,d),L(y,d),L(top,d),R(top,d))
    const cap=0x343436,u=.031,v=-.147
    b.face('metal',cap,L(top,u),R(top,u),R(h,u),L(h,u))
    b.face('metal',cap,L(h,u),R(h,u),R(h,v),L(h,v))
    b.face('metal',cap,R(top,v),L(top,v),L(h,v),R(h,v))
    if(!b.level)b.face('metal',cap,R(top,u),L(top,u),L(top,v),R(top,v))
  })
}
