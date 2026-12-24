// Additional measured features share the same jamb cuts and local wall
// frame as the registered windows. Coordinates for partial panels remain
// in metres above the building datum.
import {shade} from '../mesh.js'
import {rectangle,reveal,leaf} from './architecture-band-joinery.js'

export function wingFittings(b,p,o,x,w,cuts,top,grade){
  if(o.clad){
    const [body,material]=o.clad
    Object.assign(p,{body,material,brick:false,lower:null})
  }
  if(o.plinth){
    // Carry the block foundation continuously under the lower brick.
    const [top,body]=o.plinth
    const footing={top,body,paint:{...p,material:'archBlock',body,brick:false,lower:null}}
    if(p.lower?.paint)p.lower.paint.lower=footing
    else p.lower=footing
  }
  if(b.level<2&&o.trimEnds)for(const side of o.trimEnds){
    const u=(side-.5)*(w-.084),h=top(u)-.111,a=grade(u,.08)-.092
    b.box(u,(a+h)*.5,.028,.114,h-a,.054,p.frame,'paint')
  }
  if(b.level<2&&o.lamp){
    const [at,h,width,height]=o.lamp
    b.box(x+at,h,.061,width,height,.089,0x77766e)
    b.box(x+at,h,.132,width-.038,height-.034,.078,0xecebdc)
    if(!b.level)for(let t=-2;t<=2;t++)
      b.box(x+at,h+t*height*.13,.174,width-.045,.006,.009,0xb0afa1)
  }
  if(o.panel){
    const [l,r,a,c,tone,seam]=o.panel
    rectangle(b,x+l,x+r,a,c,.034,tone,'plaster')
    if(b.level<2){
      for(const u of [l,r])b.box(x+u,(a+c)*.5,.037,.023,c-a,.03,shade(tone,.81))
      if(seam)b.box(x+(l+r)*.5,seam,.038,r-l,.017,.014,shade(tone,.53))
    }
  }
  if(o.halfLight){
    // An additional half-glazed door with its own external sill.
    const [l,r,h,c,a,tint]=o.halfLight
    cuts.push({l:x+l,r:x+r,a,c,d:c})
    reveal(b,p,x+l,x+r,a,c,c,-.085)
    leaf(b,p,[x+l,x+r,a,h,c,tint],-.078)
    if(b.level<2)b.box(x+(l+r)*.5,a-.087,.072,r-l+.138,.124,.267,0x9f9d92,'plaster')
  }
  if(o.garage){
    const [i,j,u,v,body]=o.garage
    const l=x+i*.01,r=x+j*.01,a=u*.01,c=v*.01
    cuts.push({l,r,a,c,d:c})
    reveal(b,p,l,r,a,c,c,-.16)
    rectangle(b,l,r,a,c,-.158,body,'paint',[.82,.82,.64,.64])
    if(b.level<2){
      const mid=(l+r)/2,high=c-a
      for(const t of [l-.041,r+.041])b.box(t,a+high/2,.023,.091,high+.12,.082,p.trim)
      b.box(mid,c+.057,.027,r-l+.217,.117,.098,p.trim)
      b.box(mid,c+.12,.051,r-l+.281,.032,.104,shade(p.trim,.73))
      b.box(mid,a+.022,-.139,r-l,.043,.038,0x282724)
      const count=b.level?4:16
      for(let k=1;k<count;k++){
        const y=a+high*k/count
        b.box(mid,y,-.15,r-l-.011,k%4?.012:.026,.02,shade(body,k%4?.79:.49))
        if(!b.level)b.box(mid,y-.012,-.147,r-l-.023,.006,.018,shade(body,1.26))
      }
      if(!b.level){
        b.box(mid,c+.323,.057,.192,.118,.104,0x605e56)
        b.box(mid,c+.308,.133,.174,.092,.067,0xe6e2cf)
      }
    }
  }
  if(o.meter&&b.level<2){
    const [u,y,l,h]=o.meter
    b.box(x+u,y,.063,l,h,.105,0x716f65)
    b.box(x+u,y,.118,l-.038,h-.049,.029,0xb4b3a9)
    b.box(x+u,y+.035,.135,l*.55,h*.31,.017,0x555854)
    if(!b.level)b.box(x+u+l*.33,y-.071,.139,.027,.091,.03,0x686966)
  }
  if(o.breakAt&&b.level<2){
    b.box(0,o.breakAt,.034,w+.047,.063,.061,shade(p.body,.64))
    b.box(0,o.breakAt+.039,.041,w+.082,.024,.082,shade(p.body,.93))
  }
}

export function downpipes(b,p,stations,j,w,top,grade){
  if(b.level===2)return
  for(const [wall,offset,kick,reach] of stations){
    if(j!==wall)continue
    const x=offset-w/2,low=grade(x,.13)-.13,high=top(x)-.18
    const tint=p.trim,turn=kick??high-.225
    b.pipe([x,low,.105],[x,turn,.105],.046,tint,'paint',.046,7)
    b.pipe([x,turn-.009,.105],[x,high,reach??.235],.049,tint,'paint',.049,7)
    if(!b.level)for(let y=high-.52;y>low+.19;y-=2.22){
      b.box(x,y,.052,.102,.054,.086,shade(tint,.62))
      b.pipe([x,y-.021,.105],[x,y+.021,.105],.056,shade(tint,.78),'paint',.056,8)
    }
  }
}
