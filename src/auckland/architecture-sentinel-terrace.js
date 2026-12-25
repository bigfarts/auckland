// Private roof terrace. Only the higher water planes and their
// coping belong here. Leave the ground walk and collision layer alone.
import {basinFloor} from './architecture-basin-floor.js'
import {sentinel,deck} from './architecture-takapuna-plan.js'

const pools=[
  [[.59,-44.23],[.15,-19.19],[8.35,-19.05],[8.4,-23.22],[6.06,-23.22],[6.32,-44.06]],
  [[7.42,-35],[7.44,-32.31],[10.52,-32.21],[10.56,-34.99]]
]
function basin(b,f,points){
  const lap=points.length===6
  const wet=deck+.038,tint=lap?0x51b8d1:0x5098c7
  const ring=points.map(p=>sentinel.point(...p))
  const emit=!f.far&&basinFloor(b,{water:wet,ring},tint)
  const faces=lap?[[0,1,4],[0,4,5],[1,2,4],[2,3,4]]:[[0,1,2],[0,2,3]]
  const pt=i=>[points[i][0],wet,points[i][1]]
  for(const [a,c,d] of faces){
    if(f.far)f.face(tint,pt(a),pt(c),pt(d))
    else emit(ring[a],ring[c],ring[d])
  }
  for(const [i,p] of points.entries()){
    const j=(i+1)%points.length,q=points[j]
    const length=Math.hypot(q[0]-p[0],q[1]-p[1])
    const dx=(q[1]-p[1])/length,dz=(p[0]-q[0])/length
    const edge=([x,z],d,y)=>[x+d*dx,wet+y,z+d*dz]
    const a=edge(p,0,.077),c=edge(q,0,.077)
    f.face(0x295874,pt(j),pt(i),a,c)
    f.face(0xe1dbcb,c,a,edge(p,-.256,.077),edge(q,-.256,.077))
    f.face(0xa6a299,edge(p,-.256,-.047),edge(q,-.256,-.047),edge(q,-.256,.077),edge(p,-.256,.077))
    if(f.coarse)continue
    const n=Math.round(length/.573)
    for(let k=1;k<n;k++){
      const m=[p[0]-dz*length*k/n,p[1]+dx*length*k/n]
      f.strip(edge(m,0,.083),edge(m,-.256,.083),.012,0xa4a39d,[0,1,0])
    }
  }
}

// Traces of the raised beds. Keep the plant crowns above the coping
// and outside the lap pool. The species are illustrative.
const beds=[[-30.215,-51.638,-28.567,12.28],[-19.417,-52.84,-5.463,-50.651],
  [-5.979,-39.31,-3.852,-35.421],[-5.966,-30.821,-3.813,-26.668],[-6.815,-21.678,-5.392,-14.551],
  [-12.854,-38.32,-9.73,-35.69],[-12.832,-29.549,-9.762,-27.321],
  [6.859,-31.218,10.067,-29.647],[.727,-18.146,2.563,-16.5],[8.472,-18.112,10.358,-16.393]]

export function terraceDetail(b,f){
  for(const ring of pools)basin(b,f,ring)
  for(const [x,z,r,d] of beds){
    const u=(x+r)*.5,v=(z+d)*.5
    f.box(u,deck,v,r-x,.309,d-z,0xd6d3c7,0x867869)
    if(f.coarse)f.box(u,deck+.309,v,r-x-.156,.636,d-z-.146,0x445444,0x617054)
  }
  if(f.coarse)return
  // Two groups of sun loungers visible alongside the long water edge.
  for(const z of [-42.846,-41.82,-40.82,-39.855,-34.31,-33.17,-32.063]){
    f.box(-2.642,deck,z,1.413,.221,.632,0x797772,0xdddcd6)
    f.face(0xe4e1d5,[-3.961,deck+.567,z+.316],[-3.348,deck+.22,z+.316],
      [-3.348,deck+.22,z-.316],[-3.961,deck+.567,z-.316])
  }
}

export function sentinelPlants(b,pot){
  const [x,z,a]=sentinel.axis
  if(Math.abs(b.cx-x)>b.size*.5+56||Math.abs(b.cz-z)>b.size*.5+56)return
  if(!b.region.at(x,z)?.b?.some(sentinel.unit))return
  const place=(u,v,y,form,h,r,d)=>{
    const hue=[.853+.128*Math.cos(2*v),.97+.095*Math.sin(4*u),.94]
    pot(b,sentinel.point(u,v),y,form,h,r,hue,-a,d)
  }
  for(const [x,z,r,d] of beds){
    const n=Math.ceil(Math.max(r-x,d-z)/1.504),wide=r-x>d-z
    for(let j=0;j<n;j++){
      const w=(j+.5)/n,k=Math.sin(3.59*j+z)
      const u=x+(r-x)*(wide?w:.5+.05*k)
      const v=z+(d-z)*(wide?.5-.052*k:w)
      place(u,v,deck+.307,'shrub',.858+.161*k,.974+.066*k,.897)
    }
  }
  for(const [u,v,h,r] of [[-23.761,-45.482,3.693,2.135],[-22.064,-40.727,3.817,2.426],
    [-23.561,-36.639,4.133,2.145],[-21.583,-32.147,4.441,2.528],[-23.591,-28.524,2.616,1.873],
    [-21.949,-10.42,2.952,2.097],[-21.747,-5.151,3.068,2.175],[-22.5,-2.194,2.768,1.894],
    [-21.436,7.414,2.872,2.211]])place(u,v,deck+.047,'bush',h,r,r*.92)
  for(const v of [-37.566,-28.95,-14.267,.663])place(-29.168,v,deck+.308,'bush',3.592,1.145,1.228)
}
