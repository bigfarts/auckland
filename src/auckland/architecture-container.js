// A painted container kiosk. The front edge, counter bays, colour and
// sign come from the exterior review. Reuse the measured roof at every
// distance. Fit each wall to its actual width and each hip endpoint.
import {roof,pitchStations} from './roofs.js'
import {facade} from './architecture-survey-wall.js'
import {pavilionSurvey} from './architecture-pavilion-plan.js'

const steel=0x393537,shadow=0x34272a,timber=0x996446,edge=0x81202b

export function flutes(w,l,r,low,high){
  if(!w.close)return w.fill(l,r,low,high)
  const n=Math.max(1,Math.round((r-l)/.275)),step=(r-l)/n
  const line=(a,c,h,k)=>w.poly([[a,low,h],[c,low,k],[c,high,k],[a,high,h]],w.p.body,0,
    'paint',[.68,.68,.94,.94])
  for(let j=0;j<n;j++){
    const a=l+step*j,b=a+.33*step,c=a+.46*step,d=a+.87*step
    line(a,b,0,0)
    line(b,c,0,.036)
    line(c,d,.036,.036)
    line(d,a+step,.036,0)
  }
}

function counter(w,l,r,low,high){
  const b=w.b,a=r-l
  if(b.level>1)return w.fill(l,r,low,high,0,shadow)
  // Open serving hatch with a recessed back and splayed shadow jambs.
  const depth=1.24
  w.fill(l,r,low,high,-depth,0x50413b)
  w.poly([[l,low,0],[l,low,-depth],[l,high,-depth],[l,high,0]],shadow)
  w.poly([[r,low,-depth],[r,low,0],[r,high,0],[r,high,-depth]],shadow)
  w.poly([[r,high,0],[l,high,0],[l,high,-depth],[r,high,-depth]],steel)
  w.band(l-.055,r+.055,low-.07,low+.036,.264,-depth,timber)
  w.band(l-.059,r+.059,high-.03,high+.076,.083,-.043,edge)
  for(const x of [l,r])w.band(x-.044,x+.044,low+.037,high-.029,.061,-.027,edge)
  w.band(l,r,low+.326,low+.362,-.97,-depth,timber)
  if(!w.close)return
  // Cups, equipment and a lit rail are inferred counter fittings.
  w.band(l+.24*a,l+.42*a,low+.035,low+.417,-.369,-.692,0x272625)
  w.band(l+.246*a,l+.414*a,low+.177,low+.377,-.363,-.369,0x707677)
  for(let i=0;i<7;i++){
    const x=r-.234-i*.107
    w.band(x-.035,x+.035,low+.363,low+.514+(i%3)*.029,-1.045,-1.128,i%2?0xece1cb:0xae824b)
  }
  b.line(...w.pos(l+.18,high-.084,-.554),...w.pos(r-.18,high-.084,-.554),.037,.043,0xffdc8e,'archLantern')
}

function sign(b,e,base,skin,q){
  if(b.level>=2||!q.lettering)return
  const width=Math.min(q.width,e.w-.4),rise=width*.145
  const top=skin(e.cx,e.cz),y=top+rise*1.34
  const p=(a,h,d)=>[e.cx+e.nz*a+e.nx*d,h,e.cz-e.nx*a+e.nz*d]
  for(const t of [-.46,-.23,0,.23,.46]){
    const x=t*width,[u,,v]=p(x,0,-.082)
    b.line(u,skin(u,v)-.064,v,...p(x,y-.34*rise,-.082),.033,.037,steel,'metal')
  }
  for(const h of [y-.39*rise,y+.36*rise])
    b.line(...p(-width*.49,h,-.068),...p(width*.49,h,-.068),.021,.034,steel,'metal')
  b.at(e.cx,base,e.cz,e.yaw,()=>{
    b.label(q.lettering,0,y-base,-.038,width,rise,0xffebbd,0xe65228,'marquee')
  })
}

function wall(w,base,skin,front,q){
  const {e,b}=w,width=e.w,cap=base+2.794
  const foot=w.far?base-.4:Math.min(base-.091,b.ground(e.x,e.z)-.12,
    b.ground(e.u,e.v)-.12,b.ground(e.cx,e.cz)-.12)
  w.fill(0,width,foot,base+.109,0,edge)
  const low=base+.109
  if(!front){
    flutes(w,0,width,low,cap)
    if(b.level<2){
      // Corner castings, vertical locking rods and low horizontal rails.
      for(const u of [0,width])w.band(u-.055,u+.055,low-.063,cap+.046,.068,-.045,q.paint)
      w.band(0,width,low-.069,low+.067,.072,-.027,edge)
      if(w.close&&width<9)for(const u of [.24,.36,.64,.76]){
        const x=width*u
        b.line(...w.pos(x,low,.074),...w.pos(x,cap,.074),.037,.043,edge,'metal')
        for(const h of [.19,.95,2.5])w.band(x-.05,x+.05,low+h-.029,low+h+.029,.097,.037,steel)
      }
    }
  }else{
    const span=width*.66,start=(width-span)/2,sill=base+.979,head=cap-.339
    const post=Math.min(.78,.07*span),bay=(span+post)/q.bays
    flutes(w,0,start,low,cap)
    flutes(w,start+span,width,low,cap)
    for(let k=0;k<q.bays;k++){
      const l=start+k*bay,r=l+bay-post
      flutes(w,l,r,low,sill)
      w.fill(l,r,head,cap)
      counter(w,l,r,sill,head)
      if(k+1<q.bays){
        flutes(w,r,r+post,low,cap)
        if(b.level<2){
          w.band(r+.047,r+post-.047,sill+.19,head-.11,.084,.031,0x242429)
          if(w.close)for(let j=0;j<9;j++)
            w.fill(r+.085,r+post-(j%3===1?.21:.094),head-.264-j*.104,head-.251-j*.104,.086,0xb0a68c)
        }
      }
    }
  }
  const cuts=pitchStations(e,skin)
  for(let k=1;k<cuts.length;k++){
    const u=width*cuts[k-1],v=width*cuts[k]
    const at=x=>skin(e.x+e.nz*x,e.z-e.nx*x)
    w.poly([[u,cap],[v,cap],[v,at(v)],[u,at(u)]],edge)
  }
  if(b.level<2)w.band(0,width,cap-.072,cap+.072,.084,-.057,q.paint)
  if(front)sign(b,e,base,skin,q)
}

export function containerShell(b,m,outline,lines,base){
  const r=m.r,q=pavilionSurvey(r)?.container
  if(!q||!lines[q.edge])return false
  const far=b.level===3
  if(far)b.mode=19
  const skin=roof(b,outline,[],lines,base+r[3]*.1,base+r[4]*.1,r[8],r[5],b.level<2,'roof',r[12])
  if(far)b.mode=18
  const paint={body:q.paint,base,material:'paint'}
  for(const e of lines)wall(facade(b,e,paint),base,skin,e===lines[q.edge],q)
  return true
}
