// The harbour worker keeps level 1 resident and overlays level 0
// when close. Never emit a second copy of a deck at the near level.
const white=0xd4d8d6,black=0x313839,silver=0xa3acb1,zinc=0x8f989c
const timber=0x81796c,bronze=0x75634e,orange=0xfb8f18
const dark=0x464947,yellow=0xf5d140
const top=(p,y)=>[p[0],p[1]+y,p[2]]
const bar=(b,a,c,w,tint,d=w,id='paint')=>b.line(...a,...c,w,d,tint,id)
export function slab(b,m){
  const {l,w,point:p,material,shade}=m
  const a=p(0,-w),c=p(l,-w),d=p(l,w),e=p(0,w)
  b.face(material,shade,e,d,c,a,[0,w,l,w,l,-w,0,-w])
  const loop=[a,c,d,e]
  for(let i=0;i<4;i++){
    const u=loop[i],v=loop[(i+1)%4]
    b.face('harbourPile',0x8d8982,u,v,top(v,-.32),top(u,-.32))
  }
  b.face('harbourPile',dark,top(a,-.32),top(c,-.32),top(d,-.32),top(e,-.32))
}

export function railing(b,m,aluminium=false){
  const {point:p,l}=m
  const darkMetal=aluminium?zinc:black
  const cap=aluminium?silver:bronze
  const n=Math.max(1,Math.ceil(l/(aluminium?1.541:2.513)))
  if(b.level){
    bar(b,p(0,0,1.089),p(l,0,1.089),.078,cap,.084)
    bar(b,p(0,0,.158),p(l,0,.158),.043,darkMetal,.045)
    for(let j=0;j<=n;j++){
      const [x,y,z]=p(j*l/n)
      b.box(x,y+.548,z,.062,1.107,.062,darkMetal,'paint')
    }
    return
  }
  if(aluminium){
    bar(b,p(0,0,.076),p(l,0,.076),.165,yellow,.062)
    for(const h of [.412,.684,.991])bar(b,p(0,0,h),p(l,0,h),.037,silver)
  }else{
    bar(b,p(0,0,.987),p(l,0,.987),.032,black)
    // Slim square-section balusters. Two crossed strips preserve their
    // silhouette from both the wharf and the arriving ferry.
    const count=Math.floor(l/.119)
    for(let i=1;i<count;i++){
      const t=i*l/count
      b.face('paint',black,p(t-.011,0,.163),p(t+.011,0,.163),p(t+.011,0,.99),p(t-.011,0,.99))
      b.face('paint',black,p(t,-.011,.163),p(t,.011,.163),p(t,.011,.99),p(t,-.011,.99))
    }
  }
  for(let j=0;j<=n;j++){
    const [x,y,z]=p(j*l/n)
    b.box(x,y+.044,z,.121,.087,.121,darkMetal,'paint')
    b.box(x,y+.998,z,.072,.035,.072,darkMetal,'paint')
  }
}

export function boardingLip(b,gate){
  const {x,z,y,side,r}=gate
  // Rotate into the ship's frame. +X faces starboard, -Z the bow.
  b.at(x,y,z,-r,()=>{
    if(b.level){
      b.box(side*.154,.008,0,.298,.016,2.91,yellow,'paint')
      for(const sign of [-1,1]){
        const t=1.596*sign
        b.box(side*.246,.684,t,.153,1.367,.164,blue,'paint')
        b.box(side*.246,1.374,t,.203,.098,.195,white,'archLantern')
      }
      return
    }
    for(let i=0;i<13;i++){
      const t=(i-6)*.209
      b.box(side*.09,.023,t,.139,.016,.077,black,'paint')
      b.box(side*.427,.012,t,.158,.018,.057,zinc,'paint')
    }
    for(const sign of [-1,1]){
      const t=1.596*sign
      b.box(side*.246,.067,t,.225,.134,.231,black,'paint')
      b.box(side*.246,1.089,t,.161,.261,.189,black,'paint')
      b.box(side*.246,1.112,t,.169,.064,.196,orange,'archLantern')
    }
  })
}
const blue=0x18527a

export function timberBench(b,x,y,z,angle,length=3.77){
  b.at(x,y,z,-angle,()=>{
    for(const side of [-1,1]){
      const t=side*length*.389
      b.box(t,.209,0,.106,.432,.454,black,'paint')
      b.box(t,.073,0,.143,.149,.624,black,'paint')
    }
    for(let j=0;j<7;j++){
      b.box(0,.426,(j-3)*.099,length,.071,.09,j%2?0xb19779:0xac9174,'paint')
    }
    for(const s of [-1,1]){
      for(let i=1;i<6;i++){
        const a=i*.52
        b.at(0,.26+Math.cos(a)*.166,s*(.301+Math.sin(a)*.156),0,
          ()=>b.box(0,0,0,length,.067,.079,timber,'paint'),s*a)
      }
    }
  })
}
