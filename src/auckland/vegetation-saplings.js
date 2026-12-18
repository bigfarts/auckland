// Newly planted specimens have a narrow bole, clipping scars and a
// shallow-trained head above the public footpath. The shape is sampled
// from a younger stand rather than scaling down an old tree's trunk.
import {scaffoldTree} from './vegetation-ramification.js'
import {jitterSeed,mix} from './world.js'
import {polar,tint,between,tau} from './vegetation-geometry.js'

export function streetStandard(young){
  const model=scaffoldTree(young?'young':'standard')
  const rnd=jitterSeed(model.cfg.seed+1312)
  const {path,r}=model.limbs[0]
  for(let k=3;k<=8;k+=2){
    const f=rnd(.201,.884),p=between(path[k],path[k+1],f)
    const width=mix(r[k],r[k+1],f)
    const bearing=k*2.39996+rnd(-.11,.24)
    const q=p.clone().add(polar(bearing,width*rnd(1.063,1.318),width*.414))
    const d=p.clone().add(polar(bearing,width*.716,width*.162))
    const colour=tint(0x84644c,rnd(.837,1.151))
    model.limbs.push({path:[p,d,q],r:[.041,.028,.022],rank:2,phase:rnd(0,tau),c:colour})
  }
  return model
}
