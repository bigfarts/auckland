// Additional measured features share the same jamb cuts and local wall
// frame as the registered windows. Coordinates for partial panels remain
// in metres above the building datum.
import {shade} from '../mesh.js'
import {veneerUV} from './architecture-veneer.js'
import {bead,lining} from './architecture-panelling.js'
import {roomCoordinates} from './architecture-rooms.js'
import {knots} from './architecture-wing-math.js'
import {rectangle,reveal,leaf} from './architecture-band-joinery.js'

// Fixed glass beside a door has one common jamb and head. Keep it
// independent of inferred casements, hinges and transoms on windows.
function sidelight(b,p,l,r,a,h,t,z){
  const x=(l+r)*.5,w=r-l
  rectangle(b,l,r,a,t,z-.016,0x222526)
  rectangle(b,l+.022,r-.022,a+.018,h,z+.014,p.frame)
  const u=l+.036,v=r-.036,y=t-.042
  const from=b.batches.get('housePane')?.u.length||0
  b.face('housePane',0x445155,[u,h,z],[v,h,z],[v,y,z],[u,y,z],[0,0,1,0,1,1,0,1])
  roomCoordinates(b,from,p,{x,y:(h+y)*.5,obscure:true})
  if(b.level===2)return
  for(const at of [l+.019,r-.019])b.box(at,(a+t)*.5,z+.021,.032,t-a,.066,p.frame,'paint')
  for(const at of [h-.013,t-.023])b.box(x,at,z+.018,w-.039,.036,.079,p.frame,'paint')
  if(!b.level)for(const at of [u,v])b.box(at,(h+y)*.5,z+.008,.011,y-h,.019,0x252629)
}

// Estimated details of a solid leaf set into deep masonry. Leave the
// measured opening, external threshold and approach in the wall plane.
export function dressedEntry(b,p,door,depth,cut,low,flat){
  const [l,r,a,h,t,body]=door,x=(cut.l+cut.r)/2,w=cut.r-cut.l,z=-depth
  reveal(b,p,cut.l,cut.r,a,t,t,z-.017)
  leaf(b,p,door,z)
  if(low!=null){
    if(cut.l<l)sidelight(b,p,cut.l,l,a,low,t,z)
    else sidelight(b,p,r,cut.r,a,low,t,z)
  }
  if(b.level===2)return
  const frame=shade(p.trim,.915)
  // Jamb liners stop just ahead of the weather seal. The outer
  // architrave covers the rough opening without narrowing the leaf.
  for(const side of [-1,1]){
    const u=x+side*w*.5
    b.box(u+side*.036,(a+t)*.5,.016,.079,t-a,.05,frame,'paint')
    b.box(u+side*.012,(a+t)*.5,z*.5+.028,.043,t-a,depth-.025,shade(frame,.81),'paint')
  }
  b.box(x,t+.04,.019,w+.152,.081,.051,frame,'paint')
  b.box(x,t+.083,.043,w+.201,.025,.11,shade(frame,.82),'metal')
  b.box(x,a-.015,z*.5+.036,w+.064,.056,depth+.109,0x85847c,'metal')
  // Keep the interrupted shadow of each panel on the inside of
  // the stiles. No guessed glazing or added interior emitter.
  if(!flat)for(let k=1;k<5;k++){
    const v=a+(h-a)*k/5
    rectangle(b,l+.03,r-.03,v-.007,v+.004,z+.016,shade(body,.47))
    if(!b.level)rectangle(b,l+.03,r-.03,v-.011,v-.007,z+.017,shade(body,1.17))
  }
  if(!b.level){
    b.box(x,t+.063,.093,w+.187,.025,.011,0x969893,'metal')
    for(let i=0;i<3;i++)b.box(x,a+.014,.014+.023*i,w-.022,.006,.009,0x666765,'metal')
    for(const y of [a+.22,a+.81,h-.24])b.box(l+.024,y,z+.035,.009,.083,.017,0xa29f96,'metal')
  }
}

// A measured brick opening has an exposed return and a band of
// upright bricks above its head. Keep the joints on the wall side of
// the flashing, with the shutter recessed behind both weather seals.
function garageLintel(b,p,l,r,a,c,z,[rise,pitch]){
  lining(b,l,r,a,c,z,.001,p.body,'homeBrick',p.body,p)
  if(b.level===2)return
  const n=Math.round((r-l)/pitch),step=(r-l)/n
  const dark=shade(p.body,.54)
  rectangle(b,l,r,c,c+rise,.006,dark)
  for(let k=0;k<n;k++){
    const tint=shade(p.body,[.98,1.023,.958,1.016,1][k%5])
    rectangle(b,l+k*step+.005,l+(k+1)*step-.005,c+.005,c+rise-.005,.011,tint)
  }
  const x=(l+r)*.5
  for(const u of [l+.02,r-.02])b.box(u,(a+c)*.5,z+.031,.04,c-a,.059,0x45443e)
  b.box(x,c-.027,z+.041,r-l,.054,.073,0x353431)
  b.box(x,c-.014,.001,r-l+.02,.019,.05,dark,'metal')
}

// Repeatable street bays measured in the same local frame as their
// openings. A canopy can span a pair of entries. Emit it once and
// leave both walks open between its supports.
function bayPanels(b,p,o,x,w,top,grade){
  if(o.rake){
    const [a,d,tint,low]=o.rake,l=-w*.5,r=w*.5
    const hi=u=>top(u)-.079
    b.face('paint',tint,[l,a,.021],[r,a,.021],[r,hi(r),d],[l,hi(l),d],
      [0,0,w,0,w,hi(r)-a,0,hi(l)-a],[.89,.89,.98,.98])
    b.line(l,hi(l),d,r,hi(r),d,.084,.094,p.trim,'metal')
    b.box(0,a-.024,.018,w,.048,.058,p.frame)
    for(const s of [-1,1]){
      const u=s*r,h=hi(u)
      // Dark end cheeks close off the sloping soffit. Leave the
      // lower brick pier exposed beneath the arm.
      const edge=(v,t)=>[v,t-.012,d]
      const A=[u,low,.012],B=[u,h,.012],C=edge(u,h)
      const D=[u-s*.077,low,.012],E=[u-s*.077,h,.012],F=edge(u-s*.077,h)
      const face=(a,b1,c,e)=>b.face('paint',p.trim,...(s<0?[e,c,b1,a]:[a,b1,c,e]))
      face(A,B,C,[u,low+.24,.082])
      face(D,[u-s*.077,low+.24,.082],F,E)
      face(A,[u,low+.24,.082],[u-s*.077,low+.24,.082],D)
      face([u,low+.24,.082],C,F,[u-s*.077,low+.24,.082])
      b.box(u-s*.037,(a+low)*.5,.04,.078,a-low,.109,p.trim)
    }
  }
  if(o.joint){
    const [at,width,h,tint]=o.joint,u=x+at,lo=grade(u,.065)-.061
    b.box(u,(lo+h)*.5,.029,width,h-lo,.083,tint,'paint')
    if(b.level<2)for(const side of [-1,1])
      b.box(u+side*(width-.011)*.5,(h+lo)*.5,.062,.021,h-lo,.042,p.trim,'metal')
  }
  for(const [l,r,a,c,body] of o.spandrels){
    const mid=x+(l+r)*.5
    rectangle(b,x+l,x+r,a,c,.025,p.frame)
    rectangle(b,x+l+.033,x+r-.033,a+.047,c-.034,.034,body)
    if(b.level<2){
      for(const u of [l+.014,r-.014])
        b.box(x+u,(a+c)*.5,.03,.035,c-a,.063,p.frame,'metal')
      b.box(mid,c-.018,.052,r-l,.041,.094,p.frame,'metal')
      b.box(mid,a+.02,.036,r-l,.045,.06,p.trim,'metal')
    }
  }
  if(o.canopy){
    const [l,r,h,d,slab,body,reach,posts]=o.canopy,mid=x+(l+r)*.5
    b.box(mid,h,d*.5,r-l,slab,d+.024,body,'metal')
    for(const end of posts){
      const u=x+end,base=grade(u,reach)-.067
      b.box(u,(h+base)*.5,reach,.084,h-base,.084,p.frame,'metal')
      b.hit(u,reach,.084,.084)
      if(!b.level){
        b.box(u,h-slab*.5-.042,d*.5,.062,.086,d-.092,p.frame,'metal')
        b.box(u,base+.068,reach,.159,.042,.166,body,'metal')
      }
    }
    if(b.level<2){
      b.box(mid,h-slab*.5-.042,reach,r-l-.117,.086,.068,p.frame,'metal')
      b.box(mid,h+.01,d+.012,r-l+.021,slab+.016,.034,shade(body,1.26),'metal')
    }
  }
  if(o.fixtures&&b.level<2){
    const [u,h,low]=o.fixtures
    b.box(x+u,low,.064,.134,.151,.128,p.frame,'metal')
    b.box(x+u,h,.056,.112,.063,.105,p.frame,'metal')
    if(!b.level)b.box(x+u,low-.077,.071,.097,.022,.079,0xd4cfb7,'paint')
  }
}

export function wingFittings(b,p,o,x,w,cuts,top,grade){
  if(o.spandrels)bayPanels(b,p,o,x,w,top,grade)
  if(o.clad){
    const [body,material,mm]=o.clad
    Object.assign(p,{body,material,brick:material==='archBrick',lower:null})
    if(mm)p.wallCourse=mm*.001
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
  if(!b.level&&o.button){
    const [at,h]=o.button
    b.box(x+at,h,.02,.096,.139,.049,0x807f77,'metal')
    b.box(x+at,h,.047,.082,.118,.014,0xd9d6c8)
    b.pipe([x+at,h,.052],[x+at,h,.065],.021,0x625f56,'metal',.021,10)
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
  if(o.caps&&b.level<2)for(const [l,r,y] of o.caps){
    const mid=x+(l+r)*.5
    b.box(mid,y-.038,.052,r-l+.116,.072,.156,shade(p.lower?.paint?.body??p.body,.83))
    b.box(mid,y,.069,r-l+.142,.019,.176,0x595955,'metal')
  }
  if(o.garage){
    const [i,j,u,v,body]=o.garage
    const l=x+i*.01,r=x+j*.01,a=u*.01,c=v*.01
    cuts.push({l,r,a,c,d:c})
    const z=-(o.soldiers?.[2]??.16)
    if(o.soldiers)garageLintel(b,p,l,r,a,c,z,o.soldiers)
    else reveal(b,p,l,r,a,c,c,z)
    rectangle(b,l,r,a,c,z+.002,body,'paint',[.82,.82,.64,.64])
    if(b.level<2){
      const mid=(l+r)/2,high=c-a
      if(!o.soldiers){
        for(const t of [l-.041,r+.041])b.box(t,a+high/2,.023,.091,high+.12,.082,p.trim)
        b.box(mid,c+.057,.027,r-l+.217,.117,.098,p.trim)
        b.box(mid,c+.12,.051,r-l+.281,.032,.104,shade(p.trim,.73))
      }
      b.box(mid,a+.022,z+.021,r-l,.043,.038,0x282724)
      const count=o.sections??(b.level?4:16)
      for(let k=1;k<count;k++){
        const y=a+high*k/count
        const joint=o.sections||!(k%4)
        b.box(mid,y,z+.01,r-l-.011,joint?.026:.012,.02,shade(body,joint?.49:.79))
        if(!b.level)b.box(mid,y-.012,z+.013,r-l-.023,.006,.018,shade(body,1.26))
      }
      if(!b.level&&!o.lamp){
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

// Freestanding masonry supports under the projecting wing. Fit the
// sloped head to the actual soffit at each arris, even on a return
// where two roof pitches overlap. The post also obstructs the walk.
export function wingPiers(b,section,roof,base,paint,elevation){
  const [ox,oz,c,s]=section.base
  for(const [u,w,width,depth,body,lamp,course] of section.piers){
    const bond=course?{...paint,brick:true,wallCourse:course*.001}:null
    const x=ox+u*c+w*s,z=oz+u*s-w*c
    const a=b.ground(x,z)-base-.14
    const top=(i,j)=>roof(x+i*c-j*s,z+i*s+j*c)-base-.104
    const l=width*.5,r=depth*.5
    const corners=[[-l,r],[l,r],[l,-r],[-l,-r]]
    b.at(x,base,z,Math.atan2(-s,c),()=>{
      b.hit(0,0,width,depth)
      if(width<.18){
        const h=top(0,0)
        return b.box(0,(a+h)*.5,0,width,h-a,depth,body,'metal')
      }
      for(const [k,[i,j]] of corners.entries()){
        const [m,n]=corners[(k+1)%4]
        const y=top(i,j),h=top(m,n),length=k%2?depth:width
        // Carry a measured running bond around all four corners.
        const start=(k>=2?width+depth:0)+(k%2?width:0)
        const uv=bond?veneerUV(bond,start,start+length,a,h,y):
          [0,a*1.8,length,a*1.8,length,h*1.8,0,y*1.8]
        b.face(b.level===2?'far':bond?'homeBrick':'archBlock',body,
          [i,a,j],[m,a,n],[m,h,n],[i,y,j],uv,bond?[.71,.71,.96,.96]:[.62,.62,.89,.89])
      }
      if(lamp&&b.level<2){
        b.box(0,lamp,r+.043,.184,.283,.102,0x77766e)
        b.box(0,lamp,r+.117,.142,.238,.068,0xe2e1d5)
      }
    })
  }
  // A projecting gable can have a light, boarded head over the two
  // supports. Keep the open space below it clear all the way to the door.
  for(const [left,right,h] of section.heads??[]){
    const [x,z,a,d]=section.piers[left],[u,,w]=section.piers[right]
    const l=x+a*.5,r=u-w*.5,face=z-d*.5+.042
    const X=ox+s*face,Z=oz-c*face
    const top=t=>roof(X+c*t,Z+s*t)-base-.033
    const cuts=knots(section.roofs.flatMap(([,planes])=>planes),[l,face],[r,face])
      .slice(1,-1).map(t=>l+(r-l)*t)
    b.at(X,base,Z,Math.atan2(-s,c),()=>{
      elevation(b,paint,l,r,h,top,cuts,[])
      b.box((l+r)*.5,h-.029,-.06,r-l,.066,.18,paint.trim)
      if(b.level<2)b.at(0,0,-.114,Math.PI,()=>{
        elevation(b,{...paint,material:'plaster'},-r,-l,h,t=>top(-t),cuts.map(t=>-t),[])
      })
    })
  }
}

// Shared between a full-height run and a shorter one over a lower roof.
export function drainpipe(b,tint,x,low,high,turn,reach,end=x){
  b.pipe([x,low,.105],[x,turn,.105],.046,tint,'paint',.046,7)
  b.pipe([x,turn-.009,.105],[end,high,reach],.049,tint,'paint',.049,7)
  if(!b.level)for(let y=high-.52;y>low+.19;y-=2.22){
    b.box(x,y,.052,.102,.054,.086,shade(tint,.62))
    b.pipe([x,y-.021,.105],[x,y+.021,.105],.056,shade(tint,.78),'paint',.056,8)
  }
}

// Visible service cabinets and pipes use the measured station on the
// directed wall. Their clearances are checked against both the surveyed
// openings and the less certain sashes before the plan is registered.
export function wallService(b,p,service,o,grade){
  if(b.level===2)return
  const {box,drain,seam,sconces}=service
  const finish=shade(p.trim,.933)
  bead(b,o+.028,-o-.028,seam-.016,seam+.016,.004,.036,shade(finish,.75))
  bead(b,o+.028,-o-.028,seam+.001,seam+.015,.024,.044,finish)
  if(drain){
    const [at,kick,reach,h,turn=0]=drain
    drainpipe(b,finish,o+at,grade(o+at,.11)-.12,h,kick,reach,o+at+turn)
  }
  if(box){
    const [at,width,a,h,d]=box
    const x=o+at,l=x-width*.5,r=x+width*.5,y=h-.538
    const body=shade(finish,.892)
    bead(b,l,r,a,h,.004,d-.021,body)
    bead(b,l+.006,r-.006,a+.011,y-.017,d-.022,d,finish)
    bead(b,l+.006,r-.006,y+.014,h-.008,d-.022,d,finish)
    bead(b,l-.004,r+.004,h-.014,h+.007,.013,d+.019,finish)
    if(!b.level){
      bead(b,l+.015,r-.013,y-.014,y+.003,d-.023,d+.017,shade(body,.426))
      bead(b,l+.021,r-.024,h-.083,h-.058,d,d+.005,0x555753)
      for(const dy of [.038,.059,.08])bead(b,l+.031,r-.032,y+dy,y+dy+.009,d,d+.005,shade(body,.71))
      bead(b,r-.047,r-.023,y+.143,y+.176,d,d+.014,0x777875)
    }
  }
  if(sconces){
    const [l,r,y]=sconces
    for(const at of [l,r]){
      const x=o+at
      bead(b,x-.063,x+.063,y-.042,y+.042,0,.093,0x565550)
      if(!b.level)bead(b,x-.056,x+.056,y-.046,y-.034,.019,.089,0xd6d5ca)
    }
  }
}

export function downpipes(b,p,stations,j,w,top,grade){
  if(b.level===2)return
  for(const [wall,offset,kick,reach,lip] of stations){
    if(j!==wall)continue
    const x=offset-w/2,low=grade(x,.13)-.13,high=lip??top(x)-.18
    drainpipe(b,p.trim,x,low,high,kick??high-.225,reach??.235)
  }
}
