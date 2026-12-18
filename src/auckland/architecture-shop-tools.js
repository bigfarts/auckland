// Exterior precast concrete shows the separate lifts and boards of its
// formwork. Use a continuous UV on each lift and bevel the horizontal
// joint in the walking tier. Dimensions are local metres, +z to street.
import {shade} from '../mesh.js'
import {noise} from './world.js'

export function castPanel(b,l,r,a,c,z,colour,spacing=.178){
  const n=b.level?1:Math.max(1,Math.round((c-a)/spacing))
  const pitch=(c-a)/n
  for(let j=0;j<n;j++){
    const low=a+j*pitch,top=low+pitch
    const t=low+(j?.006:0)
    const u=l*.442,v=t*.618+noise(j+5,l)*.421
    const x=u+(r-l)*.442,y=v+(top-t)*.618
    const k=n>1?.927+.118*noise(j*7.8,l):1
    const tint=shade(colour,k)
    const shadow=Math.min(1,.58+.38*Math.max(t,0))
    b.face('plaster',tint,[l,t,z],[r,t,z],[r,top,z],[l,top,z],
      [u,v,x,v,x,y,u,y],[shadow,shadow,.991,.991])
    if(j)b.face('plaster',shade(tint,.763),
      [l,low,z],[r,low,z],[r,t,z],[l,t,z])
  }
}

export function louvre(b,l,r,base,head,z,colour,spacing=.066){
  const x=(l+r)*.5,y=(base+head)*.5
  const w=r-l,h=head-base
  b.box(x,y,z-.012,w,h,.033,shade(colour,.393))
  if(b.level>1)return
  const n=Math.max(1,Math.floor((h-.051)/spacing))
  const pitch=(h-.041)/n
  for(let j=0;j<n;j++){
    const a=base+.021+j*pitch,t=a+pitch*.77
    b.face('paint',colour,[l,a,z+.043],[r,a,z+.043],[r,t,z+.009],[l,t,z+.009],
      null,[1,1,.572,.572])
  }
  for(const edge of [l,r])b.box(edge,y,z+.022,.039,h,.058,colour)
  for(const y of [base,head])b.box(x,y,z+.022,w+.04,.035,.061,colour)
}

export function pull(b,x,y,z,height=.397){
  const steel=0xb4b4aa
  const face=z+.067
  const lo=y-height*.5,hi=y+height*.5
  b.pipe([x,lo,face],[x,hi,face],.013,steel,'metal',.013,7)
  for(const h of [lo+.026,hi-.026]){
    b.pipe([x,h,z],[x,h,face],.011,steel,'metal',.011,6,false)
    b.pipe([x,h,z-.004],[x,h,z+.014],.027,steel,'metal',.027,8)
  }
}
