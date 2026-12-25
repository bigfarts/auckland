// An open roof with a split-height deck. All distances are measured
// from the same directed room corner as the terrace plan. The screen
// closes the drop to grade. The interior floor remains walkable.
import {shade} from '../mesh.js'
import {level} from './architecture-wing-math.js'

export function patioDeck(b,section,datum){
  const {base:[x,z,c,s],trim,patio:{cover,deck,screen,inner}}=section
  const [left,toe,crown,right,front,corner,rear,low,top,count]=deck
  const rise=(top-low)/count,run=(crown-toe)/count
  const planes=section.roofs[cover][1]
  const paint=shade(trim,.856),cap=shade(trim,.966),timber=0x897767
  const grade=(u,w)=>b.ground(x+c*u+s*w,z+s*u-c*w)-datum
  const foot=Math.min(grade(left,front),grade(right,front),grade(right,rear))-.207
  const near=b.level<2
  const pitch=section.elevation.finish.wallCourse
  const route=(u,w,d,steps)=>{
    if(!near)return
    const a=w+d*.5
    ;(b.gardenSteps??=[]).push({x:x+c*u+s*a,z:z+s*u-c*a,tx:c,tz:s,half:d*.5,steps,elevated:true})
  }
  b.at(x,datum,z,Math.atan2(-s,c),()=>{
    const floor=(a,r,w,d,h)=>{
      b.box((a+r)*.5,h-.067,-(w+d)*.5,r-a,.134,d-w,timber,'paint',.739)
      if(!b.level){
        const n=Math.max(1,Math.round((d-w)/.137))
        for(let k=1;k<n;k++)b.box((a+r)*.5,h,-(w+(d-w)*k/n),r-a,.005,.008,shade(timber,.377))
      }
    }
    // Keep the upper platform continuous to the inner return. The
    // intermediate heights follow the fitted rise, not terrain slope.
    floor(left,toe,front,corner,low)
    floor(crown,right,front,corner,top)
    floor(inner,right,corner,rear,top)
    const steps=[toe-left,datum+low]
    for(let i=0;i<count;i++){
      const h=low+(i+1)*rise,a=toe+i*run
      b.box(a+run*.5,h-rise*.5-.009,-(front+corner)*.5,run,rise+.018,corner-front,timber,'paint',.675)
      if(!b.level)b.box(a,h-.009,-(front+corner)*.5,.033,.023,corner-front,shade(timber,1.17))
      steps.push(a+run-left,h+datum)
    }
    steps.push(right-left,datum+top)
    route(left,front,corner-front,steps)
    route(inner,corner,rear-corner,[right-inner,datum+top])
    b.box((inner+crown)*.5,(top+low)*.5,-corner,crown-inner,top-low,.058,paint)
    if(near)b.hit((inner+crown)*.5,-corner,crown-inner,.058)

    // Profile the privacy screen along the flight. Horizontal courses
    // stop at the same raked cap on both sides.
    const panel=(a,w,r,d,h,k)=>{
      const width=Math.hypot(a-r,d-w),end=width*.5
      b.at((a+r)*.5,0,-(w+d)*.5,Math.atan2(d-w,r-a),()=>{
        for(const side of [-1,1]){
          const depth=side*.055
          const A=[-end,foot,depth],B=[end,foot,depth],C=[end,k,depth],D=[-end,h,depth]
          if(side>0)b.face('paint',paint,A,B,C,D,null,[.626,.626,.944,.944])
          else b.face('paint',paint,B,A,D,C,null,[.626,.626,.944,.944])
          if(!b.level)for(let y=low+pitch*Math.floor((foot-low)/pitch);y<k-.035;y+=pitch){
            if(y<foot)continue
            const start=y>h-.02?width*((y+.02-h)/(k-h)-.5):-end
            if(start<end-.01)b.box((start+end)*.5,y,depth,end-start,.018,.018,shade(paint,.72))
          }
        }
        b.line(-end,h,0,end,k,0,.053,.159,cap,'paint')
        if(near)b.hit(0,0,width,.111)
      })
    }
    panel(left,front,toe,front,low+screen,low+screen)
    panel(toe,front,crown,front,low+screen,top+screen)
    panel(crown,front,right,front,top+screen,top+screen)
    panel(right,front,right,rear,top+screen,top+screen)
    // The deck outline and height are measured. Post sections, beam
    // depth and finish are estimates under the surveyed low sheet.
    const leftPost=inner+.04,rightPost=right-.042
    const runStart=front-.134
    const head=(u,w)=>level(planes,u,w)-.127
    for(const u of [leftPost,rightPost]){
      const y=head(u,runStart)
      b.box(u,(y+foot)*.5,-runStart,.118,y-foot+.005,.118,cap)
      if(near)b.hit(u,-runStart,.132,.132)
      b.line(u,y-.067,-runStart,u,head(u,rear)-.067,-rear,.149,.117,cap)
    }
    b.line(leftPost,head(leftPost,runStart)-.067,-runStart,rightPost,head(rightPost,runStart)-.067,-runStart,.149,.117,cap)
  })
}
