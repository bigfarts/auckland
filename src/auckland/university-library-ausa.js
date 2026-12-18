import {facade} from './university-library-kit.js'
import {ausa} from './university-library-plan.js'
import {plan,cap,white,pale,navy,rib,verticals} from './university-library-shell.js'

const cream=0xe1dfce,fern=0x3b6657,roof=0x565756
const villa=plan(ausa)
export function ausaHouse(k){
  const levels=[42.883,46.537,50.146]
  const peak=[34.429,52.461,-23.651]
  for(const [x,z,u,v] of villa.sides){
    const G=facade(k,x,z,u,v)
    const main=x===38.746&&u===25.488
    const w=G.span,porch=main||x===25.488
    const d=porch?-1.19:0
    G.box(0,w,41.592,42.929,.087,.331,0x78746a)
    for(let j=0;j<2;j++){
      const h=levels[j],t=levels[j+1]
      G.box(0,w,h,t,d,.183,cream,'paint')
      G.box(-.076,w+.071,h-.129,h+.053,.107,.18-d,fern)
      G.box(-.128,w+.118,t-.181,t+.065,.162,.259-d,white)
      if(k.far)continue
      const n=5
      for(let i=0;i<n;i++){
        const a=w*(i+.5)/n,p=h+(i===2&&main?.041:.708),top=t-.71
        G.box(a-.782,a+.782,p,top,d+.053,.084,fern)
        G.glass(a-.661,a+.661,p+.102,top-.089,d+.061,2,7+j)
        rib(k,G,a-.68,a+.656,h+1.709,h+1.782,d+.099,white)
        rib(k,G,a-.049,a+.049,p+.1,top-.069,d+.102,white)
        rib(k,G,a-.839,a+.837,top,top+.133,d+.139,white)
      }
      if(porch){
        G.posts(.07,w-.07,h+.054,t-.123,.053,n,.123,.131,cream)
        for(let i=0;i<=n;i++){
          const a=.07+(w-.14)*i/n
          for(const dy of [.057,.399,2.724,2.812,3.021])G.box(a-.099,a+.102,h+dy,h+dy+.064,.102,.214,fern)
          if(i<n)G.rail(a,a+.641,t-.876,t-.163,.096,.074,white)
          if(i>0)G.rail(a,a-.641,t-.876,t-.163,.096,.074,white)
        }
        if(j>0||!main){
          G.box(0,w,h+.947,h+1.047,.063,.145,fern)
          G.box(0,w,h+.163,h+.251,.054,.137,fern)
          verticals(k,G,.123,w-.124,h+.216,h+.976,.032,cream,57,.05)
        }
        G.box(0,w,h,h+.046,.096,1.372,0xa99987)
      }
    }
    const a=G.point(-.245,50.102,.234),b=G.point(w+.263,50.102,.234)
    k.face(roof,a,b,peak,null,27)
    if(!k.far){
      k.line(a,peak,.128,cream)
      k.line(a,b,.176,white)
    }
    if(main){
      G.box(4.711,9.186,45.937,46.667,.114,.183,navy)
      G.label('AUSA HOUSE',6.949,46.299,.13,3.631,.519,pale,navy,'shop')
      G.light(6.92,46.134,-.713,1.103,42.9)
    }
  }
  cap(k,villa,50.06,cream)
}
