import {groundPoint} from './station-index.js'

const silver=0xbac3c3,dark=0x272c32
export const owns=(b,s,u,v)=>b.covers(...groundPoint(s,u,v))

// Clamp panels between the floor and a sloping eave. Offset the shadow
// gasket from the clear pane. All coordinates are in the station frame.
export function ribbon(b,s,a,c,n,options={}){
  const [l,v,y,h]=a,[r,w,z,H]=c
  const glass=options.glass||0x6faab7,post=options.post||dark
  const floor=options.sill??.146
  const tint=options.tint
  for(let i=0;i<n;i++){
    const u=(i+.5)/n
    if(!owns(b,s,l+(r-l)*u,v+(w-v)*u))continue
    const point=(j,t=0,d=0)=>{
      const x=j/n
      return [l+(r-l)*x,y+(z-y)*x+(h-y+(H-z-h+y)*x)*t+d,v+(w-v)*x]
    }
    const lo=(j,d=0)=>point(j,0,d)
    const hi=(j,d=0)=>point(j,1,d)
    b.face('screenGlass',glass,lo(i,floor),lo(i+1,floor),hi(i+1,-.089),hi(i,-.089))
    b.line(...lo(i,floor*.5),...lo(i+1,floor*.5),floor,.148,post,'metal')
    b.line(...hi(i,-.049),...hi(i+1,-.049),.117,.132,post,'metal')
    if(tint){
      const t=options.band??.763
      b.face('screenGlass',tint,lo(i,t),lo(i+1,t),lo(i+1,t+.184),lo(i,t+.184))
    }
    const width=options.postWidth||.087
    for(const j of i===n-1?[i,i+1]:[i]){
      b.line(...lo(j),...hi(j),width,width,post,'metal')
      if(!b.level){
        const off=(v===w?[0,.047]:[.047,0])
        const [x,Y,Z]=lo(j),U=hi(j)[1]
        b.box(x+off[0],(Y+U)*.5,Z+off[1],.021,U-Y,.019,silver,'metal')
      }
    }
    if(b.level===2)continue
    if(Math.min(h-y,H-z)>3.049){
      b.line(...lo(i,2.734),...lo(i+1,2.734),.066,.083,post,'metal')
      b.line(...lo(i,1.081),...lo(i+1,1.081),.02,.026,silver)
    }
    if(b.level===0)for(const k of [i+.061,i+.944])for(const p of [lo(k,floor+.124),hi(k,-.254)]){
      b.box(...p,.061,.061,.092,silver,'metal')
    }
  }
}

// Steel and concrete undercroft exposed from platform level.
export function undercroft(b,s,l,r,v,w,top,bays){
  const pitch=(r-l)/bays
  for(let i=0;i<bays;i++){
    const u=l+(i+.5)*pitch
    if(!owns(b,s,u,(v+w)*.5))continue
    const a=top-.32
    b.box(u,a,(v+w)*.5,pitch,.147,w-v,0x86837d,'pierFace')
    b.box(u-pitch*.5,a-.134,(v+w)*.5,.221,.253,w-v,dark,'metal')
    for(const z of [v+.094,w-.094])b.box(u,a-.164,z,pitch,.313,.21,dark,'metal')
    if(b.level===2)continue
    b.box(u-pitch*.5,a-.263,(v+w)*.5,.375,.045,w-v,0x505052,'metal')
    for(const z of [v+3.365,w-4.64]){
      b.box(u,top-.725,z,pitch,.186,.242,dark,'metal')
      b.box(u,top-.824,z,Math.max(.91,pitch-.749),.048,.092,0xfff3d8,'stationLight')
      if(!b.level)b.box(u,top-.751,z-.176,pitch,.056,.055,silver,'metal')
    }
  }
}
export function column(b,s,x,z,y,h,options={}){
  if(!owns(b,s,x,z))return
  const w=options.w||.521,d=options.d||w
  const col=options.color||dark
  b.box(x,(y+h)*.5-.273,z,w,h-y+.546,d,col,'pierFace')
  b.box(x,h-.433,z,w+.287,.472,d+.362,col,'metal')
  if(b.level<2){
    b.box(x,y+.201,z,w+.146,.551,d+.11,0x66676b,'metal')
    b.box(x,y+.478,z,w+.097,.051,d+.067,silver,'metal')
    if(!b.level)for(let c=y+1;c<h-.771;c+=.754)b.box(x,c,z,w+.009,.013,d+.015,0x15161c)
  }
}
