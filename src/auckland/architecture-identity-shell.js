import {spanShell} from './architecture-span.js'
// A thin canopy or a one-storey podium on the surviving plan. The far
// mesh has exactly the same outer edge, fall and clearance as the street.
import {ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {identitySite,identityTop} from './architecture-identity.js'
import {podiumAddition} from './architecture-podium-additions.js'
import {podiumShell} from './architecture-podium-shell.js'
import {corners,edges} from './roofs.js'
import {rooftop} from './architecture-rooftop.js'
import {coverDetails} from './architecture-retail-elevations.js'
import {openFrame} from './architecture-open-frame.js'
import {walkSupports} from './architecture-covered-walk.js'

// Split a narrow canopy at a surveyed change of level. Clipping before
// triangulation keeps a vertical break instead of an inclined artificial
// ramp between storeys. Use the same discontinuity for clearance checks.
function levelParts(outline,cover){
  function clip(direction){
    const ring=[]
    let last=outline.at(-1),a=direction*cover.distance(...last)
    for(const point of outline){
      const c=direction*cover.distance(...point)
      if((a<0&&c>0)||(a>0&&c<0)){
        const t=a/(a-c)
        ring.push([last[0]+t*(point[0]-last[0]),last[1]+t*(point[1]-last[1])])
      }
      if(c>=0)ring.push(point)
      last=point;a=c
    }
    return ring
  }
  return [[clip(-1),cover.lower],[clip(1),cover.upper]]
}

function stepCover(b,site,outline,cover){
  const {depth}=cover
  for(const [ring,high] of levelParts(outline,cover)){
    const triangles=ShapeUtils.triangulateShape(ring.map(([x,z])=>new Vector2(x,z)),[])
    const top=ring.map(([x,z])=>[x,high,z])
    const low=ring.map(([x,z])=>[x,high-depth,z])
    for(const [a,c,d] of triangles){
      b.face('roof',site.row[5],top[a],top[d],top[c])
      b.face('paint',0xe0dbd0,low[a],low[c],low[d])
    }
    for(const e of edges(ring)){
      const {x,z,u,v,nx,nz}=e
      b.face('paint',cover.rim,[x,high-depth,z],[u,high-depth,v],[u,high,v],[x,high,z])
      if(b.level>1)continue
      const trim=(y,w,c)=>b.line(x+nx*.017,y,z+nz*.017,u+nx*.017,y,v+nz*.017,w,.049,c)
      trim(high-.015,.052,0xced0cd)
      trim(high-depth+.012,.031,0xcacac7)
      if(b.level||e.w<4||e.nx*cover.nx+e.nz*cover.nz<-.6)continue
      const n=Math.ceil(e.w/3.8)
      for(let k=0;k<n;k++){
        const a=(k+.5)/n
        const X=x+a*(u-x)-nx*.92,Z=z+a*(v-z)-nz*.92
        b.box(X,high-depth-.016,Z,.129,.032,.129,0xd4cdc0,'paint')
        b.box(X,high-depth-.034,Z,.094,.011,.094,0xf6edd6,'paint')
      }
    }
  }
}

export function identityShell(b,m,outline,lines){
  if((m.r[6]===5||m.r[6]===3||m.r[6]===7)&&spanShell(b,m,outline,lines))return true
  if(m.r[6]===5&&podiumAddition(m.r)){
    podiumShell(b,m,outline,lines)
    return true
  }
  const site=identitySite(m.r)
  if(!site||!site.base&&site.kind!==11)return false
  if(site.frame)return openFrame(b,site)
  outline??=corners(m.r[1],m.s)
  if(site.step){
    if(site.posts)walkSupports(b,m,lines??edges(outline),site.posts,(x,z)=>identityTop(site,x,z),site.step.depth)
    stepCover(b,site,outline,site.step)
    coverDetails(b,m,site)
    return true
  }
  lines??=edges(outline)
  const triangles=site.vault?.triangles??ShapeUtils.triangulateShape(outline.map(([x,z])=>new Vector2(x,z)),[])
  const depth=site.depth??(site.base?.25:.197)
  const high=(x,z)=>identityTop(site,x,z)
  const top=site.vault?.top??outline.map(([x,z])=>[x,high(x,z),z])
  const low=top.map(([x,y,z])=>[x,y-depth,z])
  const rim=0x525959,shadow=0x44494a
  for(const [a,c,d] of triangles){
    b.face('roof',m.r[5],top[a],top[d],top[c])
    if(!site.base)b.face('paint',0xd4d3c8,low[a],low[c],low[d])
  }
  if(site.posts)walkSupports(b,m,lines,site.posts,high,depth)
  for(const e of site.vault?edges(site.vault.outline):lines){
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
    if(!site.base&&depth>.1&&w>1.3)b.line(x-nx*.132,a-depth-.016,z-nz*.132,
      u-nx*.132,c-depth-.016,v-nz*.132,.049,.061,0x777d7b)
  }
  if(m.r[13]?.length){
    const skin=Object.assign(high,{wall:site.level*.1})
    rooftop(b,m,lines,outline,[],skin,[],m.r[2]*.1,{},true)
  }
  return true
}
