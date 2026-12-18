// Small pots share one rim and soil profile. Upper storeys use the same
// assembly in a local balcony frame, without ground obstacles.
import {hash} from './world.js'
import {turn} from './vegetation-turned.js'
import {V,rgb} from '../mesh.js'

const clay=[0xa2583a,0xb97156,0xb96a48,0x9b472f,0x7d4330]
const glazed=[0x36433f,0x3e4548,0xc7c0af,0x696861,0x565457]
function vessel(b,x,y,z,r,h,seed,modern,ground){
  const palette=modern?glazed:clay
  const colour=palette[seed%palette.length]
  const foot=r*(modern?.824:.628)
  const sides=b.quality===2?19:14
  const steps=Math.max(6,Math.round(sides*(b.level?.581:1)))
  b.at(x,y,z,0,()=>{
    turn(b,'plaster',colour,[
      [ground?-.088:-.004,foot,.426],[.012,foot,.546],[.046,foot*1.028,.821],
      [h-.069,r*.926,.932],[h-.064,r,.879],[h-.014,r,1.056],
      [h,r*.978,1.167],[h,r*.877],[h-.066,r*.843,.446]
    ],sides)
    // The potting mix sits just below the lip. Use a triangle fan to
    // retain a clean centre at both levels of detail.
    const soil=b.batch('plantBed'),c=rgb(0xd2b897)
    const stem=soil.p.length/3,n=V(0,1,0)
    b.vert(soil,V(0,h-.039,0),n,c,0,0,.827)
    for(let i=0;i<steps;i++){
      const t=i*Math.PI*2/steps,a=Math.cos(t),d=Math.sin(t)
      b.vert(soil,V(a*r*.871,h-.051,d*r*.871),n,c,.317*a,.317*d,.428)
      soil.i.push(stem,stem+1+(i+1)%steps,stem+1+i)
    }
    if(ground)b.hit(0,0,1.74*r,1.74*r)
  })
}

export function groundPot(b,plant,x,z,r,seed,modern){
  const h=r*(modern?1.71:1.351)
  vessel(b,x,plant.y+.132,z,r,h,seed,modern,true)
  plant.vessel={floor:plant.y,r}
  plant.y+=h-.051
  plant.deck=true
}

// Use a clear corner of the bungalow landing. This runs inside the
// builder’s local doorway frame after any deck and gallery decisions.
export function bungalowPot(b,s){
  const {x,y,depth,l,r,base}=s
  if(b.level>1||s.gallery||s.turn||depth<1.304||r-l<2.794)return
  const key=hash(s.e.cx,s.e.cz,7457)
  if(key%10>=6)return
  const u=x-l>r-x?l+.465:r-.465,v=depth-.603
  if(Math.abs(x-u)<1.143)return
  const p=b.worldPoint(u,y,v)
  if(b.ground(p.x,p.z)+.109>base+y||b.region.blocked(p.x,p.z,.261))return
  const radius=.152+(key%7)*.004
  terracePot(b,u,y-.004,v,radius,key)
  b.hit(u,v,radius*1.72,radius*1.72)
}

// Accept the builder's local position, including the current storey and
// wall rotations. The vegetation packet itself uses tile-local coordinates.
export function terracePot(b,x,y,z,r=.187,seed=0){
  if(b.level>1)return
  const p=b.local(x,y,z)
  const key=hash(p.x+b.ox,p.z+b.oz,seed)
  const choice=key%10,modern=key%7!==0
  const height=r*(modern?1.851:1.327)
  vessel(b,x,y,z,r,height,key,modern,false)
  const form=choice<3?'hebe':choice<5?'salvia':choice<8?'dragon':'lobelia'
  const h=r*(form==='dragon'?4.16:form==='hebe'?2.74:form==='lobelia'?1.641:2.237)
  const d=r*(form==='dragon'?1.244:form==='hebe'?1.084:.927)
  b.crowns.push({x:p.x,z:p.z,y:p.y+height-.183,form,h,rx:d,rz:d,
    dx:0,dz:0,key,light:8+key%4,deck:true,balcony:true})
}
