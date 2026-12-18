import {correctedTrees} from './vegetation-sites.js'
import {trunkSize} from './vegetation-species.js'

// The walking patch has an unused alpha channel. Integrate the projected
// solid angle of the stem in survey coordinates here, after kerbs have
// used the unmodified mask. Coarse alpha still owns the actual ground cuts.
export function rootContact(b,mask,n,pad,trees=correctedTrees(b,4)){
  const step=(b.size+2*pad)/n
  const x0=b.ox-pad+step*.5,z0=b.oz-pad+step*.5
  const clip=t=>Math.max(0,Math.min(n,Math.ceil(t)))
  for(const t of trees){
    if(t.wet||t.market||t.deck)continue
    const diameter=Math.max(t.rx,t.rz)*trunkSize(t)
    if(diameter<.155||t.h<2.1)continue
    const r=Math.min(1.17,diameter*.524)
    const extent=r*4.7+.19
    const u=t.x-x0,v=t.z-z0
    const left=clip((u-extent)/step),right=clip((u+extent)/step)
    const bottom=clip((v-extent)/step),top=clip((v+extent)/step)
    const base=.89*r+.041
    const inv=1/(base*base),edge=1/(extent*extent)
    for(let j=bottom;j<top;j++){
      const z=step*j-v,zz=z*z
      for(let i=left;i<right;i++){
        const x=step*i-u,d=x*x+zz
        const k=4*(j*n+i)+3
        if(d*edge>=1||mask[k]<131)continue
        // Account for the projecting buttress at the base. Smooth cutoff
        // keeps moving tile boundaries out of the visible falloff.
        const q=Math.max(0,d*inv-1)
        const loss=(1-d*edge)/(1+q*.442)
        mask[k]=Math.min(mask[k],255-Math.round(121*loss))
      }
    }
  }
}
