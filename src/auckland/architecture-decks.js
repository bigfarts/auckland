import {shade} from '../mesh.js'
import {clamp} from './world.js'
import {fascia} from './roofs.js'
import {arcades,display} from './architecture-arcades.js'
import {bottom,courtyard,field,line} from './architecture-shop-parts.js'
import {ledge,rib} from './architecture-trims.js'
import {garageAccess,garageBays} from './architecture-access.js'

// Concrete frame, open mesh guards, colour bands at each level and enclosed
// lift cores. Exterior references include Victoria St and Tournament's CBD
// buildings. The individual parked vehicles are rendered by the deck shader.
// https://heartofthecity.co.nz/parking-transport/victoria-street-car-park
// https://www.tournament.co.nz/portfolio/auckland-carpark
const charcoal=0x33393a,white=0xe9ece5,steel=0x818788,yellow=0xe4aa27
const blue=0x104379,red=0xbd1f36
const concrete=[0xc7c8c0,0xb2b3af,0xadaea4,0x929899,0xd5d3ca]
const fins=[0x4a626e,0xc4c6bf,0x636867,0x7d9198,0xa7a29b]
const levels=[0x3f536c,0x59808c,0x2f536e,0xae8457,0xb88342,0x424e60]
function palette(m,p){
  const council=m.id===3973328
  const tall=m.id===4033596
  const frame=council?0xdad8ce:concrete[(p.seed>>>3)%concrete.length]
  const screen=council?0x48647b:tall?0x8b918e:fins[(p.seed>>>7)%fins.length]
  const wilson=/Wilson/i.test(p.title)
  const mesh=council||p.seed%5!==3
  return {frame,screen,mesh,council,tall,wilson,salt:p.salt,seed:p.seed}
}
function opening(b,x1,x2,y0,y1,rows,finish,entry=false){
  if(x2<=x1||y1<=y0)return
  const z=entry?.081:0
  const bays=clamp(Math.round((x2-x1)/2.57),1,491)
  const pitch=clamp(Math.round(((y1-y0)/rows-1)*16),0,160)
  const u=(entry?bays:finish.salt)*512,v=(pitch*4+(entry?2:finish.mesh?0:1))*128
  const right=u+(entry?bays:Math.min(491,(x2-x1)/2.57)),top=v+Math.min(125,rows)
  b.face('archParking',0xb7b9b8,[x1,y0,z],[x2,y0,z],[x2,y1,z],[x1,y1,z],
    [u,v,right,v,right,top,u,top],[.749,.749,.938,.938])
}
export {opening as parkingOpening}
function floorEdge(b,l,r,y,finish,end){
  const cap=end?finish.screen:finish.frame
  if(b.level===2){
    field(b,l,r,y-.252,y+.103,.13,cap)
    return
  }
  ledge(b,l,r,y-.094,end?.527:.362,end?.301:.242,cap)
  line(b,(l+r)*.5,y-.246,.258,r-l,.049,shade(cap,.542))
  if(end)return
  field(b,l,r,y+1.106,y+1.172,.092,steel)
  if(!b.level)ledge(b,l,r,y+1.139,.054,.127,steel)
}
function shaft(b,x,w,y,top,finish,n){
  const tone=finish.screen
  const l=x-w*.5,r=x+w*.5
  field(b,l,r,y,top,.298,tone,'plaster',.623)
  if(b.level===2)return
  for(const sign of [-1,1])rib(b,x+sign*w*.4845,y,top,.178,.375,finish.frame)
  if(w<2.826)return
  const pitch=(top-y)/n
  for(let j=0;j<n;j++){
    const a=y+pitch*j,g=a+pitch
    line(b,x,g-.145,.323,w,.046,shade(tone,.542))
    const slot=w*.426
    const u=x-w*.117
    line(b,u,a+pitch*.493,.344,slot,pitch*.801,charcoal)
    line(b,u,a+pitch*.493,.351,slot-.148,pitch*.742,0x384754)
    const stair=slot*.839/9,run=pitch*.442/9
    for(let k=0;k<9;k++){
      const z=u+stair*(k-4)
      line(b,z,a+pitch*.293+run*k,.359,stair+.013,.075,0x878e8c)
      line(b,z+.5*stair,a+pitch*.294+run*(k+.5),.359,.037,run,steel)
    }
    line(b,u,a+pitch*.473,.381,slot,.064,steel)
    line(b,u,a+pitch*.499,.388,.071,pitch*.773,steel)
    if(!b.level){
      b.line(u-slot*.43,a+pitch*.462,.416,u+slot*.43,a+pitch*.833,.416,.044,.033,steel)
      b.box(u,a+pitch*.125,.367,slot+.074,.097,.093,finish.frame)
      const label=String(j+1).padStart(2,'0')
      b.label(label,x+w*.279,a+pitch*.496,.36,.468,.471,white,tone,'shop')
    }
  }
}
function decks(b,e,finish,low,top,count,front){
  const {w}=e,l=-w*.5,r=w*.5
  if(top<=low+.015)return
  if(w<2.773||!count||top-low<2.28){
    field(b,l,r,low,top,0,finish.frame,'plaster')
    return
  }
  const pitch=(top-low)/count,columns=clamp(Math.round(w/7.77),1,52)
  const wide=w/columns
  opening(b,l,r,low,top,count,finish)
  for(let i=0;i<=count;i++)floorEdge(b,l,r,low+pitch*i,finish,i===count)
  const width=clamp(wide*.077,.294,.684)
  for(let k=0;k<=columns;k++){
    const edge=k===0||k===columns
    const x=l+wide*k+(k===0?.5:k===columns?-.5:0)*width
    const vertical=edge&&finish.seed%3===1
    const colour=vertical?finish.screen:finish.frame
    if(b.level===2)field(b,x-width*.5,x+width*.5,low,top,.091,colour)
    else{
      rib(b,x,low,top,width,vertical?.314:.139,colour)
      if(finish.council&&!edge)for(let j=0;j<count;j++){
        const y=low+pitch*j
        line(b,x,y+pitch-.562,.148,width,.517,levels[j%levels.length])
      }
    }
  }
  if(front&&w>25.181&&count>=2){
    const x=(finish.seed%2?l+wide*.5:r-wide*.5)
    shaft(b,x,wide,low,top,finish,count)
  }
  if(finish.seed%4===0&&!finish.council&&b.level<2&&count>1&&w>12){
    for(let j=1;j<columns;j+=3){
      const x=l+j*wide
      for(let k=-2;k<=2;k++)rib(b,x+k*.379,low,top,.127,.407,finish.screen)
    }
  }
}
function logo(b,x,y,span,finish,title){
  const w=clamp(span*.143,.617,.928)
  const depth=.47
  b.box(x,y,depth-.136,w+.085,w+.091,.321,white)
  b.box(x,y,depth+.021,w,w,.057,blue)
  b.label('P',x,y,depth+.054,w*.767,w*.878,white,blue,'shop')
  if(!title)return
  const tint=finish.wilson?red:finish.screen
  const h=Math.min(.669,w*.796)
  const wide=clamp(title.length*h*.434,2.286,span-w-.115)
  const u=x+w*.552+.5*wide
  b.box(u,y,depth-.114,wide,h,.279,tint)
  b.label(title,u,y,depth+.039,wide*.919,h*.694,white,tint,'shop')
}
function driveway(b,unit,head,finish,title,openingWidth){
  const {grade,w,t}=unit
  const floor=grade+.082
  const height=clamp(head-floor-.121,2.172,3.173)
  const span=openingWidth,left=t-span*.5,right=t+span*.5
  const cap=floor+height
  opening(b,left,right,floor-.164,cap,1,finish,true)
  if(w>span+1.76){
    field(b,t-w*.5,left,floor-.634,cap,.084,finish.screen,'plaster')
    field(b,right,t+w*.5,floor-.634,cap,.084,finish.screen,'plaster')
  }
  for(const x of [left,right]){
    b.box(x,floor+height*.5,.211,.366,height+.216,.407,finish.frame,'plaster',.41)
    if(b.level)continue
    b.box(x,floor+.446,.419,.279,.956,.06,yellow)
    for(let j=0;j<3;j++)line(b,x,floor+.212+j*.239,.456,.281,.101,charcoal)
    b.box(x,floor+1.252,.429,.223,.434,.107,charcoal)
    for(let k=0;k<2;k++)line(b,x,floor+1.156+.192*k,.485,.116,.112,k===1?0x8f2b23:0x357553)
  }
  const wide=span>5.661
  const n=wide?2:1
  const side=span/n
  b.box(t,cap,.213,span+.543,.333,.424,steel)
  for(let k=0;k<n;k++){
    const u=left+side*(k+.5)
    const colour=k===1?0x7a2931:0x236043
    if(wide)b.label(k?'EXIT':'ENTRY',u,cap,.434,1.122,.266,white,colour,'shop')
    if(b.level)continue
    // Suspended clearance bar. No invented height restrictions.
    b.box(u,cap-.336,.286,side-.487,.085,.063,yellow)
    for(let i=-2;i<=2;i++)line(b,u+i*(side-.49)*.2,cap-.336,.331,side*.099,.084,charcoal)
    for(const sign of [-1,1])b.box(u+sign*side*.344,cap-.236,.286,.018,.236,.018,steel)
    if(!wide)continue
    const x=t+(k?.211:-.211)
    b.box(x,floor+.603,.234,.287,1.218,.295,0xd4d4ce,'paint',.564)
    b.box(x,floor+1.087,.381,.244,.251,.041,charcoal)
    b.box(x,floor+1.133,.408,.137,.069,.019,0x9ac8bf)
    b.box(u,floor+.87,.245,side-.459,.086,.047,white)
    for(let i=0;i<6;i++)line(b,u+(i-2.5)*(side-.56)/6,floor+.87,.276,.119,.089,red)
  }
  logo(b,left+.327,cap+.596,span,finish,title)
}
function street(b,e,face,entry,finish,p,grade,top,foot){
  const w=e.w,l=-w*.5,r=w*.5
  field(b,l,r,foot,top,.001,finish.frame,'plaster',.426)
  const units=face?.units||Array.from({length:garageBays(w)})
  if(!face)for(let i=0;i<units.length;i++){
    const t=w*((i+.5)/units.length-.5)
    units[i]={t,w:w/units.length,x:e.cx+e.nz*t,z:e.cz-e.nx*t,grade:grade(t)}
  }
  const drive=entry&&units[entry.index]
  const shops=face?.units.some(u=>u.label&&u.label.detail!=='building')
  for(let k=0;k<units.length;k++){
    const unit=units[k]
    if(unit===drive){
      driveway(b,unit,top,finish,p.title,entry.w)
      continue
    }
    if(shops&&face){
      if(unit.label?.detail==='building')unit.label=null
      display(b,unit,top,0,p,face,k)
      continue
    }
    const {t,w}=unit,low=unit.grade+.103
    if(w>4.373&&top-low>2.226){
      b.at(t,0,.074,0,()=>decks(b,{w:w-.149},finish,low,top,1,false))
    }else if(w>1.82)b.box(t,low+1.133,.067,w-.503,1.612,.082,finish.screen,'batten')
  }
  if(!drive&&entry&&w>4.637)logo(b,l+.876,top+.378,w-1.256,finish,p.title)
  courtyard(b,e)
}
export function parkingDeck(b,m,lines,base,skin,p){
  if(p.kind!==10||!lines.length)return false
  const {r}=m,finish=palette(m,p)
  const high=skin.wall,height=high-base
  const n=r[7],levels=n>0&&height/n>=2.34&&height/n<4.188?n:Math.max(1,Math.round(height/3.096))
  const step=height/levels
  if(step<1.942)return false
  const entries=garageAccess(b.region,m,lines)
  const shops=arcades(b,m,lines,p,entries)
  for(const e of lines){
    const {cx,cz,nz,nx,w}=e
    const grade=x=>b.ground(cx+nz*x+nx*.258,cz-nx*x+nz*.258)
    const foundation=bottom(b,e),face=shops.get(e)
    const entry=entries.find(a=>a.e===e)
    const retail=face?.units.some(u=>u.label&&u.label.detail!=='building')
    const threshold=b.level<2&&(retail||entry)
    const a=grade(-w*.49),c=grade(0),d=grade(w*.49)
    const floor=Math.min(a,c,d)+.137
    const lintel=Math.max(a,c,d)+2.578
    const first=threshold?Math.ceil((lintel-base)/step):Math.floor((floor+.296-base)/step)
    const index=clamp(first,-3,levels)
    const start=base+index*step
    b.at(cx,0,cz,e.yaw,()=>{
      if(threshold)street(b,e,face,entry,finish,p,grade,start,foundation)
      else if(start>foundation)field(b,-w*.5,w*.5,foundation,start,0,finish.frame,'plaster',.314)
      decks(b,e,finish,start,high,levels-index,!!entry||w>40&&finish.seed%4!==1)
    })
    fascia(b,e,high,skin,finish.frame,finish.screen,b.level<2,!skin.style)
  }
  return true
}
