// node test/vegetation-attachments.mjs
// A folded plane spray has a physical crease and a photographed twig.
// Check each smaller arm meets both. A geometric connection can still
// leave a hole when the cutout texture is clear at the joint.
import assert from 'node:assert/strict'
import {finishSources} from './wgsl-finish.mjs'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Vector3} from '../vendor/three/three.module.js'
import {plant} from '../src/auckland/vegetation-flora.js'
import {crown} from '../src/auckland/vegetation-growth.js'
import {seasonalShoots} from '../src/auckland/vegetation-phenology.js'

// The atlas is non-interlaced RGBA8. Decode one channel at a time,
// including the PNG row predictors. The viewer loads the image Y up.
function channel(name,lane=3){
  const file=readFileSync(new URL('../public/assets/'+name+'.png',import.meta.url))
  assert.deepEqual([...file.subarray(24,29)],[8,6,0,0,0])
  const w=file.readUInt32BE(16),h=file.readUInt32BE(20),parts=[]
  for(let i=8;i<file.length;){
    const length=file.readUInt32BE(i)
    if(file.toString('ascii',i+4,i+8)==='IDAT')parts.push(file.subarray(i+8,i+8+length))
    i+=12+length
  }
  const bytes=inflateSync(Buffer.concat(parts)),a=new Uint8Array(w*h)
  let src=0,i=0
  for(let y=0;y<h;y++){
    const filter=bytes[src++]
    for(let x=0;x<w;x++,src+=4,i++){
      const l=x?a[i-1]:0,t=y?a[i-w]:0,c=x&&y?a[i-w-1]:0
      const dl=Math.abs(t-c),dt=Math.abs(l-c),dc=Math.abs(l+t-2*c)
      const paeth=dl<=dt&&dl<=dc?l:dt<=dc?t:c
      const add=filter===0?0:filter===1?l:filter===2?t:filter===3?(l+t)>>1:paeth
      a[i]=bytes[src+lane]+add
    }
  }
  // Sample just the required points in each lower resolution. The GPU
  // reads the middle of each new texel with a bilinear sampler and
  // rounds into a fresh RGBA8 texture, including at the odd-sized mips.
  function sample(u,v,level){
    const width=w>>level,height=h>>level
    const x=u*width-.5,y=v*height-.5,i=Math.floor(x),j=Math.floor(y)
    const texel=(p,q)=>{
      if(!level)return a[(height-1-q)*width+p]
      return Math.round(sample((p+.5)/width,(q+.5)/height,level-1))
    }
    const low=texel(i,j)*(1-x+i)+texel(i+1,j)*(x-i)
    const high=texel(i,j+1)*(1-x+i)+texel(i+1,j+1)*(x-i)
    return low*(1-y+j)+high*(y-j)
  }
  return (u,v,level=0)=>sample(u,v,level)/255
}

const alpha=channel('plane')
// When a spray spans roughly 20 pixels its root should still overlap
// the carrier. The middle tier creases through the stem, the last
// tier joins by the midpoint of its unsplit lower edge.
for(const level of [1,2]){
  const {uv}=crown('plane',level,new Map())[1][0].attributes
  const u=level===1?uv.getX(1):.5*(uv.getX(0)+uv.getX(1))
  const v=level===1?uv.getY(1):.5*(uv.getY(0)+uv.getY(1))
  for(let mip=0;mip<=6;mip++)assert(alpha(u,v,mip)>.553,'stalk lost at mip '+mip)
}

const position=new Vector3(),origin=new Vector3(),axis=new Vector3(),arm=new Vector3()
let connected=0,pairs=0,arms=0
const forms=['plane','lime','verge','avenue','road-plane','road-trailing','road-lime','road-verge','road-avenue',
  'road-standard','road-young','poplar',...Array.from({length:6},(_,i)=>'vault'+i)]
for(const form of forms){
  const g=seasonalShoots(crown(form,0,new Map())[1][0],form)
  const {position:p,shootRoot:r,leafOrder:q,uv}=g.attributes
  for(let i=0,j;i<p.count;i=j){
    origin.fromBufferAttribute(r,i)
    for(j=i+1;j<p.count&&position.fromBufferAttribute(r,j).equals(origin);j++)
      assert.equal(q.getX(j),q.getX(i),'lateral dropped before its supporting twig')
    // A simple or double fold carries no additional arms. The remaining
    // sprays have six main vertices and one or two side shoots.
    const vertices=j-i
    if(vertices<10)continue
    const fork=vertices===12
    assert(fork||vertices===14)
    if(fork)pairs++
    origin.fromBufferAttribute(p,i+1)
    axis.fromBufferAttribute(p,i+4).sub(origin)
    for(let k=i+6;k<j;k+=fork?6:4){
      if(fork)arm.fromBufferAttribute(p,k+1)
      else arm.fromBufferAttribute(p,k).lerp(position.fromBufferAttribute(p,k+1),.482)
      arm.sub(origin)
      const t=arm.dot(axis)/axis.lengthSq()
      assert(t>0&&t<1&&arm.addScaledVector(axis,-t).length()<.000003,'floating side shoot')
      const u=uv.getX(i+1)*(1-t)+uv.getX(i+4)*t
      const v=uv.getY(i+1)*(1-t)+uv.getY(i+4)*t
      if(alpha(u,v)>.553)connected++
      arms++
    }
  }
}
assert(arms>1000&&pairs>1000,'sample both split and folded tips')
assert.equal(connected,arms,'lateral rooted in a transparent texel')

// A clipped hedge has six-vertex sheltered shoots behind its outer
// nine-vertex folds. Middle shrubs use six vertices, distant ones
// four. Check the actual joint on every template.
const garden=channel('garden')
let joints=0
for(const form of ['hedge','topiary','shrub','sideShrub','scrub','flowers']){
  for(const level of [0,1,2]){
    const {position:p,shootRoot:r,uv}=plant(form,level).at(-1)[0].attributes
    const heart=!level&&form==='hedge'?64*6:0
    for(let i=0;i<p.count;){
      const n=i<heart?6:[9,6,4][level]
      const u=n===4?.5*(uv.getX(i)+uv.getX(i+1)):uv.getX(i+1)
      const v=n===4?.5*(uv.getY(i)+uv.getY(i+1)):uv.getY(i+1)
      if(n===9)assert(position.fromBufferAttribute(p,i+1)
        .distanceTo(origin.fromBufferAttribute(r,i+1))<.00001,'detached close shoot')
      assert(garden(u,v)>.9,'clear garden joint on '+form)
      if(i===0||i===heart)for(let mip=1;mip<=(level===2?6:5);mip++)
        assert(garden(u,v,mip)>.489,'lost garden joint at mip '+mip)
      i+=n
      joints++
    }
  }
}

// Transparent corners of a wide spray can hold up the measured
// envelope while the actual crest drops away in the distance. Sample
// the opaque silhouette of the same hedge at six azimuths.
function crest(level){
  const {index,attributes:{position:p,uv}}=plant('hedge',level).at(-1)[0]
  const width=32,rows=14,views=6
  let hit=0
  for(let j=0;j<views;j++){
    const cs=Math.cos(Math.PI*j/views),sn=Math.sin(Math.PI*j/views)
    const project=i=>p.getX(i)*cs+p.getZ(i)*sn
    const mask=new Uint8Array(width*rows)
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
      const y=p.getY(a),yb=p.getY(b),yc=p.getY(c)
      if(Math.max(y,yb,yc)<8.8)continue
      const x=project(a),bx=project(b)-x,cx=project(c)-x
      const by=yb-y,cy=yc-y,area=bx*cy-by*cx
      if(Math.abs(area)<.00001)continue
      for(let k=0;k<mask.length;k++){
        if(mask[k])continue
        const u=(k%width+.5)*5/width-2.5-x,v=8.8+(Math.floor(k/width)+.5)*1.16/rows-y
        const s=(u*cy-v*cx)/area,t=(v*bx-u*by)/area
        if(s<0||t<0||s+t>1)continue
        const U=(1-s-t)*uv.getX(a)+s*uv.getX(b)+t*uv.getX(c)
        const V=(1-s-t)*uv.getY(a)+s*uv.getY(b)+t*uv.getY(c)
        if(garden(U,V)>.489){mask[k]=1;hit++}
      }
    }
  }
  return hit/(width*rows*views)
}
const cover=[0,1,2].map(crest)
assert(cover.every(x=>x>.87),'thin hedge crest')
assert(Math.max(...cover)-Math.min(...cover)<.08,'visible hedge height changed on approach')
console.log({connected,arms,pairs,joints,cover})

// A distance card has transparent corners. Check actual visible reach
// 65% up the shrub, independent of the conservative walking envelope.
// Use 15-degree radial bins, in units of the surveyed horizontal radius.
function shoulder(level){
  const {index,attributes:{position:p,uv}}=plant('shrub',level).at(-1)[0]
  const extent=new Float32Array(24),size=[7,13,19][level]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    if(.097*Math.max(p.getY(a),p.getY(b),p.getY(c))<.65)continue
    for(let j=0;j<=size;j++)for(let k=0;k<=size-j;k++){
      const s=j/size,t=k/size,r=1-s-t
      if(.097*(r*p.getY(a)+s*p.getY(b)+t*p.getY(c))<.65)continue
      const u=r*uv.getX(a)+s*uv.getX(b)+t*uv.getX(c)
      const v=r*uv.getY(a)+s*uv.getY(b)+t*uv.getY(c)
      if(garden(u,v)<=.489)continue
      const x=r*p.getX(a)+s*p.getX(b)+t*p.getX(c)
      const z=r*p.getZ(a)+s*p.getZ(b)+t*p.getZ(c)
      const bin=Math.floor(Math.atan2(x,z)*12/Math.PI+12)%24
      extent[bin]=Math.max(extent[bin],.201*Math.hypot(x,z))
    }
  }
  const mean=extent.reduce((n,w)=>n+w,0)/extent.length
  const spread=Math.sqrt(extent.reduce((n,w)=>n+(w-mean)**2,0)/extent.length)/mean
  return {mean,spread}
}
const shoulders=[0,1,2].map(shoulder)
assert(shoulders[0].mean>.81&&shoulders[0].mean<.91,'narrow or oversized shrub shoulders')
assert(shoulders[0].spread>.10&&shoulders[0].spread<.19,'uniform or disconnected shrub forks')
assert(Math.abs(shoulders[1].mean-shoulders[0].mean)<.05&&shoulders[2].mean>.65,'lost shrub shoulder at distance')
console.log('Visible shrub shoulders',shoulders)

// The ordinary shrub retains 12 two-segment leaders and one physical
// twig per outer spray. Each three-sided ring repeats its first vertex.
const shrub=plant('shrub',0)
const wood=shrub[0][0].attributes.position,shoot=shrub[1][0].attributes.shootRoot
function ring(i){
  const p=new Vector3()
  for(let j=i;j<i+3;j++)p.add(new Vector3().fromBufferAttribute(wood,j))
  return p.multiplyScalar(1/3)
}
const leaders=Array.from({length:12},(_,i)=>[ring(16*i+8),ring(16*i+12)])
const joins=[]
assert.equal(wood.count,8*(24+103))
for(let i=0;i<103;i++){
  const a=ring(192+8*i),b=ring(196+8*i)
  const o=new Vector3().fromBufferAttribute(shoot,9*(38+i))
  assert(b.distanceTo(o)<.001,'detached shrub spray')
  assert(leaders.some(([u,v])=>{
    const t=v.clone().sub(u).dot(a.clone().sub(u))/u.distanceToSquared(v)
    return t>=0&&t<=1&&u.clone().lerp(v,t).distanceTo(a)<.003
  }),'unsupported outer twig')
  if(!joins.some(p=>p.distanceTo(a)<.01))joins.push(a)
}
assert(joins.length>=85,'twig anchors collapsed to a few star joints')

// At walking distance a folded photo can turn into a long streak.
// Check the close pass at full strength, with no stems, true blades or
// neighbouring plants to hide holes. Compare opaque coverage over a
// complete half turn. The shadow pass remains independent of the eye.
const green=channel('garden',1)
const bush=finishSources('Auckland vegetation bush core')
assert.equal(bush.length,2)
for(const {fragment:f} of bush){
  assert.match(f,/fragmentIn.vMapUv \* vec2f\(1.5f, 1f\)/)
  assert.match(f,/smoothstep\(2.5f, 5.2f, spread \/ max\(area,/)
  assert.match(f,/cover \* \(0.087f \+ photo.y\) > 0.087f \* photo.w/)
  assert.match(f,/smoothstep\(72f, 212f, range2\)/)
}
function profile(form){
  const {index,attributes:{position:p,uv}}=plant(form,0).at(-1)[0]
  let old=0,kept=0,oblique=0,hidden=0
  for(let view=0;view<12;view++){
    const cs=Math.cos(view*Math.PI/12),sn=Math.sin(view*Math.PI/12)
    const X=i=>72+10*(p.getX(i)*cs+p.getZ(i)*sn),Y=i=>12+10*p.getY(i)
    const image=new Uint8Array(144*128)
    for(let j=0;j<index.count;j+=3){
      const a=index.getX(j),b=index.getX(j+1),c=index.getX(j+2)
      const x=X(a),y=Y(a),dx=X(b)-x,dy=Y(b)-y,sx=X(c)-x,sy=Y(c)-y
      const det=dx*sy-dy*sx
      if(Math.abs(det)<1e-6)continue
      const u=uv.getX(a),v=uv.getY(a),du=uv.getX(b)-u,dv=uv.getY(b)-v
      const su=uv.getX(c)-u,sv=uv.getY(c)-v
      // Compute the two UV gradients for this projected triangle.
      const ux=1.5*(du*sy-su*dy)/det,uy=1.5*(su*dx-du*sx)/det
      const vx=(dv*sy-sv*dy)/det,vy=(sv*dx-dv*sx)/det
      const stretch=(ux*ux+uy*uy+vx*vx+vy*vy)/Math.abs(ux*vy-uy*vx)
      const t=Math.min(1,Math.max(0,(stretch-2.5)/2.7))
      const cover=t*t*(3-2*t)
      for(let row=Math.ceil(Math.min(y,Y(b),Y(c)));row<=Math.max(y,Y(b),Y(c));row++)
        for(let col=Math.ceil(Math.min(x,X(b),X(c)));col<=Math.max(x,X(b),X(c));col++){
          const s=((col-x)*sy-(row-y)*sx)/det,r=((row-y)*dx-(col-x)*dy)/det
          if(s<0||r<0||s+r>1)continue
          const U=u+s*du+r*su,V=v+s*dv+r*sv,alpha=garden(U,V)
          if(alpha<.491)continue
          const i=row*144+col
          image[i]|=1
          if(!cover){image[i]|=2;continue}
          const g=green(U,V),linear=g<=.04045?g/12.92:((g+.055)/1.055)**2.4
          if(cover*(.087+linear)>.087*alpha)hidden++
          else image[i]|=2
          oblique++
        }
    }
    for(const n of image){if(n)old++;if(n&2)kept++}
  }
  assert(kept>.97*old,form+' exposed a hole')
  assert(hidden>.2*oblique&&hidden<.45*oblique,form+' lost partial cutout')
  return {old,kept,oblique,hidden}
}
console.log('Close silhouettes',profile('shrub'),profile('hedge'))
