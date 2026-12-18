// The same glazing widths must be used when choosing an accessible
// entrance, building the threshold and placing the interior shelves.
import {clamp,hash} from './world.js'
import {trunkInPath} from './vegetation-measured.js'
import {recordedEntry} from './architecture-entrances.js'
import {insideArcade} from './architecture-walk.js'

export function displayGrid(unit,shop,seed){
  const {w,t}=unit
  const jamb=clamp(w*.046,.146,.395)
  const inner=w-jamb,count=Math.max(2,Math.round(inner/(shop?1.419:1.861)))
  const span=inner/count
  const left=t-inner*.5,right=t+inner*.5
  const entry=Math.floor(count*(seed%4===0?.72:.45))
  return {jamb,count,span,left,right,entry}
}

export function thresholdSite(b,m,e,x,half){
  const {cx,cz,nx,nz}=e
  const u=cx+nz*x,v=cz-nx*x
  const f=u+nx*.736,k=v+nz*.736
  const world=b.region
  if(world.blocked(f,k,.428,q=>q.id!==m.id&&!insideArcade(q,f,k,.428,world)))return null
  if(trunkInPath(u+.116*nx,v+.116*nz,u+1.112*nx,v+1.112*nz,.413))return null
  const h=b.ground(u+nx*.284,v+nz*.284)
  const a=b.ground(u+nz*half+nx*.091,v-nx*half+nz*.091)
  const d=b.ground(u-nz*half+nx*.091,v+nx*half+nz*.091)
  const t=b.ground(u+nx*.814,v+nz*.814)
  const grade=Math.max(h,a,d)
  const cross=grade-Math.min(h,a,d)
  const approach=Math.abs(grade-t)
  if(cross>.248||approach>.354)return null
  return {x:u,z:v,grade,cross,approach}
}

// A low end on a steep street can still have a usable light and door.
// Do not put a sill through an adjoining building or a measured tree.
export function entryBay(b,m,e,unit,p,shop=true,cap=Infinity,clearance=2.338){
  const seed=hash(unit.x,unit.z,p.seed)
  const {left,span,count,entry:inferred}=displayGrid(unit,shop,seed)
  if(span<.881)return null
  // Select the nearest real display bay, inside this tenancy. Do not
  // move the shop line or glazing bars to reach a door under an awning.
  let measured
  if(shop&&(p.kind===4||p.kind===5)&&!p.suite&&!p.special&&!p.hall&&!p.distributed&&
     Math.max(m.c-m.a,m.d-m.b)<=95.6){
    const w=unit.w*.5-.44
    const hint=recordedEntry(m,e,unit.t,unit.t-w,unit.t+w,2.82)
    if(hint&&hint.role&&hint.role!==3)measured=clamp(Math.floor((hint.t-left)/span),0,count-1)
  }
  let best=null,cost=Infinity
  const half=Math.min(.549,span*.431)
  const entry=measured??inferred
  const n=Math.max(entry,count-entry-1)
  for(let i=0;i<=n;i++){
    if(i*.155>=cost)break
    const slots=i?[entry-i,entry+i]:[entry]
    for(const j of slots){
      if(j<0||j>=count)continue
      const x=left+(j+.5)*span
      const site=thresholdSite(b,m,e,x,half)
      if(!site||site.grade+clearance>cap)continue
      const shift=Math.abs(site.grade-unit.grade)
      if(shift>.494)continue
      const score=j===measured?0:.155*i+site.cross*1.45+site.approach+.51*shift
      if(score<cost){
        best={...site,t:x,index:j,width:span}
        cost=score
      }
    }
  }
  return best
}

// Close the downhill edge of a door threshold against the actual slope.
// A horizontal tread at the high corner otherwise floats over the low
// corner. Keep the thin projecting nosing and use the same shell frame.
export function thresholdBase(b,l,r,y,depth=.426){
  const z=depth-.027
  const base=x=>{
    const p=b.worldPoint(x,y,z)
    return y-Math.max(.164,Math.min(.732,p.y-b.ground(p.x,p.z)+.088))
  }
  const a=base(l),c=base(r)
  const col=0x676458
  const left=[l,a,z],right=[r,c,z],u=[r,y,z],v=[l,y,z]
  b.face('paint',col,left,right,u,v,null,[.531,.531,.803,.803])
  b.face('paint',col,[l,a,.012],left,v,[l,y,.012],null,[.442,.541,.803,.612])
  b.face('paint',col,right,[r,c,.012],[r,y,.012],u,null,[.541,.442,.612,.803])
}
