import {shade} from '../mesh.js'
import {roof} from './roofs.js'
import {customers,display} from './architecture-arcades.js'
import {footing} from './architecture-recess.js'

export const ivory=0xe8e7dd,white=0xeeeeea,concrete=0xd5d3ca,ash=0x85847d
export const black=0x282d2f,slate=0x414345,cream=0xe5d9c4
export const blue=0x143564
export function bottom(b,e){
  return Math.min(b.ground(e.x,e.z),b.ground(e.cx,e.cz),b.ground(e.u,e.v))-.643
}
export function field(b,l,r,low,high,z,colour,id='paint',dim=.737){
  if(r<=l||high<=low)return
  b.face(id,colour,[l,low,z],[r,low,z],[r,high,z],[l,high,z],null,[dim,dim,.958,.958])
}
export function line(b,x,y,z,w,h,col){
  field(b,x-w*.5,x+w*.5,y-h*.5,y+h*.5,z,col)
}
export function cap(b,e,y,col=ash,d=.127){
  b.box(0,y,.046,e.w+.143,d,.258,col)
}
export function pane(b,x,y,z,w,h,tone=0x466070){
  const dx=w*.5,dy=h*.5
  b.face('housePane',tone,[x-dx,y-dy,z],[x+dx,y-dy,z],[x+dx,y+dy,z],[x-dx,y+dy,z],[0,0,1,0,1,1,0,1])
}
export function joinery(b,x,y,z,w,h,frame,cols=2,transom=.183){
  line(b,x,y,z,w+.137,h+.124,shade(frame,.45))
  line(b,x,y,z+.018,w+.068,h+.065,frame)
  pane(b,x,y,z+.039,w-.041,h-.047)
  for(let j=1;j<cols;j++)b.box(x+w*(j/cols-.5),y,z+.067,.063,h+.011,.068,frame)
  if(transom!=null)b.box(x,y+transom*h,z+.069,w,.057,.063,frame)
  b.box(x,y-h*.5-.082,z+.034,w+.291,.115,.293,frame)
}
export function panel(b,e,col,top,z=.02,material='plaster'){
  const l=-e.w*.5
  field(b,l,-l,bottom(b,e),top,z,col,material)
}
export function courtyard(b,e){
  footing(b,(x,z)=>b.ground(e.cx+e.nz*x+e.nx*z,e.cz-e.nx*x+e.nz*z),-e.w*.5,e.w*.5,0,.416,.54)
}

// Occupants come from the later named POIs. Older shop signs in the
// references establish the geometry and the positions of the tenancies.
export function retail(b,m,e,head,thickness,depth,frame,board,slots){
  const labels=customers(b,m)
  for(const [x,z,name,k,detail] of m.s.n||[]){
    if(k!==6||labels.some(l=>l.name===name))continue
    const px=x+m.s.x,pz=z+m.s.z
    if(px>=m.a&&px<=m.c&&pz>=m.b&&pz<=m.d)labels.push({x:px,z:pz,name,k,detail})
  }
  const total=slots.reduce((s,a)=>s+a[0],0)
  let at=-e.w*.5
  const units=slots.map(([size,match,sign,alt,stock])=>{
    const w=size*e.w/total,t=at+w*.5
    at+=w
    const x=e.cx+e.nz*t,z=e.cz-e.nx*t
    const grade=b.ground(x+e.nx*.257,z+e.nz*.257)
    const label=match?labels.find(l=>match.test(l.name))||alt:alt
    return {w,t,x,z,grade,label,sign,stock}
  })
  const front={frame,head,depth,thickness,board,retail:true,units}
  const p={body:frame,podium:2,salt:137,trim:frame,seed:m.id}
  for(let i=0;i<units.length;i++)display(b,units[i],head+thickness+.187,0,p,front,i)
  courtyard(b,e)
}

export const red=0x9e2025,coal=0x343638,sky=0x346599
export function flat(b,lines,y,colour=ash){
  const plan=lines.map(e=>[e.x,e.z])
  roof(b,plan,[],lines,y,y,0,colour,b.level<2)
}
export function strut(b,x,h,y,z,colour=white){
  if(b.level===2)return
  b.pipe([x,h,.126],[x,y,z],.023,colour,'paint',.023,5,false)
  b.box(x,h,.086,.131,.14,.167,colour)
  if(!b.level)b.pipe([x,h*.478+y*.522,z*.558],[x,h*.422+y*.578,z*.611],.046,ash,'metal',.046,6)
}
export function hangingSign(b,x,y,w,h,bg,letters,name){
  b.box(x,y,.065,w,h,.125,bg)
  b.label(name,x,y,.132,w*.911,h*.791,letters,bg,'shop')
}

export function section(b,e,from,to,draw){
  const w=to-from,t=(from+to-e.w)*.5,cx=e.cx+t*e.nz,cz=e.cz-t*e.nx
  const line={...e,cx,cz,w,x:cx-w*.5*e.nz,z:cz+w*.5*e.nx,u:cx+w*.5*e.nz,v:cz-w*.5*e.nx}
  b.at(t,0,0,0,()=>draw(line))
}
