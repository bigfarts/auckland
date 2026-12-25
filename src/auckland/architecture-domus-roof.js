// Rose Road. Shallow metal roofs over two rear returns, with a stepped
// eave at the side of the front penthouses and an open plant enclosure.
import {facets,plane} from './architecture-wing-math.js'

const fascia=0x2b2d30,lining=0x424345,sheet=0xb8bcbc,underside=73.985
const left=u=>[74.309-u*.070,.070,0],right=u=>[74.309+u*.070,-.070,0]
const street=[74.169,0,.069],back=(l,v)=>[74.305+(v+.291*l)*.064,-.018624,-.064]
const section=(x,r,t,b,planes,d=b)=>[null,planes,[[x,t],[x,b],[r,d],[r,t]]]
const plates=[
  section(2.79,34.56,1.94,12.17,[left(2.79),street,right(34.56)]),
  section(22.55,34.56,12.17,13.59,[street,right(34.56)]),
  section(7.38,13.44,12.17,19.16,[left(7.38)]),
  section(22.55,30.91,13.59,19.16,[right(30.91)]),
  section(13.44,22.55,12.17,19.16,[[74.379,0,0]]),
  section(7.38,16.26,19.16,26.39,[left(7.38),right(16.26),back(7.38,26.39)],23.81),
  section(19.62,30.91,19.16,25.82,[left(19.62),right(30.91),back(19.62,25.82)],22.54)
]

export function domusRoof(f){
  const low=([u,v])=>[u,underside,v]
  for(const [,,ring] of plates){
    const [a,b,c,d]=ring.map(low)
    f.face(lining,d,c,b,a)
  }
  facets(plates,(poly,p,j)=>{
    const P=poly.map(([u,v])=>[u,plane(p,u,v),v])
    const mid=[0,1,2].map(k=>P.reduce((a,q)=>a+q[k],0)/P.length)
    for(let i=0;i<P.length;i++){
      const a=P[i],k=(i+1)%P.length,b=P[k]
      const [x,z]=poly[i],[X,Z]=poly[k]
      if(Math.hypot(X-x,Z-z)<.002)continue
      f.face(j===4?0x7d8280:sheet,a,b,mid,null,j===4?18:27)
      // No upstand along the internal folds. Close all cut edges
      // against the common soffit, including the changes of height.
      const ring=plates[j][2]
      const edge=ring.some(([u,v],i)=>{
        const [l,r]=ring[(i+1)%ring.length]
        return Math.abs((u-x)*(r-v)-(v-z)*(l-u))<1e-5&&
          Math.abs((u-X)*(r-v)-(v-Z)*(l-u))<1e-5
      })
      if(edge)f.face(fascia,low(poly[i]),low(poly[k]),b,a)
    }
  })
  // The central service screen stands above the folded roof. Only
  // the two measured enclosures and the rim show clearly from above.
  const screen=0x626669,plant=0xbcc0bf
  f.box(18.21,74.285,11.314,8.746,1.222,.829,screen)
  f.box(18.21,74.285,18.576,8.746,1.167,.424,screen)
  for(const u of [14.242,22.236])f.box(u,74.285,15.065,.771,1.273,6.821,screen)
  f.box(22.31,75.558,16.18,.493,.462,4.024,screen)
  f.box(21.459,74.379,18.094,1.223,1.556,.45,screen)
  f.box(16.306,74.379,14.708,2.427,.384,1.483,plant)
  f.box(19.423,74.379,14.777,2.548,1.064,2.493,plant)
}
