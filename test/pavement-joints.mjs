import assert from 'node:assert/strict'
import {concreteRun} from '../src/auckland/streetscape-concrete.js'

// Move a known cut across subtexel phases and measure its encoded area.
// Use a slice along the dominant direction. Every texel that can contain
// the joint lies inside this slice, so there is no endpoint clipping.
let n=0,peak=0,mean=0,errors=0,shoulders=0
for(const ppm of [6,12,16,20,30,48,64]){
  const res=6*ppm
  const b={ox:-1,oz:-1,size:2},mask=new Uint8Array(res*res*4)
  for(const angle of [0,.042,.413,Math.PI/4,1.103,Math.PI/2,2.128,-.957]){
    const tx=Math.cos(angle),tz=Math.sin(angle),major=Math.max(Math.abs(tx),Math.abs(tz))
    const useX=Math.abs(tx)>Math.abs(tz)
    const limit=Math.floor(ppm*.34)
    for(let phase=0;phase<8;phase++){
      const shift=(phase/8-.5)/ppm
      for(let j=0;j<res;j++)for(let i=0;i<res;i++){
        const across=((i+.5-res/2)*tz-(j+.5-res/2)*tx)/ppm
        const k=4*(i+j*res)
        mask[k]=mask[k+2]=0
        mask[k+1]=Math.abs(across)<.845?255:32
        mask[k+3]=223
      }
      concreteRun(b,mask,res)((-1.2+shift)*tx,(-1.2+shift)*tz,
        (1.2+shift)*tx,(1.2+shift)*tz,.8,2,1.69,101)
      // Both sides of this fixture have the same unmarked pour tone.
      const red=(x,z)=>mask[4*(Math.floor(res/2+x*ppm)+res*Math.floor(res/2+z*ppm))]
      const base=red(-.6*tx,-.6*tz)
      assert(base>0&&base<=14)
      assert.equal(red(.6*tx,.6*tz),base)
      let area=0
      for(let j=0;j<res;j++)for(let i=0;i<res;i++){
        const x=(i+.5-res/2)/ppm,z=(j+.5-res/2)/ppm,k=4*(i+j*res)
        const across=x*tz-z*tx
        const along=x*tx+z*tz-shift
        assert.equal(mask[k+2],0)
        assert.equal(mask[k+3],223)
        const paved=Math.abs(across)<.845
        assert.equal(mask[k+1],paved?255:32)
        if(!paved){assert.equal(mask[k],0);continue}
        if(Math.abs(along)>.3&&Math.abs(along)<.8){
          if(mask[k]!==base)shoulders++
        }
        if(Math.abs(along)>.24||Math.abs((useX?j:i)+.5-res/2)>limit)continue
        assert(mask[k]>=1&&mask[k]<=44)
        area+=Math.max(0,mask[k]-base)/30
      }
      const width=area*major/(2*limit*ppm)
      const error=Math.abs(width-.017)
      const tolerance=1/(30*ppm)+.00001
      if(error>tolerance)errors++
      n++
      peak=Math.max(peak,error)
      mean+=error
    }
  }
}
console.log('Cast slab profiles',{n,peak,mean:mean/n,errors,shoulders})
assert.equal(shoulders,0)
assert.equal(errors,0)
assert(mean/n<.00052)
