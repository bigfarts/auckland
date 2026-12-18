// The planted median below the Hamilton ramp. KartaView photographs
// 335873147–157 and 381084022 show a continuous bed of harakeke with
// tall dark flower stems. Its extent follows the 2024 LINZ overviews
// BA32_1000_3801 and 3802. Preserve the taller measured returns.
import {clamp,hash,jitterSeed,mix} from './world.js'

const beds=new WeakMap()

export function onFlaxBank(id,s,gap){
  return gap<6.71&&(id===4282870&&s<169||id===154101735&&s>71)
}

// Lay out the three rows by distance along the shoulder. Rendering a
// neighbouring block first cannot change their spacing or maturity.
function median(freeways){
  const plants=[]
  for(const [id,start,end] of [[154101735,71,94],[4282870,0,178]]){
    const r=freeways.routes.get(id)
    if(!r||r.count<2)continue
    const path=Array.from({length:r.count},(_,i)=>freeways.station(r.first+i))
    for(let row=0;row<3;row++){
      const rnd=jitterSeed(hash(id,row,631))
      const step=[1.067,1.298,1.507][row]
      let i=0
      for(let s=start+rnd(.06,.88);s<end;s+=step*rnd(.811,1.16)){
        while(i+2<path.length&&s>path[i+1].len)i++
        const a=path[i],b=path[i+1]
        const t=clamp((s-a.len)/Math.max(.01,b.len-a.len),0,1)
        const nx=mix(a.nx,b.nx,t),nz=mix(a.nz,b.nz,t)
        const gap=[1.678,3.262,4.886][row]+rnd(-.148,.219)
        const offset=mix(a.left,b.left,t)+gap
        const x=mix(a.x,b.x,t)+offset*nx,z=mix(a.z,b.z,t)+offset*nz
        const vigour=.833+.074*Math.cos(x*.471)+rnd(.073,.213)
        const flower=rnd()<(row===0?.292:row===1?.504:.361)
        const size=[2.391,2.527,1.966][row]*vigour
        const h=flower?size/.649:size
        const radius=Math.min(gap-.423,size*rnd(.559,.673))
        const light=rnd(5.66,8.947)
        if(id===4282870&&s>159&&rnd()<(s-159)/19)continue
        plants.push({x,z,h,radius,light,flower,row})
      }
    }
  }
  return plants
}

export function flaxBank(site,place){
  const {world,block:b}=site
  if(b.ox>543||b.oz>596||b.ox+b.size<351||b.oz+b.size<399)return
  const fw=world.motorways
  if(!fw?.routes)return
  if(!beds.has(fw))beds.set(fw,median(fw))
  for(const {x,z,h,radius,light,flower,row} of beds.get(fw)){
    if(!b.covers(x,z)||row===2&&!b.quality||!site.vacant(x,z,.173))continue
    const r=site.bedRadius(x,z,radius,1.2)
    if(r<.571)continue
    const hue=row===2?[.789,.797,1.114]:[.797,.843,1.126]
    place(site,flower?'korari':'flax',x,z,h,r,{light,hue,grove:true,margin:.85*r,bank:true})
  }
}
