// Every edge is generated from the same clearance plan used to shorten
// parking dividers. The upper lip, bed and groundcover follow the site's
// grade, including the triangle diagonal in the metre terrain grid.
import {treeBed} from './vegetation-parking-beds.js'
import {stripsIn,stripSide,stripAcross,localGap} from './vegetation-parking-strips.js'
import {vec,up,tint} from './vegetation-geometry.js'
import {hash,jitterSeed} from './world.js'

const kerb=.146
const detail=[[0,-.113,.34],[0,.108,.823],[.021,.134,1],[kerb-.016,.134,.979],[kerb,.122,.823],[kerb,.029,.38]]
const simple=[[0,-.149,.41],[0,.128,.886],[kerb,.128,.912],[kerb,.019,.398]]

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

function curb(site,p){
  const b=site.block,level=b.level
  const a=p.length*.5,d=p.width*.5
  const rim=perimeter(a,d,p.corner,level)
  const profile=level?simple:detail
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
  const hub=soil&&mulch(0,0,.093,.873)
  const paved=tint(0xbab8af,.888+(p.key%11)*.018)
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
}

// Across a long bed the one-metre terrain triangles can change slope
// many times. Stitch narrow sections through the rounded end caps and
// use world-space UVs for the mown strips, including in the bends.
function stripSoil(b,p,position){
  const grass=p.style===0
  const g=b.batch(grass?'lawn':'plantBed')
  const colour=tint(grass?0xd2cfaa:p.style===1?0xfff4db:0xe8d8c5)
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
      const h=(grass?.087:.077)-.012*v*v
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
}

function plantedStrip(site,p){
  const b=site.block
  if(b.covers(p.x,p.z))curb(site,p)
  if(b.level)return
  const dense=p.style===2
  const random=jitterSeed(p.key^15475)
  const a=p.length*.5
  const count=Math.ceil(p.length*(dense?1.574:p.style===1?.491:.313))
  for(let i=0;i<count;i++){
    const u=(a-.49)*(2*(i+random(.15,.85))/count-1)
    const l=stripSide(p,u,0),r=stripSide(p,u,1)
    const form=p.style===0||random()<.22?'fescue':random()<.648?'sedge':'astelia'
    const radius=dense?random(.281,.491):p.style?random(.179,.277):random(.079,.156)
    const reach=radius*1.247
    const v=(l+r)*.5+random(-1,1)*Math.max(0,.5*(r-l)-kerb-reach)
    const x=p.x+u*p.tx-v*p.tz,z=p.z+u*p.tz+v*p.tx
    if(!b.covers(x,z)||localGap(p,u,v)>-reach-kerb-.019||!site.vacant(x,z,radius*.789))continue
    const key=hash(x,z,p.key)
    const h=(form==='astelia'?1.02:1.339)*radius
    const hue=p.style?[.872,1,.856]:[1.149,.873,.67]
    b.crowns.push({x:x-b.ox,z:z-b.oz,y:site.elevation(x,z)+.071,form,
      key,rx:radius,rz:radius,h,deck:true,dx:0,dz:0,hue,light:8.667})
  }
}

export function parkingBorders(site){
  if(site.block.level<2)for(const p of stripsIn(site.block))plantedStrip(site,p)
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
    for(let i=left,k=4*(j*n+left)+3;i<right;i++,k+=4){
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
