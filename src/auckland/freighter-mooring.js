// Mooring points in the same section plane as the hull. Snap each
// receiving bollard to the surveyed wall, including the short curved
// return under the bow at the western berth.
import {channel,profile} from './quay-profile.js'
import {shipPoint,shipSection,ties} from './freighter-plan.js'

const rubber=0x202526,steel=0x495251,rust=0x735443,rim=0x929991
const ochre=0xce9c2e,bright=0xe2d3a9,pair=[-1,1]
const fenders=[
  [-86.441,-67.047,-47.663,-28.269,-8.875,10.52,29.914,49.308,68.702,88.096],
  [-72.069,-52.053,-32.037,-12.021,7.995,28.011,48.027,68.043],
  [-63.182,-43.936,-24.69,-5.444,13.802,33.048,52.294,71.54]
]
const shore=({hold})=>hold===2?-1:1
function wall(m,u){
  const side=shore(m)
  let l=m.w*.46,r=l+.28
  const wet=d=>channel(...shipPoint(m,u,side*d))
  while(r<m.w&&wet(r)){l=r;r+=.28}
  if(r>=m.w)return null
  for(let k=0;k<11;k++){
    const v=(r+l)*.5
    if(wet(v))l=v;else r=v
  }
  const h=profile(...shipPoint(m,u,r*side))?.h
  if(h==null)return null
  return {u,v:side*r,h}
}
export function bollards(m){
  const side=shore(m)
  const result=[]
  for(const [u,x] of ties(m.hold)){
    const dock=wall(m,u)
    if(!dock)continue
    const eye=shipSection(m,x)
    const y=eye.deck-1.247
    const z=side*(eye.width-(eye.width-eye.base)*.564/(eye.deck-1.891))
    result.push({u,v:dock.v+side*.644,h:dock.h,x,y,z})
  }
  return result
}
function mooring(b,side,{u,v,h,x,y,z}){
  const metal=side>0?ochre:steel
  const post=[u,h+.049,v]
  const ring=[u-.078,h+.614,v]
  if(b.level){
    b.box(u,h+.021,v,1.144,.184,.921,steel,'paint',.584)
    b.pipe(post,ring,.284,metal,'paint',.226,9,false)
    b.pipe(ring,[u-.121,h+.729,v],.394,steel,'paint',.376,9)
    b.box(u-.107,h+.572,v,.884,.173,.304,metal)
    b.box(x,y,z,.967,.483,.194,rubber)
  }else{
    // Bitts, cleat bolts and the two turns where the lines cross the
    // post. Leave a clear running edge for the terminal service lane.
    b.pipe([u,h+.182,v],[u,h+.284,v],.307,bright,'paint',.313,9,false)
    b.pipe([u,h+.286,v],[u,h+.419,v],.317,0x9f947c,'paint',.3,9,false)
    for(const d of pair){
      b.box(x+.513*d,y,z,.111,.631,.228,steel)
      b.box(x,y+.265*d,z,1.071,.072,.238,rim)
      for(const t of pair){
        const a=u+.44*d,c=v+.356*t
        b.pipe([a,h+.114,c],[a,h+.169,c],.054,rust,'paint',.055,6,false)
      }
    }
  }
  for(const d of pair){
    const a=x+.194*d,c=u+.184*d
    const start=y+.038*d,end=h+.359+.068*d
    const length=Math.hypot(x-u,z-v)
    const sag=Math.min(.943,length*.026)
    // Shallow parabolic approximation to a taut hawser. The steep
    // final lead keeps it clear of the concrete coping.
    const at=t=>[a+(c-a)*t,start+(end-start)*t-4*sag*t*(1-t),
      z+side*.108+(v-z-side*.108)*t]
    const col=d<0?0x857f71:0xb7ac91
    if(b.level){
      for(let j=0;j<9;j++)b.pipe(at(j/9),at((j+1)/9),.061,col,'paint',.061,5,false)
    }else{
      for(let i=0;i<2;i++){
        const t=.69+.052*i
        b.pipe(at(t),at(t+.011),.073,d>0?ochre:steel,'paint',.073,7,false)
      }
    }
  }
}
function fender(b,m,u){
  const dock=wall(m,u)
  if(!dock)return
  const side=shore(m)
  const {h,v}=dock,edge=shipSection(m,u)
  const contact=edge.base+(edge.width-edge.base)*.137
  const reach=Math.abs(v)-contact
  const centre=side*(contact+.116)
  const high=h-.111,low=.181
  if(b.level){
    b.box(u,(high+low)*.5,centre,2.846,high-low,.248,rubber,'paint',.49)
    for(const s of pair){
      const t=high*(.49+.196*s)
      b.pipe([u,t,v],[u,t,centre+side*.121],.553,rubber,'paint',.33,8,false)
    }
    b.box(u,high-.199,centre+side*.111,2.893,.334,.286,steel)
    return
  }
  // Rubbing strips on the front plate and chain restraints to the wall.
  for(let j=-2;j<=2;j++)b.box(u+j*.542,(high+low)*.5,centre-side*.117,
    .491,high-low-.088,.073,0x303633)
  for(const a of pair){
    const x=u+a*1.368
    b.box(x,high*.5,centre+side*.168,.084,high-.117,.143,rust)
    b.box(x,high-.031,centre,.087,.099,.472,ochre)
    b.pipe([x,high*.413,centre+side*.11],[x+.447*a,high-.284,v],
      .046,ironChain,'paint',.046,5,false)
    b.box(x+a*.427,high-.247,v,.232,.221,.286,steel)
    b.box(x,high-.119,v-side*reach*.461,.092,.101,reach*.861,steel)
  }
}
const ironChain=0x4e463d
export function berthFittings(b,m){
  const side=shore(m)
  for(const lead of bollards(m))mooring(b,side,lead)
  for(const u of fenders[m.hold])fender(b,m,u)
}
