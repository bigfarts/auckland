import {boreFittings,waterviewBore,linerBand} from './night-lamps-bore-fittings.js'

export const twinTrayOffset=1.81
export const twinTrays=route=>route.id===100761682

// The lighting runs and inner skin follow the same stationing and bank
// as the surveyed road. Keep the load-bearing cover independent so the
// liner can slope in under a bored tunnel without altering terrain.
export function tunnelLighting(b,seg,at,traverse){
  const {route,a,b:c}=seg
  const victoria=twinTrays(route)
  const waterview=waterviewBore(route.id)
  const northern=route.id===42332545||route.id===83571179
  const arch=waterview||northern
  const chain=.5*(a.len+c.len)
  const end=Math.min(chain,route.length-chain)
  const portal=waterview&&end<105
  const edge=(p,side,back)=>side*((side<0?p.right:p.left)-back)
  // Between the cut-and-cover portals and the circular shell, vary
  // the shoulder at each station. Adjacent segments must share an edge.
  const crown=(p,r)=>{
    if(!waterview||r<=.122)return r
    const depth=Math.min(p.len,route.length-p.len)
    return .122+(r-.122)*Math.max(0,Math.min(1,(depth-95)/21))
  }

  // Positive UV heights encode the panel courses, negative ones the
  // various carrier profiles. UV.x is always distance along the bore.
  function strip(tint,r0,h0,r1,h1,u0,u1,wall=0){
    const pos=(p,r,h)=>at(p,wall?edge(p,wall,h>3.62?crown(p,r):r):r,h)
    b.face('tunnelLiner',tint,pos(a,r0,h0),pos(c,r0,h0),pos(c,r1,h1),pos(a,r1,h1),
      [a.len,u0,c.len,u0,c.len,u1,a.len,u1])
  }
  for(const side of [-1,1]){
    const band=waterview?linerBand(route.id,side):0
    const panel=(l,y,r,z,col)=>strip(col,l,y,r,z,y+band,z+band,side)
    const base=0xb1b1a9
    const paint=victoria?0xe6e1d7:0xe6e2cd
    panel(.391,-.15,.344,.28,base)
    panel(.344,.28,.204,.692,0xbdb9ae)
    panel(.204,.692,.122,.757,0xf6f4e5)
    panel(.122,.757,.122,3.617,paint)
    if(arch){
      panel(.122,3.617,.418,4.596,portal?paint:0x525252)
      panel(.418,4.596,.982,5.247,portal?paint:0x505052)
      panel(.982,5.247,1.77,5.58,portal?paint:0x464649)
    }else panel(.122,3.617,.122,5.58,0x646567)
    if(victoria)strip(0xd5ffee,.139,3.598,.246,3.801,-3.45,-2.55,side)
  }
  const h=5.58
  b.face('tunnelLiner',0x45454a,at(a,-a.right,h),at(c,-c.right,h),at(c,c.left,h),at(a,a.left,h),
    [a.len,16-a.right,c.len,16-c.right,c.len,16+c.left,a.len,16+a.left])

  // Waterview and Johnstones Hill have a white centre strip. The
  // cut-and-cover ceiling at Victoria Park has warm suspended rows and
  // cooler continuous units above the enamel wall panels.
  function tray(r,width,channel,colour){
    const l=r-width*.5,q=r+width*.5
    strip(colour,l,5.348,q,5.348,-channel-.45,-channel+.45)
    if(b.level===2)return
    for(const v of [l,q])strip(0x595859,v,5.347,v,5.496,20,20.149)
  }
  if(victoria)for(const side of [-1,1])tray(side*twinTrayOffset,.523,4,0xffcca8)
  else tray(0,.381,1,0xfffbeb)
  if(portal)for(const side of [-1,1])tray(side*1.786,.538,2,0xffac56)

  // The offline meter groups adjacent short diffuser modules. Its
  // additional light only needs to reach moving traffic. The surfaces
  // themselves compute their continuous illumination in the material.
  if(b.tunnelLight){
    traverse(a,c,victoria?5.5:2.75,.6875,p=>{
      for(const r of victoria?[-twinTrayOffset,twinTrayOffset]:[0]){
        const [x,y,z]=at(p,r,5.348)
        b.tunnelLight(x,y,z,Math.atan2(p.nx,p.nz))
      }
    })
    return
  }
  if(waterview){
    boreFittings(b,seg,at,traverse)
    if(end>117&&b.level!==2){
      // The service ladder descends to the right-hand cross passages.
      strip(0x414247,.577,4.543,1.018,4.543,-5.45,-4.55,-1)
      for(const offset of [.587,1.008])strip(0x626464,offset,4.483,offset,4.616,18,18.133,-1)
    }
  }
  if(b.level!==2){
    // Suspended cable ladders, hangers and conduits break up the long
    // reflected band on the dark-painted crown.
    const sideRail=victoria?2.34:portal?2.31:1.127
    for(const sign of [-1,1]){
      const r=sideRail*sign
      strip(0x616266,r-.253,5.393,r+.253,5.393,-5.45,-4.55)
      if(!b.level)for(const offset of [-.142,.181]){
        strip(0x444446,r+offset,5.305,r+offset,5.398,19,19.093)
        strip(0x929396,r+offset-.023,5.305,r+offset+.023,5.305,19,19.046)
      }
    }
    if(!b.level){
      traverse(a,c,3.3,.76,p=>{
        const r=sideRail+.394
        b.line(...at(p,-r,5.479),...at(p,r,5.479),.082,.074,0x606062,'tunnelLiner')
      })
    }
  }
}
