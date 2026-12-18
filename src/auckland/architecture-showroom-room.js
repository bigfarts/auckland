// The back, lid, sides and slab close the larger building shell even
// while the smaller street tile with its glass and furnishings is absent.
import {shade} from '../mesh.js'
import {field} from './architecture-shop-parts.js'
import {plateUV} from './architecture-plate.js'

const fitting='archAisle'
const floorTone=new WeakMap()
export const enamel=0xeae9e3,silver=0xb7b7b2,ink=0x2a2e31,wood=0xb28761
export function displayGlass(b,l,r,y,h,z){
  b.face('balustrade',0x263133,[l,y,z],[r,y,z],[r,h,z],[l,h,z],plateUV)
}

export function roomSeal(b,u,lo,head,q,zinc){
  if(!q){field(b,u.l,u.r,lo,head,-.007,zinc,'plaster');return}
  const {left:l,right:r,base:a,top:h,depth:d}=q
  field(b,u.l,l,lo,head,-.007,zinc,'plaster')
  field(b,r,u.r,lo,head,-.007,zinc,'plaster')
  field(b,l,r,lo,a,-.007,zinc,'plaster')
  field(b,l,r,h,head,-.007,zinc,'plaster')
  field(b,l,r,a,h,-d,0x555354)
  b.face('paint',ink,[l,a,-.005],[r,a,-.005],[r,a,-d],[l,a,-d])
  b.face('paint',ink,[l,h,-d],[r,h,-d],[r,h,-.005],[l,h,-.005])
  for(const x of [l,r]){
    const p=x===l?-.005:-d,k=x===l?-d:-.005
    b.face('paint',ink,[x,a,p],[x,a,k],[x,h,k],[x,h,p])
  }
}

export function finishUV(mode,w,d){
  const u=-128*mode
  return [u,0,u-w,0,u-w,d,u,d]
}

// Artwork in the shop atlas uses a 512 x 256 drawing frame. Map just
// the indicated fixture, so a bank of shelving has one solid carcass.
export function sample(b,l,r,y,h,z,tile,x1,y1,x2,y2,colour=enamel){
  const origin=-128*(tile+(tile>=32?64:8)),u=origin-x1/512,v=origin-x2/512
  const a=1-y2/256,c=1-y1/256
  b.face(fitting,colour,[l,y,z],[r,y,z],[r,h,z],[l,h,z],[u,a,v,a,v,c,u,c],[.823,.823,1,1])
}

export function counter(b,x,y,z,w,h,d,c,ao=.714){
  const uv=b.batch(fitting).u,start=uv.length
  b.box(x,y,z,w,h,d,c,fitting,ao)
  for(let i=start;i<uv.length;i+=2)uv[i]=-40*128-uv[i]
}
export function panel(b,x,y,z,w,h,c){
  const l=x-w*.5,r=x+w*.5,a=y-h*.5,t=y+h*.5
  b.face(fitting,c,[l,a,z],[r,a,z],[r,t,z],[l,t,z],finishUV(40,w,h),[.775,.775,1,1])
}

export function illuminated(b,x,y,z,w,h,c){
  const l=x-w*.5,r=x+w*.5,a=y-h*.5,t=y+h*.5
  b.face(fitting,c,[l,a,z],[r,a,z],[r,t,z],[l,t,z],finishUV(6,w,h))
}

// Soft contact under a freestanding object. Keep the skirt on the
// horizontal part of the display floor rather than across the ramp.
export function contact(b,x,z,w,d,tone=0x514b45){
  const l=x-w*.5-.129,r=x+w*.5+.129,t=z-d*.5-.107,f=z+d*.5+.107
  b.face(fitting,floorTone.get(b)??tone,[l,.004,f],[r,.004,f],[r,.004,t],[l,.004,t],finishUV(4,1,1),[.776,.776,.653,.653])
}

function practicals(b,l,r,depth,h,q){
  const {kind,seed}=q
  const end=depth-.078
  const count=Math.max(1,Math.round((r-l)/2.44))
  const step=(r-l)/count
  const strips=/hardware|market|grocery|pharmacy|general/.test(kind)
  const hot=kind==='living'||kind==='beds'||kind==='lighting'||kind==='apparel'
  const bare=kind==='apparel'||kind==='shoes'||kind==='lighting'
  const colour=hot?0xf7e2c1:(seed&8)?0xebece6:0xe0e5ee
  const drop=bare?.172:.034
  const ceiling=bare?0x464442:0xa8a8a5
  b.face(fitting,ceiling,[l,h,-end],[r,h,-end],[r,h,.074],[l,h,.074],finishUV(3,r-l,depth))
  for(let i=0;i<count;i++){
    const x=l+(i+.5)*step
    const y=h-drop
    if(strips||bare){
      b.box(x,y+.026,-end*.5,.073,.056,end-.041,ink)
      if(bare&&!b.level){
        for(const f of [.122,.794])b.box(x,(y+h)*.5,-end*f,.016,h-y,.016,silver)
      }
    }
    const n=Math.max(2,Math.round(end/(strips?1.799:2.257)))
    for(let j=0;j<n;j++){
      const z=-(j+.5)*end/n
      const w=strips?.093:bare?.123:hot?.572:.427,d=strips?1.47:bare?.122:hot?.164:.407
      if(!b.level&&!strips)b.box(x,y+.017,z,w+.043,bare?.127:.053,d+.043,bare?ink:silver)
      const a=y-(bare?.046:.018)
      b.face(fitting,colour,[x-w*.5,a,z-d*.5],[x+w*.5,a,z-d*.5],
        [x+w*.5,a,z+d*.5],[x-w*.5,a,z+d*.5],finishUV(5,w,d))
    }
  }
}

export function roomFinish(b,q,inside){
  const {left,right,top,base,y,depth,door,span,kind,seed}=q
  const a=base-y+.011,d=depth-.044
  const h=top-y-.017,l=left+.023,r=right-.023
  const carpet=kind==='beds'||kind==='living'||kind==='fabric'||kind==='electrical'
  const floor=carpet?(seed&1)?0x858386:0x807975:kind==='market'?0xad8964:(seed&4)?0xaba9a3:0x97958e
  const back=carpet?0xe7e2d7:(seed&2)?0xc8c6bf:0xb9b9b0
  const c=carpet?2:1,ramp=.743
  b.at(0,y,0,0,()=>{
    for(const x of [l,r]){
      const p=x===l?.061:-d,k=x===l?-d:.061
      b.face(fitting,shade(back,.783),[x,a,p],[x,a,k],[x,h,k],[x,h,p],null,[.437,.437,.771,.899])
    }
    b.face(fitting,back,[l,0,-d],[r,0,-d],[r,h,-d],[l,h,-d],null,[.437,.437,.782,.782])
    b.face(fitting,floor,[l,a,.071],[r,a,.071],[r,0,-ramp],[l,0,-ramp],finishUV(c,r-l,ramp),[.792,.792,.807,.807])
    b.face(fitting,floor,[l,0,-ramp],[r,0,-ramp],[r,0,-d],[l,0,-d],finishUV(c,r-l,d-ramp),[.819,.819,.528,.528])
    const w=span*.562
    b.face(fitting,0x343333,[door-w,a+.008,.036],[door+w,a+.008,.036],
      [door+w,.009,-ramp-.019],[door-w,.009,-ramp-.019],finishUV(2,w*2,ramp))
    practicals(b,l,r,depth,h,q)
    const s={l,r,d,h,seed,kind}
    const gap=Math.max(.961,span*.683)
    floorTone.set(b,floor)
    inside(s,[[l+.139,door-gap],[door+gap,r-.139]])
    floorTone.delete(b)
  })
}
