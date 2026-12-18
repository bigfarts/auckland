import {shade} from '../mesh.js'
import {hash,jitterSeed} from './world-math.js'
import {stamp} from './freight-stamps.js'
import {portal} from './gantry.js'

const palette=[0x923832,0xa04534,0x1b4057,0x26587b,0x9b3430,0x3d695f,0xc4c3ac,
  0x90312c,0x526e81,0xc2bfb3,0xac622e,0x334259,0x716158,0xa08548,0x7b3631,0x427ba5]
export const yardHeading=-.187
export function dimensions([u,v,h,b,n,col,theta]){
  const angle=theta==null?yardHeading+(b&1)*Math.PI*.5:theta*.0001
  return {x:u*.1,z:v*.1,y:h*.01,angle,full:!!(b&2),cold:!!(b&4),high:!!(b&8),n,col}
}
// UV coordinates are metric about a panel centre. The integer part of
// the row also identifies the door, cooling plant, roof, side panels,
// shell height and stencil. Derivatives filter the fine work at distance.
export function freightFinish(mat,lettering=null){
  mat.customProgramCacheKey=()=>lettering?'ISO freight with stencils':'ISO freight'
  mat.onBeforeCompile=s=>{
    if(lettering)s.uniforms.freightCodes={value:lettering}
  }
  return mat
}
export function container(b,x,y,z,full,col,tint=1,base=0,kind=0,salt=0){
  const cold=!!(kind&4),high=!!(kind&8)
  const a=full?6.096:3.029,d=1.219
  const height=high?2.896:2.59,h=y+height
  const colour=typeof col==='number'?col:col.getHex()
  const key=hash(Math.round(x*53)+salt,Math.round((y+z)*79),colour)
  const code=stamp(colour,key,cold)+16*((key>>7)&3)
  const uv=(face,w,r,depth=0)=>{
    const band=10*(face+(high?8:0)+16*code)
    return [-w,band-r-depth,w,band-r-depth,w,band+r,-w,band+r]
  }
  const side=uv((cold?3:1)+Number(full),a,height*.5,base)
  const door=uv(0,d,height*.5,base)
  const low=tint*(base?.39:.641),ao=[low,low,tint,tint]
  const roof=shade(col,1.072)
  for(const s of [-1,1]){
    const left=x-s*a,right=x+s*a,near=z+s*d,far=z-s*d
    const end=cold&&s>0?uv(5,d,height*.5,base):door
    b.face('freight',col,[left,y-base,near],[right,y-base,near],[right,h,near],[left,h,near],side,ao)
    b.face('freight',col,[right,y-base,near],[right,y-base,far],[right,h,far],[right,h,near],end,ao)
  }
  b.face('freight',roof,[x-a,h,z+d],[x+a,h,z+d],[x+a,h,z-d],[x-a,h,z-d],uv(full?7:6,a,d))
}

function coolingUnit(b,x,y,high,lead){
  const top=high?2.896:2.59
  const centre=y+top*.5
  for(const s of [-1,1]){
    b.box(x+.048,centre,s*1.029,.123,top-.242,.106,0xb7b8b4)
    b.box(x+.047,centre+.338*s+.747,0,.107,.066,1.983,0x979997)
  }
  b.box(x+.073,centre-.313,-.617,.149,.771,.434,0x565b59)
  b.box(x+.15,centre-.416,-.617,.022,.481,.354,0x383f42)
  b.box(x+.157,centre-.304,-.617,.022,.076,.277,0x689783)
  b.box(x+.087,centre-.835,.307,.146,.091,1.214,0x818989)
  if(!lead)return
  // Plug lead hangs between the panel and the power rack. Leave loose
  // non-racked boxes disconnected, with the cable in its stowage tray.
  const q=[x+lead,y+.398,-.69]
  const a=[x+.125,centre-.69,-.681],d=[x+.146,y+.196,-.665]
  b.pipe(a,d,.023,0x252f31,'paint',.023,5,false)
  b.pipe(d,q,.023,0x252f31,'paint',.023,5,false)
  b.box(q[0],q[1],q[2],.124,.187,.154,0x8f642e)
}
export function stack(b,item){
  const {x,z,y,full,n,col,angle,cold,high}=dimensions(item)
  const salt=hash(x,z,415),rng=jitterSeed(salt)
  if(!b.level&&!cold)return
  b.at(x,y+.11,z,-angle,()=>{
    for(let i=0;i<n;i++){
      const h=(high?2.91:2.604)*i
      if(!b.level){
        coolingUnit(b,full?6.096:3.029,h,high,item[7]*.01||0)
        continue
      }
      const shadeBelow=cold?shade(col,.894+.143*rng()):palette[Math.floor(rng()*palette.length)]
      const colour=i===n-1?col:shadeBelow
      container(b,0,h,0,full,colour,.589+.409*(i+1)/n,i===0?.444:0,item[3],salt)
    }
  })
}
// Walking collision stays independent of geometry streaming. A visitor
// starting inside a mapped stack can leave in any direction.
export function cargoIndex(data){
  const cells=new Map()
  const key=(x,z)=>Math.floor(x/16)*128+Math.floor(z/16)
  function solid(x,z,a,w,d){
    const k=key(x,z)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push({x,z,s:Math.sin(a),c:Math.cos(a),w,d})
  }
  for(const item of data.cargo??[]){
    const {x,z,angle,full}=dimensions(item)
    solid(x,z,angle,full?6.096:3.029,1.22)
  }
  for(const item of data.cranes){
    const {x,z,angle,gauge,track,north}=portal(item)
    const c=Math.cos(angle),s=Math.sin(angle)
    for(const k of [-1,1])for(const t of [-1,1]){
      solid(x+k*gauge*c-t*track*s,z+k*gauge*s+t*track*c,angle,1.369,north?4.686:3.88)
    }
  }
  for(const [x,z] of data.lights??[])solid(x,z,0,.59,.59)
  return (x,z)=>{
    if(x<2570||x>3500||z< -1860||z> -852)return false
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const near=cells.get(key(x+i*16,z+j*16))
      if(!near)continue
      for(const r of near){
        const a=x-r.x,b=z-r.z
        if(Math.abs(a*r.c+b*r.s)<r.w+.19&&Math.abs(b*r.c-a*r.s)<r.d+.19)return true
      }
    }
    return false
  }
}
export function randomBox(rng){
  return shade(palette[Math.floor(rng()*palette.length)],rng(.784,1.136))
}
