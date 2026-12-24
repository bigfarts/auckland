// A 4 m return says that a cell is under leaves, even where the crown
// extractor cannot separate overlapping peaks. Treat a lone park tree
// very differently from a closed stand of the same height.
import {hash,jitterSeed,clamp} from './world.js'
import {canopyMask,wetlandMask} from './vegetation-wetlands.js'

const masks=new WeakMap()

// At the foot of a wooded bank, blue skylight in deep shadow can
// overwhelm the green signal. Accept those park cells only when a
// steep 4 m DEM face and a continuous high crown agree. Fourteen
// samples reaching 8.8 m within 20 × 20 m exclude most isolated crowns.
function shadedBank(tile,u,v){
  const k=u+v*300,index=k+v
  if(tile.cover[k]<20)return false
  const h=tile.heights
  const a=h[index],b=h[index+1],c=h[index+301],d=h[index+302]
  // Elevations are in 1/32 m. Average the two 4 m edge gradients.
  const x=b+d-a-c,z=c+d-a-b
  if(x*x+z*z<(.72*256)**2)return false
  let tall=0
  for(let j=Math.max(0,v-2);j<=Math.min(v+2,299);j++)
    for(let i=Math.max(0,u-2);i<=Math.min(u+2,299);i++)
      if(tile.cover[j*300+i]>=22&&++tall>=14)return true
  return false
}

export function woodlandCover(tile){
  if(masks.has(tile))return masks.get(tile)
  const {cover,zone,colour}=tile
  const mask=new Uint8Array(90000)
  const sum=new Uint32Array(301*301)
  for(let v=0;v<300;v++){
    let n=0
    for(let u=0;u<300;u++){
      const k=v*300+u
      if(cover[k]>=4)n++
      sum[(v+1)*301+u+1]=n+sum[v*301+u+1]
    }
  }
  const fraction=(u,v,r)=>{
    const a=Math.max(0,u-r),b=Math.max(0,v-r)
    const c=Math.min(300,u+r+1),d=Math.min(300,v+r+1)
    return (sum[d*301+c]-sum[d*301+a]-sum[b*301+c]+sum[b*301+a])/((c-a)*(d-b))
  }
  const wet=wetlandMask(tile)
  for(let v=0;v<300;v++)for(let u=0;u<300;u++){
    const k=v*300+u,t=zone[k]
    if(t!==0&&t!==3&&t!==5&&t!==16||wet?.[k])continue
    const density=fraction(u,v,2)*.564+fraction(u,v,4)*.436
    if(density<.32)continue
    const rgb=colour[(u>>1)+150*(v>>1)]
    const r=(rgb>>11)*8+4,g=(rgb>>5&63)*4+2,b=(rgb&31)*8+4
    const green=g>r+2&&g>b*.888
    if(t!==5&&!green){
      const shadow=t===3&&g>r+2&&g<=78&&g>=b*.711
      if(!shadow||!shadedBank(tile,u,v))continue
    }
    const min=t===5?.289:t===16?.691:.477
    const amount=clamp((density-min)/(.899-min),0,1)
    mask[k]=Math.round(255*amount*(cover[k]||t===5?1:.817))
  }
  masks.set(tile,mask)
  return mask
}

export function woodlandAt(world,x,z){
  const t=world.at(x,z)
  return t?woodlandCover(t)[Math.floor((x-t.x)*.25)+300*Math.floor((z-t.z)*.25)]/255:0
}

// Distinct stands around the volcanic summit grow among dark lava.
// Use this only inside the cone and adjacent forest, leaving Motutapu
// Island, boats, foreshore and unwooded areas to their measured layers.
export const volcanic=(x,z)=>((x-9794)/2424)**2+((z+7555)/2297)**2<1

function nativeForm(x,z,h,rx,rz,key){
  if(h<4.29)return 'scrub'
  if(volcanic(x,z))return key%3?'rock':'coast'
  if(h<8.07){
    if(key%9<2)return 'fern'
    if(key%11===0)return 'nikau'
    return 'thicket'
  }
  if(h>13.4){
    const ranges=x<-11524&&z>1158&&z<19812||z<-10952&&x<4216
    if(h>18.34&&ranges&&key%5===1)return 'kauri'
    if(key%3===1||h>3.693*Math.sqrt(rx*rz))return 'podocarp'
  }
  return key%5<2?'bush':key%5===3?'broad':'thicket'
}

export function woodlandTree(t,amount){
  // Trunks and height remain surveyed. The overlapping outer shoots
  // extend just past the split between two neighbouring crown peaks.
  const scale=1+amount*(.084+.037*(t.key%3))
  const {x,z,h,key}=t,rx=t.rx*scale,rz=t.rz*scale
  const native=x<-11351&&z>583&&z<20451||x<2904&&x>-5221&&z<-3251&&z>-9873||
    x>13910&&x<34005&&z>14091&&z<39000||volcanic(x,z)
  if(t.kind&&(t.kind!==3||!native))return {...t,grove:true}
  const form=nativeForm(x,z,h,rx,rz,key)
  return {...t,grove:true,rx,rz,form}
}

// Choose at most one supporting crown per 8 m square. Its location and
// height come from the best uncovered one of the four measured samples.
// Reject gaps over roads, walls, water and driveways later in PlantingSite.
export function woodlandCell(tile,u,v){
  const {cover}=tile,wood=woodlandCover(tile)
  let best=0,index=-1
  for(const off of [0,1,300,301]){
    const k=u+300*v+off
    if(wood[k]<91||cover[k]<5||canopyMask(tile)[k])continue
    const quality=cover[k]*(.761+wood[k]*.001+((k*1373)%91)*.002)
    if(quality>best){best=quality;index=k}
  }
  if(index===-1)return
  const x=tile.x+4*(index%300)+2,z=tile.z+4*Math.floor(index/300)+2
  const key=hash(x,z,2431),rnd=jitterSeed(key)
  const density=wood[index]/255
  if(rnd()>.626+.394*density)return
  const h=clamp(cover[index]*rnd(.346,.412),2.209,41.13)
  const r=Math.min(h*.498+.729,2.94+.158*h,6.28)*rnd(.889,1.219)
  const aspect=rnd(.811,1.218)
  let rx=r*aspect,rz=r/aspect
  const form=nativeForm(x,z,h,rx,rz,key)
  if(form==='nikau'){rx=Math.min(rx,h*.26);rz=Math.min(rz,h*.26)}
  const tone=tile.colour[(u>>1)+(v>>1)*150]
  const red=(tone>>11)*8+4,green=(tone>>5&63)*4+2,blue=(tone&31)*8+4
  return {x:x+rnd(-1.147,1.147),z:z+rnd(-1.147,1.147),h,rx,rz,key,kind:0,
    dx:rnd(-.172,.172)*rx,dz:rnd(-.174,.174)*rz,
    form,light:clamp((.24*red+.67*green+.09*blue-33)*.17,2,13),
    grove:true,inferred:true,infill:true}
}

export function* woodlandInfills(b,pad=0){
  const r=b.size*.5+pad
  for(const t of b.region.near(b.cx,b.cz,r)){
    const u0=Math.max(0,Math.floor((b.cx-r-t.x)/8)*2)
    const v0=Math.max(0,Math.floor((b.cz-r-t.z)/8)*2)
    const u1=Math.min(300,Math.ceil((b.cx+r-t.x)/8)*2)
    const v1=Math.min(300,Math.ceil((b.cz+r-t.z)/8)*2)
    for(let v=v0;v<v1;v+=2)for(let u=u0;u<u1;u+=2){
      const tree=woodlandCell(t,u,v)
      if(!tree||tree.x<b.cx-r||tree.x>=b.cx+r||tree.z<b.cz-r||tree.z>=b.cz+r)continue
      yield tree
    }
  }
}
