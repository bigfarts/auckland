// Raised triangular garden terraces flanking the two public flights
// above Grafton Road, OSM 1090638976 and 780087912.
// https://cdn.architecturenow.co.nz/articles/of-lollies-and-eloquent-eyebrows/
import {hash,jitterSeed} from './world.js'
import {world,local} from './university-science-parts.js'

const c=.99591366,s=-.09031254,x0=1826.303,z0=-397.39
const pos=(p,q)=>local(x0+p*c-q*s,z0+p*s+q*c)
const rows=[
  [3.317,6.541,-9.768,-1.817,35.515,34.813],
  [3.187,6.55,1.811,9.864,35.442,34.599],
  [9.318,12.405,-8.446,-1.785,33.638,33.117],
  [9.361,12.335,1.788,9.419,33.601,32.971]
]
export function graftonBed(u,v,r){
  if(u<59||u>101||v> -162||v< -191)return false
  const [x,z]=world(u,v)
  const p=(x-x0)*c+(z-z0)*s,q=(z-z0)*c-(x-x0)*s
  for(const [a,b,l,h] of rows)if(p>a-r&&p<b+r&&q>l-r&&q<h+r)return true
  return false
}

// Fill the sloping planters with the renderer's existing detailed foliage
// clusters, anchored to the topsoil rather than the underlying terrain.
const planting=['sedge','karamu','flax','hebe','fescue','astelia','pukio','kawakawa']
function tuft(f,x,z,y,scale){
  const b=f.b
  const [X,Z]=world(x,z)
  const key=hash(X*10,Z*10,51881),rnd=jitterSeed(key)
  const form=planting[key%planting.length]
  const h=scale*rnd(.884,1.21)*(form==='flax'?1.23:1)
  b.crowns.push({x:X-b.ox,z:Z-b.oz,y,form,key,h,rx:h*.829,rz:h*.898,
    dx:0,dz:0,deck:true,light:rnd(7.79,10.532),pitch:0,roll:0})
}

export function graftonGardens(f){
  if(f.coarse)return
  for(const [a,b,l,h,t,y] of rows){
    const grade=p=>t+(y-t)*(p-a)/(b-a)
    const corners=offset=>[[a+offset,h-offset],[b-offset,h-offset],[b-offset,l+offset],[a+offset,l+offset]]
    const at=(p,q,d)=>{
      const [x,z]=pos(p,q)
      return [x,grade(p)+d,z]
    }
    const top=corners(0).map(([p,q])=>at(p,q,0))
    const lip=corners(.159).map(([p,q])=>at(p,q,0))
    const inner=corners(.159).map(([p,q])=>at(p,q,-.128))
    f.shell(corners(0).map(([p,q])=>at(p,q,-2.086)),top,0xb2aea1,null,22)
    f.shell(inner,lip,0x878378)
    const soil=inner.map(([u,y,v])=>{const [x,z]=world(u,v);return [x,y,z]})
    f.b.face('earth',0x978572,...soil,[a,h,b,h,b,l,a,l])
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      f.face(0xd1cabc,top[i],top[j],lip[j],lip[i],22)
    }
    for(let j=0;j<3;j++)for(let i=0;i<12;i++){
      const p=a+(b-a)*(.201+.29*j)+.141*Math.sin(i*9+j*5)
      const q=l+.51+(h-l-1.06)*i/11+.137*Math.cos(j*19+i)
      const [x,z]=pos(p,q)
      tuft(f,x,z,grade(p)-.173,.547+.068*Math.cos(p*q))
    }
  }
}
