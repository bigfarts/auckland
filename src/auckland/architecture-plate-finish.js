import {plateInlays} from './architecture-plate-inlay-data.js'
import {plateTones} from './architecture-plate-tone-data.js'

// The plan registration alone cannot protect a tint from a later fit
// with a different size or ordering of the raised volumes.
export function plateTints(id,wall,group){
  const list=plateTones[id]
  if(!list)return
  let code=Math.imul(2166136261^wall,16777619)
  for(const value of group)code=Math.imul(code^value,16777619)
  return list.find(row=>row[0]===(code>>>0))
}

// Apply photographic marks only on an unchanged, registered colour
// band, on the original measured box. No additional volume is implied.
export function plateInlay(id,tones,slot){
  const list=plateInlays[id],base=tones?.[slot]
  if(!list||!base)return
  const cover=Array.isArray(base)?base:[base]
  return list.find(([stamp,index,palette])=>stamp===tones[0]&&slot===index&&
    palette.length===cover.length&&palette.every((v,k)=>v===cover[k]))
}

// Closed enclosure on a horizontal slab. The orthophoto measures the
// top only. Keep the sides as neutral sheet cladding with a folded toe,
// a recessed shadow beside the cap and projecting corner returns.
export function plateHousing(b,q,width,depth,height,tint,inlay,du=0,dv=0){
  const distant=b.level===3,near=b.level<2
  const y=q.center+height,w=width*.5,d=depth*.5
  const cover=Array.isArray(tint)?tint:[tint||0xa4aaa8]
  // A measured fall belongs to the cap and upper folds. Keep the
  // plinth level against the deck and the battens vertical.
  const at=du||dv?(x,h,z)=>q.point(x,h+(h>q.center+.25?x*du+z*dv:0),z):q.point
  const shell=(inset,h)=>{
    const x=w-inset,z=d-inset
    return [at(-x,h,z),at(x,h,z),at(x,h,-z),at(-x,h,-z)]
  }
  const band=(a,c,material,rgb,dim,light)=>{
    for(let k=0;k<4;k++){
      const j=(k+1)%4
      b.face(material,rgb,a[k],a[j],c[j],c[k],null,[dim,dim,light,light])
    }
  }

  // The face of the sheet sits behind both edges of the flashing.
  const foot=shell(near?.082:0,q.center+(near?.128:-.023))
  const sill=shell(near?.082:0,near?y-.22:y)
  if(near){
    const toe=shell(.029,q.center+.085)
    band(shell(.022,q.center-.023),toe,'paint',0x565f62,.29,.74)
    band(toe,foot,'metal',0x858e8b,.92,.48)
  }
  for(let k=0;k<4;k++){
    const j=(k+1)%4
    const length=(k%2?depth:width)-(near?.164:0)
    // The existing cladding texture has a 135 mm pitch in metre UVs.
    // Scale across, not along, the seam. No district-dependent phase.
    const u=length*.5,v=sill[k][1]-foot[k][1],end=sill[j][1]-foot[j][1]
    b.face(distant?'paint':'batten',distant?0x838a89:0xa3aaa8,
      foot[k],foot[j],sill[j],sill[k],[0,0,u,0,u,end,0,v],[.46,.46,.94,.94])
    if(!near)continue
    const dx=(sill[j][0]-sill[k][0])/length,dz=(sill[j][2]-sill[k][2])/length
    const a=q.center+.091,c=y-.115
    const along=(u,out,h)=>[sill[k][0]+dx*u-dz*out,
      h===c&&(du||dv)?sill[k][1]+.105+(end-v)*u/length:h,sill[k][2]+dz*u+dx*out]
    // Return the edge trim at each corner. A larger enclosure also
    // has cover strips where the panels meet along its long sides.
    const strips=Math.max(1,Math.round(length/3.78))
    for(let n=0;n<=strips;n++){
      const u=n*length/strips
      const l=n?u-.044:-.033,r=n===strips?u+.033:u+.044
      b.face('metal',0x96a1a0,along(l,.033,a),along(r,.033,a),
        along(r,.033,c),along(l,.033,c),null,[.54,.54,1,.92])
      for(const side of [-1,1]){
        const left=side<0
        if(left?n===0:n===strips)continue
        const p=left?l:r,e=left?0:.033
        b.face('paint',0x656b6e,along(p,e,a),along(p,.033-e,a),along(p,.033-e,c),along(p,e,c))
      }
    }
  }
  if(near){
    const reveal=shell(.069,y-.127),edge=shell(0,y-.104)
    band(sill,reveal,'paint',0x4b5559,.78,.39)
    band(reveal,edge,'paint',0x676f6f,.56,.81)
    band(edge,shell(0,y),'metal',0xadb5b2,.74,.97)
  }

  // The long dimension supplies the bearing. Continue a single UV
  // frame through every colour boundary and across detail transitions.
  const wide=width>=depth,span=Math.min(w,d)
  const top=(u,v)=>wide?at(u-w,y,v):at(-v,y,u-d)
  const mode=b.mode
  if(distant)b.mode=19
  const field=(a,c,l,r,colour)=>{
    b.face('roof',colour,top(a,span-l),top(c,span-l),top(c,span-r),top(a,span-r),
      [a/.615,l/.615,c/.615,l/.615,c/.615,r/.615,a/.615,r/.615])
  }
  for(let i=0;i<cover.length;i+=2){
    if(inlay?.[3]===i){
      // Partition the surveyed plane so the two pigments have a common
      // edge. A second, almost coplanar layer flickers in the skyline.
      const [,,,,u,v,tone]=inlay
      for(let j=1;j<u.length;j++)for(let k=1;k<v.length;k++){
        const colour=j%2||k%2?cover[i]:tone
        field(u[j-1]*.1,u[j]*.1,v[k-1]*.1,v[k]*.1,colour)
      }
      continue
    }
    const start=i?cover[i-1]*.1:0
    const end=i+1<cover.length?cover[i+1]*.1:Math.max(width,depth)
    field(start,end,0,2*span,cover[i])
  }
  if(distant)b.mode=mode
}
