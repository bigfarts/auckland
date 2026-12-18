import {deckLanes} from './terrain-lanes.js'

// The motorway, former ramp, trench and overbridge occupy the same
// plan coordinates. The four open bus shelters belong to the upper deck.
const stops=[
  [20,39,1,11.9],[45.1,63.8,1,11.9],[2.4,23.1,-1,10.8],[29.1,47.4,-1,10.9]
]
const sidewalk=7.307
// The south-east parapet joins the East wall of the motorway cutting.
// Beyond it the south footway stops at the West Terrace raised crossing
// and only the cycle track continues across the mouth of the street.
export const southeast=62.096,cycleRim=9.716
const glass=[0xbec342,0x69c653,0x18bc91,0x1099aa,0x194997,0x334598,0x753e8a,0xd52a6b]
const aluminium=0x727779
const pt=(p,d,y)=>[p.x+p.nx*d,p.y+.052+y,p.z+p.nz*d]
const lerp=(a,c,t)=>{
  const p={}
  for(const k of ['x','z','y','nx','nz','len'])p[k]=a[k]+(c[k]-a[k])*t
  return p
}
const forDeck=(a,c,from,to,build)=>{
  if(c.len<=from||a.len>=to)return
  const step=c.len-a.len
  const p=lerp(a,c,Math.max(0,(from-a.len)/step)),q=lerp(a,c,Math.min(1,(to-a.len)/step))
  build(p,q)
}
export function karangahape(b,{a,b:c,d,route}){
  const strip=(p,q,l,r,h,col,mat='pierFace')=>{
    const ratio=mat==='bridgeRoad'?4.65:2.33
    b.face(mat,col,pt(p,l,h),pt(q,l,h),pt(q,r,h),pt(p,r,h),
      [l,p.len,l,q.len,r,q.len,r,p.len].map(m=>m/ratio))
    if(mat==='bridgeRoad')deckLanes(b,l,r,3.412*2,4)
  }
  if(a.seat)approach(b,a)
  if(c.seat)approach(b,c)
  const rim=15.56
  strip(a,c,-sidewalk,sidewalk,0,0xe9e8e4,'bridgeRoad')
  strip(a,c,rim,-rim,-1.148,0x786e67)
  for(const r of [-14.62,-11.37,-7.53,-3.88,0,3.88,7.53,11.37,14.62]){
    b.line(...pt(a,r,-1.167),...pt(c,r,-1.167),.567,.715,0x817c70,'pierFace')
  }
  strip(a,c,-.048,.048,.007,0xdcdccc,'stripe')
  for(const side of [-1,1]){
    const lane=side*3.412
    strip(a,c,lane-.057,lane+.057,.012,0xdadacf,'stripe')
    if(side<0){
      forDeck(a,c,0,southeast,(p,q)=>strip(p,q,-sidewalk,-rim,.161,0xd6d0c4,'kerb'))
      forDeck(a,c,southeast,route.len,(p,q)=>{
        strip(p,q,-sidewalk,-cycleRim,.161,0xd6d0c4,'kerb')
        b.line(...pt(p,-cycleRim,.061),...pt(q,-cycleRim,.061),.198,.089,0xb3afa0,'pierFace')
        if(Math.abs(p.len-southeast)<.001)
          b.line(...pt(p,-rim,.061),...pt(p,-cycleRim,.061),.198,.089,0xb3afa0,'pierFace')
      })
    }else strip(a,c,side*sidewalk,side*rim,.161,0xd6d0c4,'kerb')
    const cycle=(p,q)=>{
      const path=(w,r,h)=>pt(w,cycleOffset(w.len,side)+r,h)
      const band=(l,r,h,colour,mat)=>b.face(mat,colour,path(p,l,h),path(q,l,h),path(q,r,h),path(p,r,h),
        [l,p.len,l,q.len,r,q.len,r,p.len].map(m=>m/2.33))
      band(-.836,.836,.169,0xffffff,'resin')
      for(const r of [-.893,.893])band(r-.063,r+.063,.165,0x4a4640,'kerb')
    }
    if(side<0){
      forDeck(a,c,0,4,cycle)
      forDeck(a,c,4,49.8,cycle)
      forDeck(a,c,49.8,60.9,cycle)
      forDeck(a,c,60.9,67,cycle)
    }else cycle(a,c)
    b.line(...pt(a,side*sidewalk,.041),...pt(c,side*sidewalk,.041),.249,.211,0x8a857e,'kerb')
    const limit=side<0?southeast:route.len
    forDeck(a,c,0,limit,(p,q)=>{
      b.line(...pt(p,side*rim,-.481),...pt(q,side*rim,-.481),1.72,.313,0xb3afa0,'pierFace')
      b.line(...pt(p,side*rim,1.76),...pt(q,side*rim,1.76),.114,.121,0x545659)
      b.line(...pt(p,side*rim,.519),...pt(q,side*rim,.519),.093,.116,0x47494b)
    })
    const pitch=b.level===2?.39:.132
    for(let s=Math.ceil(a.len/pitch)*pitch;s<Math.min(c.len,limit);s+=pitch){
      const p=lerp(a,c,(s-a.len)/d)
      b.line(...pt(p,side*rim,.293),...pt(p,side*rim,1.78),.054,.089,0x777973)
    }
    for(const [from,to,sign,off] of stops){
      if(side!==sign)continue
      const r=side*off
      forDeck(a,c,from,to,(p,q)=>{
        b.line(...pt(p,r-side*1.374,2.886),...pt(q,r-side*1.374,2.886),.157,3.21,0x474c53,'metal')
        b.line(...pt(p,r,2.81),...pt(q,r,2.81),.164,.179,aluminium)
        b.line(...pt(p,r,.43),...pt(q,r,.43),.087,.128,aluminium)
      })
      const count=Math.round((to-from)/1.43)
      for(let i=0;i<count;i++){
        const s=from+i*(to-from)/count
        const end=from+(i+1)*(to-from)/count
        forDeck(a,c,s,end,(p,q)=>{
          const col=glass[Math.min(7,Math.floor(8*i/count))]
          b.face('paua',col,pt(p,r,.435),pt(q,r,.435),pt(q,r,2.791),pt(p,r,2.791))
        })
        if(s<a.len||s>=c.len)continue
        const p=lerp(a,c,(s-a.len)/d)
        const support=i%3===0
        b.line(...pt(p,r,support?.136:.346),...pt(p,r,2.881),support?.123:.042,support?.128:.068,aluminium)
        if(support&&i<count-2){
          const o=r-side*.36
          const k=Math.atan2(p.nx,-p.nz)
          b.at(...pt(p,o,.161),-k,()=>{
            for(let j=0;j<5;j++)b.box(0,.493,side*(j-2)*.104,1.97,.079,.093,0x915d3a)
            for(const x of [-.83,.83])b.box(x,.231,.01,.078,.462,.394,0x4c5056)
          })
        }
      }
    }
  }
}

// The mapped cycleways swing around the last shelter and approach
// the signal crossing on a shallower angle than the two railings.
function cycleOffset(u,side){
  if(side===1)return u<10.2?11.5+.166*u:u<36.8?13.195-.0073*(u-10.2):13.001-.0063*(u-36.8)
  return u<4?-11.14-.285*u:u<49.8?-12.28+.0039*(u-4):u<60.9?-12.1+(u-49.8)*.315:-8.604
}
function approach(b,p){
  const {sign,grade}=p.seat
  const west=sign<0
  const gap=west?4.43:2.42
  const slab=(u,d,h=0)=>[p.x+d*p.nx-u*p.nz*sign,p.y+.052+grade*u+h,p.z+d*p.nz+u*p.nx*sign]
  const face=(a,c,l,r,lo,ro,y,h,material,col)=>{
    const w=material==='road'?4.65:2.33
    const vert=[slab(a,l,y),slab(c,lo,h),slab(c,ro,h),slab(a,r,y)]
    const uv=[[l,a],[lo,c],[ro,c],[r,a]]
    if(west){vert.reverse();uv.reverse()}
    b.face(material,col,...vert,uv.flat().map(v=>v/w))
  }
  const outer=15.56
  const end=west?9.36:9.24
  const sink=-.016
  const width=west?13.74:15.18
  face(0,gap,-sidewalk,sidewalk,west?-end:-7.03,end,0,sink,'road',0xe9e8e4)
  face(0,.048,-sidewalk,sidewalk,-sidewalk,sidewalk,.009,.009,'paint',0x504f4d)
  b.line(...slab(0,west?-outer:-cycleRim,-.86),...slab(0,outer,-.86),1.704,.41,0x87847d,'pierFace')
  for(const side of [-1,1]){
    const inner=side<0&&!west
    const a=side*sidewalk,c=inner?-7.03:side*end
    const edge=inner?-cycleRim:side*outer,rim=inner?-9.079:side*width
    face(0,gap,a,edge,c,rim,.161,inner?-.019:.132+sink,'kerb',0xd6d0c4)
    b.line(...slab(0,a,.041),...slab(gap,c,inner?-.132:.035),.236,.211,0x969187,'kerb')
    b.line(...slab(0,edge,-.86),...slab(gap,rim,inner?-1.031:-.89),2.01,.21,0xa7a39a,'pierFace')
    const u=cycleOffset(p.len,side)
    const v=west?(side===1?10.67:-10.52):side===1?12.799:-8.08
    face(0,gap,u-.829,u+.829,v-.819,v+.819,.169,inner?-.011:.159+sink,'resin',0xffffff)
    if(inner){
      // Continue the magenta cycle track across West Terrace. The
      // footway tapers down to the trafficable table, with no end curb.
      const n=12,d=.819
      function through(k,r){
        const t=k/n
        const q=slab(gap+t*4.896,v+r+t*.153,-.011)
        const y=b.ground(q[0],q[2])+.016
        q[1]+=Math.min(1,4*t)*(y-q[1])
        return q
      }
      for(let k=0;k<n;k++)for(const side of [-1,1]){
        const l=side<0?-d:0,r=side<0?0:d
        b.face('resin',0xffffff,through(k,l),through(k+1,l),through(k+1,r),through(k,r),
          [l,k*.408,l,(k+1)*.408,r,(k+1)*.408,r,k*.408].map(v=>v/2.33))
      }
    }
    const l=side*3.412,r=side*(west?3.63:3.593)
    if(west||side<0)face(0,gap,l-.055,l+.055,r-.055,r+.055,.009,sink+.009,'stripe',0xdadacf)
  }
  face(0,gap,-.051,.051,-.051,.051,.009,sink+.009,'stripe',0xdadacf)
}
