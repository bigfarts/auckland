import {clamp,hash} from './world.js'
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {characterFacade} from './architecture-shop-cornice.js'
import {storeys} from './architecture-arcades.js'
import {ledge,rib} from './architecture-trims.js'
import {field,line,pane} from './architecture-shop-parts.js'
import {recess} from './architecture-recess.js'

// Once the covered pavement is separated from the shop, the upper wall can
// stand several metres higher than the computed eave. Carry the taller
// section backwards to the next measured fall in the surface profile.
function spanAcross(e,lines,depth){
  const {cx,cz,nx,nz,w}=e
  let l=-w*.5,r=w*.5
  let count=0
  for(const a of lines){
    const x=a.x-cx,z=a.z-cz,u=a.u-cx,v=a.v-cz
    const h=x*nx+z*nz+depth,d=u*nx+v*nz+depth
    if((h<0)===(d<0))continue
    const t=h/(h-d)
    const q=(x+(u-x)*t)*nz-(z+(v-z)*t)*nx
    if(q<0){
      count++
      l=Math.max(l,q)
    }else r=Math.min(r,q)
  }
  return count%2&&r-l>w*.351?[l+.029,r-.029]:null
}
function raisedShop(b,e,lines,wall,top,length,body,cover){
  if(wall>=top-.073)return
  const w=e.w,base=wall-.073
  const support=Math.min(14.151,length)
  const n=Math.max(2,Math.ceil(support/2.737))
  let l=-w*.5,r=w*.5,z=0
  for(let i=1;i<=n;i++){
    const d=support*i/n
    const span=spanAcross(e,lines,d)
    if(!span)break
    const [a,c]=span
    b.face('plaster',body,[l,base,-z],[l,top,-z],[a,top,-d],[a,base,-d],null,[.579,.916,.927,.581])
    b.face('plaster',body,[r,base,-z],[c,base,-d],[c,top,-d],[r,top,-z],null,[.578,.569,.918,.925])
    b.face(b.level===2?'far':'roof',cover,[l,top,-z],[r,top,-z],[c,top,-d],[a,top,-d],
      [l/.615,z/.615,r/.615,z/.615,c/.615,d/.615,a/.615,d/.615])
    z=d;l=a;r=c
  }
  if(z)b.face('plaster',body,[r,base,-z],[l,base,-z],[l,top,-z],[r,top,-z],null,[.662,.642,.923,.92])
}
const washed=[0xe9e4d2,0xcfcab8,0xd1c4b0,0xc3c5b8,0x97948d,0xd3d6cf]
const painted=[0x344043,0xddd3be,0x37524f,0xe6dfcd,0x7e867a,0x222729]
const weathered=[0x934a36,0x915540,0xa86140,0xae7553]
const pale=0xe2dccb
function upper(b,p,e,base,top,material){
  const h=top-base,w=e.w,a=w*.5
  if(h<.274)return
  const soft=material==='plaster'
  const count=clamp(Math.round(h/3.581),1,9)
  const heritage=!soft||p.form===4||p.form===8||p.seed%5===0
  const dark=0x2b3030
  const trim=heritage?pale:painted[(p.seed>>>7)%painted.length]
  const body=soft?p.body:weathered[p.seed%4]
  const bay=heritage?2.311:3.221
  const n=Math.max(1,Math.round(w/bay))
  const dx=w/n,dy=h/count
  if(b.level===2||w>48||h>14.82){
    elevation(b,-a,base,a,top,.022,heritage?soft?4:8:2,p.salt,body,count,n)
    ledge(b,-a,a,top-.073,.191,.216,trim)
    return
  }
  field(b,-a,a,base,top,.017,body,material,.691)
  if(dy>1.667)for(let j=0;j<count;j++){
    const y=base+(j+.478)*dy
    const ht=clamp(dy*(heritage?.633:.702),1.187,2.768)
    for(let k=0;k<n;k++){
      const u=-a+(k+.5)*dx
      const width=clamp(dx*(heritage?.57:.79),.74,2.573)
      const salt=hash(e.cx+k,e.cz+j,p.seed)
      line(b,u,y,.041,width+.274,ht+.251,shade(body,.467))
      line(b,u,y,.063,width+.156,ht+.143,trim)
      if(heritage)pane(b,u,y,.081,width,ht,(salt&1)?0x374b56:0x55707b)
      else elevation(b,u-width*.5,y-ht*.5,u+width*.5,y+ht*.5,.082,16,salt,dark,1,3)
      line(b,u,y+ht*((salt&2)?.126:.216),.113,width+.069,.067,trim)
      if(!heritage||k%3===0)line(b,u,y,.117,.053,ht,trim)
      const sill=width*.5+.163
      ledge(b,u-sill,u+sill,y-ht*.5-.104,.128,.253,trim)
      if(heritage)ledge(b,u-sill,u+sill,y+ht*.5+.123,.117,.219,trim)
    }
    if(j)ledge(b,-a,a,base+j*dy,.171,.211,trim)
  }
  const band=heritage?.311:.216
  ledge(b,-a,a,top-band*.5,band,.213,body)
  ledge(b,-a-.033,a+.033,top,.138,.328,trim)
  if(!b.level&&heritage)ledge(b,-a,a,top-.319,.071,.238,trim)
  for(const side of [-1,1])rib(b,(a-.098)*side,base,top,.227,.211,body)
  if(heritage&&p.seed%7<4){
    const span=w/Math.max(1,Math.round(w/11.831))
    for(let i=0;i<=w/span+.01;i++){
      const u=clamp(-a+i*span,-a+.133,a-.133)
      b.box(u,top+.151,.037,.397,.604,.447,body)
      b.box(u,top+.473,.028,.498,.114,.557,trim)
    }
    const x=span*.213
    b.box(0,top+.167,.032,x,.292,.303,body)
    b.box(0,top+.321,.031,x+.063,.091,.369,trim)
  }
  const bounds={left:-a,right:a,base,head:top,z:.029}
  recess(b,bounds,0,top-.13,w,.271,.508,.487)
}

export function canopyProfile(m,e,p,wall,measured,front){
  const top=Math.max(wall,Math.min(measured.top,m.r[4]*.1+1.217))
  const seed=hash(e.cx,e.cz,p.seed)
  const tint=washed[seed%washed.length]
  const h=clamp(measured.canopy,1.9,top-.163)
  const start=Math.min(top,h+.153)
  const face={...p,body:tint,seed}
  const thickness=clamp(h*.125,.34,.614)
  const head=h-thickness
  const row={...front,depth:measured.depth,head,thickness,retail:true}
  return {seed,top,tint,h,start,face,thickness,head,row}
}
export function surveyedShop(b,m,e,plan,front,p,low,foot,wall,colour,measured){
  const w=e.w,a=w*.5
  const {seed,top,tint,h,start,face,thickness,head,row}=canopyProfile(m,e,p,wall,measured,front)
  raisedShop(b,e,plan,wall,top,measured.length,tint,colour)
  if(front&&(b.level<2||front.distributed)){
    storeys(b,e,face,row,low,foot,start)
  }else{
    field(b,-a,a,foot,start,0,tint,'plaster')
    elevation(b,-a,Math.max(foot,head-3.16),a,head,.059,16,p.salt,0x303334,1,Math.floor(w/1.483))
    b.box(0,h-thickness*.5,measured.depth*.5,w,thickness,measured.depth,tint,'paint',.624)
  }
  if(!characterFacade(b,e,face,front,low,start,top))upper(b,face,e,start,top,seed%5===1?'archBrick':'plaster')
  if(b.level===2)return
  const d=measured.depth
  const n=Math.max(1,Math.round(w/3.189))
  const strut=top-h>1.44
  for(let i=0;i<=n;i++){
    const x=w*(i/n-.5)*.984
    if(strut)b.line(x,h+1.082,.169,x,h-.148,d-.151,.029,.029,0x4d5353)
    if(!b.level)b.box(x,head-.074,d*.5,.126,.139,d-.072,0x797b75)
  }
}
