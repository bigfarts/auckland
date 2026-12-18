import {hash,jitterSeed} from './world.js'

const curb=0xb1ada4,soil=0x453a31
// Station boxes sit at deck height, independent of the terrain below.
// Foliage uses the same local packet and seed in either visit order.
export function plantedBed(b,x,y,z,w,d,h=.438,scale=1){
  b.box(x,y+h*.5-.079,z,w,h+.159,d,curb,'pierFace',.601)
  b.box(x,y+h+.016,z,w-.207,.049,d-.206,soil,'paint')
  if(b.level>1||!b.crowns)return
  const p=b.local(x,y+h,z)
  const key=hash(p.x+b.ox,p.z+b.oz,49417),rand=jitterSeed(key)
  const long=w>d,span=(long?w:d)-.369
  const n=Math.max(1,Math.round(span/(.481*scale)))
  const count=Math.min(3,Math.max(1,Math.floor((long?d:w)/(.463*scale))))
  const forms=['flax','sedge','karamu','sedge','flax','hebe','fescue']
  for(let i=0;i<n;i++)for(let j=0;j<count;j++){
    const along=span*((i+rand(.28,.72))/n-.5)
    const across=((long?d:w)-.277)*((j+rand(.36,.64))/count-.5)
    const pt=b.local(x+(long?along:across),y+h,z+(long?across:along))
    const k=hash(key,i,j),form=forms[k%forms.length]
    const height=scale*rand(.391,.759)*(form==='flax'?1.113:form==='sedge'?.754:.888)
    const r=Math.min(.441*scale,height*rand(.489,.801))
    b.crowns.push({x:pt.x,z:pt.z,y:pt.y-.071,h:height,rx:r,rz:r*.906,
      dx:0,dz:0,key:k,light:rand(7.376,9.817),form,deck:true})
  }
}
