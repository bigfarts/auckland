// Eden Park in a frame aligned with the measured South Stand. Surveyed
// concrete and awning polygons resolve the two long roof edges, but not the
// open tiers. Pair the nearest returns to keep the concourse and bowl joined.
// https://jasmax.com/projects/eden-park
// https://www.vector-foiltec.asia/project/eden-park-stadium/
// https://www.aucklandcouncil.govt.nz/ResourceConsentDocuments/3.%20Assessment%20of%20Environmental%20Effects%20%28AEE%29.pdf#page=10

const cos=Math.cos(Math.PI/12),sin=Math.sin(Math.PI/12)
const cx=-497,cz=2018
export const pitchLevel=34.229
export function park(x,y,z){
  return [cx+cos*x-sin*z,y,cz+cos*z+sin*x]
}
export const stands={
  // lower terrace, roof lip, exterior edge
  south:[
    [-72,47,-80,52,-119,69],[-68,49,-76,59,-107,89],
    [-62,51,-71,64,-90,104],[-55,53,-62,68,-73,110],
    [-47,54,-53,70,-53,115],[45,54,61,70,53,116],
    [54,52,69,66,74,112],[63,49,77,60,93,104],
    [69,45,80,56,108,91],[73,41,81,54,122,71]
  ],
  east:[
    [73,41,81,54,122,71],[75,32,91,46,121,44],
    [75,-26,92,-30,121,-57],[71,-31,87,-46,111,-63],
    [65,-36,80,-54,99,-73],[55,-40,72,-61,75,-88]
  ],
  north:[
    [55,-40,56,-48,75,-88],[34,-43,36,-55,38,-100],
    [-22,-43,-22,-54,-31,-99],[-38,-41,-39,-51,-57,-102],
    [-47,-38,-49,-46,-81,-98],[-60,-33,-61,-35,-105,-89]
  ],
  west:[
    [-70,-26,-70,-26,-104,-29],[-70,39,-70,39,-105,48]
  ]
}
const between=(a,c,t)=>a+(c-a)*t
export function standSpans(name,fn,delta=0){
  const ring=stands[name]
  const south=name==='south',north=name==='north'
  const covered=south||north
  const peak=south?66.6:north?63.2:name==='east'?61.3:54.155
  for(let i=0;i<ring.length-1;i++){
    const l=ring[i],r=ring[i+1]
    const w=Math.hypot(r[4]-l[4],r[5]-l[5])
    const inner=Math.hypot(r[0]-l[0],r[1]-l[1])
    const q=(u,depth,y)=>{
      const a=between(l[0],r[0],u),b=between(l[1],r[1],u)
      const c=between(l[4],r[4],u),d=between(l[5],r[5],u)
      return park(between(a,c,depth),y+delta,between(b,d,depth))
    }
    const lid=(u,t,y)=>park(between(between(l[2],r[2],u),between(l[4],r[4],u),t),y+delta,
      between(between(l[3],r[3],u),between(l[5],r[5],u),t))
    const bays=Math.max(1,Math.round(w/(covered?13.12:11.67)))
    fn({name,i,q,lid,w,inner,bays,peak,covered,south,north})
  }
}

export function stadiumSignature(b,base=37.8){
  const face=(tint,...p)=>b.face('paint',tint,...p)
  for(const name of Object.keys(stands))standSpans(name,({q,lid,peak,covered,south,north})=>{
    const top=peak-(covered?6.21:2.16)
    const slope=(a,h,c,y,col)=>face(col,q(0,a,h),q(0,c,y),q(1,c,y),q(1,a,h))
    const wall=(t,h,y,col)=>face(col,q(0,t,h),q(1,t,h),q(1,t,y),q(0,t,y))
    slope(0,35.32,.391,44.78,0x436752)
    slope(.403,45.06,.956,top,0x456650)
    wall(.927,32,45.07,0x888e8c)
    wall(.962,45.07,peak-1.235,south?0x9eaead:north?0x98a2aa:0x8f999a)
    if(!covered){
      wall(.977,peak-1.235,peak,0xa6b4b7)
      return
    }
    const edge=peak-.17
    face(0xd4d7d4,lid(0,0,edge),lid(0,1,peak-2.31),lid(1,1,peak-2.31),lid(1,0,edge))
    face(0x7d8788,lid(1,0,edge-1.737),lid(0,0,edge-1.737),lid(0,0,edge),lid(1,0,edge))
    face(0x778280,lid(1,1,peak-2.31),lid(0,1,peak-2.31),q(0,.962,peak-1.235),q(1,.962,peak-1.235))
    if(south)for(const y of [48,51,54,57,60,63])wall(.965,y,y+.162,0x656e6e)
  },base-37.8)
}
export function stadiumGround(x,z){
  const u=(x-cx)*cos+(z-cz)*sin,v=(z-cz)*cos-(x-cx)*sin
  return Math.abs(u)<63.271&&Math.abs(v-5)<39.712?pitchLevel:null
}
const barriers=[]
for(const ring of Object.values(stands)){
  for(let i=1;i<ring.length;i++){
    const a=ring[i-1],c=ring[i]
    barriers.push([[a[0],a[1]],[c[0],c[1]],[c[4],c[5]],[a[4],a[5]]])
  }
}
export function stadiumBarrier(x,z,r=.22){
  const u=(x-cx)*cos+(z-cz)*sin,v=(z-cz)*cos-(x-cx)*sin
  if(Math.abs(u)>123+r||Math.abs(v)>117+r)return false
  if(Math.abs(Math.abs(u)-50)<.29+r&&Math.abs(Math.abs(v-5)-2.8)<.29+r)return true
  for(const wall of barriers){
    let inside=true
    for(let i=0;i<4;i++){
      const [a,b]=wall[i],[c,d]=wall[(i+1)%4]
      if((c-a)*(v-b)-(d-b)*(u-a)<-r*Math.hypot(c-a,d-b)){inside=false;break}
    }
    if(inside)return true
  }
  return false
}
