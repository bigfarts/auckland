// The ground atlas uses R >= 50 for roads. The remaining values hold
// pour tone and imprinted joints on concrete. Applying those details to
// the surveyed surface keeps even steep slabs exactly on the ground.
import {noise} from './world.js'

export function concreteRun(b,mask,size,wide=false){
  const ppm=size/(b.size+4),pixel=1/ppm
  const ox=b.ox-2+.5*pixel,oz=b.oz-2+.5*pixel
  const halfCut=.0085*ppm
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
    // Project the texel square onto the normal of a 17 mm joint.
    // Its integrated area is linear in the middle with triangular ends.
    // Use both edges even when the entire cut fits inside one texel.
    const major=Math.max(Math.abs(tx),Math.abs(tz)),minor=Math.min(Math.abs(tx),Math.abs(tz))
    const extent=(major+minor)*.5,flat=(major-minor)*.5
    const centre=1/major,tip=minor>0?.5*centre/minor:0
    const edge=(extent+halfCut)*pixel
    function area(d){
      if(d>=extent)return 1
      if(d<=-extent)return 0
      if(d>flat)return 1-(extent-d)*(extent-d)*tip
      if(d< -flat)return (extent+d)*(extent+d)*tip
      return .5+d*centre
    }
    const shoulder=berm?4*(Math.round(tz*.156*ppm)+size*Math.round(-tx*.156*ppm)):0
    // Scan only the span between the two side edges of this chord.
    // A boundary or a drive can widen the pour. Follow it to the
    // actual material change, avoiding kerbs, grass and private paving.
    const horizontal=Math.abs(tz)<1e-8,vertical=Math.abs(tx)<1e-8
    const u0=ppm/tx,v0=ppm/tz
    const start=station-first*pitch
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
        // A wide shopfront is cast in bays parallel to the walking
        // line. Carry the transverse scores to the actual parking
        // edge and add only the longitudinal joints within that pour.
        if(berm&&away>width*.5-.117&&(poured||mask[k+1+(d<0?-shoulder:shoulder)]===254)){
          const strip=away-width*.5
          join=Math.min(join,Math.abs(strip-width*Math.round(strip/width)))
          if(strip>.022)tone+=strip>width?-1:2
        }
        // Reserve the top 30 codes for coverage. Edge weathering
        // comes from the existing wider sample of the material boundary.
        tone=Math.min(14,tone)
        if(join<edge){
          const c=join*ppm
          tone+=Math.round(30*(area(c+halfCut)-area(c-halfCut)))
        }
        mask[k]=Math.max(1,tone)
      }
    }
  }
}
