// Every edge is generated from the same clearance plan used to shorten
// parking dividers. The upper lip, bed and groundcover follow the site's
// grade, including the triangle diagonal in the metre terrain grid.
import {treeBed} from './vegetation-parking-beds.js'
import {stripsIn,stripSide,stripAcross,localGap} from './vegetation-parking-strips.js'
import {vec,up,tint} from './vegetation-geometry.js'
import {hash,jitterSeed} from './world.js'
import {byWaddon,waddonBeds} from './streetscape-waddon.js'

const kerb=.146
const detail=[[0,-.113,.34],[0,.108,.823],[.021,.134,1],[kerb-.016,.134,.979],[kerb,.122,.823],[kerb,.029,.38]]
const simple=[[0,-.149,.41],[0,.128,.886],[kerb,.128,.912],[kerb,.019,.398]]
// The continuous low white kerb at Māngere straddles two grades.
// Close its vertical face down to the asphalt. On the footway side
// only the rounded lip emerges above the slab.
const lowProfile=[[0,-.177,.346],[0,.031,.811],[.018,.053,1.039],
  [kerb-.015,.053,1],[kerb,.037,.837],[kerb,-.008,.387]]

function perimeter(a,d,r,level){
  const points=[]
  const n=level?2:4
  for(let edge=0;edge<4;edge++){
    const x=(a-r)*(edge===0||edge===3?1:-1),z=(d-r)*(edge<2?1:-1)
    for(let k=0;k<=n;k++){
      const t=(edge+k/n)*Math.PI*.5
      const nx=Math.cos(t),nz=Math.sin(t)
      points.push({u:x+r*nx,v:z+r*nz,nx,nz})
    }
    const {u,v,nx,nz}=points.at(-1)
    const span=2*((edge&1?d:a)-r)
    const part=(s,seam=false)=>points.push({u:u-s*nz,v:v+s*nx,nx,nz,seam})
    // Saw cut through each long straight run. A darker short strip,
    // rather than a second coplanar surface, follows the full profile.
    if(!level&&span>1.47){
      const pieces=Math.max(2,Math.round(span/2.634)),run=span/pieces
      const m=Math.ceil(run/.691)
      for(let k=0;k<pieces;k++){
        if(k){part(k*run-.006,true);part(k*run+.006)}
        for(let i=1;i<m;i++)part((k+i/m)*run)
      }
    }else{
      const m=Math.ceil(span/(level?1.27:.691))
      for(let i=1;i<m;i++)part(i*span/m)
    }
  }
  return points
}

// Anchor the chip and blade bases to the final soil triangles. Reusing
// the bare DEM here would bury fragments at a kerb or leave them above
// the bed on a grade change.
function scatter(b,g,first,seed,grass){
  if(b.level||!b.quality)return
  const random=jitterSeed(seed^46318)
  const amount=(grass?5.91:13.46)*(b.quality===2?1.46:1)
  const colours=grass?[0x697139,0x889045,0x59662c,0x8d823f,0xbdab68]:
    [0x523a28,0x856141,0x735237,0x5f4c34,0x926f49,0x3f3528,0x7a523a]
  const q=g.p
  for(let i=first;i<g.i.length;i+=3){
    const a=g.i[i]*3,c=g.i[i+1]*3,d=g.i[i+2]*3
    const x=q[c]-q[a],z=q[c+2]-q[a+2],u=q[d]-q[a],v=q[d+2]-q[a+2]
    const det=x*v-z*u
    const count=Math.floor(.5*Math.abs(det)*amount+random())
    if(!count||Math.abs(det)<.0001)continue
    const dx=((q[c+1]-q[a+1])*v-(q[d+1]-q[a+1])*z)/det
    const dz=((q[d+1]-q[a+1])*x-(q[c+1]-q[a+1])*u)/det
    for(let j=0;j<count;j++){
      const s=Math.sqrt(random()),f=s*random()
      const h=f*x+(s-f)*u,k=f*z+(s-f)*v
      const mx=q[a]+h+b.ox,mz=q[a+2]+k+b.oz,my=q[a+1]+dx*h+dz*k
      const at=(x,z,y)=>[mx+x,my+dx*x+dz*z+y,mz+z]
      const c=colours[(random()*colours.length)|0]
      const theta=random(0,6.283)
      if(grass){
        for(let l=0;l<4;l++){
          const angle=theta+2.39*l,r=random(.018,.061),w=random(.003,.006)
          const a=Math.sin(angle),v=Math.cos(angle)
          b.face('plantLitter',c,at(a*.007-w*v,v*.007+w*a,-.003),
            at(a*r,v*r,random(.021,.067)),at(a*.007+w*v,v*.007-w*a,-.003),
            null,null,[.317,.958,.317])
        }
      }else{
        const a=Math.cos(theta),v=Math.sin(theta)
        const r=random(.012,.049),w=random(.004,.012)
        b.face('plantLitter',c,at(-a*r-v*w,-v*r+a*w,.004),
          at(a*r*.81-v*w,v*r*.81+a*w,.009),at(a*r+v*w,v*r-a*w,.003),
          at(v*w-.741*a*r,-a*w-.741*v*r,.001),null,[.791,1,.659,.471])
      }
    }
  }
}

function curb(site,p){
  const b=site.block,level=b.level
  const a=p.length*.5,d=p.width*.5
  // The two-metre tier can straddle a small bank. Preserve the finer
  // edge sampling there so the inner earth stays between the two lips.
  const steep=level&&!p.strip&&site.probe(p.x,p.z,site.elevation(p.x,p.z),a)>.084
  const rim=perimeter(a,d,p.corner,steep?0:level)
  const profile=p.low?lowProfile:level?simple:detail
  const position=(u,v,h)=>{
    if(p.strip)v=stripAcross(p,u,v)
    const x=p.x+u*p.tx-v*p.tz,z=p.z+u*p.tz+v*p.tx
    return vec(x,site.elevation(x,z)+.132+h,z)
  }
  const soil=p.strip?null:b.batch('plantBed'),colour=tint(0xfff4e2)
  function mulch(u,v,h,ao){
    const index=soil.p.length/3
    b.vert(soil,position(u,v,h),up,colour,.413*u/a,.413*v/d,ao)
    return index
  }
  if(p.strip)stripSoil(b,p,position)
  const first=soil?.i.length
  const hub=soil&&mulch(0,0,.093,.873)
  const paved=tint(p.low?0xf4f4eb:0xbab8af,.888+(p.key%11)*.018)
  const joint=tint(0x686762)
  for(const j of rim){
    const {u,v,nx,nz}=j
    const s=u-kerb*nx,t=v-kerb*nz
    j.strip=profile.map(([q,h])=>position(u-q*nx,v-q*nz,h))
    if(soil){
      j.outer=mulch(s,t,level?.078:.061,.756)
      j.inner=mulch(.528*s,.528*t,level?.097:.084,1)
    }
  }
  let uv=(p.key%19)*.148
  for(let i=0;i<rim.length;i++){
    const m=rim[i],n=rim[(i+1)%rim.length]
    const a=m.strip,c=n.strip
    const end=uv+.61*Math.hypot(m.u-n.u,m.v-n.v)
    let across=.081
    for(let j=1;j<profile.length;j++){
      const prev=profile[j-1][2],next=profile[j][2]
      const top=across+.61*a[j-1].distanceTo(a[j])
      b.face('kerb',m.seam?joint:paved,a[j-1],a[j],c[j],c[j-1],
        [uv,across,uv,top,end,top,end,across],[prev,next,next,prev])
      across=top
    }
    uv=end
    if(soil)soil.i.push(hub,n.inner,m.inner,m.inner,n.inner,n.outer,m.inner,n.outer,m.outer)
  }
  if(soil)scatter(b,soil,first,p.key,false)
}

// Across a long bed the one-metre terrain triangles can change slope
// many times. Stitch narrow sections through the rounded end caps and
// use world-space UVs for the mown strips, including in the bends.
function stripSoil(b,p,position){
  const grass=p.style===0
  const g=b.batch(grass?'lawn':'plantBed')
  const first=g.i.length
  const colour=tint(grass?0x9e9dc4:p.style===1?0xfff4db:0xe8d8c5)
  const a=p.length*.5,d=p.width*.5
  const r=p.corner,inside=r-kerb+.017
  const cap=b.level?2:4
  const span=Math.ceil((p.length-2*r)/(b.level?.97:.597))
  const across=Math.max(2,Math.ceil(p.width/(b.level?.961:.632)))
  let prior
  function slice(u,w){
    const base=g.p.length/3
    for(let j=0;j<=across;j++){
      const v=2*j/across-1
      const h=p.low?.021-.008*v*v:(grass?.087:.077)-.012*v*v
      const pt=position(u,v*w,h)
      const uv=grass?[pt.x*.489,pt.z*.489]:[.418,.22*v]
      b.vert(g,pt,up,colour,...uv,1-.272*v*v)
      if(prior!==undefined&&j){
        const i=prior+j,k=base+j
        g.i.push(i-1,i,k,i-1,k,k-1)
      }
    }
    prior=base
  }
  for(let i=0;i<=cap;i++){
    const angle=Math.PI*.5*i/cap
    slice(-a+r-inside*Math.cos(angle),d-r+inside*Math.sin(angle))
  }
  for(let i=1;i<span;i++)slice(-a+r+2*(a-r)*i/span,d-r+inside)
  for(let i=cap;i>=0;i--){
    const angle=Math.PI*.5*i/cap
    slice(a-r+inside*Math.cos(angle),d-r+inside*Math.sin(angle))
  }
  scatter(b,g,first,p.key,grass)
}

function plantedStrip(site,p){
  const b=site.block
  if(b.covers(p.x,p.z))curb(site,p)
  if(b.level||p.style===0)return
  const dense=p.style===2
  const random=jitterSeed(p.key^15475)
  const a=p.length*.5
  const count=Math.ceil(p.length*(dense?1.831:.659))
  for(let i=0;i<count;i++){
    const u=(a-.49)*(2*(i+random(.15,.85))/count-1)
    const l=stripSide(p,u,0),r=stripSide(p,u,1)
    const form=random()<.22?'fescue':random()<.648?'sedge':'astelia'
    const radius=dense?random(.309,.543):random(.179,.277)
    const reach=radius*1.247
    if(p.clear&&(a-Math.abs(u)<2||p.clear.some(d=>Math.abs(u-d)<reach+.65)))continue
    const v=(l+r)*.5+random(-1,1)*Math.max(0,.5*(r-l)-kerb-reach)
    const x=p.x+u*p.tx-v*p.tz,z=p.z+u*p.tz+v*p.tx
    if(!b.covers(x,z)||localGap(p,u,v)>-reach-kerb-.019||!site.vacant(x,z,radius*.789))continue
    const key=hash(x,z,p.key)
    const h=(form==='astelia'?1.02:1.339)*radius
    const hue=[.872,1,.856]
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:site.elevation(x,z)+.071,form,
      key,rx:radius,rz:radius,h,deck:true,dx:0,dz:0,hue,light:8.667})
  }
}

export function parkingBorders(site){
  if(site.block.level<2)for(const p of stripsIn(site.block))plantedStrip(site,p)
  if(site.block.level<2&&byWaddon(site.block)){
    for(const p of waddonBeds)if(site.block.covers(p.x,p.z))curb(site,p)
  }
}

// Keep a bare root collar even in the narrowest row. The broadside
// half-widths below include the outermost drooping leaves at every LOD.
function groundcover(site,p){
  const b=site.block
  const random=jitterSeed(p.key^35729)
  const a=p.length*.5,d=p.width*.5
  if(b.level||a<1.096||random()<(p.pair?.167:.319))return
  const form=random()<.612?'sedge':random()<.67?'astelia':'fescue'
  const hue=[random(.841,1.039),random(.914,1.058),random(.872,1.078)]
  const placed=[]
  const ends=random()<.364?1:2,side=random()<.5?-1:1
  for(let k=0;k<ends;k++){
    const count=random()<.56?2:1
    for(let m=0;m<count;m++){
      const r=random(.186,.3)
      const reach=1.211*r
      const u=(a-kerb-reach-random(.056,.228)-m*.491)*(k?-side:side)
      const v=random(-.219,.219)*(m?-1:1)
      const dx=Math.max(0,Math.abs(u)-a+p.corner)
      const dz=Math.max(0,Math.abs(v)-d+p.corner)
      const edge=Math.max(Math.abs(u)-a,Math.abs(v)-d)
      if((dx||dz?Math.hypot(dx,dz)-p.corner:edge)+kerb+reach>-.013)continue
      const x=p.x+u*p.tx-v*p.tz,z=p.z+u*p.tz+v*p.tx
      if(Math.hypot(x-p.stemX,z-p.stemZ)<reach+p.radius+.038)continue
      if(placed.some(t=>Math.hypot(x-t.x,z-t.z)<.73*(reach+t.reach)))continue
      const h=r*(form==='astelia'?1.038:form==='sedge'?1.427:1.357)*random(.871,1.141)
      placed.push({x,z,reach})
      b.crowns.push({key:hash(x,z,p.key),x:x-b.ox,z:z-b.oz,y:site.elevation(x,z)+.069,
        form,rx:r,rz:r,h,deck:true,dx:0,dz:0,light:random(7.4,12.2),hue})
    }
  }
}

export function parkingGarden(site,t){
  const p=treeBed(site,t)
  if(!p)return false
  if(!p.strip){
    curb(site,p)
    groundcover(site,p)
  }
  return true
}

// The moving high-resolution surface already visits each resolved stem.
// Stamp only its curb contact into alpha, preserving darker tree shadows
// and the low alpha values reserved for actual terrain cuts.
export function parkingContact(site,t,mask,n,pad){
  if(!site.islandsShaded){
    for(const p of stripsIn(site.block,pad+.207))stamp(site,p,mask,n,pad)
    site.islandsShaded=true
  }
  const p=treeBed(site,t)
  if(p&&!p.strip)stamp(site,p,mask,n,pad)
}

function stamp(site,p,mask,n,pad){
  const b=site.block,step=(b.size+pad*2)/n
  const x0=b.ox-pad+step*.5-p.x,z0=b.oz-pad+step*.5-p.z
  const {tx,tz}=p,a=p.length*.5,d=p.width*.5
  const rx=Math.abs(tx)*a+Math.abs(tz)*d+.207
  const rz=Math.abs(tx)*d+Math.abs(tz)*a+.207
  const clip=q=>Math.max(0,Math.min(n,Math.ceil(q/step)))
  const left=clip(-rx-x0),right=clip(rx-x0),top=clip(-rz-z0),bottom=clip(rz-z0)
  for(let j=top;j<bottom;j++){
    const z=z0+j*step
    let start=left,end=right
    if(p.strip){
      // A diagonal row can cross the whole 48 m stamp. Intersect the
      // scanline with its oriented rectangle before sampling the curve.
      if(Math.abs(tz)>.001){
        const mid=tx*z/tz,w=(d+.207)/Math.abs(tz)
        start=Math.max(start,clip(mid-w-x0))
        end=Math.min(end,clip(mid+w-x0))
      }
      if(Math.abs(tx)>.001){
        const mid=-tz*z/tx,w=(a+.207)/Math.abs(tx)
        start=Math.max(start,clip(mid-w-x0))
        end=Math.min(end,clip(mid+w-x0))
      }
    }
    for(let i=start,k=4*(j*n+start)+3;i<end;i++,k+=4){
      const x=x0+i*step
      const u=tx*x+tz*z,v=tx*z-tz*x
      if(Math.abs(v)>d+.202||Math.abs(u)>a+.202)continue
      const gap=localGap(p,u,v)
      if(gap<-.329||gap>.202)continue
      const fade=gap<-.145?.46*Math.max(0,1+(gap+.145)*5.67):1-Math.max(0,gap)*4.932
      const alpha=255-Math.round(95*fade*fade)
      if(alpha<mask[k])mask[k]=alpha
    }
  }
}
