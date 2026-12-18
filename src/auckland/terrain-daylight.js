// Open slatted daylight screens at either end of the short SH1 crossing
// below the city ramp. Auckland 2024 LAS tile BA32 3702. The cast ribs
// repeat at two metres. The supported ramp crosses the slot diagonally.
// [chainage from first rib, structural top, west and east extents of
// opening, right and left shoulder, shade on surfaces inside the cut].
// All dimensions are relative to the crossfall-corrected road datum.
const sections=[
  [0,5.58,-6.49,4.39,6.583,4.545,.98],
  [6.25,5.64,-6.47,3.51,6.517,4.545,.817],
  [14.15,5.719,-6.359,2.01,6.396,4.545,.725],
  [21.85,5.983,-6.237,.31,6.237,4.545,.616],
  [27.93,6.112,-6.09,-1.148,6.09,4.56,.558],
  [37.04,6.294,-5.88,-3.99,5.88,4.577,.472],
  [42,6.34,-5.76,-5.76,5.76,4.6,.407],
  [56,6.344,-5.4,-5.4,5.4,4.619,.348],
  [72,6.281,4.53,4.53,5.19,4.61,.454],
  [76.65,6.276,-2.14,4.485,5.11,4.601,.563],
  [85.86,6.143,-3.061,4.472,5.368,4.729,.652],
  [92.02,6.062,-4.07,4.458,5.637,4.868,.73],
  [98.18,5.842,-4.415,4.409,5.804,4.963,.838],
  [104.35,5.717,-4.43,4.46,6.019,4.99,.946],
  [110.5,5.651,-4.435,4.593,6.292,4.976,1]
]

export function fitLightWells(fw){
  const approach=fw.routes.get(144870703)
  const under=fw.routes.get(154101726)
  const exit=fw.routes.get(991365126)
  if(!approach||!under||!exit)return
  let offset=-fw.station(approach.first+61).len
  for(const [route,first,last] of [[approach,61,68],[under,0,16],[exit,0,14]]){
    if(route.count<=last)return
    for(let i=first;i<=last;i++){
      const k=route.first+i,p=fw.station(k),s=p.len+offset
      let j=0
      while(j<sections.length-2&&sections[j+1][0]<s)j++
      const a=sections[j],b=sections[j+1]
      const t=Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0])))
      const value=n=>a[n]+(b[n]-a[n])*t
      // The source tunnel flags stop short of the daylight screens.
      // Include them for road height selection and moving lights.
      p.roof=1
      p.right=value(4)
      p.left=value(5)
      p.gallery={s,top:value(1),right:value(2),left:value(3),shade:value(6)}
      p.wall=i===first&&route===approach||i===last&&route===exit?3:0
      fw.shoulders.set(k,p)
    }
    offset+=route.length
  }
}

const mix=(a,b,t)=>a+(b-a)*t
const exposed=(p,k)=>k<0?p.gallery.right:p.gallery.left
const shoulder=(p,k)=>k<0?-p.right:p.left

// Build the actual gap on each side of the crossing deck. Terrain is
// clipped to the road polygon, leaving only these slabs and the row of
// cast ribs to throw shadows. All four edges are shared at each station.
export function daylightGallery(b,seg,at,traverse){
  const {a,b:c}=seg,lo=a.gallery,hi=c.gallery
  if(b.tunnelLight){
    traverse(a,c,2.75,.6875,p=>{
      const [x,y,z]=at(p,0,5.348)
      b.tunnelLight(x,y,z,Math.atan2(p.nx,p.nz))
    })
    return
  }
  const concrete=0xb9b9b1
  const u=lo.s/2.74,v=hi.s/2.74
  for(const side of [-1,1]){
    const wall=(p,r,h)=>at(p,shoulder(p,side)+side*r,h)
    const position=(p,r,h)=>wall(p,r,h>4?p.gallery.top+h-6:h)
    function band(r0,y0,r1,y1,col,low,high){
      const v0=y0/2.74,v1=v0+Math.hypot(y1-y0,r1-r0)/2.74
      const p=position(a,r0,y0),r=position(c,r0,y0)
      const q=position(c,r1,y1),s=position(a,r1,y1)
      const au=lo.shade,bu=hi.shade
      if(side===1)b.face('galleryWall',col,p,r,q,s,
        [u,v0,v,v0,v,v1,u,v1],[low*au,low*bu,high*bu,high*au])
      else b.face('galleryWall',col,r,p,s,q,
        [v,v0,u,v0,u,v1,v,v1],[low*bu,low*au,high*au,high*bu])
    }
    // The drainage barrier is continuous with the exterior median.
    band(-.531,-.115,-.527,.142,0x8d8a81,.38,.76)
    band(-.527,.142,-.256,.454,0xb3afa2,.643,.902)
    band(-.256,.454,-.226,.838,0xbfbab1,.817,.964)
    band(-.226,.838,-.052,.838,0xc6c0b1,.93,.836)
    band(-.057,.816,-.057,1.55,concrete,.55,.795)
    band(-.057,1.55,-.057,4.77,concrete,.795,.676)
    band(-.057,4.77,-.057,5.683,concrete,.676,.382)
    band(-.059,5.68,.639,5.68,0x79776e,.57,.68)
    band(.639,5.68,.639,6.067,0x918e85,.738,.941)
    band(.639,6.067,-.118,6.067,0xd2d1c7,.986,.991)
    band(-.118,6.067,-.118,5.579,concrete,.99,.67)
    band(-.118,5.579,-.055,5.579,0x686860,.618,.492)
    // West and east infill slabs under the skew overpassing ramp.
    function deck(p,y,inside){
      const d=inside?exposed(p,side):shoulder(p,side)
      return at(p,d,p.gallery.top+y)
    }
    {
      const left=side>0
      function plate(y,tint,up){
        const rev=left===up
        b.face('pierFace',tint,deck(a,y,rev),deck(c,y,rev),deck(c,y,!rev),deck(a,y,!rev))
      }
      plate(-.022,0x8e8c80,true)
      plate(-.593,0x64645e,false)
      b.face('pierFace',concrete,deck(a,-.023,true),deck(c,-.023,true),deck(c,-.593,true),deck(a,-.593,true))
    }
    if(b.level===2)continue
    const rail=(r,h,d,k,col)=>b.line(...position(a,r,h),...position(c,r,h),d,k,col,'pierFace')
    rail(-.074,1.324,.022,.045,0x787568)
    rail(-.073,5.152,.142,.208,0x4e4e46)
    if(!b.level){
      rail(-.176,5.189,.033,.025,0x929387)
      rail(-.176,5.11,.028,.025,0x979489)
      rail(-.063,3.324,.017,.014,0x777468)
    }
    // Amber fixtures are tucked up beneath the lip of the upper slab.
    for(let s=4*Math.ceil((lo.s-.74)/4)+.74;s<hi.s;s+=4){
      const t=(s-lo.s)/(hi.s-lo.s)
      const atT=(r,h,t)=>position(a,r,h).map((d,i)=>mix(d,position(c,r,h)[i],t))
      const d=.278/(hi.s-lo.s)
      b.line(...atT(-.184,5.036,t-d),...atT(-.184,5.036,t+d),.121,.284,0x444544)
      b.line(...atT(-.187,4.964,t-d*.88),...atT(-.187,4.964,t+d*.88),.031,.226,0xffb875,'galleryLamp')
      if(!b.level)b.line(...atT(-.064,.84,t),...atT(-.064,5.702,t),.023,.021,0x757163,'pierFace')
    }
  }
  // Each rib is owned by a single span. The tips overlap their bearing
  // ledges, avoiding slivers of sky along the diagonal ends.
  for(let s=2*Math.ceil((lo.s-.115)/2)+.115;s<hi.s;s+=2){
    const t=(s-lo.s)/(hi.s-lo.s)
    if(mix(lo.left-lo.right,hi.left-hi.right,t)<.123)continue
    const atT=(side,y)=>{
      const p=at(a,exposed(a,side)+side*.322,lo.top+y)
      const q=at(c,exposed(c,side)+side*.322,hi.top+y)
      return p.map((x,i)=>mix(x,q[i],t))
    }
    b.line(...atT(-1,-.311),...atT(1,-.311),.549,1.143,0xa7a797,'pierFace')
    if(!b.level){
      b.line(...atT(-1,-.086),...atT(1,-.086),.111,1.264,0xbbb9ab,'pierFace')
      b.line(...atT(-1,-.581),...atT(1,-.581),.074,1.184,0x8e8c83,'pierFace')
    }
  }
}
