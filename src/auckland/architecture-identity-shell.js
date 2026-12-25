// A thin canopy or a one-storey podium on the surviving plan. The far
// mesh has exactly the same outer edge, fall and clearance as the street.
import {ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {identitySite,identityTop} from './architecture-identity.js'
import {podiumAddition} from './architecture-podium-additions.js'
import {podiumShell} from './architecture-podium-shell.js'
import {corners,edges} from './roofs.js'
import {rooftop} from './architecture-rooftop.js'

export function identityShell(b,m,outline,lines){
  if(m.r[6]===5&&podiumAddition(m.r)){
    podiumShell(b,m,outline,lines)
    return true
  }
  const site=identitySite(m.r)
  if(!site||!site.base&&site.kind!==11)return false
  outline??=corners(m.r[1],m.s)
  lines??=edges(outline)
  const triangles=ShapeUtils.triangulateShape(outline.map(([x,z])=>new Vector2(x,z)),[])
  const depth=site.base?.25:.197
  const high=(x,z)=>identityTop(site,x,z)
  const top=outline.map(([x,z])=>[x,high(x,z),z])
  const low=top.map(([x,y,z])=>[x,y-depth,z])
  const rim=0x525959,shadow=0x44494a
  for(const [a,c,d] of triangles){
    b.face('roof',m.r[5],top[a],top[d],top[c])
    if(!site.base)b.face('paint',0xd4d3c8,low[a],low[c],low[d])
  }
  for(const e of lines){
    const {x,z,u,v,w,nx,nz}=e
    const a=high(x,z),c=high(u,v)
    b.face('paint',rim,[x,a-depth,z],[u,c-depth,v],[u,c,v],[x,a,z])
    if(site.base){
      // Retaining returns extend below grade on the low side. Keep
      // billboard lettering, windows and invented tenants off the wall.
      const floor=b.level<3?Math.min(m.r[2]*.1,b.ground(x,z),b.ground(u,v))-.4:m.r[2]*.1-3
      b.face('plaster',0xadaea7,[x,floor,z],[u,floor,v],[u,c-depth,v],[x,a-depth,z])
      if(b.level<2&&w>1.6){
        const n=Math.ceil(w/3.6)
        for(let j=0;j<n;j++){
          const t=(j+.5)/n,px=x+(u-x)*t+nx*.009,pz=z+(v-z)*t+nz*.009
          const y=a+(c-a)*t-depth
          if(floor<y)b.line(px,floor,pz,px,y,pz,.019,.019,0x787e7a)
        }
      }
    }
    if(b.level>=2)continue
    const X=x+nx*.013,Z=z+nz*.013,U=u+nx*.013,V=v+nz*.013
    b.line(X,a-.024,Z,U,c-.024,V,.037,.040,0x9b9e99)
    b.line(X,a-depth+.014,Z,U,c-depth+.014,V,.032,.038,shadow)
    if(!site.base&&w>1.3)b.line(x-nx*.132,a-depth-.016,z-nz*.132,
      u-nx*.132,c-depth-.016,v-nz*.132,.049,.061,0x777d7b)
  }
  if(m.r[13]?.length){
    const skin=Object.assign(high,{wall:site.level*.1})
    rooftop(b,m,lines,outline,[],skin,[],m.r[2]*.1,{},true)
  }
  return true
}
