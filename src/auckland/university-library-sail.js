import {mastFeet} from './university-library-access.js'
import {support,aluminium,white,slate} from './university-library-shell.js'

// OSM way 1323716674. Surveyed outline, in metres in the Commons frame,
// starts at the southwest mast and follows the western catenary north.
const edge=[
  [4.054,25.768],[4.259,23.834],[4.01,21.825],[3.306,19.74],[2.263,17.874],
  [1.029,16.168],[-.659,14.778],[.611,13.647],[2.097,11.683],[3.281,9.516],
  [4.196,7.183],[4.383,5.46],[4.168,4.27],[5.559,4.996],[7.571,5.527],
  [8.98,5.651],[11.778,5.719],[13.436,5.83],[15.363,5.715],[16.827,5.205],
  [18.048,4.638],[18.181,6.353],[17.974,7.506],[17.997,8.857],[18.149,10.361],
  [18.186,11.961],[17.779,12.954],[17.745,14.549],[17.917,16.232],
  [17.883,17.826],[18.151,19.624],[18.047,21.212],[17.977,23.229],
  [18.063,24.266],[18.124,25.194],[16.918,24.378],[15.29,23.916],
  [13.292,23.634],[10.629,23.648],[8.511,23.924],[7.18,24.126],[5.338,24.887]
]

// Robust least-squares surface on 2,298 NZ24 first returns. After
// rejecting tree and roof points the vertical residual is 28 mm RMS.
// The same function supplies the folded seams and smooth lit normals.
export function sailHeight(u,v){
  const p=u*.1,q=(v-14.914)*.1
  return 50.89038+p*(-2.34199+p*(2.62473-p*(.12623+p*.06819)))+
    q*(-.0359+q*(-2.55476+p*(1.31031+p*(-1.01123+p*.5495))+.40052*q*q))
}

function sample(x,z,t){
  const u=11.15+(x-11.15)*t,v=14.918+(z-14.918)*t
  const h=sailHeight(u,v)
  const a=sailHeight(u-.05,v)-sailHeight(u+.05,v)
  const d=sailHeight(u,v-.05)-sailHeight(u,v+.05)
  const n=1/Math.hypot(a,.1,d)
  return {p:[u,h,v],n:{x:a*n,y:.1*n,z:d*n},
    uv:[u/1.791+.078*Math.sin(v*.37),v/3.614],ao:1-.024*t-.097*t*t*t*t}
}
function sailGrid(n){
  const o=sample(0,0,0)
  const rings=edge.map(([x,z])=>Array.from({length:n},(_,i)=>sample(x,z,(i+1)/n)))
  const fans=[]
  for(let i=0;i<rings.length;i++){
    const a=rings[i],b=rings[(i+1)%rings.length]
    fans.push([o,b[0],a[0]])
    for(let j=0;j+1<n;j++)fans.push([a[j],b[j],b[j+1],a[j+1]])
  }
  return fans
}
const grids=new Map()
export function shadeSail(k){
  const n=k.far?2:k.coarse?4:k.near?14:9
  if(!grids.has(n))grids.set(n,sailGrid(n))
  const fans=grids.get(n)
  if(k.far){
    for(const [a,b,c,d] of fans)k.face(0xcec1a7,a.p,b.p,c.p,d?.p)
    return
  }
  k.place(0,0,0,b=>{
    for(const ring of fans){
      const [p,q,r,t]=ring
      b.face('stationSail',0xe0d1ad,p.p,q.p,r.p,t?.p,
        ring.flatMap(p=>p.uv),ring.map(p=>p.ao),ring.map(p=>p.n))
    }
  })
  const ties=[6,12,0],point=([u,v])=>[u,sailHeight(u,v)-.037,v]
  for(let i=0;i<mastFeet.length;i++){
    const [u,v]=mastFeet[i]
    const y=45.557,p=point(edge[ties[i]]),h=p[1]+.244
    support(k,u,v,y,h,.119,0xc6c5bc)
    support(k,u,v,y-.143,y+.178,.233,slate)
    support(k,u,v,h-.456,h-.131,.169,aluminium)
    if(k.detail){
      support(k,u,v,y+.171,y+.225,.202,aluminium)
      k.line([u,h-.176,v],p,.082,slate)
      k.line([u,h-.441,v],p,.043,white)
      for(const x of [-1,1])for(const z of [-1,1]){
        support(k,u+.132*x,v+.132*z,y+.222,y+.258,.019,slate)
      }
    }
  }
  if(k.coarse)return
  for(let i=0;i<edge.length;i++){
    const a=point(edge[i]),b=point(edge[(i+1)%edge.length])
    k.line(a,b,.067,0x9d9072)
    if(i>=20&&i<=34&&(i%2===0||i===27)){
      const [x,y,z]=a
      k.line(a,[18.74,y+.143,z],.082,slate)
      k.line(a,[18.672,y-.166,z],.039,aluminium)
      support(k,x+.014,z,y-.058,y+.066,.084,aluminium)
    }
  }
}
