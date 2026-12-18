// The ground atlas uses R >= 50 for roads. The remaining values hold
// pour tone and imprinted joints on concrete. Applying those details to
// the surveyed surface keeps even steep slabs exactly on the ground.
import {noise} from './world.js'

export function concreteRun(b,mask,size,wide=false){
  const ppm=size/(b.size+4),pixel=1/ppm
  const ox=b.ox-2+.5*pixel,oz=b.oz-2+.5*pixel
  const apron=.51*pixel
  return (ax,az,bx,bz,station,pitch,width,way,green=255)=>{
    const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz)
    const extension=green===255?1.187:.107
    const field=width*.5+extension
    const berm=wide&&green===255&&width===1.69
    const radius=berm?5.14:field
    if(length<.005||Math.max(ax,bx)<ox-radius||Math.min(ax,bx)>ox+b.size+4+radius)return
    const lo=Math.max(0,Math.ceil((Math.min(az,bz)-radius-oz-.381)*ppm))
    const hi=Math.min(size-1,Math.floor((Math.max(az,bz)+radius-oz+.381)*ppm))
    if(lo>hi)return
    const tx=dx/length,tz=dz/length
    // Vary entire pours slowly and individual replacement slabs less
    // frequently. Index from the way start so the rolling mask stays put.
    const base=3.8+6.23*noise(way,356)
    const first=Math.floor((station-.5)/pitch)
    const shades=new Uint8Array(Math.ceil((length+1)/pitch)+2)
    for(let i=0;i<shades.length;i++){
      const n=first+i
      const mark=noise(way,n,948)
      shades[i]=Math.round(mark<.084?2.5+mark*23:base+
        2.88*noise(way,Math.floor(n/5),126)+2.3*mark)
    }
    const ix=Math.round(tz*.067*ppm),iz=Math.round(-tx*.067*ppm)
    const across=(ix+size*iz)*4
    const ix2=Math.round(tz*.156*ppm),iz2=Math.round(-tx*.156*ppm)
    const shoulder=(ix2+size*iz2)*4
    // Scan only the span between the two side edges of this chord.
    // A boundary or a drive can widen the pour. Follow it to the
    // actual material change, avoiding kerbs, grass and private paving.
    const horizontal=Math.abs(tz)<1e-8,vertical=Math.abs(tx)<1e-8
    const u0=ppm/tx,v0=ppm/tz
    const start=station-first*pitch
    const edge=apron+.0085
    for(let j=lo;j<=hi;j++){
      const x=ox-ax,z=oz+j*pixel-az
      let left=0,right=size-1
      const u=x*tx+z*tz,v=x*tz-z*tx
      if(vertical){
        if(u<-.381||u>length+.381)continue
      }else{
        const a=(-.381-u)*u0,c=(length+.381-u)*u0
        left=Math.max(left,Math.min(a,c));right=Math.min(right,Math.max(a,c))
      }
      if(horizontal){
        if(Math.abs(v)>radius)continue
      }else{
        const a=(-radius-v)*v0,c=(radius-v)*v0
        left=Math.max(left,Math.min(a,c));right=Math.min(right,Math.max(a,c))
      }
      for(let i=Math.ceil(left),k=(i+j*size)*4;i<=right;i++,k+=4){
        if(mask[k]||mask[k+2])continue
        const poured=berm&&mask[k+1]===254
        if(!poured&&mask[k+1]!==green)continue
        const t=u+i*pixel*tx,d=v+i*pixel*tz
        const away=Math.abs(d)
        if(!poured&&away>field)continue
        const f=(start+t)/pitch,n=Math.floor(f)
        const gap=Math.abs(f-n-.5)
        let join=(.5-gap)*pitch
        let tone=shades[n]
        const side=d<0?-1:1
        // A wide shopfront is cast in bays parallel to the walking
        // line. Carry the transverse scores to the actual parking
        // edge and add only the longitudinal joints within that pour.
        if(berm&&away>width*.5-.117&&(poured||mask[k+1+side*shoulder]===254)){
          const strip=away-width*.5
          join=Math.min(join,Math.abs(strip-width*Math.round(strip/width)))
          if(strip>.022)tone+=strip>width?-1:2
        }
        if(join<.136){
          // Store the coverage of the saw cut and its trowelled border.
          // Near the observer one fine texel spans about two centimetres.
          if(join<edge)tone+=Math.min(30,Math.round((edge-join)*ppm*31))
          else if(join<edge+.033)tone-=2
          else tone+=1
        }
        if(away>width*.5-.28){
          if(mask[k+1+side*across]<green-9)tone+=8
          else if(mask[k+1+side*shoulder]<green-9)tone+=3
        }
        mask[k]=Math.max(1,Math.min(44,tone))
      }
    }
  }
}
