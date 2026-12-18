// Below Karangahape Road, three ramps run through the open bays of the
// northbound viaduct. The old Nelson St off-ramp (now Te Ara I Whiti)
// passes diagonally overhead on separate crossheads. Layout checked
// against public KartaView sequence 1316057, frames 3743 to 3749.
import {mix} from './world.js'
import {nearWest} from './streetscape-west.js'
import {retainingIndex} from './streetscape-retaining.js'
import {portalFrames} from './streetscape-portals.js'

const approach=119020523
const form=[
  [82,.82],[102,1.36],[117,2.13],[130,4.69],[135.5,4.71],[137.7,1.91],
  [147.4,1.91],[149.5,4.62],[155,4.76],[157.5,1.78],[179,1.56],
  [211,1.43],[228,1.61],[234,4.15],[241,4.17],[246,1.37],[271,.84]
]
const h=z=>{
  let i=1
  while(i<form.length-1&&form[i][0]<z)i++
  return mix(form[i-1][1],form[i][1],(z-form[i-1][0])/(form[i][0]-form[i-1][0]))
}
const side=(p,r,d)=>[p.x-p.nx*r,p.y+d,p.z-p.nz*r]
const bearing=(a,c)=>Math.atan2(a.z-c.z,c.x-a.x)
function position(a,c,t){
  return {x:mix(a.x,c.x,t),z:mix(a.z,c.z,t),y:mix(a.y,c.y,t),
    nx:mix(a.nx,c.nx,t),nz:mix(a.nz,c.nz,t)}
}
function median(b,p,q){
  const angle=bearing(p,q),span=Math.hypot(q.x-p.x,q.z-p.z)
  function face(r0,r1,a,c,u,v,col,shade=1){
    const uv=[0,a/2.85,span/2.85,c/2.85,span/2.85,v/2.85,0,u/2.85]
    b.face('pierFace',col,side(p,r0,a),side(q,r0,c),side(q,r1,v),side(p,r1,u),uv,[shade,shade,1,1])
  }
  const high=h(p.z),end=h(q.z)
  face(.083,.137,-.565,-.565,high,end,0xc6c3b7,.5)
  face(.556,.535,-.565,-.565,high,end,0xa6a391,.58)
  face(.137,.535,high,end,high+.008,end+.008,0xd1d0be)
  if(b.level>1)return
  b.line(...side(p,.127,high-.087),...side(q,.127,end-.087),.031,.038,0x7d796e)
  b.at(...side(p,.095,(high+.695)*.5),angle,()=>{
    b.box(0,0,0,.018,Math.max(high-.68,.08),.095,0x686765,'paint')
  })
  for(let y=1.145;y<Math.min(high,end)-.164;y+=1.041){
    b.line(...side(p,.088,y),...side(q,.088,y),.018,.097,0x898579)
  }
}

function frame(b,s,z){
  const row=s.junctionRows[z]
  if(!row||row.lanes.length<4)return
  const [inner,main,outer,east]=row.lanes
  const x0=inner.lo-1.73
  const x1=Math.min(outer.hi+2.61,east.lo-1.02)
  if(!b.covers((x0+x1)/2,z))return
  // Cross-head soffits retain 5.5 m over the highest lower lane.
  const clearance=Math.max(inner.y,main.y,outer.y)+5.93
  const top=Math.max(clearance+.738,main.y+6.85)
  const h=top-clearance
  b.at((x0+x1)/2,(top+clearance)*.5,z,0,()=>{
    b.box(.49,0,0,x1-x0+1.575,h,1.288,0x918e80,'pierFace',.656)
    b.box(.49,-h*.5,0,x1-x0+1.594,.112,1.163,0x716e63,'pierFace',.71)
  })
  const deck=[88760398,119020516]
  for(const s of b.region.motorways.near((x0+x1)/2,z)||[]){
    if(!deck.includes(s.route.id)||!(Math.min(s.a.z,s.b.z)<=z&&Math.max(s.a.z,s.b.z)>z))continue
    const p=position(s.a,s.b,(z-s.a.z)/(s.b.z-s.a.z))
    const y=p.y-1.19
    if(y>top+.12)for(const sign of [-1,1]){
      const x=Math.max(x0+.2,Math.min(x1,p.x+sign*1.77))
      b.box(x,(y+top)*.5,z,1.235,y-top+.17,1.091,0x858477,'pierFace')
    }
  }
  const pads=[x1]
  if(main.lo-inner.hi>2.8)pads.push(.5*(main.lo+inner.hi))
  for(const x of pads){
    const low=b.ground(x,z)-.47
    if(clearance<=low)continue
    b.pipe([x,low,z],[x,clearance+.2,z],.701,0x878578,'pierFace',.751,b.level?8:16)
    b.pipe([x,clearance-.69,z],[x,clearance+.02,z],.77,0x99978b,'pierFace',1.051,b.level?8:16)
    if(!b.level)for(let y=low+1.44;y<clearance-.86;y+=1.26)
      b.pipe([x,y,z],[x,y+.031,z],.759,0x626055,'pierFace',.76,14,false)
  }
}

function lightpath(b,s){
  const list=b.region.bridges.owners.get(Math.floor(b.cx/60)*32768+Math.floor(b.cz/60))
  if(!list)return
  for(const {a,b:c,route,d} of list){
    if(route.id!==341356646||a.z<68||a.z>297)continue
    // Deep fascia beams of the old viaduct remain below the pink deck.
    const soffit=(p,u,h)=>[p.x+u*p.nx,p.y-h,p.z+u*p.nz]
    for(const sign of [-1,1]){
      b.line(...soffit(a,sign*2.34,1.1),...soffit(c,sign*2.34,1.1),.68,.453,0x757366,'pierFace')
      if(b.level<2)b.line(...soffit(a,sign*2.34,1.425),...soffit(c,sign*2.34,1.425),.094,.59,0x6b6a60,'pierFace')
    }
    if(!b.level){
      for(let u=Math.ceil(a.len/9)*9;u<c.len;u+=9){
        const p=position(a,c,(u-a.len)/d)
        b.at(p.x,p.y,p.z,bearing(a,c),()=>{
          b.box(0,-1.394,0,.258,.076,.41,0x4a4845,'metal')
          b.box(0,-1.446,0,.202,.087,.354,0xe5994d,'fluoro')
          b.box(0,-1.196,0,.079,.473,.163,0x373738,'metal')
        })
      }
    }
    for(const z of [131,164,211,239,271]){
      if((a.z<=z)===(c.z<=z))continue
      const p=position(a,c,(z-a.z)/(c.z-a.z))
      const lower=s.junctionRows[z].lanes.at(-1)
      const cross=z===164||z===211
      const x=lower.lo-1.565
      const h=p.y-1.474
      const low=b.ground(x,z)-.38
      b.box(x,(low+h)*.5,z,1.4,h-low,1.276,0x918d7e,'pierFace',.536)
      b.box(x,h-.958,z,1.74,.271,1.544,0x656359,'pierFace')
      const left=Math.min(p.x-3.02,x-1.041)
      // The transfer beam spans all three southbound lanes. Stop
      // inside the wall, leaving no free-standing post on the road.
      let right=Math.max(p.x+2.955,x+1.2)
      if(cross)for(const e of s.retaining.edges){
        if(!e.west||(e.a.z<=z)===(e.b.z<=z))continue
        const t=(z-e.a.z)/e.dz
        right=e.a.x+t*e.dx+mix(e.a.overhang,e.b.overhang,t)+.215
        break
      }
      b.at((left+right)/2,h-.58,z,0,()=>{
        b.box(0,0,0,right-left,1.193,1.24,0xaca99f,'pierFace',.744)
        b.box(0,-.522,0,right-left,.148,1.263,0x767569,'pierFace')
      })
    }
  }
}

export function underpasses(b){
  portalFrames(b)
  if(!nearWest(b.cx,b.cz,98)||!b.region.motorways||!b.region.bridges)return
  const s=b.region.at(550,180)
  if(!s||!retainingIndex(b.region,s)||!s.junctionRows)return
  for(const z of [116,153,191,228,260])frame(b,s,z)
  lightpath(b,s)
  for(const {a,b:c,route} of b.region.motorways.owned(b.cx,b.cz)||[]){
    if(route.id!==approach||c.z<82||a.z>271)continue
    const outside=p=>({x:p.x-p.nx*p.right,z:p.z-p.nz*p.right,
      y:p.y-p.bank*p.right,nx:p.nx,nz:p.nz})
    const l=outside(a),r=outside(c)
    const section=z=>position(l,r,(z-l.z)/(r.z-l.z))
    let prev=l.z<82?section(82):l
    for(const [z] of form)if(z>l.z+.001&&z<r.z-.001){
      const p=section(z)
      if(p.z>prev.z+.001)median(b,prev,p)
      prev=p
    }
    if(prev.z<r.z-.001&&prev.z<270.999)median(b,prev,r)
  }
}
